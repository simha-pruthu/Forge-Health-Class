# Forge Health

Forge is a training, recovery, and nutrition dashboard for students and busy people. The UI is built with Next.js and keeps guest data in the current browser; sign-in syncs data to the connected account.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Choose **Try without an account** to explore as a guest. OAuth sign-in needs the Supabase settings for this project in `.env.local`.

Use `npm run lint`, `npm run test`, and `npm run build` to check the app. The Playwright screenshot review can be captured with `node e2e/capture-screenshots.mjs` while the app is running on port 3002, or set `SCREENSHOT_BASE_URL` to another local URL.

## Screen review

Captures are in [`docs/screens/`](docs/screens/). Today includes desktop, tablet, and mobile views in light and dark themes; the other screens include desktop and mobile views in both themes.

- [Today · desktop · light](docs/screens/today-1440-light.png) · [tablet](docs/screens/today-1024-light.png) · [mobile](docs/screens/today-390-light.png)
- [Train · mobile](docs/screens/train-plan-390-light.png) · [Fuel · mobile](docs/screens/fuel-390-light.png)
- [Progress · mobile](docs/screens/progress-390-light.png) · [You · mobile](docs/screens/you-390-light.png)
- [Ask Forge · mobile](docs/screens/ask-forge-390-light.png) · [Login · mobile](docs/screens/login-390-light.png)
- [Metric detail · mobile](docs/screens/metric-recovery-390-light.png) · [Settings · mobile](docs/screens/settings-390-light.png)

## Five-minute demo

1. **Start in Today.** Point out the readiness gauge and the connected-data status. With no health source, Forge shows an empty state instead of filling the screen with sample measurements.
2. **Log something.** Open **+**, add water, and open the workout logger. This shows the same quick action from the dashboard and the Train screen.
3. **Visit Train and Fuel.** Review Plan, Log, and History; then add a meal manually and check the macro and water cards. Meal photo estimates are marked unavailable when the AI service cannot answer.
4. **Show progress and body.** Open Progress for trends and consistency, then You for the recovery map, check-ins, imports, units, and data controls.
5. **Ask Forge.** Open the center orb and try a prompt. If the AI key or service is unavailable, Forge shows its AI-unavailable state while keeping manual logging and the rest of the app usable.

## Data and integrations

The app can import supported health exports and keeps manual logs available without AI. Guest data stays in the current browser. The demo-data endpoint is optional; if it is unavailable, the Settings page explains that existing data was left unchanged.
