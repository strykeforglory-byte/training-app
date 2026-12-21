# Training

Personal training log as an installable web app (PWA). Works offline; all data stays on the phone (IndexedDB).

**App:** https://strykeforglory-byte.github.io/training-app/

## Install on Android
1. Open the link above in Chrome.
2. Menu (⋮) → **Install app** / **Add to Home screen**.

## Features
- Exercise catalog (~50 home exercises: barbell, dumbbells, pull-up bar, rings, bodyweight) with a front/back body diagram of the worked muscles
- Log workouts (weight × reps, reps with optional added weight, or time), prefilled from last time
- Templates (Push / Pull / Legs examples), history, progress chart per exercise
- Log other sports (Padel, Ninja, …) with date and duration
- Backup export/import as JSON

## Development
```bash
npm install
npm run dev
npm run build
```
Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.

Body diagram adapted from [react-body-highlighter](https://github.com/GV79/react-body-highlighter) (MIT), with the deltoids split into front, side and rear.
