# Forge v2 — Master Build Plan

Read this whole file before starting any phase. Do ONE phase per session, in order. After each phase: run the app, run tests, commit, push to `origin` (the user's fork `simha-pruthu/Forge-Health-Class`). **Never push to or open PRs against `upstream` (vspmxmgs6x-bit).**

Branch for all work: `feat/forge-v2` (created from `fix/test-report-bugs`).

---

## Already done outside the code (do NOT redo)

- Supabase project `forge` exists: URL `https://ebqoahggphcivwqfqzas.supabase.co`, region us-east-1.
- Database schema is ALREADY APPLIED (migration `forge_v2_schema`): tables `profiles, connections, daily_metrics, plans, workout_logs, cardio_logs, pr_logs, meals, water_logs, checkins, chat_messages, ai_usage`, all with RLS (`user_id = auth.uid()`, profiles by `id`), columns default `user_id` to `auth.uid()`, trigger `on_auth_user_created` creates the profile, private storage bucket `user-photos` (files must live under `<user_id>/...`). Units stored canonical: `load_kg`, `distance_km`, `weight_kg`, water in `ml`.
- In Phase 2: generate TypeScript types from this live schema (Supabase CLI `supabase gen types` or by reading the tables) and save the SQL into `supabase/migrations/` for reference only. Do not create conflicting tables. If a column is missing, write a NEW additive migration and tell the user to run it (or ask Claude chat to apply it).
- Auth providers are ALREADY CONFIGURED in Supabase: **GitHub** and **Google** (Google is Internal to the columbia.edu org: only Columbia Google accounts can sign in; label the button "Continue with Google (Columbia)"). Site URL `http://localhost:3000`, redirect allow-list `http://localhost:3000/**`. Auth callback route in the app must be `/auth/callback`.
- Use the publishable key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`). **No service-role key** in this project: all server routes use the signed-in user's session (RLS does the security). Remove `SUPABASE_SERVICE_ROLE_KEY` from env lists.

## 0. Product in one line

Forge is a fitness command center: sign in with Google or GitHub, connect your health apps, get an AI-built plan, log training and food, and ask an AI coach questions about your own data.

## 1. Decisions (do not revisit without asking the user)

| Area | Decision | Why |
| --- | --- | --- |
| Framework | **Next.js (App Router) + TypeScript** | Auth, server routes for AI keys, best UI ecosystem, native on Vercel |
| Styling | **Tailwind CSS + shadcn/ui** | Accessible, modern, copy-in components |
| Motion/extra UI | **Motion** (`motion/react`), **Magic UI** components (Number Ticker, Bento Grid, Shimmer Button, Border Beam, Animated List), **NumberFlow** (`@number-flow/react`), **Sonner** (toasts), **cmdk** via shadcn `Command`, **Vaul** via shadcn `Drawer`, **Lucide** icons, **canvas-confetti** | Free, open source |
| Charts | **shadcn/ui charts (Recharts)** | Matches theme |
| Calendar heatmap | `react-activity-calendar` | GitHub-style consistency grid |
| Muscle map | `body-muscles` (framework-agnostic, mount in a React ref) — fallback `react-body-highlighter` | Interactive SVG body map |
| Auth | **Supabase Auth**: Google + GitHub OAuth, plus "Continue as guest" (local only) | One provider for auth + DB |
| Database | **Supabase Postgres** with Row Level Security on every table | No Pinecone needed: data is small and structured |
| File storage | **Supabase Storage** bucket `progress-photos` (private) | Progress photos, meal photos |
| Vector search | Not in v2. Ask Forge uses **tool calling over SQL**. (pgvector is a later stretch for journal notes) | Structured data is better queried than embedded |
| AI | **OpenAI API** from Next.js route handlers only. Model names from env: `OPENAI_MODEL` (chat + tools + structured outputs), `OPENAI_VISION_MODEL` (meal photos) | Key never reaches the browser |
| Hosting | **Vercel** | Zero-config Next.js, env vars, preview deploys |
| Health data | **v2 demo mode**: Strava, WHOOP, Garmin, Oura, Apple Health shown as "Connect" cards. Clicking Connect on Strava/WHOOP/Garmin/Oura runs a realistic fake OAuth (consent sheet → "Connecting…" → connected, imports demo data, badge "Demo connection"). **Real file imports** work: Apple Health `export.xml`, WHOOP CSVs, Strava `activities.csv`. Code the connector behind an interface (`lib/connectors/*`) so live OAuth can be added later | Live APIs need approvals/memberships; demo must not depend on them |

## 2. Non-negotiables

- Secrets only in `.env.local` (git-ignored) and Vercel env vars. Never commit keys. Never call OpenAI or use the Supabase service-role key from client code.
- RLS on every table: `user_id = auth.uid()`. Provider tokens live in `connections` with NO client select policy; only server routes (service role) read them.
- Every AI answer about health shows a short "Not medical advice" line. Ask Forge must cite the numbers it used.
- Port the existing, tested parsing logic (Apple XML, WHOOP CSV, Strava CSV, daily aggregation, sleep merge, steps de-dup, WHOOP nap rule, unit conversion) from `app.js` into `lib/parsers/*.ts` as pure functions with unit tests (Vitest). Behavior must match the current app.
- Keep the old static app in `/legacy` (served at `/legacy/index.html`) as a fallback demo until v2 is done.
- Mobile-first. Every screen must work at 390px wide.
- Keep it simple: one primary action per screen.

## 3. Information architecture (5 places, not 8)

| Nav item | Contains |
| --- | --- |
| **Today** | Daily Outlook card, today's session, quick-add water, rings (training / calories / water), recent PR, streak |
| **Train** | Plan (weekly schedule, edit, per-week overrides), workout logger, cardio, PRs, exercise library |
| **Fuel** | Meals (with Snap a Meal), daily macros, water |
| **Progress** | Trend charts (weight, sleep, recovery, volume), consistency calendar heatmap, check-ins + photos |
| **Profile** | Avatar, goals, units, connected apps, **Muscle Recovery Map + "What should I train?"**, data export/delete, sign out |

Global: **Ask Forge** floating button (bottom-right) opening a right-side drawer chat; **⌘K / Ctrl+K** command palette (navigate, log water, ask Forge).
Desktop: left sidebar. Mobile: bottom tab bar.

## 4. Design direction

- Dark-first, light theme available. Background near-black `#0A0A0B`, cards `#111214` with 1px `#1F2125` borders, radius 16px.
- One accent: Forge green `#22C55E` (keep brand). Semantic: recovery high = green, mid = amber `#F59E0B`, low = red `#EF4444`.
- Type: **Geist Sans** for UI, **Geist Mono** for numbers.
- Layout: bento grid on Today. Big numbers, small labels. Generous spacing.
- Motion: cards fade/slide in (stagger 40ms), numbers animate with NumberFlow, button press scale 0.97, page transitions 150–200ms. Respect `prefers-reduced-motion`.
- Empty states always show the next action ("Connect Strava" / "Log your first workout"), never a blank card.
- Skeleton loaders, not spinners. Toasts via Sonner, auto-hide 4s.

## 5. Data model (Supabase SQL migrations in `supabase/migrations`)

```
profiles(id uuid pk = auth.users.id, display_name, avatar_url, units_weight 'lb'|'kg', units_distance 'km'|'mi',
         goal text, experience text, days_per_week int, equipment text[], injuries text, onboarding_completed bool, created_at)
connections(id, user_id, provider text, mode 'demo'|'file'|'live', status, days_imported int, access_token, refresh_token, expires_at, last_synced_at)   -- tokens server-only
daily_metrics(id, user_id, date, source, kind, value numeric, samples int, unique(user_id, source, kind, date))
plans(id, user_id, name, weeks int, start_date, template, phases jsonb, sessions jsonb, overrides jsonb, created_by 'ai'|'template'|'user', active bool)
workout_logs(id, user_id, date, exercise, sets, reps, load_kg, minutes, notes, created_at)
cardio_logs(id, user_id, date, activity, minutes, distance_km, avg_hr, notes)
pr_logs(id, user_id, date, exercise, load_kg, reps)
meals(id, user_id, date, meal_type, name, calories, protein_g, carbs_g, fat_g, photo_path, ai_estimated bool)
water_logs(id, user_id, date, ounces)   -- store ml internally if preferred; convert at display
checkins(id, user_id, date, weight_kg, notes, photo_path)
chat_messages(id, user_id, role, content, tool_calls jsonb, created_at)
```
Store canonical units (kg, km, ml). Convert only for display using profile units.

## 6. Phases

### Phase 1 — Scaffold + design system + port features (no auth yet)
1. Create Next.js app (TypeScript, App Router, Tailwind, ESLint) at repo root. Move the old static files into `/public/legacy/`.
2. Init shadcn/ui (dark theme tokens from section 4), add: button, card, input, select, dialog, drawer, sheet, tabs, command, dropdown-menu, avatar, badge, progress, skeleton, toggle-group, tooltip, form, chart, sonner.
3. Add Magic UI components listed in section 1, Motion, NumberFlow, Lucide, canvas-confetti, react-activity-calendar.
4. Build the app shell (sidebar / bottom tabs, ⌘K palette, theme toggle).
5. Port parsers to `lib/parsers` + Vitest tests using the fixtures in `tests/fixtures`.
6. Build all 5 places with a temporary local store (IndexedDB via `idb-keyval`) so the app works as **guest**: Today, Train (planner with templates, overrides, logger, cardio, PRs, exercise library + YouTube form links), Fuel (meals, water), Progress (charts, heatmap, check-ins), Profile (units, goals, import files).
7. PR confetti when a new best lift is logged.
**Done when:** `npm run dev` works, every old feature exists in the new UI, Vitest passes, Lighthouse accessibility ≥ 90 on Today.

### Phase 2 — Auth + database
1. Supabase client via `@supabase/ssr` (browser + server clients, middleware refreshing sessions).
2. `/login` page: "Continue with Google", "Continue with GitHub", "Continue as guest". Animated, centered card, product tagline.
3. `/auth/callback` route. Protected routes redirect to `/login` unless guest mode.
4. Migrations for section 5 tables + RLS + storage bucket policies. Trigger: create `profiles` row on signup.
5. Data layer `lib/data/*` with one interface and two backends: Supabase (signed in) and IndexedDB (guest).
6. On first sign-in, offer "Import your guest data" (moves local data to Supabase).
7. Profile: "Download my data (JSON)" and "Delete my account and data".
**Done when:** sign in with Google and GitHub works locally, data persists across devices, RLS verified (user A cannot read user B).

### Phase 3 — Onboarding (first sign-in only; skippable steps, progress bar, back button)
Steps, one per screen, with Motion transitions:
1. **Welcome** — name, avatar from OAuth, one-line value prop.
2. **Your goal** — big tappable cards: Build muscle / Get stronger / Lose fat / Endurance / General health. Then experience level, days per week (slider), session length, equipment (chips), injuries (optional text).
3. **Connect your apps** — grid of cards with brand-neutral icons (no third-party logos; use Lucide icons + app name text):
   - **Strava, WHOOP, Garmin, Oura**: "Connect" → demo OAuth flow (consent sheet listing what will be read → animated "Connecting…" → check mark), then imports 60 days of realistic demo data for that source into `daily_metrics` / `cardio_logs`. Card shows "Connected · Demo · 60 days". "Disconnect" removes that source's demo rows.
   - **Apple Health**: "Upload export.xml" with a 3-step visual guide (Health app → profile picture → Export All Health Data → unzip). Real parsing in a Web Worker with a progress bar; store daily aggregates only.
   - Each card also has "Or upload a file" (WHOOP CSVs, Strava activities.csv) using the real parsers.
   - Footer: "Your data is private to your account. You can delete it anytime in Profile."
4. **AI Plan Builder** — summary of answers + connected data → "Build my plan" → `/api/ai/plan` (structured output, JSON schema matching `plans.sessions`) → animated reveal of the weekly schedule → "Looks good" saves it as active plan, or "Regenerate" / "Adjust" (free-text feedback, re-calls API).
5. **Done** — confetti, land on Today.
Also: "Rebuild my plan with AI" button in Train.
**Done when:** a new Google user goes from login to a saved AI plan in under 2 minutes.

### Phase 4 — Ask Forge (AI coach)
- UI: floating button → right drawer (mobile: bottom sheet). Suggested prompt chips ("Why is my recovery down?", "Am I training enough legs?", "Plan tomorrow"). Streaming responses. Markdown rendering. Shows small "Used: sleep 7 days, recovery 7 days" chips under answers.
- Server: `/api/ai/chat` with OpenAI tool calling. Tools (server functions querying Supabase for the signed-in user only):
  `get_daily_metrics(kind, from, to)`, `get_workouts(from, to)`, `get_cardio(from, to)`, `get_meals(from, to)`, `get_plan()`, `get_muscle_recovery()`, `get_profile()`.
- System prompt: be a concise strength & conditioning coach; always cite numbers with dates; say when data is missing; no diagnoses; "Not medical advice" footer.
- Can propose actions; action buttons in the chat UI: "Add to today's plan", "Swap today's session". Never write data without the user tapping.
- Persist history in `chat_messages`. "Clear chat" in the drawer menu.
- Rate limit: 30 messages / user / day (simple counter table or in-memory per instance is fine for demo).
**Done when:** with sample data, "Why is my recovery down this week?" returns an answer citing at least two real numbers.

### Phase 5 — Profile: Muscle Recovery Map + "What should I train?"
- `lib/muscles.ts`: map every exercise in the library to primary/secondary muscle IDs used by the body map.
- Recovery model (deterministic, explainable): fatigue per muscle = Σ(sets × intensity factor) from the last 7 days, primary 1.0, secondary 0.5, decays with a 72h half-life (48h for small muscles). Recovery % = 100 − normalized fatigue.
- UI on Profile: front/back body map colored by recovery (green fresh → red fatigued), tap a muscle → sheet with recovery %, last trained, sets this week.
- **"What should I train?"** button → `/api/ai/suggest-workout` with recovery map + plan + recent logs + WHOOP recovery → structured workout (exercises, sets, reps, rest, why) → card with "Start / Add to today".
**Done when:** logging a leg day turns legs red and the suggestion avoids legs the next day.

### Phase 6 — Today intelligence + Snap a Meal
- **Daily Outlook** card on Today: `/api/ai/outlook` (cached per user per day): one headline + 2 bullets combining recovery, sleep, and today's session, with a one-tap "Swap to lighter session".
- **Snap a Meal** in Fuel: photo → `/api/ai/meal` (vision model, structured output: items, calories, protein, carbs, fat, confidence) → editable confirmation sheet → save. Label "AI estimate — please check".
**Done when:** both work on mobile.

### Phase 7 — Demo data, polish, deploy
- "Load demo account data" in Profile (guest + signed in): 60 days of realistic metrics, workouts, meals, PRs, a plan, check-ins.
- Onboarding tour (Driver.js) for first visit to Today: 4 steps.
- Empty states, error states, loading skeletons everywhere. Keyboard + screen-reader pass.
- Update README (setup, env vars, architecture diagram in Mermaid). Update `tests/e2e.py` or add Playwright TS tests for: login page renders, guest flow, onboarding, log workout, Ask Forge mocked.
- Deploy to Vercel, add production URLs to Supabase redirect list and OAuth apps.

## 7. Environment variables (`.env.example` must list all, with no values)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
OPENAI_API_KEY=
OPENAI_MODEL=
OPENAI_VISION_MODEL=
NEXT_PUBLIC_SITE_URL=
# Later, for live connectors (not needed for v2):
# STRAVA_CLIENT_ID= / STRAVA_CLIENT_SECRET= / WHOOP_CLIENT_ID= / WHOOP_CLIENT_SECRET=
```

## 8. Cut line (if time runs out)
Must have for demo: Phases 1–5. Phase 6: Daily Outlook before Snap a Meal. Phase 7: demo data + deploy before tour and tests.
