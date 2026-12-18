---
status: decided
---
# Product - what GymRecord is and what ships first

## Vision
GymRecord: a gym tracker for Android and iOS. Log workouts fast between sets, and see your strength and body change over time. (Named GymR until 2026-12-18, when the owner named it GymRecord; Android package `com.gymrecord.app`.)

## Who it's for
The owner and their friends. No public store release for now; builds are shared directly (Android APK first). The app is free.

## Principles
- Fast to log mid-workout: adding a set takes one or two taps.
- Glanceable: big numbers, readable at arm's length.
- Offline only: all data lives on the phone. Nothing is sent to a server, and logged data is never lost.
- The owner can back the data up to a file and restore it.
- English and Arabic, with Arabic fully right to left and Western digits (0 1 2 3).
- Numbers are saved exactly as typed, in the unit they were typed in: never rounded. Recorded values are shown converted to the unit chosen in settings.

## Roadmap (feature slugs for `features/`)
| Slug | Feature | Release |
|---|---|---|
| `settings` | weight unit (kg/lb), height unit (cm/ft-in), language (English/Arabic), theme (dark/light), about | first |
| `exercise-library` | built-in exercises by muscle group (with figures) and search, each with its target; custom exercises with name, target and optional photo | first |
| `routines` | titled routines of exercises, with supersets; every workout starts from one | first |
| `workout-logging` | start a workout from a routine (now or a past date), log sets (weight × reps, or reps only) and supersets, see last time's numbers, finish | first |
| `workout-history` | list of past sessions; open one to see its sets | first |
| `progress-charts` | weight lifted per exercise over time (heaviest weight, volume, personal records), a weekly summary, and total volume on a past workout | first |
| `body-metrics` | log weight, height, body fat %, lean muscle mass; see each over time, bodyweight chart included (moved from `progress-charts`, owner 2026-12-18) | first |
| `data-export` | export all data, including exercise photos, to a file, and import it back | postponed (owner, 2026-12-18: not for now) |

Suggested build order: `settings` → `exercise-library` → `routines` → `workout-logging` → `workout-history` → `body-metrics` → `progress-charts` → `data-export`. Each one builds on the data the one before it creates.

Every workout starts from a routine: there is no empty one-off workout.

## Out of scope for now
- Accounts, cloud sync, any server.
- Public release on Google Play or the App Store.
- Social features, wearables, nutrition tracking.
- Rest timers (dropped by the owner, 2026-12-17).
- Warm-up sets and workout notes (not for now; may come later).
