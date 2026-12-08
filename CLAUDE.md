# Forge Health · Class Edition

Static site: `index.html`, `app.js` (imports, metrics, goal, exercise library), `forge.js` (routing, trackers, planner), `theme.js`, `style.css`. No build step, no backend. Data lives in `localStorage` under `forge-health-class-v1` (metrics/goal) and `forge-class-tracker-v1` (plan/logs/photos).

## Rules
- Forge v2 build (see `PLAN.md`, follow it phase by phase, one phase per session):
  - **Stack** (PLAN.md §1): Next.js (App Router) + TypeScript, Tailwind + shadcn/ui, Motion/Magic UI/NumberFlow/Sonner/cmdk/Vaul/Lucide/canvas-confetti, shadcn charts (Recharts), `react-activity-calendar`, `body-muscles`. Supabase Auth (Google + GitHub + guest) and Postgres with RLS. OpenAI called only from server route handlers. Hosted on Vercel. Health connectors are demo-mode plus real file imports (Apple Health XML, WHOOP/Strava CSV).
  - **Non-negotiables** (PLAN.md §2): secrets only in `.env.local`/Vercel env, never committed, never used client-side; RLS (`user_id = auth.uid()`) on every table; every AI health answer cites its numbers and shows "Not medical advice"; port the existing parsing logic into `lib/parsers/*.ts` as pure, unit-tested functions with matching behavior; keep the old static app live at `/legacy`; mobile-first (390px), one primary action per screen.
  - **Design** (PLAN.md §4): dark-first (`#0A0A0B` background, `#111214` cards, `#1F2125` borders, 16px radius), one accent Forge green `#22C55E` plus recovery semantics (green/amber/red), Geist Sans/Mono, bento-grid layout, subtle stagger/scale motion respecting `prefers-reduced-motion`, skeleton loaders (not spinners), Sonner toasts auto-hiding at 4s, empty states that always show a next action.
- Keep vanilla JS style: `'use strict'`, `element()` / `$()` helpers, `textContent` only (never `innerHTML` with user data).
- Keep existing saved data working: migrate old localStorage data, never silently drop it.
- One bug per commit, message `fix(#N): ...`.
- Tests: `npm run build`, `npm run lint`, and `npm run test` (Vitest, parsers) must all stay clean. `tests/e2e.py` (the old static-page Playwright/Python suite) is retired; Phase 7 adds Playwright tests for the new app. `tests/fixtures/*` stays -- `lib/parsers/*.test.ts` reads from it via `tests/helpers.ts`.

## Bug list (from 2026-12-06 test report, commit e9b0d37)
1. HIGH: Large imports exceed localStorage (~5 MB) and are lost on reload. Move metrics storage to IndexedDB; store daily aggregates instead of every raw sample; keep a clear message if storage still fails.
2. HIGH: Progress photos fill localStorage, then every later save fails. Downscale photos (max ~800 px, JPEG ~0.7) and store them in IndexedDB.
3. HIGH: "Original Forge · 21 weeks" template (forge.js ~278) uses "Back Squat" and "Deadlift", which are not in the `exercises` list (app.js ~314). Editing the session blanks the exercise; "Log exercise" fills a blank. Add both exercises to the library (Lower body) and make `control()` add a missing current value as an option instead of going blank.
4. MEDIUM: Apple sleep card shows one stage segment. Sum asleep segments per night (merge overlaps across devices).
5. MEDIUM: Apple steps card shows one sample. Sum steps per day; avoid double counting iPhone + Watch (prefer one source per day).
6. MEDIUM: WHOOP naps counted as sleep. Code checks column `nap?`; match `nap` or `nap?` case-insensitively. (Confirm column name with a real WHOOP export.)
7. MEDIUM: Units mixed. Workout/PR/progress loads fixed to lb, cardio to km. Add one global unit setting (lb/kg, km/mi) used by all forms and displays; store canonical units.
8. LOW: Original Forge phases: weeks 12-21 all "Rebuild", and phases apply to shorter plans. DO NOT GUESS: ask the user for the intended phase map before changing.
9. LOW: Shortening a plan keeps overrides for weeks beyond the new length. Drop them on save.
10. LOW: Float totals show `0.30000000000000004`. Format all dashboard and tracker totals with `format()`.
11. LOW: Water quick-add (forge.js ~214) calls `crypto.randomUUID()` with no fallback; crashes on plain HTTP. Use one shared `newId()` helper everywhere.
12. LOW: Planner defaults to 21 weeks + Balanced; README says 2-16 weeks and 4 templates. Default to 8 weeks; update README to match the code.
13. LOW: Status toast never hides and covers content; log dates accept the future. Auto-hide toast after ~4 s (keep `role="status"`); set `max` = today on date inputs.

## Database safety
- Never run SQL against the live Supabase project (no DROP/DELETE/TRUNCATE/UPDATE). Demo-data
  loads and test resets go through the app's own Supabase client, as the signed-in user, with a
  `user_id` filter -- the same path real user actions take, never a direct database connection.
- Schema changes are a migration FILE only (`supabase/migrations/`). Never apply one yourself:
  tell the user and they'll apply it (Claude chat has the access to do so).
