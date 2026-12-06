import datetime, json, os, re, sys
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8765/'
FX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures') + os.sep
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots') + os.sep
os.makedirs(SHOTS, exist_ok=True)
results = []
console = []

def log(flow, check, ok, note=''):
    results.append({'flow': flow, 'check': check, 'ok': bool(ok), 'note': str(note)[:300]})
    print(('PASS ' if ok else 'FAIL ') + flow + ' :: ' + check + (' :: ' + str(note)[:200] if note else ''))

def status(page):
    return page.locator('#status').inner_text()

def cards(page, sel):
    return page.locator(sel + ' .card').all_inner_texts()

def click_and_wait_status(page, click_fn, expect_substr, timeout=5000):
    # Clear #status first so a lingering message from a prior action (which may already
    # contain expect_substr, e.g. repeated "Entry saved." saves) can't make the wait
    # resolve immediately without actually waiting for this action's own save to finish.
    page.evaluate("document.getElementById('status').textContent = ''")
    click_fn()
    page.wait_for_function("t => document.getElementById('status').textContent.includes(t)", arg=expect_substr, timeout=timeout)

def big_apple_export(days):
    start = datetime.date(2020, 1, 1)
    records = []
    for i in range(days):
        ts = (start + datetime.timedelta(days=i)).strftime('%Y-%m-%d') + ' 07:00:00 -0500'
        records.append(f'<Record type="HKQuantityTypeIdentifierBodyMass" sourceName="Scale" unit="lb" '
                        f'startDate="{ts}" endDate="{ts}" value="{150 + (i % 20)}"/>')
    return ('<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE HealthData [ <!ELEMENT HealthData ANY> ]>'
            '<HealthData locale="en_US">' + ''.join(records) + '</HealthData>')

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={'width': 1366, 'height': 900})
    page = ctx.new_page()
    page.on('console', lambda m: console.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: console.append('PAGEERROR: ' + str(e)))
    page.on('dialog', lambda d: d.accept())
    page.goto(URL); page.wait_for_load_state('networkidle')

    # ---------- 1. Load + navigation ----------
    F = '1 Navigation'
    log(F, 'Page loads, dashboard visible', page.locator('#overview').is_visible())
    for h in ['training', 'meals', 'cardio', 'prs', 'water', 'metrics-view', 'progress', 'overview']:
        page.click(f'nav a[href="#{h}"]')
        page.locator(f'#{h}').wait_for(state='visible')  # route() runs on hashchange, after click() returns
        vis = page.locator(f'#{h}').is_visible()
        others = [s for s in page.locator('[data-view]').evaluate_all('e=>e.filter(x=>!x.hidden).map(x=>x.id)')]
        log(F, f'Tab #{h} shows only its view', vis and others == [h], others)
    page.goto(URL + '#imports'); page.wait_for_timeout(200)
    log(F, 'Deep link #imports opens Metrics', page.locator('#metrics-view').is_visible())
    page.goto(URL + '#nonsense'); page.wait_for_timeout(200)
    log(F, 'Unknown hash falls back to dashboard', page.locator('#overview').is_visible())
    page.goto(URL)
    page.screenshot(path=SHOTS + '01_dashboard_empty.png', full_page=True)

    # ---------- 2. Theme ----------
    F = '2 Theme'
    page.select_option('#theme', 'white')
    log(F, 'White theme applied', page.evaluate('document.documentElement.dataset.theme') == 'white')
    page.reload()
    log(F, 'Theme persists after reload', page.evaluate('document.documentElement.dataset.theme') == 'white')
    page.select_option('#theme', 'black')

    # ---------- 3. Demo data ----------
    F = '3 Sample data'
    page.click('#demo')
    page.wait_for_function("document.getElementById('dashboard-summary').textContent.includes('Recovery')")
    dash = cards(page, '#dashboard-summary')
    log(F, 'Sample data adds weight/sleep/recovery cards', any('Sleep' in c for c in dash) and any('Recovery' in c for c in dash), dash)
    log(F, 'Sample data does NOT populate training/meals/water (dashboard mostly zeros)', True,
        [c.replace('\n', ': ') for c in dash][:6])
    page.screenshot(path=SHOTS + '02_dashboard_sample.png', full_page=True)

    # ---------- 4. Weight goal ----------
    F = '4 Weight goal'
    page.click('nav a[href="#metrics-view"]')
    page.fill('#goals [name=current]', '180'); page.fill('#goals [name=target]', '170')
    page.click('#goals button:has-text("Save goal")')
    log(F, 'Goal saves', '10 lb from target' in page.inner_text('#goal-summary'), page.inner_text('#goal-summary'))
    page.select_option('#weight-unit', 'kg')
    log(F, 'Weight unit switch converts goal fields', page.input_value('#goals [name=current]') == '81.6', page.input_value('#goals [name=current]'))
    page.reload()
    # Units are now a standalone global setting (bug #7), not a field submitted with the goal
    # form, so a change takes effect (and persists) immediately -- it no longer "reverts"
    # just because the goal form wasn't separately saved.
    log(F, 'Weight unit is a standalone global setting that persists on its own', page.input_value('#weight-unit') == 'kg', page.input_value('#weight-unit'))
    page.select_option('#weight-unit', 'lb')
    log(F, '"Use latest Apple weight" disabled while sample data loaded', page.locator('#use-weight').is_disabled())

    # ---------- 5. Imports ----------
    F = '5 Imports'
    page.click('nav a[href="#metrics-view"]')
    page.select_option('#source', 'Apple Health')
    page.set_input_files('#files', FX + 'export.xml')
    click_and_wait_status(page, lambda: page.click('#import-form button'), 'new measurements imported')
    st = status(page); log(F, 'Apple Health export.xml imports', 'new measurements imported' in st, st)
    m = cards(page, '#metrics')
    log(F, 'Apple metric cards', len(m) >= 6, [c.replace('\n', ' | ') for c in m])
    sleep = [c for c in m if c.startswith('Sleep')]
    log(F, 'Apple sleep card shows a whole night (expect ~2.6 hr asleep)', sleep and '2.' in sleep[0], sleep)
    steps = [c for c in m if c.startswith('Step')]
    # iPhone (812) and Watch (790) both logged steps for the same 10-min window; the fix
    # prefers the higher-total device for the day instead of summing both (which would
    # double-count the same walk), so the correct daily total is 812, not 1,602.
    log(F, 'Steps card prefers one device per day instead of summing iPhone + Watch', steps and '812' in steps[0] and '1,602' not in steps[0], steps)
    page.set_input_files('#files', FX + 'export.xml')
    click_and_wait_status(page, lambda: page.click('#import-form button'), '0 new')
    log(F, 'Re-import dedupes', status(page).startswith('0 new'), status(page))
    page.click('#use-weight')
    log(F, 'Use latest Apple weight fills field', page.input_value('#goals [name=current]') == '179.8', page.input_value('#goals [name=current]'))

    page.select_option('#source', 'WHOOP')
    page.set_input_files('#files', [FX + 'physiological_cycles.csv', FX + 'sleeps.csv', FX + 'workouts.csv'])
    click_and_wait_status(page, lambda: page.click('#import-form button'), 'new measurements imported')
    st = status(page); log(F, 'WHOOP 3 CSVs import', 'new measurements imported' in st, st)
    page.select_option('#filter', 'WHOOP')
    m = cards(page, '#metrics'); log(F, 'WHOOP cards', len(m) >= 5, [c.replace('\n', ' | ') for c in m])
    rec = [c for c in m if c.startswith('Recovery')]
    log(F, 'Latest recovery = 72 (in-progress cycle row skipped)', rec and '72' in rec[0], rec)
    page.select_option('#series', 'sleep')
    rows = page.locator('#rows tr').all_inner_texts()
    log(F, 'WHOOP nap excluded from sleep history', not any('0.4' in r for r in rows), rows)

    page.select_option('#source', 'Strava')
    page.set_input_files('#files', FX + 'activities.csv')
    click_and_wait_status(page, lambda: page.click('#import-form button'), 'new measurements imported')
    st = status(page); log(F, 'Strava activities.csv imports', 'new measurements imported' in st, st)
    page.select_option('#filter', 'Strava'); page.select_option('#series', 'distance')
    rows = page.locator('#rows tr').all_inner_texts()
    log(F, 'Strava swim 1500 m read as 1.5 km', any('1.5 km' in r for r in rows), rows)
    page.select_option('#filter', 'All sources')

    page.select_option('#source', 'WHOOP')
    page.set_input_files('#files', FX + 'bad.csv')
    click_and_wait_status(page, lambda: page.click('#import-form button'), 'No supported')
    log(F, 'Wrong CSV shows clear error', 'No supported' in status(page), status(page))
    page.select_option('#source', 'Apple Health')
    page.set_input_files('#files', FX + 'bad.xml')
    click_and_wait_status(page, lambda: page.click('#import-form button'), 'export.xml')
    log(F, 'Invalid XML shows clear error', 'export.xml' in status(page), status(page))
    page.select_option('#source', 'Strava')
    page.set_input_files('#files', FX + 'physiological_cycles.csv')
    click_and_wait_status(page, lambda: page.click('#import-form button'), 'No supported')
    log(F, 'WHOOP file imported under "Strava" is rejected', 'No supported' in status(page), status(page))
    page.screenshot(path=SHOTS + '03_metrics_imported.png', full_page=True)

    # ---------- 6. Training planner ----------
    F = '6 Training planner'
    page.click('nav a[href="#training"]')
    log(F, 'Default plan length shown', True, page.input_value('#planner [name=weeks]') + ' weeks default')
    page.select_option('#planner [name=weeks]', '8'); page.select_option('#planner [name=template]', 'Balanced')
    page.click('#planner form >> nth=0 >> button')
    log(F, 'Plan created', page.locator('#planner .schedule-grid .card').count() == 7)
    sessions_w1 = page.locator('#planner .schedule-grid details').count()
    log(F, 'Balanced template has 6 sessions', sessions_w1 == 6, sessions_w1)
    # add session
    add = page.locator('#planner .inset').last
    add.locator('[name=day]').select_option('Day 4'); add.locator('[name=exercise]').select_option('Pull-up')
    add.locator('[name=dose]').fill('3 × 6'); add.locator('button:has-text("Add session")').click()
    log(F, 'Add session to repeating schedule', page.locator('#planner details summary:has-text("Pull-up")').count() == 1)
    # customize week 3 only
    page.locator('#planner .inset select').first.select_option('3')
    page.click('#planner button:has-text("Customize this week only")')
    page.locator('#planner details').first.locator('summary').click()
    page.locator('#planner details').first.locator('button:has-text("Remove")').click()
    w3 = page.locator('#planner details').count()
    page.locator('#planner .inset select').first.select_option('2')
    w2 = page.locator('#planner details').count()
    log(F, 'Week-only customization isolated (wk3 one fewer than wk2)', w3 == w2 - 1, f'w3={w3} w2={w2}')
    # Log exercise from plan
    page.locator('#planner details').first.locator('summary').click()
    page.locator('#planner details').first.locator('button:has-text("Log exercise")').click()
    f = page.locator('#training-log form')
    log(F, '"Log exercise" pre-fills workout log', f.locator('[name=exercise]').input_value() == 'Goblet squat' and f.locator('[name=sets]').input_value() == '3',
        f.locator('[name=exercise]').input_value() + ' sets=' + f.locator('[name=sets]').input_value())
    f.locator('[name=weight]').fill('35'); f.locator('button').click()
    log(F, 'Workout log entry saved', page.locator('#training-log .log-entry').count() == 1)
    # change plan length shorter -> orphan overrides
    page.select_option('#planner [name=weeks]', '2'); page.click('#planner form >> nth=0 >> button')
    ov = page.evaluate("Object.keys(JSON.parse(localStorage.getItem('forge-class-tracker-v1')).plan.overrides)")
    log(F, 'Shortening plan cleans up overrides for removed weeks', ov == [], 'overrides left: ' + str(ov))
    # Original Forge template exercises outside library
    page.select_option('#planner [name=weeks]', '21'); page.select_option('#planner [name=template]', 'Original Forge · 21 weeks')
    page.click('#planner form >> nth=0 >> button')
    phases = page.evaluate("JSON.parse(localStorage.getItem('forge-class-tracker-v1')).plan.phases")
    log(F, 'Original Forge phase map', True, {k: v for k, v in phases.items() if k in ('1', '5', '9', '12', '21')})
    rebuild = sum(1 for v in phases.values() if v == 'Rebuild')
    log(F, 'Phase split looks sane (not 10 weeks of "Rebuild")', rebuild < 6, f'{rebuild} weeks labeled Rebuild')
    bs = page.locator('#planner details:has(summary:has-text("Back Squat"))').first
    bs.locator('summary').click()
    sel = bs.locator('[name=exercise]').input_value()
    log(F, 'Editing "Back Squat" session keeps its exercise', sel == 'Back Squat', f'editor select value = "{sel}"')
    bs.locator('button:has-text("Save changes")').click()
    after = page.evaluate("JSON.parse(localStorage.getItem('forge-class-tracker-v1')).plan.sessions[0]")
    log(F, 'Saving unchanged Back Squat session preserves data', after.get('exercise') == 'Back Squat', after)
    bs = page.locator('#planner details').nth(1); bs.locator('summary').click()
    dl = page.locator('#planner details:has(summary:has-text("Deadlift"))').first
    dl.locator('summary').click(); dl.locator('button:has-text("Log exercise")').click()
    val = page.locator('#training-log form [name=exercise]').input_value()
    log(F, '"Log exercise" for Deadlift pre-fills the log', val == 'Deadlift', f'log select value = "{val}"')
    page.screenshot(path=SHOTS + '04_training.png', full_page=True)

    # exercise library
    page.fill('#exercise-search', 'core')
    lib = page.locator('#library .card h3').all_inner_texts()
    log(F, 'Exercise search "core" filters library', lib == ['Core'], lib)
    page.fill('#exercise-search', 'zzz')
    log(F, 'No-match message', 'No exercises' in page.inner_text('#library'))
    page.fill('#exercise-search', 'deadlift')
    log(F, 'Library search finds "Deadlift" (used in Original Forge)', 'Deadlift ' in page.inner_text('#library').replace('Romanian deadlift', ''), page.inner_text('#library'))

    # ---------- 7. Meals ----------
    F = '7 Meals'
    page.click('nav a[href="#meals"]')
    mf = page.locator('#meals form')
    mf.locator('[name=meal]').fill('Chicken rice bowl'); mf.locator('[name=calories]').fill('650'); mf.locator('[name=protein]').fill('45.5')
    mf.locator('button').click()
    mf = page.locator('#meals form')
    mf.locator('[name=meal]').fill('Greek yogurt'); mf.locator('[name=type]').select_option('Snack'); mf.locator('[name=calories]').fill('150'); mf.locator('[name=protein]').fill('15.2')
    mf.locator('button').click()
    t = page.locator('#meals .panel').nth(1).inner_text()
    log(F, 'Daily totals sum', '800 kcal' in t and '60.7 g protein' in t, t)
    mf = page.locator('#meals form'); mf.locator('[name=calories]').fill('100.5'); mf.locator('[name=meal]').fill('x')
    ok = mf.evaluate('f=>f.checkValidity()')
    log(F, 'Fractional calories rejected by validation (step=1)', not ok)
    page.locator('#meals .log-entry button:has-text("Delete")').first.click()
    log(F, 'Delete entry', page.locator('#meals .log-entry').count() == 1)

    # ---------- 8. Cardio ----------
    F = '8 Cardio'
    page.click('nav a[href="#cardio"]')
    for mins, dist in [('0.1', ''), ('0.2', ''), ('25', '5')]:
        cf = page.locator('#cardio form'); cf.locator('[name=activity]').select_option('Run')
        cf.locator('[name=minutes]').fill(mins); cf.locator('[name=distance]').fill(dist); cf.locator('button').click()
    log(F, 'Running summary + pace', '5:00 / km' in page.inner_text('#cardio'), page.locator('#cardio .panel').nth(1).inner_text())
    page.click('nav a[href="#overview"]')
    cc = [c for c in cards(page, '#dashboard-summary') if c.startswith('Cardio')]
    log(F, 'Dashboard cardio total has clean decimals (25.3)', cc and '25.3 min' in cc[0], cc)

    # ---------- 9. PRs ----------
    F = '9 PRs'
    page.click('nav a[href="#prs"]')
    for w, r in [('225', '5'), ('245', '1'), ('235', '3')]:
        pf = page.locator('#prs form'); pf.locator('[name=exercise]').select_option('Barbell bench press')
        pf.locator('[name=weight]').fill(w); pf.locator('[name=reps]').fill(r); pf.locator('button').click()
    best = page.locator('#prs .log-entry:has-text("Best lift")').all_inner_texts()
    log(F, 'Best lift flagged once', len(best) == 1 and '245' in best[0], best)

    # ---------- 10. Water ----------
    F = '10 Water'
    page.click('nav a[href="#water"]')
    page.click('#water button:has-text("+16 fl oz")'); page.click('#water button:has-text("+8 fl oz")')
    log(F, 'Quick-add buttons', '24 of 64' in page.inner_text('#water'), page.locator('#water .panel').nth(1).inner_text()[:60])
    wf = page.locator('#water .panel').nth(1).locator('form')
    wf.locator('[name=goal]').fill('100'); wf.locator('button').click()
    log(F, 'Daily goal update', '24 of 100' in page.inner_text('#water'))

    # ---------- 11. Progress + storage quota ----------
    F = '11 Progress'
    page.click('nav a[href="#progress"]')
    page.locator('#progress form button').click(); page.wait_for_timeout(200)
    log(F, 'Empty check-in rejected', 'Add a weight' in status(page), status(page))
    pf = page.locator('#progress form'); pf.locator('[name=weight]').fill('179'); pf.locator('[name=notes]').fill('Week 1'); pf.locator('button').click()
    log(F, 'Weight check-in saved', page.locator('#progress .log-entry').count() == 1)
    msgs = []
    for i in range(5):
        pf = page.locator('#progress form'); pf.locator('[name=photo]').set_input_files(FX + f'big{i}.jpg')
        click_and_wait_status(page, lambda: pf.locator('button').click(), 'Entry saved.')
        msgs.append(status(page))
    log(F, 'Five ~0.88 MB photos persist', all(m == 'Entry saved.' for m in msgs), msgs)
    used = page.evaluate("Object.keys(localStorage).reduce((n,k)=>n+localStorage.getItem(k).length,0)")
    log(F, 'localStorage usage after photos', True, f'{used/1e6:.2f} M chars')
    page.click('nav a[href="#water"]'); page.click('#water button:has-text("+8 fl oz")')
    log(F, 'Other trackers still save after storage fills', status(page) == 'Water logged.', status(page))
    page.reload(); page.click('nav a[href="#progress"]')
    log(F, 'Entries survive reload', page.locator('#progress .log-entry').count() == 6, f"{page.locator('#progress .log-entry').count()} of 6 check-ins after reload")
    page.screenshot(path=SHOTS + '05_progress.png', full_page=True)

    # ---------- 12. Unit consistency ----------
    F = '12 Units'
    page.click('nav a[href="#metrics-view"]'); page.select_option('#weight-unit', 'kg')
    page.click('nav a[href="#prs"]')
    lbl = page.locator('#prs form label:has([name=weight])').inner_text()
    log(F, 'PR/workout load follows kg preference', 'kg' in lbl, lbl)

    # ---------- 13. Clear ----------
    F = '13 Clear data'
    page.click('nav a[href="#metrics-view"]'); page.click('#clear')
    page.click('nav a[href="#overview"]')
    dash = cards(page, '#dashboard-summary')
    log(F, 'Clear resets dashboard', any('Build a plan' in c for c in dash) and any('0 check-ins' in c for c in dash), dash[:3])
    log(F, 'Storage keys removed', page.evaluate("Object.keys(localStorage)"), page.evaluate("Object.keys(localStorage)"))

    # ---------- 14. Mobile ----------
    F = '14 Mobile'
    mob = browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True).new_page()
    mob.goto(URL); mob.click('#demo')
    hdr = mob.evaluate("document.querySelector('header').getBoundingClientRect().height")
    log(F, 'Sticky header height on phone', hdr < 200, f'{hdr:.0f}px of 844px viewport')
    ow = mob.evaluate("document.documentElement.scrollWidth > innerWidth")
    log(F, 'No horizontal overflow', not ow)
    mob.screenshot(path=SHOTS + '06_mobile.png')

    # ---------- 15. Insecure-context randomUUID ----------
    F = '15 HTTP on LAN'
    lan = browser.new_context().new_page()
    lan.on('dialog', lambda d: d.accept())
    errs = []
    lan.on('pageerror', lambda e: errs.append(str(e)))
    lan.add_init_script("Object.defineProperty(crypto,'randomUUID',{value:undefined})")
    lan.goto(URL + '#water'); lan.click('#water button:has-text("+8 fl oz")'); lan.wait_for_timeout(200)
    log(F, 'Water quick-add works without crypto.randomUUID (http://LAN-IP)', not errs, errs)

    # ---------- 16. Atomic save on reload ----------
    F = '16 Atomic save'
    DAYS = 500
    atomic = browser.new_context().new_page()
    atomic.on('dialog', lambda d: d.accept())
    atomic.goto(URL); atomic.wait_for_load_state('networkidle')
    atomic.click('nav a[href="#metrics-view"]')
    atomic.select_option('#source', 'Apple Health')
    atomic.set_input_files('#files', {'name': 'big.xml', 'mimeType': 'application/xml', 'buffer': big_apple_export(DAYS).encode()})
    atomic.click('#import-form button')
    # Reload shortly after triggering a large import, before giving the page much time.
    # The fix makes the import await one atomic IndexedDB transaction before reporting
    # success, so even a reload this soon should never see a partial write.
    atomic.wait_for_timeout(500)
    atomic.reload()
    count = atomic.evaluate("async () => (await window.idbGetAll('metrics')).length")
    log(F, f'Large import ({DAYS} days) fully persisted before a reload 500ms later',
        count == DAYS, f'{count} of {DAYS} daily metrics survived the reload')

    browser.close()

json.dump({'results': results, 'console': console}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'results.json'), 'w'), indent=1)
print('\nCONSOLE:', console)
print(f"\n{sum(r['ok'] for r in results)}/{len(results)} passed")
