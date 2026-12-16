---
status: draft
---
# Data model - GymR's entities

Draft: tables marked *planned* are confirmed when their feature is specced. 03_build changes this file in the same commit as the code that changes the data. Everything lives in one SQLite database on the phone (`gymr.db`); migrations are in `app/src/db/database.ts`.

## Storage rule
Every weight and length is stored **exactly as typed, with its unit** (value + unit), and never rounded. It is converted only for display, to the unit chosen in Settings, with at most 2 decimals (`app/src/lib/units.ts`). Heights typed in feet and inches are stored as total inches with unit `ft_in` (5 ft 10 in = 70).

## Tables
| Table | Fields | Feature | State |
|---|---|---|---|
| settings | id (always 1), weight_unit (`kg`/`lb`, default `kg`), height_unit (`cm`/`ft_in`, default `cm`), language (`en`/`ar`, default `en`), theme (`dark`/`light`, default `dark`) | `settings` | built (migration 1) |
| app_state | key, value | `settings` (internal flags, not user data, e.g. open Settings after a language restart) | built (migration 1) |
| exercise | id, name, muscle_group, equipment, is_custom | `workout-logging` (built-in list plus the user's own) | planned |
| workout | id, started_at, ended_at, notes | `workout-logging` | planned |
| workout_set | id, workout_id, exercise_id, position, weight_value, weight_unit, reps, is_warmup, completed_at | `workout-logging` | planned |
| body_metric | id, measured_at, type, value, unit | `body-metrics` | planned |

body_metric `type` is one of: `weight` (unit `kg`/`lb`), `height` (unit `cm`/`ft_in`), `body_fat` (unit `%`), `lean_muscle_mass` (unit `kg`/`lb`). Height usually changes rarely; the latest value is used.

Computed, not stored:
- Personal records and best sets: from workout_set.
- Training volume (weight × reps summed): from workout_set, converted to one unit first.

Export (`data-export`) writes every table to one JSON file with a format version, so an export can be imported back.

Later features will add: routine and routine_exercise (`routines`), `default_rest_seconds` in settings (`rest-timer`).
