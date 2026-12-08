# Forge — UI/UX Redesign Brief

## ⚠️ v3 OVERRIDES — read first (these win over anything below)

**Visual source of truth: `design/reference/today.html`** (open it in a browser; toggle theme with the sun button, resize to 390px for mobile). Screenshots: `design/reference/today-*.png`. Match its look: spacing, radii, type weights, colors, component shapes. Build every other screen in the same language.

### Theme (replaces section 6 colors)
- **Soft lime accent, not neon:** `--accent #B6E06A` (both themes). Light theme uses **ink-black primary buttons** (`#14160F`, white text) with lime only for data/highlights; dark theme uses **lime primary buttons** with dark ink text (`#141A0B`).
- Light: `--bg #F3F4F1`, `--surface #FFFFFF`, `--surface-2 #F5F6F3`, `--track #E6E8E1`, `--text #14160F`, `--text-2 #5C6157`, `--text-3 #9A9F94`, soft shadow `0 1px 2px rgba(20,24,16,.04), 0 8px 24px rgba(20,24,16,.05)`.
- Dark: `--bg #0D0F0C`, `--surface #161914`, `--surface-2 #1D211A`, `--track #2A2F26`, `--text #F1F3EC`, `--text-2 #A7AD9E`, `--text-3 #6E7468`, no shadows (hairline highlight only).
- Data colors (muted): good `#7DBE4E`/`#9ACD5E`, warn `#E3B341`, bad `#E2725B`, sleep `#8E8BE8`/`#A3A0F2`, water `#6FB7E0`, calories `#E8A25B`. Copy the exact CSS variables from the reference file.
- Font: **Manrope** (300 for big numbers, 500–700 UI) via `next/font/google`. Big numbers are **light weight (300)** and large (38–64px) with small muted units — this is a key part of the look.
- Radius: cards 28px, inner panels 18–22px, pills fully round. Card padding 24 (mobile 20). Grid gap 20 (mobile 14).

### No boxes-of-text
Every card must contain a **visual representation**, never just a label and a number. Use these components (all shown in the reference; port them to React):
| Component | Use for |
| --- | --- |
| `SegmentGauge` — semicircle of rounded bars, lit portion in accent, staggered fade-in | Readiness/recovery hero; also Fuel calorie hero |
| `SegmentBar` — row of rounded vertical segments | Calories, protein, goal progress |
| `MiniBars` — 7 rounded bars, today emphasized | Sleep, steps, sessions per day |
| `DotMeter` — row of circles (e.g. 8 glasses) | Water, sessions/week |
| `WaveSpark` — smooth area line with soft gradient fill | Weight, HRV, resting HR trends |
| `CompareBars` — this week vs last week rounded columns + legend | Weekly snapshot, Progress |
| `AIOrb` — soft lime glossy sphere (CSS radial gradients), gentle float | Ask Forge everywhere (nav center button, cards, chat header, inline insights). It is an abstract orb, **not a character** |
| `InsightRow` — small orb + one bold lead + sentence on `--surface-2` | AI insight under the gauge, tips in other screens |
| `SubScore` — dot + label + value with small unit, outlined | Sleep / HRV / Load under the gauge |
| `HeroPanel` — inner panel with subtle lime radial glow + tag pill + big title + meta icons | Today's session, workout detail, plan cards |
| `Segmented` — pill segmented control, active = primary color | Ranges, tabs |

### Layout rules
- Desktop: sidebar 248px (logo, Today, Train, Fuel, Progress, You, and an Ask Forge card at the bottom). Content: 12-col grid, max 1360px. **Vary card sizes** (5/4/3 then 3/3/3/3 then 7/5) so the page has rhythm — never a uniform grid of equal boxes.
- Mobile: single column; tiles 2-up; floating rounded tab bar (Today, Train, AI orb center, Fuel, You); Progress lives inside You on mobile.
- Tablet (761–1180px): hero 7 + session 5, Ask Forge becomes a full-width horizontal card, tiles 2-up.
- Header: avatar + date + greeting, day switcher pill, search, primary "Log" button.

