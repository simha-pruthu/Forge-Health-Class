'use strict'

const trackerKey = 'forge-class-tracker-v1'
const newId = () => globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2)
const today = () => demoDate(0)
const initialTracker = () => ({ plan: null, logs: {}, waterGoal: 64 })
let tracker = initialTracker()
try {
  const saved = JSON.parse(localStorage.getItem(trackerKey))
  if (saved?.logs) tracker = saved
} catch {}

function storeTracker(message) {
  try {
    localStorage.setItem(trackerKey, JSON.stringify(tracker))
  } catch {
    message += ' Browser storage is full or unavailable. This change is available for this session.'
  }
  setStatus(message)
  dashboard()
}

function route() {
  const requested = location.hash.slice(1)
  const view = requested === 'imports' ? 'metrics-view' : requested === 'exercises' ? 'training' : requested
  const active = document.querySelector('[data-view][id="' + CSS.escape(view) + '"]')?.id || 'overview'
  for (const page of document.querySelectorAll('[data-view]')) page.hidden = page.id !== active
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + active) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  window.scrollTo(0, 0)
  if (requested === 'imports' || requested === 'exercises') $(requested).scrollIntoView()
}
window.addEventListener('hashchange', route)

function control(form, config, value) {
  const [name, label, type, options] = config
  const wrapper = element('label', label, form)
  const field = element(Array.isArray(type) ? 'select' : 'input', '', wrapper)
  field.name = name
  if (Array.isArray(type)) {
    const choices = value != null && value !== '' && !type.includes(value) ? [...type, value] : type
    for (const choice of choices) element('option', choice, field).value = choice
  } else {
    field.type = type
  }
  Object.assign(field, options)
  if (value != null) field.value = value
  return field
}

function heading(parent, title, subtitle) {
  const head = element('div', '', parent)
  head.className = 'page-heading'
  element('h1', title, head)
  element('p', subtitle, head)
}

function panel(parent, title) {
  const section = element('section', '', parent)
  section.className = 'panel'
  element('h2', title, section)
  return section
}

function video(parent, exercise) {
  const link = element('a', 'Form videos ↗', parent)
  link.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(exercise + ' exercise form tutorial')
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.setAttribute('aria-label', exercise + ' form videos on YouTube')
}

const movements = Object.values(exercises).flat()
const logDate = ['date', 'Date', 'date', { required: true, max: today() }]
const textField = (name, label, required = false) => [name, label, 'text', { required, maxLength: 180 }]
const amount = (name, label, step = 1, required = false, min = 0) =>
  [name, label, 'number', { min, step, required }]
