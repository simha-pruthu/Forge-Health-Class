# Forge Health · Class Edition

Open `index.html` in a browser or serve this folder as a static site. Choose **Load sample data** for a classroom demonstration with fictional measurements. To start fresh, choose **Clear saved data**.

## Units

The Metrics page has a standalone Units panel (weight: lb/kg, distance: km/mi) that applies everywhere a weight or distance appears — the weight goal, workout log, PRs, progress check-ins, and cardio distance and pace. A change takes effect immediately and is saved on its own, independent of the weight goal form. Values are always stored canonically in kg and km regardless of which unit is currently displayed.

## Import files

Extract the provider’s archive and select a source before choosing the files.

| Source | Files | Examples of supported metrics |
| --- | --- | --- |
| Apple Health | `export.xml` | Body weight, step samples, heart rate, HRV, active energy, sleep samples, workout duration and distance |
| WHOOP | `physiological_cycles.csv`, `sleeps.csv`, `workouts.csv` | Recovery, daily strain, resting heart rate, HRV, sleep duration, workout duration |
| Strava | English-language `activities.csv` | Workout duration and distance |

The import size limit is 100 MB per file. Measurements are combined into one daily total per source and kind rather than keeping every raw sample. Steps and overnight sleep each resolve to a single total per day: steps use whichever device recorded more that day instead of adding every device together (so an iPhone and a Watch logging the same walk don't double it), and sleep segments — including overlapping ones from different devices — are merged into one night instead of double-counted. Other metrics average (heart rate, HRV, recovery, strain, resting heart rate, weight) or sum (distance, workout duration, active energy) same-day samples. WHOOP naps are excluded from sleep totals. The page shows the latest daily total for each metric and up to 100 recent days in the history table. Reimporting the same file does not add duplicate totals. Strava files with a single Distance column are read as kilometers.

The app processes files locally. Metrics and progress photos are stored in this browser's IndexedDB, which isn't limited by localStorage's much smaller quota; photos are downscaled before saving. Goals and preferences are saved in localStorage. On a shared device, use sample data or clear your saved data before leaving. Exercise links open YouTube search results for the selected movement.

## Training and logs

Use the top navigation to switch between Dashboard, Training, Meals, Cardio, PRs, Water, Metrics, and Progress. Training has the Original Forge 21-week progression, Balanced, Strength focus, and Cardio focus templates, plus a fully custom option, for plans of 2, 4, 6, 8, 10, 12, 16, or 21 weeks (new plans default to 8 weeks on the Balanced template). Each plan repeats its editable weekly schedule from the selected start date. Use **Customize this week only** to make an exception for any week. Workout logs record completed sets, reps, or minutes separately.

Meals, cardio, PRs, water, and progress entries are saved in this browser. Progress photos accept JPEG, PNG, and WebP up to 1 MB and are downscaled to about 800px before being saved. Clear saved data on the Metrics page to reset the dashboard, plan, trackers, and photos.
