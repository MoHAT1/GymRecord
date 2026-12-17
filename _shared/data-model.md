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
| exercise | id, builtin_key (unique; built-in only), name (custom only, as typed), muscle_group (one of 12, below), is_compound, target (custom only, optional), logs_weight (false = reps only), photo_path (optional, relative to the app's documents folder), is_custom | `exercise-library` | built (migration 2) |
| routine | id, title (trimmed, up to 60 characters), created_at, updated_at (ISO 8601 UTC text) | `routines` | built (migration 3) |
| routine_exercise | id, routine_id, exercise_id, position (0, 1, 2… in routine order), superset_group (empty = regular exercise; rows of one routine sharing a number, 1, 2…, form one superset of at least 2) | `routines` | built (migration 3) |
| workout | id, routine_id (cleared if the routine is deleted), title (copied from the routine), started_at, ended_at (empty while in progress) | `workout-logging` | planned |
| workout_exercise | id, workout_id, exercise_id, position, superset_group (copied from the routine at start; can change during the workout) | `workout-logging` | planned |
| workout_set | id, workout_exercise_id, position, weight_value (empty for reps-only), weight_unit, reps, completed_at | `workout-logging` | planned |
| body_metric | id, measured_at, type, value, unit | `body-metrics` | planned |

body_metric `type` is one of: `weight` (unit `kg`/`lb`), `height` (unit `cm`/`ft_in`), `body_fat` (unit `%`), `lean_muscle_mass` (unit `kg`/`lb`). Height usually changes rarely; the latest value is used.

exercise `muscle_group` is one of: `glutes`, `quads`, `hamstrings`, `calves`, `lats`, `upper_back`, `lower_back`, `triceps`, `biceps`, `chest`, `shoulders`, `core`. Built-in exercises are listed in `app/src/db/builtinExercises.ts` and added (or kept in step) on every launch by `syncBuiltins`; their names and targets are in the translation files, and the other muscles they work (for the figure only) are in that list, not stored. Built-in rows can't be edited apart from `photo_path`, and can't be deleted. Custom rows can be deleted (their photo file goes with them). Deleting one also deletes its `routine_exercise` rows, and a superset left with one exercise has its `superset_group` cleared, so it becomes a regular exercise (`routines`, owner-approved). `workout-logging` must decide what it does to a `workout_exercise` that points to it (for example, past workouts keep it, hidden from the list), and change the delete to match.

A routine's rows are rewritten as a whole on every save (delete, then insert in order), in one transaction. Deleting a routine deletes its `routine_exercise` rows; workouts keep their own copy (`workout-logging`). The editing rules (supersets of at least 2, no exercise twice, order) live in `app/src/lib/routines.ts`.

Exercise photos are JPEG files in `photos/` under the app's documents folder (square, at most 1600 × 1600), not database rows: `data-export` must include them.

Computed, not stored:
- Personal records and best sets: from workout_set.
- Training volume (weight × reps summed): from workout_set, converted to one unit first.

Export (`data-export`) writes every table to one JSON file with a format version, so an export can be imported back.

Rest timers were dropped by the owner (2026-12-17), so settings gets no rest default. Warm-up sets and workout notes are not stored for now.