const definitions = {
  'training-log': {
    title: 'Workout log',
    fields: () => [logDate, ['exercise', 'Exercise', movements], amount('sets', 'Sets', 1, false, 1),
      amount('reps', 'Reps per set', 1, false, 1), amount('weight', 'Load (' + weightUnit.value + ')', .1), amount('minutes', 'Minutes', .1)],
    label: (row) => row.exercise,
    detail: (row) => [row.sets && row.sets + ' sets', row.reps && row.reps + ' reps',
      row.weight && format(fromKg(Number(row.weight))) + ' ' + weightUnit.value, row.minutes && row.minutes + ' min'].filter(Boolean).join(' · '),
    exercise: true,
    weightField: 'weight'
  },
  meals: {
    title: 'Meals', subtitle: 'Record meals and keep a daily nutrition log.',
    fields: () => [logDate, textField('meal', 'Meal or food', true), ['type', 'Meal type', ['Breakfast', 'Lunch', 'Dinner', 'Snack']],
      amount('calories', 'Calories (kcal)'), amount('protein', 'Protein (g)', .1), amount('carbs', 'Carbs (g)', .1), amount('fat', 'Fat (g)', .1)],
    label: (row) => row.meal,
    detail: (row) => [row.type, row.calories && row.calories + ' kcal', row.protein && row.protein + ' g protein', row.carbs && row.carbs + ' g carbs', row.fat && row.fat + ' g fat'].filter(Boolean).join(' · ')
  },
  cardio: {
    title: 'Cardio', subtitle: 'Track workouts by time, distance, and average heart rate.',
    fields: () => [logDate, ['activity', 'Activity', ['Run', 'Walk', 'Cycle', 'Row', 'Swim', 'Elliptical', 'Other']],
      amount('minutes', 'Minutes', .1, true, .1), amount('distance', 'Distance (' + distanceUnit.value + ')', .01), amount('heart', 'Average heart rate (bpm)', 1, false, 1), textField('notes', 'Notes')],
    label: (row) => row.activity,
    detail: (row) => [row.minutes + ' min', row.distance && format(fromKm(Number(row.distance))) + ' ' + distanceUnit.value,
      row.heart && row.heart + ' bpm', Number(row.distance) > 0 && pace(row), row.notes].filter(Boolean).join(' · '),
    distanceField: 'distance'
  },
  prs: {
    title: 'Personal records', subtitle: 'Log lifting milestones and see your heaviest recorded lift for each exercise.',
    fields: () => [logDate, ['exercise', 'Exercise', movements], amount('weight', 'Load (' + weightUnit.value + ')', .1, true, .1), amount('reps', 'Reps', 1, true, 1)],
    label: (row) => row.exercise,
    detail: (row) => format(fromKg(Number(row.weight))) + ' ' + weightUnit.value + ' × ' + row.reps,
    exercise: true,
    weightField: 'weight'
  },
  water: {
    title: 'Water', subtitle: 'Track your water intake against a daily goal.',
    fields: () => [logDate, amount('ounces', 'Water (fl oz)', .1, true, .1)],
    label: (row) => row.ounces + ' fl oz'
  },
  progress: {
    title: 'Progress', subtitle: 'Save dated check-ins with weight, notes, or a progress photo.',
    fields: () => [logDate, amount('weight', 'Weight (' + weightUnit.value + ')', .1, false, .1), textField('notes', 'Notes'),
      ['photo', 'Photo', 'file', { accept: 'image/jpeg,image/png,image/webp' }]],
    label: (row) => row.weight ? format(fromKg(Number(row.weight))) + ' ' + weightUnit.value : 'Check-in',
    detail: (row) => row.notes,
    weightField: 'weight'
  }
}
const entries = (key) => tracker.logs[key] || []
const totalFor = (key, field) => entries(key).filter((row) => row.date === today()).reduce((total, row) => total + Number(row[field] || 0), 0)

function pace(row) {
  const distance = fromKm(Number(row.distance))
  const seconds = Math.round(Number(row.minutes) * 60 / distance)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + ' / ' + distanceUnit.value
}

function dashboard() {
  const area = $('dashboard-summary')
  area.replaceChildren()
  const weekStart = demoDate((new Date().getDay() + 6) % 7)
  const trainingCount = entries('training-log').filter((row) => row.date >= weekStart && row.date <= today()).length
  const totals = [
    ['Training', tracker.plan ? tracker.plan.weeks + '-week plan' : 'Build a plan', '#training'],
    ['Exercises logged this week', String(trainingCount), '#training'],
    ['Meals today', format(totalFor('meals', 'calories')) + ' kcal logged', '#meals'],
    ['Cardio today', format(totalFor('cardio', 'minutes')) + ' min logged', '#cardio'],
    ['Personal records', String(new Set(entries('prs').map((row) => row.exercise)).size) + ' exercises', '#prs'],
    ['Water today', format(totalFor('water', 'ounces')) + ' / ' + tracker.waterGoal + ' fl oz', '#water'],
    ['Weight goal', state.goal ? format(fromKg(state.goal.current)) + ' → ' + format(fromKg(state.goal.target)) + ' ' + weightUnit.value : 'Set a weight goal', '#metrics-view'],
    ['Progress', entries('progress').length + ' check-ins', '#progress']
  ]
  const latest = sorted()
  for (const kind of ['weight', 'sleep', 'recovery']) {
    const item = latest.find((record) => record.kind === kind)
    if (item) totals.push([labels[kind] + (state.demo ? ' · Sample' : ''), display(item), '#metrics-view'])
  }
  for (const [label, value, hash] of totals) {
    const card = element('a', '', area)
    card.className = 'card dashboard-card'
    card.href = hash
    element('small', label, card)
    element('strong', value, card)
  }
}