### Today = exactly the reference
Readiness (gauge + AI insight + 3 sub-scores) · Today's session (hero panel + exercise list + Start) · Ask Forge card (orb + 3 prompts + composer) · 4 tiles (Sleep MiniBars, Calories SegmentBar, Water DotMeter, Weight WaveSpark) · This week (stats + CompareBars + Segmented) · Highlights (2 insight rows with mini visuals).

### Apply the same language to the other screens
- **Train:** HeroPanel for the selected day's session; week strip as pill days; exercise rows like the reference list; History with CompareBars and a Strava-style training log; muscle recovery body map in a card with a SegmentGauge-style legend.
- **Fuel:** SegmentGauge for calories remaining; SegmentBars for protein/carbs/fat; "Snap a meal" primary button; meal rows with thumbnails; Water DotMeter card.
- **Progress / You:** WaveSpark cards for weight/HRV/sleep, CompareBars 12-week chart with Segmented metric switcher, consistency heatmap in accent shades.
- **Ask Forge:** large AIOrb centered, greeting, 2×2 prompt chips, composer pill at bottom (like reference image 1, third phone).
- **Login:** split layout; left shows a live mini version of the Readiness card + tiles floating on a soft lime glow; right is the sign-in card.
- **Onboarding:** one question per screen, big option cards with icon circles, segmented progress, primary pill button.

### Motion (keep it soft)
Gauge segments fade in staggered (28ms each); numbers count up (NumberFlow); bars grow from baseline; orb floats slowly (6s); cards fade-rise on load (stagger 40ms); hover lift 2px on desktop; sheets spring up. Respect `prefers-reduced-motion`.

### Mascot
**None.** Ignore any mascot references. The AIOrb is the only AI visual.

---


Read this whole file before writing code. It is the single source of truth for the redesign. Also read `PLAN.md` (product + data) and `CLAUDE.md` (repo rules). **No mascot in this pass** — do not add characters or illustrations of people/creatures.

---

## 0. Ground rules

