---
status: decided
---
# Product - what GymR is and what ships first

## Vision
GymR: a gym tracker for Android and iOS. Log workouts fast between sets, and see your strength and body change over time.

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
| `workout-logging` | start a session, pick exercises (built-in list plus custom ones), log sets (weight × reps), finish | first |
| `workout-history` | list of past sessions; open one to see its sets | first |
| `progress-charts` | bodyweight over time, and weight lifted per exercise over time (best set, volume, personal records) | first |
| `body-metrics` | log weight, height, body fat %, lean muscle mass; see each over time | first |
| `settings` | weight unit (kg/lb), height unit (cm/ft-in), language (English/Arabic), theme (dark/light), about | first |
| `data-export` | export all data to a file, and import it back | first |
| `rest-timer` | countdown between sets, with an alert | later |
| `routines` | save a workout as a template and start from it | later |

Suggested build order: `settings` → `workout-logging` → `workout-history` → `body-metrics` → `progress-charts` → `data-export`. Each one builds on the data the one before it creates.

## Out of scope for now
- Accounts, cloud sync, any server.
- Public release on Google Play or the App Store.
- Social features, wearables, nutrition tracking.