function downscaleBlob(blob) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const url = URL.createObjectURL(blob)
    image.onload = () => {
      const scale = Math.min(1, 800 / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * scale) || 1
      canvas.height = Math.round(image.height * scale) || 1
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      canvas.toBlob((result) => result ? resolve(result) : reject(new Error('The photo could not be read.')), 'image/jpeg', 0.7)
    }
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('The photo could not be read.')) }
    image.src = url
  })
}
function downscalePhoto(file) {
  if (!/^(image\/jpeg|image\/png|image\/webp)$/.test(file.type) || file.size > 1024 * 1024) {
    return Promise.reject(new Error('Choose a JPEG, PNG, or WebP photo up to 1 MB.'))
  }
  return downscaleBlob(file)
}
const photoUrls = {}

function renderLog(key) {
  const config = definitions[key]
  const host = $(key)
  host.replaceChildren()
  if (config.subtitle) heading(host, config.title, config.subtitle)
  const editor = config.subtitle ? panel(host, 'Add entry') : host
  if (!config.subtitle) element('h2', config.title, editor)
  const form = element('form', '', editor)
  const inputs = element('div', '', form)
  inputs.className = 'entry-fields'
  for (const field of config.fields()) control(inputs, field)
  form.elements.date.value = today()
  element('button', 'Save entry', form)
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const button = event.submitter || form.querySelector('button')
    button.disabled = true
    const row = Object.fromEntries(new FormData(form))
    try {
      if (config.weightField && row[config.weightField]) row[config.weightField] = String(asKg(Number(row[config.weightField])))
      if (config.distanceField && row[config.distanceField]) row[config.distanceField] = String(asKm(Number(row[config.distanceField])))
      let photo = null
      if (row.photo?.size) photo = await downscalePhoto(row.photo)
      delete row.photo
      if (key === 'progress' && !row.weight && !row.notes.trim() && !photo) throw new Error('Add a weight, a note, or a photo.')
      if (key === 'training-log' && !row.sets && !row.reps && !row.minutes) throw new Error('Enter sets, repetitions, or minutes for this workout.')
      row.id = newId()
      let photoWarning = ''
      if (photo) {
        try {
          await idbPut('photos', { id: row.id, blob: photo })
          row.photo = true
        } catch {
          photoWarning = ' The photo could not be saved; the rest of this entry was saved.'
        }
      }
      tracker.logs[key] = [row, ...entries(key)]
      storeTracker('Entry saved.' + photoWarning)
      renderLog(key)
    } catch (error) {
      setStatus(error.message)
    } finally {
      button.disabled = false
    }
  })
  if (key === 'water') {
    const water = panel(host, 'Today’s intake')
    element('p', format(totalFor('water', 'ounces')) + ' of ' + tracker.waterGoal + ' fl oz', water)
    const meter = element('progress', '', water)
    meter.max = tracker.waterGoal
    meter.value = totalFor('water', 'ounces')
    meter.setAttribute('aria-label', 'Progress toward water goal')
    const quick = element('div', '', water)
    quick.className = 'quick-water'
    for (const ounces of [8, 12, 16, 24, 32]) {
      const button = element('button', '+' + ounces + ' fl oz', quick)
      button.className = 'secondary'
      button.onclick = () => {
        tracker.logs.water = [{ date: today(), ounces, id: newId() }, ...entries('water')]
        storeTracker('Water logged.')
        renderLog(key)
      }
    }
    const goalForm = element('form', '', water)
    control(goalForm, amount('goal', 'Daily goal (fl oz)', 1, true, 1)).value = tracker.waterGoal
    element('button', 'Save daily goal', goalForm)
    goalForm.onsubmit = (event) => {
      event.preventDefault()
      tracker.waterGoal = Number(goalForm.elements.goal.value)
      storeTracker('Water goal saved.')
      renderLog(key)
    }
  }
  if (key === 'cardio') {
    const runs = entries(key).filter((row) => row.activity === 'Run' && Number(row.distance) > 0)
    if (runs.length) {
      const fastest = runs.reduce((best, row) => Number(row.minutes) / Number(row.distance) < Number(best.minutes) / Number(best.distance) ? row : best)
      const summary = panel(host, 'Running summary')
      element('p', runs.length + ' timed runs · Fastest average pace ' + pace(fastest), summary)
    }
  }
  if (key === 'meals') {
    const summary = panel(host, 'Today’s totals')
    element('p', format(totalFor(key, 'calories')) + ' kcal · ' + format(totalFor(key, 'protein')) + ' g protein · ' +
      format(totalFor(key, 'carbs')) + ' g carbs · ' + format(totalFor(key, 'fat')) + ' g fat', summary)
  }
  const history = config.subtitle ? panel(host, 'History') : element('div', '', host)
  const records = [...entries(key)].sort((a, b) => b.date.localeCompare(a.date))
  if (!records.length) element('p', 'No entries yet.', history)
  const best = new Map()
  if (key === 'prs') {
    for (const record of records) {
      const previous = best.get(record.exercise)
      if (!previous || Number(record.weight) > Number(previous.weight)) best.set(record.exercise, record)
    }
  }
  for (const row of records) {
    const card = element('article', '', history)
    card.className = 'log-entry'
    const info = element('div', '', card)
    element('h3', config.label(row), info)
    element('small', [row.date, config.detail?.(row), best.get(row.exercise) === row ? 'Best lift' : ''].filter(Boolean).join(' · '), info)
    if (row.photo) {
      const photo = element('img', '', info)
      photo.alt = 'Progress check-in from ' + row.date
      photo.loading = 'lazy'
      if (typeof row.photo === 'string') {
        photo.src = row.photo
      } else {
        idbGet('photos', row.id).then((record) => {
          if (!record?.blob) return
          URL.revokeObjectURL(photoUrls[row.id])
          photoUrls[row.id] = URL.createObjectURL(record.blob)
          photo.src = photoUrls[row.id]
        })
      }
    }
    if (config.exercise) video(info, row.exercise)
    const remove = element('button', 'Delete', card)
    remove.className = 'secondary'
    remove.onclick = async () => {
      if (!confirm('Delete this entry?')) return
      tracker.logs[key] = entries(key).filter((entry) => entry.id !== row.id)
      if (row.photo) { try { await idbDelete('photos', row.id) } catch {} }
      storeTracker('Entry deleted.')
      renderLog(key)
    }
  }
}

