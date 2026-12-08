# Forge · Health & Training Coach

A full-stack fitness app: track workouts, meals, cardio, PRs, water, and check-ins; import real health
exports or connect a demo provider; follow an AI-built training plan; see which muscles are fatigued;
and ask a coach that looks at your own data before answering. Built with Next.js and Supabase.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run dev                  # http://localhost:3000
```

You need a Supabase project (tables + RLS policies already created by the migrations in
`supabase/migrations/`) and an OpenAI API key for the AI features. The app runs without the OpenAI
key -- every AI feature shows "not connected yet" instead of crashing (see **AI features** below).

Open [http://localhost:3000](http://localhost:3000). Choose **Try without an account** to explore as a guest. OAuth sign-in needs the Supabase settings for this project in `.env.local`.

### Environment variables (`.env.local`)

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Your Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase anon/publishable key. |
| `OPENAI_API_KEY` | for AI features | A server-side key (never exposed to the client). |
| `OPENAI_MODEL` | for AI features | Text model for the plan builder, Ask Forge, outlook, and suggestions. |
| `OPENAI_VISION_MODEL` | for AI features | Vision model for Snap a Meal. |
| `NEXT_PUBLIC_SITE_URL` | yes | Used for the OAuth redirect (e.g. `http://localhost:3000`). |
| `FORGE_TEST_EMAIL` / `FORGE_TEST_PASSWORD` | dev + e2e only | A confirmed Supabase account. Powers the dev-only email/password sign-in on `/login` (rendered only when `NODE_ENV=development`, never in production) and the Playwright suite. |

## Architecture

```mermaid
flowchart TB
    subgraph Browser
        UI["Next.js App Router UI\n(Today, Train, Fuel, Progress, Profile)"]
        Guest["Guest backend\nIndexedDB (idb-keyval)"]
    end
    subgraph Server["Next.js server"]
        Routes["/api/ai/* routes\n(plan, chat, suggest-workout, outlook, meal)"]
        Auth["Supabase auth helpers\n(proxy.ts, server/browser clients)"]
    end
    subgraph Supabase
        DB[("Postgres + RLS\nprofiles, plans, workout_logs, cardio_logs,\npr_logs, meals, water_logs, checkins,\ndaily_metrics, connections, chat_messages, ai_usage")]
        Storage[("Storage\ncheck-in photos")]
    end
    OpenAI[["OpenAI Responses API\n(text + vision, structured outputs)"]]

    UI -- "signed in" --> Auth
    Auth --> DB
    UI -- "guest" --> Guest
    UI --> Routes
    Routes --> Auth
    Routes --> DB
    Routes --> OpenAI
    UI --> Storage
```

One `ForgeRepo` interface (`lib/data/types.ts`) has two implementations -- `guest-repo.ts`
(IndexedDB) and `supabase-repo.ts` (Postgres, RLS-scoped to the signed-in user) -- so every page
calls the same `useForge()` hook regardless of whether anyone is signed in. Signing in offers to
import whatever was logged as a guest.

## Features

- **Onboarding**: goal, demo or file-based app connections (Strava/WHOOP/Garmin/Oura demo data,
  or real Apple Health/WHOOP/Strava file imports), an AI-built training plan.
- **Today**: a daily outlook headline (cached per day), training/meals/cardio/water/goal at a
  glance, and a first-visit product tour.
- **Train**: a weekly plan (templates or AI-built, customizable per week), a workout logger, PRs.
- **Fuel**: meal and water logging, plus Snap a Meal -- photograph a plate and get an editable
  calorie/macro estimate.
- **Progress**: trends for weight, sleep, recovery, and more, plus photo check-ins.
- **Profile**: units, weight goal, connected apps, the Muscle Recovery Map ("what should I train?"),
  file imports, and a one-click demo data loader.
- **Ask Forge**: a chat coach with tool access to your own workouts, meals, cardio, plan, and
  recovery -- never guesses a number it hasn't looked up, and always ends with "Not medical advice."

### AI features and graceful failure

The plan builder, Ask Forge, workout suggestions, the daily outlook, and Snap a Meal all call
OpenAI from server routes only. Every one of those routes returns a consistent
`{ error: "ai_unavailable" }` response when `OPENAI_API_KEY` is missing or invalid, and every
corresponding UI shows a plain "AI is not connected yet" card instead of an error or a crash. The
AI plan builder additionally offers a non-AI default 8-week plan so onboarding is never blocked.

## Testing

```bash
npm run lint     # ESLint
npm run test     # Vitest unit tests (lib/**/*.test.ts)
npm run build    # Next.js production build
npm run e2e       # Playwright end-to-end suite (needs the dev server + FORGE_TEST_* account)
```

`npm run e2e` covers: sign-in, onboarding (goal, demo-connect, AI plan), logging a workout, Ask
Forge, and the Muscle Recovery Map (a logged leg day shows up fatigued and the AI suggestion avoids
legs). Steps that call OpenAI are skipped gracefully (not failed) when the key isn't configured.
The Playwright screenshot review can also be captured directly with `node e2e/capture-screenshots.mjs`
while the app is running on port 3002, or set `SCREENSHOT_BASE_URL` to another local URL.

## Screen review

Captures are in [`docs/screens/`](docs/screens/). Today includes desktop, tablet, and mobile views in light and dark themes; the other screens include desktop and mobile views in both themes.

- [Today · desktop · light](docs/screens/today-1440-light.png) · [tablet](docs/screens/today-1024-light.png) · [mobile](docs/screens/today-390-light.png)
- [Train · mobile](docs/screens/train-plan-390-light.png) · [Fuel · mobile](docs/screens/fuel-390-light.png)
- [Progress · mobile](docs/screens/progress-390-light.png) · [You · mobile](docs/screens/you-390-light.png)
- [Ask Forge · mobile](docs/screens/ask-forge-390-light.png) · [Login · mobile](docs/screens/login-390-light.png)
- [Metric detail · mobile](docs/screens/metric-recovery-390-light.png) · [Settings · mobile](docs/screens/settings-390-light.png)

## Demo script (5 minutes)

1. **Sign in** (or stay a guest) and land on **Today** -- point out the first-visit tour, the daily
   outlook card, and the bento of today's numbers.
2. **Profile → Load demo account data** -- one click fills 60 days of metrics, workouts, meals,
   PRs, cardio, water, and check-ins, so every screen below has something real to show.
3. **Profile → Muscle Recovery Map** -- tap a muscle to see its recovery % and last trained date;
   click **Suggest a workout** to see it steer away from fatigued muscles.
4. **Train** -- show the weekly plan, log a set, and open **Rebuild with AI** to regenerate it.
5. **Fuel → Snap a meal** -- photograph food and show the editable "AI estimate -- please check"
   confirmation sheet before saving.
6. **Ask Forge** (bottom-right, or `Ctrl+K`) -- ask "Why is my recovery down this week?" and point
   out the cited numbers, the "Used: ..." data chips, and the medical-advice disclaimer.

## Data and integrations

The app can import supported health exports and keeps manual logs available without AI. Guest data stays in the current browser. The demo-data endpoint is optional; if it is unavailable, the Settings page explains that existing data was left unchanged.