- Branch `feat/ui-redesign` from `feat/forge-v2`. One commit per step (section 12). Push to `origin` (simha-pruthu fork) only. Never push to or open PRs against `upstream`.
- **Redesign, not rewrite.** Keep the data layer (`lib/store`, `useForge()`, `lib/data/*`), Supabase auth, `app/api/ai/*`, parsers and tests. Change presentation, layout, navigation, interaction and motion.
- Every existing feature stays reachable (Feature Map, section 5). Less prominent ≠ removed.
- Use installed libraries: shadcn/ui, `motion`, `@number-flow/react`, `sonner`, `lucide-react`, `recharts`, `react-body-highlighter`, `react-activity-calendar`, `cmdk`, `next-themes`, `canvas-confetti`. Allowed small additions: `vaul` (if shadcn drawer doesn't already use it), `driver.js` (first-run tour).
- No third-party brand logos (Strava, WHOOP, Apple, Garmin, Oura). Lucide icon + app name text.
- `npm run lint`, `npm run test`, `npm run build` green after every step. Update Playwright selectors with `data-testid`.

---

## 1. The app (context)

Forge is a fitness command center for students and busy people. Sign in (Google for Columbia accounts, GitHub, or guest), answer a few onboarding questions, connect health apps (demo connections for Strava/WHOOP/Garmin/Oura; real file import for Apple Health/WHOOP/Strava exports), and an AI builds a training plan. Daily: see recovery and what to train, log workouts/meals/water fast, ask **Ask Forge** (AI coach) about your own data, check the **Muscle Recovery Map**. It's demoed in a Columbia "Generative AI for Business" class on 12/9 — it must feel as polished as WHOOP, Strava and Apple Health on phone and laptop.

**Problem now:** too many tabs, buttons and equal-weight cards. Nothing tells the eye where to go.
**Goal:** a glanceable home like WHOOP, honest trends like Apple Health, motivating weekly progress like Strava. One obvious action per screen; detail one tap away.

---

## 2. Patterns to borrow (and how Forge adapts them)

| From | Pattern | Forge version |
| --- | --- | --- |
| WHOOP | **Three score dials** at the top of Home, each tappable into a deep-dive page explaining what drove the score | Today: **Recovery · Sleep · Training load** dials → `/metric/[kind]` deep dives |
| WHOOP | **Day navigator** (swipe/arrow between days) | Today header: ‹ Yesterday · **Today** · › (disabled for future) |
| WHOOP | **Global "+" action button** on every screen | Quick Log sheet (workout, meal, water, cardio, check-in) |
| WHOOP | Coach in the bottom nav; Weekly Plan on Home | **Ask Forge** in center nav; "This week" plan strip on Today |
| WHOOP | Recovery color language (green/yellow/red) | Same semantic colors for recovery everywhere |
| Apple Health | **Pinned** metric tiles for today | Today: 4 pinned tiles (Steps/Activity, Calories, Protein, Water) — user can edit which |
| Apple Health | **Highlights**: plain-English sentence + small chart ("You slept 24 min more on average this week") | Today "Highlights" (2 cards) + full list on You |
| Apple Health | Trend arrows ↑ ↓ and clean metric detail pages (D/W/M/6M range tabs, big average, bar/line chart) | All metric detail pages |
| Apple Fitness | **Rings** for daily goals | Daily goal rings inside the Training load dial detail + Fuel summary |
| Strava | **Weekly Snapshot** on Home (this week vs last: sessions, time, volume) | Today "This week" card with comparison bars |
| Strava | **Training Log**: weekly rows, one circle per activity, size = load, color = type | Train → History "Log" view |
| Strava | **Progress chart** (12 weeks, switch metric) | You → Progress |
| Strava | Activity detail with stat grid | Workout detail sheet: duration, sets, volume, PRs, muscles hit |

---

## 3. Design principles

1. **Glance → tap → detail.** Home is numbers and one sentence each; detail lives one tap deeper.
2. **One primary action per screen** (ember button). Everything else secondary or in a sheet.
3. **Color means something.** Brand ember for actions; semantic colors for data. No decorative color.
4. **Words explain numbers.** Every chart has a one-line takeaway above it.
5. **Log in two taps** from anywhere via "+".
6. **Motion shows cause and effect** (dial fills, numbers roll, cards expand into detail). Never decoration for its own sake.
7. **Progressive disclosure** for settings, edits, imports, history.

---

## 4. Information architecture

### Navigation (4 destinations + Ask Forge)
| Slot | Name | Route | Lucide icon |
| --- | --- | --- | --- |
| 1 | **Today** | `/` | `LayoutGrid` |
| 2 | **Train** | `/train` | `Dumbbell` |
| 3 (center) | **Ask Forge** | opens sheet/panel | `Sparkles` in an ember-gradient circle |
| 4 | **Fuel** | `/fuel` | `Apple` → use `Salad` |
| 5 | **You** | `/you` (`/profile`, `/progress` redirect here) | avatar |

- **Mobile (<768px):** bottom tab bar 64px + safe-area, translucent blurred surface, center Ask Forge button raised 10px with soft ember glow; active tab = ember icon + label, others muted.
- **Desktop (≥1024px):** left sidebar 232px (logo, nav items with labels, "Ask Forge" button, ⌘K hint, avatar menu at bottom). Content area max 1200px, **12-column grid**, 24px gutters. Tablet: icon-only rail 72px.
- **Top bar (all pages):** title left; right: "+" (Quick Log, outline circle) and on desktop a search/⌘K field.
- **Metric deep dives:** `/metric/recovery`, `/metric/sleep`, `/metric/load`, `/metric/weight`, `/metric/steps`, `/metric/calories` — one shared template.
- **Settings:** `/you/settings` (gear in You header).
- ⌘K palette stays (navigate, quick log, ask Forge, jump to metric).

---

## 5. Feature Map (old → new; nothing lost)

| Feature | New home | Prominence |
| --- | --- | --- |
| Recovery / Sleep / Training load scores | Today → 3 dials → deep dives | **Primary** |
| Daily Outlook (AI) | Today → one-line AI insight under the dials ("Forge says…") | **Primary** |
| Today's session from plan | Today → "Today's session" card | **Primary** |
| Quick log (workout, meal, water, cardio, check-in) | "+" everywhere → Quick Log sheet | **Primary** |
| Ask Forge | Center nav; ⌘K; "Ask about this" on every metric detail | **Primary** |
| Weekly plan | Today "This week" strip + Train → Plan | **Primary** |
| Workout logger | Train → Log; Quick Log | **Primary** |
| Muscle Recovery Map + "What should I train?" | Train → top card; You → Body | **Primary** |
| Snap a Meal (AI) | Fuel → primary button | **Primary** |
| Pinned tiles (steps, calories, protein, water) | Today | Secondary |
| Highlights (trend sentences) | Today (2) + You (all) | Secondary |
| Water tracker | Today pinned tile (tap +) + Fuel | Secondary |
| Meals + macros | Fuel | Secondary |
| Plan editing, overrides, templates, week selector | Train → Plan → session sheet; ⋯ menu | Secondary |
| Rebuild plan with AI | Train ⋯ + empty state | Secondary |
| Cardio logging | Quick Log; Train → Log (Cardio toggle) | Secondary |
| PRs | Train → History (PR filter); PR toast + confetti | Secondary |
| Exercise library + form videos | Train → Log → exercise search sheet | Secondary |
| Trend charts | `/metric/*` pages; You → Progress | Secondary |
| Consistency heatmap | You → Progress | Secondary |
| Check-ins + photos | You → Check-ins; Quick Log | Secondary |
| Units, goals, water goal, connected apps, imports, demo data, restart onboarding, theme, export, delete, sign out | You → Settings | Tertiary |
| Guest import banner | Dismissible card at top of Today | Contextual |

---

## 6. Design tokens ("Forged")

CSS variables in `app/globals.css` (Tailwind v4 `@theme`), mapped to shadcn variables. Dark default; light = "Paper".

### Base (dark)
| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#09090B` | page |
| `--surface` | `#121215` | cards |
| `--surface-2` | `#1A1A1F` | raised, inputs, sheets |
| `--border` | `#24242A` | hairlines |
| `--text` | `#F5F5F7` | primary |
| `--text-muted` | `#A1A1AA` | secondary |
| `--text-subtle` | `#6B6B74` | captions, axes |
| `--ember` | `#FF6B2C` | brand: primary buttons, active nav, focus, selection |
| `--ember-soft` | `rgba(255,107,44,.12)` | selected chips/rows |
| `--ember-gradient` | `linear-gradient(135deg,#FFB547,#FF6B2C 55%,#F0532B)` | Ask Forge button, login accent only |

### Data colors (semantic, consistent everywhere — like WHOOP/Apple)
| Data | Color | Notes |
| --- | --- | --- |
| Recovery high (67–100) | `#22C55E` | |
| Recovery medium (34–66) | `#EAB308` | |
| Recovery low (0–33) | `#EF4444` | |
| Sleep | `#8B5CF6` (violet) | |
| Training load / strain | `#3B82F6` (blue) | 0–21 scale like WHOOP, or 0–100 if that's what we compute |
| Calories / fuel | `#F97316` (orange) | |
| Protein | `#14B8A6` (teal) | carbs `#FACC15`, fat `#F472B6` |
| Water | `#38BDF8` (sky) | |
| Weight / body | `#A3A3A3` (neutral) | |

Gradients only inside dials/rings (lighter tint → full color), never on text.

### Light ("Paper")
`--bg #F7F6F3`, `--surface #FFFFFF`, `--surface-2 #F1EFEA`, `--border #E6E2DA`, `--text #18181B`, `--text-muted #52525B`, `--ember #E8551C`; data colors one step darker for contrast.

### Type
- Geist Sans (UI), Geist Mono tabular-nums (all numbers).
- Scale: Hero number 56/56 semibold (dial centers on desktop; 40 mobile) · Display 32/38 · H1 24/30 · H2 18/26 semibold · Body 15/22 · Small 13/18 · Caption 11/14 uppercase +0.06em.
- Units smaller and muted next to numbers: `7.4` **h** → number 32px, unit 14px muted.

### Shape, space, depth
- Radius: cards 20, sheets 24 (top), buttons 12, chips full, inputs 12.
- Spacing 4/8/12/16/20/24/32/48. Card padding 20 (16 mobile). Section gap 28.
- Depth by borders + faint top highlight (`inset 0 1px 0 rgba(255,255,255,.04)`); no heavy shadows. Sheets/modals: `0 24px 80px rgba(0,0,0,.55)`.
- Subtle radial glow behind the dials row tinted by recovery color (8% opacity).

### Icons
Lucide, 1.75 stroke, 20px (nav 24). Each metric has an icon in a 32px tinted circle (data color at 14% bg, full color icon).

---

## 7. Motion system (use `motion/react`; this is what makes it feel alive)

| Moment | Spec |
| --- | --- |
| Page enter | fade + 8px rise, 200ms `[0.22,1,0.36,1]`; children stagger 40ms (max 6) |
| Dials on load | arc draws from 0 to value, 900ms spring; center number counts up with NumberFlow in sync |
| Dial → deep dive | **shared-element transition** (`layoutId`) — the tapped dial grows into the detail page hero |
| Day navigator | swipe left/right (or arrows) slides content horizontally 24px with fade; dials re-animate to new values |
| Charts | bars grow from baseline (stagger 20ms), lines draw with `pathLength` 600ms; tooltip follows pointer with spring |
| Range tabs (D/W/M/6M) | sliding pill indicator (`layoutId`), chart cross-fades |
| Cards | hover lift 2px + border brighten (desktop); press scale 0.98 |
| Sheets/modals | spring up (stiffness 380, damping 36), backdrop blur 8px fade 150ms; drag to dismiss on mobile |
| Quick Log | "+" rotates 45° into "×" as sheet opens; tiles pop in staggered |
| Logging success | number on the affected tile/ring rolls to new value; ring fills; toast slides from top |
| PR | confetti burst + trophy icon bounce in toast |
| Skeletons | shimmer 1.2s; replaced with crossfade |
| AI streaming | text streams in; a thin animated ember gradient line runs along the top of the Ask Forge panel while thinking |
| Reduced motion | no stagger, no slide, no confetti; opacity fades only, numbers update without rolling |

---

## 8. Core components (build these; everything is composed from them)

| Component | Description |
| --- | --- |
| `ScoreDial` | Circular arc (270°), track in `--surface-2`, arc in data color gradient, big center number + unit + caption, small trend arrow vs 7-day avg. Sizes: lg (Today desktop 180px), md (mobile 104px), sm (60px). Tappable → deep dive. |
| `MetricTile` (Apple "pinned") | Icon chip + label + time ("Today, 2:14 PM"), big number + unit, tiny sparkline or progress bar to goal. Tap → `/metric/[kind]`; tap "+" corner (when loggable) → quick add. |
| `HighlightCard` (Apple "highlights") | One sentence with the key number bolded in data color, then a compact comparison chart (this week vs last week bars, or 2 averages). "Ask Forge why →" link. |
| `WeekSnapshot` (Strava) | This week vs last: sessions, active time, volume (or distance); horizontal comparison bars; day dots M–S (filled = trained). |
| `SessionCard` | Today's planned session: name, duration, exercise list (max 5, "+N more"), muscle chips, Start button. |
| `MetricDetail` template | Hero (`layoutId` from dial/tile), range tabs D/W/M/6M, takeaway sentence, chart (bars for totals, line for levels, range bands for min–max), stats row (avg, min, max, vs previous), "What drives this" list (contributors), "Ask Forge about this" button, data sources footnote. |
| `TrainingLog` (Strava) | Weekly rows; each day cell shows circles sized by load and colored by type (strength blue, cardio orange, mobility violet). Tap circle → workout detail sheet. |
| `RecoveryBody` | Front/back body map (react-body-highlighter) colored by recovery; legend; tap muscle → sheet. |
| `QuickLogSheet` | 5 big tiles + inline water buttons; each opens a focused one-screen form. |
| `StatGrid` | 2×2 / 3×2 grid of label + number for detail sheets. |
| `EmptyState` | Lucide icon in a 56px tinted circle + title + one line + one button. **No illustrations.** |
| `AIUnavailable` | `Sparkles` icon muted + "AI isn't connected yet" + the non-AI fallback. |
| `SectionHeader` | Caption label + optional "See all →". |

Restyle shadcn primitives via tokens; don't fork them. Remove decorative Magic UI effects (bento-grid, border-beam, shimmer) except: shimmer allowed on the "Build my plan" button only.

---

## 9. Screen specs

### 9.1 Login (`/login`)
- Desktop split: left 55% = brand panel (dark, large "Forge" wordmark, headline, and a **live-looking preview**: the three ScoreDials animating on a loop with sample values + one HighlightCard, slightly tilted, soft ember radial glow). Right = auth card. Mobile: preview dials (small) on top, auth below.
- Headline **"Know when to push. Know when to recover."** Sub: "Your training, sleep and nutrition in one place, with an AI coach that reads your data."
- Buttons 48px full width: **Continue with Google** (sublabel "Columbia accounts"), **Continue with GitHub**; text link "Try without an account".
- Footer: "Your data is private to your account."
- Dev email login: collapsed `<details>` "Developer sign-in", only when `NODE_ENV === "development"`.

### 9.2 Onboarding (`/onboarding`)
Full screen, no nav. Top: back, segmented progress bar (6 segments), Skip where allowed. One question per screen, large option cards (icon in tinted circle + label + one-line description), selected = ember border + ember-soft. Sticky bottom "Continue".
Steps: **Welcome** (avatar + "Hi Pruthu, let's set up Forge" + 3 bullet promises with icons) → **Goal** → **Rhythm** (experience segmented control; days/week slider with huge number; session length chips) → **Gear** (equipment chips; optional injuries) → **Connect** (2-col grid of app cards: icon, name, what we read, "Connect"; consent sheet → progress ring "Importing 60 days…" → check; subtle "Demo" tag; "Upload a file instead"; Skip) → **Your plan** (shimmer "Build my plan" → week skeleton fills day by day with stagger → summary: weeks, sessions/week, focus chips; "Looks good" / "Adjust") → **Ready** (confetti, three dials animate in with first values, "Go to Today").
AI unavailable on Your plan: `AIUnavailable` + "Use a starter template" (Balanced / Strength / Cardio cards).

### 9.3 Today (`/`) — WHOOP-style overview
Desktop: 12-col grid. Mobile: single column. Order:
1. **Header:** greeting + date; day navigator ‹ Today ›; "+" button.
2. **Dials row:** Recovery · Sleep · Training load (equal width; desktop lg, mobile md in a row). Radial glow tinted by recovery. Each tappable → deep dive with shared-element transition.
3. **Forge says (AI insight):** one line under the dials, e.g. "72% recovered and 7.4 h sleep — a good day for your lower-body session." + "Ask why →". AI unavailable → hide the line (never an error).
4. **Today's session** (desktop col-span 7) + **This week** snapshot (col-span 5).
5. **Pinned** (4 MetricTiles in a row/2×2): Steps or Active minutes, Calories, Protein, Water. "Edit" (top-right) to choose which.
6. **Highlights** (2 HighlightCards) + "See all highlights →" (You).
No other blocks. Guest import banner above dials when relevant. Empty data → dials show "—" with a "Connect an app" CTA card replacing the AI line.

### 9.4 Metric deep dive (`/metric/[kind]`)
Back arrow + metric name. Hero: big number + unit + status word ("High", "Good", "Low") in data color + trend vs 30-day avg. Range tabs D/W/M/6M (sliding pill). Takeaway sentence. Chart (Recovery: daily bars colored by band; Sleep: stacked stages if available else bars + 8h goal line; Load: bars with weekly target band; Weight: line with 7-day average). StatGrid. "What drives this" (e.g., Recovery: sleep duration, HRV, resting HR, yesterday's load — each with mini trend). "Ask Forge about my <metric>" button. Footnote: data source(s) + last synced.

### 9.5 Quick Log sheet ("+")
Title "Log". 5 tiles (Workout, Meal, Water, Cardio, Check-in) with icon chips in data colors. Water tile inline +250 / +500 ml (respect units). Each tile → one-screen form with smart defaults (today, last exercise/weight). Save → sheet closes, affected number rolls, toast "Logged" with Undo.

### 9.6 Train (`/train`)
- Top card: **Recovery body** (compact front view + "Freshest: legs, back · Fatigued: chest") + **"What should I train?"** (AI; fallback = rule-based suggestion from recovery map).
- Segmented control: **Plan · Log · History**.
- **Plan:** week strip (M–S, dots/checks, today highlighted, swipe weeks); selected day's SessionCard(s); tap session → sheet (exercises, edit, start, log). ⋯: Edit plan, Change template, Customize this week, Rebuild with AI.
- **Log:** Strength | Cardio toggle. Strength: exercise search sheet (library with muscle chips + "Watch form") → set rows (weight / reps / ✓), add set, rest timer pill (60/90/120s) after each ✓. Finish → summary sheet (StatGrid: duration, sets, volume, PRs, muscles hit).
- **History:** toggle **List | Log** — List = grouped by day with filters (All, Strength, Cardio, PRs); Log = Strava-style `TrainingLog` circles view (last 12 weeks).
- Empty plan: `EmptyState` (CalendarPlus icon) "No plan yet" → "Build with AI" + "Use a template".

### 9.7 Fuel (`/fuel`)
- Summary: calories ring (Apple-style) with remaining kcal in center + three macro bars (protein teal, carbs yellow, fat pink) with g / goal.
- Primary **"Snap a meal"** (Camera icon) → photo → analyzing state (image with scanning shimmer) → editable result sheet: items, kcal, macros, confidence; label "AI estimate — please check" → Save. Secondary "Add manually".
- Meals timeline by Breakfast/Lunch/Dinner/Snack with thumbnails, kcal right-aligned.
- Water card: vertical fill animation, +250/+500 ml.
- AI unavailable → Snap button shows disabled state with tooltip "AI isn't connected yet"; manual add remains primary.

### 9.8 You (`/you`)
Header: avatar, name, goal chip, gear → Settings. Segmented control: **Progress · Body · Check-ins**.
- **Progress:** Strava-style 12-week chart with metric switcher (Workouts, Active time, Volume, Weight, Sleep); consistency heatmap (16 weeks) with caption; Highlights list (all).
- **Body:** RecoveryBody (front/back), tap muscle → sheet (recovery %, last trained, sets this week); weight trend card → `/metric/weight`.
- **Check-ins:** photo grid (3 cols) + weight list; "Add check-in".

### 9.9 Settings (`/you/settings`)
Grouped inset list with chevrons: Profile & goals · Units · Pinned metrics · Connected apps (status, Connect/Disconnect, Upload file) · Data (Load demo data, Import guest data, Export JSON, Delete my data [red, confirm sheet]) · Appearance (Dark / Light / System) · Onboarding (Restart) · Account (Sign out).

### 9.10 Ask Forge (mobile bottom sheet 90% height; desktop right panel 440px, pushes content)
Header: `Sparkles` icon in ember-gradient circle + "Ask Forge" + ⋯ (Clear chat). Thinking: animated ember gradient line at top edge. Empty: 4 prompt chips in a 2×2 grid ("Why is my recovery down?", "Plan tomorrow", "Am I eating enough protein?", "What should I train today?"). Messages: user bubbles right (surface-2), AI plain text left with markdown; "Used: sleep 7d · recovery 7d" chips; small "Not medical advice." Composer: rounded input, ember send button, Stop while streaming. When opened from a metric page, prefill context chip "About: Sleep". Guest → sign-in prompt. AI unavailable → `AIUnavailable`.

### 9.11 First-run tour (Driver.js, 4 steps, once, skippable)
Dials → "+" → Ask Forge → Train recovery body. Popovers styled with tokens.

---

## 10. States (every data view)
| State | Treatment |
| --- | --- |
| Loading | Skeletons shaped like the final layout (dial circles, tile blocks, chart area) |
| Empty | `EmptyState` (icon + title + line + one CTA) |
| Error | `AlertTriangle` icon chip + plain message + Retry |
| AI unavailable | `AIUnavailable` + non-AI fallback (templates, manual entry, rule-based suggestion, raw numbers). Never a raw error, never a crash |

---

## 11. Accessibility & quality
- WCAG AA contrast; data colors never the only signal (add labels "High/Good/Low", arrows).
- Focus ring 2px `--ember` + 2px offset; full keyboard nav; sheets trap focus, Esc closes.
- Touch targets ≥ 44px; safe-area insets respected.
- Charts have accessible summaries (`aria-label` with the takeaway sentence).
- Lighthouse (prod build `npm run build && npm run start`) on Login and Today: Accessibility ≥ 95, Performance ≥ 85.
- Layout works at 360, 390, 768, 1024, 1440; no horizontal scroll.

---

## 12. Execution order (one commit each; lint/test/build green after each)
1. Tokens, fonts, light/dark themes in `globals.css`; restyle shadcn primitives; remove decorative effects.
2. Core components (section 8) with a hidden `/dev/components` gallery page (dev only) showing each in all states.
3. Navigation: bottom bar, sidebar/rail, top bar, "+" Quick Log, `/you` + redirects, `/you/settings`, `/metric/[kind]` route.
4. Today redesign (dials, AI line, session, week snapshot, pinned, highlights, day navigator). Build `/api/ai/outlook` per PLAN.md Phase 6 if missing (cached per user per day, graceful fallback).
5. Metric deep-dive template + shared-element transitions from dials/tiles.
6. Quick Log sheet + forms (reuse existing logger logic).
7. Train redesign (recovery card, Plan/Log/History, TrainingLog view, finish summary).
8. Fuel redesign incl. Snap a Meal (build `/api/ai/meal` per PLAN.md Phase 6 if missing).
9. You (Progress/Body/Check-ins) + Settings.
10. Ask Forge panel restyle + context prefill + thinking line.
11. Login + Onboarding redesign (incl. AI-unavailable template fallback).
12. "Load demo data" (Settings) → 60 days across all tables so every screen looks full; Driver.js tour.
13. Playwright: update selectors; screenshot script saving Login, each Onboarding step, Today, a metric deep dive, Quick Log, Train (Plan/Log/History-Log), Fuel, You (3 tabs), Settings, Ask Forge at 390×844 and 1440×900 to `docs/screens/`. Review against this brief; fix mismatches.
14. README: screenshots + 5-minute "Demo script" for the class.

## 13. Definition of done
- A first-time user, unaided: sign in → onboarding → Today with dials and a plan → log water and a workout via "+" → open a dial's deep dive → ask Forge a question → see the recovery body. Each ≤ 3 taps from Today.
- Today shows exactly the blocks in 9.3; every screen has one clear primary action.
- Every Feature Map item reachable.
- Motion spec implemented with reduced-motion fallback.
- Dark and light both intentional.
- lint, unit tests, build, non-AI e2e pass; screenshots in `docs/screens/`.
- Final message: what changed, screenshot path, anything left undone.