const templates = {
  'Original Forge · 21 weeks': [
    [0, 'Lifting', 'Back Squat', 'Strength Session #1 · 4 × 5'], [0, 'Mobility', 'Hip flexor stretch', 'Mobility Session #1 · lower focus'],
    [1, 'Cardio intervals', 'Treadmill walking', 'Easy Zone 2 run · 20 min'], [1, 'Lifting', 'Dumbbell bench press', 'Accessory Session #1'], [1, 'Mobility', 'Thoracic rotation', 'Mobility Session #2 · upper and full body'],
    [2, 'Lifting', 'Deadlift', 'Strength Session #2 · 4 × 4'], [2, 'Mobility', 'Hip flexor stretch', 'Mobility Session #1'],
    [3, 'Cardio intervals', 'Rowing machine', 'Intervals or tempo run · see phase'], [3, 'Lifting', 'Step-up', 'Accessory Session #2'], [3, 'Mobility', 'Thoracic rotation', 'Mobility Session #2'],
    [4, 'Lifting', 'Romanian deadlift', 'Strength Session #3'], [4, 'Mobility', 'Hip flexor stretch', 'Mobility Session #1'],
    [5, 'Steady cardio', 'Treadmill walking', 'Progressive weekend run · see phase'], [5, 'Mobility', 'Thoracic rotation', 'Cross-training or active recovery'],
    [6, 'Mobility', 'Hip flexor stretch', 'Yoga and recovery']
  ],
  Balanced: [
    [0, 'Lifting', 'Goblet squat', '3 × 8'],
    [0, 'Lifting', 'Dumbbell bench press', '3 × 8'],
    [2, 'Cardio intervals', 'Stationary cycling', '6 × 1 min work / 2 min easy'],
    [4, 'Lifting', 'Romanian deadlift', '3 × 8'],
    [4, 'Lifting', 'One-arm dumbbell row', '3 × 10'],
    [5, 'Mobility', 'Hip flexor stretch', '5 min']
  ],
  'Strength focus': [
    [0, 'Lifting', 'Barbell back squat', '3 × 5'],
    [0, 'Lifting', 'Dumbbell bench press', '3 × 8'],
    [2, 'Lifting', 'Lat pulldown', '3 × 10'],
    [2, 'Lifting', 'Romanian deadlift', '3 × 8'],
    [4, 'Lifting', 'Dumbbell shoulder press', '3 × 8'],
    [4, 'Core', 'Front plank', '3 × 30 sec'],
    [5, 'Steady cardio', 'Treadmill walking', '20 min']
  ],
  'Cardio focus': [
    [0, 'Steady cardio', 'Treadmill walking', '25 min'],
    [2, 'Cardio intervals', 'Rowing machine', '5 × 1 min work / 2 min easy'],
    [4, 'Lifting', 'Step-up', '3 × 8'],
    [4, 'Core', 'Dead bug', '3 × 8'],
    [5, 'Steady cardio', 'Stationary cycling', '25 min'],
    [6, 'Mobility', 'Thoracic rotation', '5 min']
  ]
}
const weekdays = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7']
const modes = ['Lifting', 'Cardio intervals', 'Steady cardio', 'Mobility', 'Core']
const sessionFields = [
  ['day', 'Day of week', weekdays], ['mode', 'Session type', modes], ['exercise', 'Exercise', movements],
  textField('dose', 'Sets/reps, time, or interval details', true)
]

