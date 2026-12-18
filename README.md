# GymRecord

A gym tracker for Android (iOS later). Log workouts fast between sets, and see your strength and body change over time. Everything stays on your phone: no account, no server.

In English and Arabic (right to left), with kg or lb and cm or ft/in.

## What it does
- **Exercises:** built-in exercises by muscle group, with body figures showing the muscles worked; add your own with a photo.
- **Routines:** titled routines with supersets; every workout starts from one.
- **Workout logging:** log sets in one or two taps, see last time's numbers, and log a workout you forgot for an earlier day.
- **History:** past workouts by month; fix or delete any of them.
- **Progress:** heaviest weight, volume and personal records per exercise, plus a weekly summary.
- **Body:** weight, body fat, lean muscle mass and height; BMI, a body composition chart and a goal weight.

## Install on Android
1. On your phone, open this repo's **Releases** page and download `GymRecord-<version>.apk`.
2. Open the file. If Android asks, allow installing apps from your browser or file manager.
3. Updates install over the old version and keep your data.

## Develop
The app is in [`app/`](app/): React Native with Expo, in TypeScript. You need Node.js LTS and Expo Go on your phone.

```
cd app
npm install
npx expo start      # scan the QR code with Expo Go
npx jest            # tests
npx expo lint       # lint
npm run typecheck   # type check
```

To build the APK, see "Android APK" in [`_shared/tech-stack.md`](_shared/tech-stack.md).

## How this repo is organised
GymRecord is built one feature at a time, each going through spec, design, build and verify. Start with [`AGENTS.md`](AGENTS.md):
- [`features/`](features/_index.md) holds each feature's record.
- [`_shared/`](_shared/) holds the product, tech stack, design system and data model.
- [`stages/`](stages/) describes how each step works.
