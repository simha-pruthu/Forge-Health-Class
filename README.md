# Forge Health · Class Edition

Open `index.html` in a browser or serve this folder as a static site. Choose **Load sample data** for a classroom demonstration with fictional measurements. To start fresh, choose **Clear saved data**.

## Import files

Extract the provider’s archive and select a source before choosing the files.

| Source | Files | Examples of supported metrics |
| --- | --- | --- |
| Apple Health | `export.xml` | Body weight, step samples, heart rate, HRV, active energy, sleep samples, workout duration and distance |
| WHOOP | `physiological_cycles.csv`, `sleeps.csv`, `workouts.csv` | Recovery, daily strain, resting heart rate, HRV, sleep duration, workout duration |
| Strava | English-language `activities.csv` | Workout duration and distance |

The import size limit is 100 MB per file. The page shows the latest sample for each metric and up to 100 recent samples in the history table. Reimporting identical measurements skips duplicates. Apple Health step and sleep records may overlap across devices, so the dashboard displays individual samples. Strava files with a single Distance column are read as kilometers.

The app processes files locally and saves its supported measurements and goals in browser storage when space is available. On a shared device, use sample data or clear your saved data before leaving. Exercise links open YouTube search results for the selected movement.

## Training and logs

Use the top navigation to switch between Dashboard, Training, Meals, Cardio, PRs, Water, Metrics, and Progress. Training has the Original Forge 21-week progression, Balanced, Strength focus, and Cardio focus templates, plus a fully custom option, for plans of 2, 4, 6, 8, 10, 12, 16, or 21 weeks (new plans default to 8 weeks on the Balanced template). Each plan repeats its editable weekly schedule from the selected start date. Use **Customize this week only** to make an exception for any week. Workout logs record completed sets, reps, or minutes separately.

Meals, cardio, PRs, water, and progress entries are saved in this browser. Progress photos accept JPEG, PNG, and WebP up to 1 MB. Clear saved data on the Metrics page to reset the dashboard, plan, trackers, and photos.
