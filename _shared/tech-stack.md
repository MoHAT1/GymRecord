---
status: decided
---
# Tech stack - how GymRecord is built and run

## Decision
**React Native + Expo, in TypeScript.** One codebase for Android and iOS. It is developed on a Windows PC and tested on the owner's Android phone through the Expo Go app, with no Android Studio needed to start. Builds that can be installed (an APK for friends) are built on the PC with the Android SDK and Gradle, signed with GymRecord's own key (owner, 2026-12-18, instead of EAS Build in the cloud). The owner can code but is new to React Native, so build notes explain React Native and Expo concepts the first time they appear.

## Machines and devices
- Development: Windows PC.
- Test phone: Samsung Galaxy S23 Ultra, One UI 9, Android 17.
- iOS: no Mac and no iPhone yet. iOS is tested later on a friend's iPhone with Expo Go. Installing on friends' iPhones without Expo Go needs an Apple Developer account, so that is deferred.

## Prerequisites (install once)
- Node.js LTS: https://nodejs.org
- Git: https://git-scm.com
- Expo Go from the Play Store on the test phone.
- For the APK only: a JDK (Temurin, `JAVA_HOME` set) and the Android SDK command-line tools in `%LOCALAPPDATA%\Android\Sdk\cmdline-tools\latest` (from https://developer.android.com/studio#command-tools). Gradle downloads the rest (platform, build tools, NDK) on the first build.

## Commands
- Init (first build only, from the workspace root): `npx create-expo-app@latest app`
- Start the dev server (from `app/`): `npx expo start`, then scan the QR code with Expo Go
- Run on Android over USB (from `app/`): `npx expo start --android`
- Test (from `app/`): `npx jest`
- Lint (from `app/`): `npx expo lint`
- Type check (from `app/`): `npx tsc --noEmit`
- Android APK for friends (from `app/`): `powershell -ExecutionPolicy Bypass -File scripts/build-apk.ps1`. It writes `dist/GymRecord-<version>.apk`, for 32- and 64-bit ARM phones. Raise `version` and `android.versionCode` in `app.json` before building an update.

## Android APK
- `expo prebuild` generates the native `android/` folder on every build; it is never committed.
- Release builds are signed with GymRecord's key, kept **outside the repo** in `D:\Projects\gymrecord-signing\` (`gymrecord-release.jks` and `gymrecord-signing.properties` with its passwords). Back that folder up: an update installs over an earlier APK only when it is signed with the same key.
- `plugins/withReleaseSigning.js` (an Expo config plugin) makes the release build use that key. `scripts/build-apk.ps1` passes the key to Gradle as `GYMRECORD_*` properties.
- The native (C++) build passes Windows' 260-character path limit from `D:\Projects\gym-tracker\app`, so the script builds on a copy of `app/` at `D:\gr\app` (kept between builds; safe to delete). `scripts/short-native-paths.gradle` also shortens object paths and caps parallel compilers, and Gradle runs with `--max-workers=2`, so the build fits in 16 GB of memory. A first build takes about 15 minutes.
- The Android SDK command-line tools now use the `android` command (`android --no-metrics sdk install …`) instead of `sdkmanager`; the script installs the platform, build tools and NDK that React Native asks for.
- Releases go on the GitHub repo's Releases page (https://github.com/MoHAT1/GymRecord, private), with the APK attached.

03_build's check is: test, lint and type check all pass.

## Libraries
- Navigation: Expo Router (file-based routes in `app/src/app/`), with its JavaScript bottom tabs.
- Icons: `@expo/vector-icons` (Material Community Icons).
- App restart (language change): `expo-updates` `reloadAsync`.
- Local storage: `expo-sqlite`, one database on the phone, schema in `_shared/data-model.md`.
- Small app state (settings, theme): React context (`src/settings/SettingsProvider.tsx`).
- Charts: drawn with `react-native-svg` (`src/components/LineChart.tsx`, `BarChart.tsx`, `PieChart.tsx`), not a chart library (owner, 2026-12-18, replacing the planned `react-native-gifted-charts`): right-to-left time, drag to pick a point and a value axis that starts near the lowest value needed full control. The chart maths (scales, ticks, picking) is in `src/lib/progress.ts`, with unit tests.
- Languages: `i18next` with `react-i18next`; React Native's `I18nManager` for right-to-left layout.
- Export and import: `expo-file-system`, `expo-sharing`, `expo-document-picker`.
- Drawings (body figures): `react-native-svg`.
- Photos: `expo-image-picker` (camera, gallery, square crop), `expo-image-manipulator` (shrink to 1600 px JPEG), `expo-file-system` (kept in the app's documents folder), `expo-image` (display).
- Gestures (pinch to zoom): `react-native-gesture-handler` with `react-native-reanimated`. The app's root is wrapped in `GestureHandlerRootView`.
- Drag to reorder: `react-native-reorderable-list` (a FlatList built on Gesture Handler and Reanimated; pure JavaScript, so it runs in Expo Go).
- Dates and times: `@react-native-community/datetimepicker` (the phone's own date and time pickers) and `expo-localization` (the phone's 12- or 24-hour setting). Dates and times are written with the app's own words and Western digits (`src/lib/workoutText.ts`), not the phone's locale format.
- Full-screen screens: a screen that calls `useHideTabBar()` (`src/lib/fullScreen.ts`) hides the tab bar while it's mounted (the Workout screen).
- Plural text ("3 exercises"): i18next plural keys (`_one`/`_other` in English, `_zero`/`_one`/`_two`/`_few`/`_many`/`_other` in Arabic). `src/i18n/pluralRules.ts` stands in if the phone has no `Intl.PluralRules`.
- Tests: `jest-expo` with React Native Testing Library. Database code is tested against Node's built-in SQLite (`node:sqlite`, Node 22.5 or later), which stands in for `expo-sqlite` through `testing/nodeSqliteMock.ts` (`jest.mock('expo-sqlite', () => require('../testing/nodeSqliteMock').expoSqliteMock())`), so the real migrations and queries run.

## Conventions
- Folder layout inside `app/`: `src/app/` routes (one file per screen; Expo Router; a tab with screens on top of it is a folder with a Stack `_layout.tsx`: a group `src/app/(workout)/` for the tab at `/`, or a plain folder such as `src/app/history/` or `src/app/progress/`. A screen two tabs share, like the Exercise picker or the Workout detail and its editor (History and Progress), is a component with one small route file in each tab's folder, so it opens without switching tabs; `WorkoutStack` tells it which tab's routes to use), `src/components/` (`figures/` for the body drawings), `src/db/` (schema, migrations, queries), `src/settings/` (settings provider), `src/i18n/` (translations), `src/theme/` (color and type tokens), `src/lib/` (unit conversion, calculations), `__tests__/` (Jest tests).
- Expo SDK 58 (React Native 0.88), created with `create-expo-app` on 2026-12-16.
- Screens read colors from `useSettings().colors`, never hard-coded hex values.
- All data access goes through `src/db/`; screens never write SQL.
- Weights and lengths are stored exactly as typed, with their unit (value + unit), never rounded. Display rules come from the `settings` spec.
- Every word on screen comes from the translation files in `src/i18n/` (English and Arabic); layouts must work right to left.
- Naming: components `PascalCase.tsx`, everything else `camelCase.ts`.
- Git: one commit per feature, message starts with the feature slug.