let selectedWeek = 1
function renderPlanner() {
  const host = $('planner')
  host.replaceChildren()
  element('h2', 'Workout planner', host)
  element('p', 'Choose a template and start date. Customize the repeating schedule or edit one week independently.', host)
  const form = element('form', '', host)
  const fields = element('div', '', form)
  fields.className = 'entry-fields'
  control(fields, ['weeks', 'Plan length (weeks)', ['2', '4', '6', '8', '10', '12', '16', '21']]).value = tracker.plan?.weeks || '8'
  control(fields, ['template', 'Starting template', [...Object.keys(templates), 'Custom']]).value = tracker.plan?.template || 'Balanced'
  control(fields, ['start', 'Start date', 'date', { required: true }]).value = tracker.plan?.start || today()
  element('button', tracker.plan ? 'Update plan' : 'Create plan', form)
  form.onsubmit = (event) => {
    event.preventDefault()
    const { weeks, template, start } = Object.fromEntries(new FormData(form))
    const reset = tracker.plan && tracker.plan.template !== template
    if (reset && !confirm('Replace your customized sessions with this template?')) return
    const sessions = tracker.plan && !reset ? tracker.plan.sessions : (templates[template] || []).map(([day, mode, exercise, dose]) => ({
      day: weekdays[day], mode, exercise, dose
    }))
    const phase = (number) => number <= 4 ? 'Strength' : number <= 8 ? 'Hypertrophy' : number <= 11 ? 'Strength Endurance' : 'Rebuild'
    const phases = template === 'Original Forge · 21 weeks'
      ? Object.fromEntries(Array.from({ length: Number(weeks) }, (_, index) => [index + 1, phase(index + 1)]))
      : reset ? {} : tracker.plan?.phases || {}
    const overrides = reset ? {} : Object.fromEntries(
      Object.entries(tracker.plan?.overrides || {}).filter(([week]) => Number(week) <= Number(weeks))
    )
    tracker.plan = { weeks, template, start, sessions, phases, overrides }
    if (reset) selectedWeek = 1
    storeTracker('Workout plan saved.')
    renderPlanner()
  }
  const plan = tracker.plan
  if (!plan) return
  const schedule = panel(host, 'Weekly schedule')
  schedule.classList.add('inset')
  const weekLabel = element('label', 'View week', schedule)
  const week = element('select', '', weekLabel)
  const dates = element('p', '', schedule)
  for (let i = 1; i <= Number(plan.weeks); i++) element('option', 'Week ' + i, week).value = i
  selectedWeek = Math.min(selectedWeek, Number(plan.weeks))
  week.value = selectedWeek
  const customized = Object.hasOwn(plan.overrides || {}, selectedWeek)
  const sessionsForWeek = customized ? plan.overrides[selectedWeek] : plan.sessions
  const customize = element('button', customized ? 'Use repeating schedule for this week' : 'Customize this week only', schedule)
  customize.type = 'button'
  customize.className = 'secondary'
  customize.onclick = () => {
    plan.overrides ||= {}
    if (customized) {
      if (!confirm('Replace this week’s sessions with the repeating schedule?')) return
      delete plan.overrides[selectedWeek]
    } else {
      plan.overrides[selectedWeek] = plan.sessions.map((session) => ({ ...session }))
    }
    storeTracker('Weekly schedule saved.')
    renderPlanner()
  }
  element('p', customized ? 'Changes apply to this week.' : 'Changes apply to all weeks using the repeating schedule.', schedule)
  const showDates = () => {
    const start = new Date(plan.start + 'T12:00:00')
    start.setDate(start.getDate() + (Number(week.value) - 1) * 7)
    const end = new Date(start)
    end.setDate(end.getDate() + 6)
    const options = { month: 'short', day: 'numeric', year: 'numeric' }
    dates.textContent = (plan.phases?.[Number(week.value)] ? plan.phases[Number(week.value)] + ' · ' : '') + start.toLocaleDateString(undefined, options) + ' – ' + end.toLocaleDateString(undefined, options)
    for (const day of schedule.querySelectorAll('[data-day]')) {
      const date = new Date(start)
      date.setDate(date.getDate() + Number(day.dataset.day))
      day.textContent = date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
    }
  }
  week.onchange = () => {
    selectedWeek = Number(week.value)
    renderPlanner()
    $('planner').querySelector('.inset select').focus({ preventScroll: true })
  }
  const grid = element('div', '', schedule)
  grid.className = 'schedule-grid'
  weekdays.forEach((day, index) => {
    const card = element('article', '', grid)
    card.className = 'card'
    element('h3', '', card).dataset.day = index
    const sessions = sessionsForWeek.map((session, index) => ({ ...session, index })).filter((session) => session.day === day)
    if (!sessions.length) element('p', 'Rest', card)
    for (const session of sessions) {
      const details = element('details', '', card)
      element('summary', session.exercise, details)
      element('p', session.mode + ' · ' + session.dose, details)
      video(details, session.exercise)
      const log = element('button', 'Log exercise', details)
      log.type = 'button'
      log.className = 'secondary'
      log.onclick = () => {
        const workout = $('training-log').querySelector('form')
        workout.elements.exercise.value = session.exercise
        workout.elements.date.value = today()
        const sets = /^(\d+) × (\d+)$/.exec(session.dose)
        workout.elements.sets.value = sets?.[1] || ''
        workout.elements.reps.value = sets?.[2] || ''
        $('training-log').scrollIntoView()
        workout.elements.exercise.focus({ preventScroll: true })
      }
      sessionEditor(details, sessionsForWeek, session)
    }
  })
  showDates()
  const newSession = panel(host, 'Add a session')
  newSession.classList.add('inset')
  sessionEditor(newSession, sessionsForWeek)
}

function sessionEditor(host, sessions, session) {
  const form = element('form', '', host)
  const fields = element('div', '', form)
  fields.className = session ? '' : 'entry-fields'
  for (const field of sessionFields) control(fields, field, session?.[field[0]])
  element('button', session ? 'Save changes' : 'Add session', form)
  if (session) {
    const remove = element('button', 'Remove', form)
    remove.type = 'button'
    remove.className = 'secondary'
    remove.onclick = () => {
      sessions.splice(session.index, 1)
      storeTracker('Session removed from the weekly schedule.')
      renderPlanner()
    }
  }
  form.onsubmit = (event) => {
    event.preventDefault()
    const entry = Object.fromEntries(new FormData(form))
    if (session) sessions[session.index] = entry
    else sessions.push(entry)
    storeTracker('Weekly schedule saved.')
    renderPlanner()
  }
}

document.addEventListener('forge:metrics', dashboard)
document.addEventListener('forge:units', () => {
  for (const key of ['training-log', 'cardio', 'prs', 'progress']) renderLog(key)
  dashboard()
})
document.addEventListener('forge:clear', () => {
  tracker = initialTracker()
  selectedWeek = 1
  try { localStorage.removeItem(trackerKey) } catch {}
  idbClear('photos').catch(() => {})
  for (const key of Object.keys(definitions)) renderLog(key)
  renderPlanner()
})
async function migratePhotos() {
  let changed = false
  for (const row of entries('progress')) {
    if (typeof row.photo !== 'string') continue
    try {
      const blob = await fetch(row.photo).then((response) => response.blob())
      const small = await downscaleBlob(blob)
      await idbPut('photos', { id: row.id, blob: small })
      row.photo = true
    } catch {
      row.photo = false
    }
    changed = true
  }
  if (changed) {
    try { localStorage.setItem(trackerKey, JSON.stringify(tracker)) } catch {}
    renderLog('progress')
  }
}
for (const key of Object.keys(definitions)) renderLog(key)
renderPlanner()
dashboard()
route()
migratePhotos()
