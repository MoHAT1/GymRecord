---
status: draft
---
# Data model - GymRecord's entities

Draft: tables marked *planned* are confirmed when their feature is specced. 03_build changes this file in the same commit as the code that changes the data. Everything lives in one SQLite database on the phone (`gymr.db`); migrations are in `app/src/db/database.ts`.

## Storage rule
Every weight and length is stored **exactly as typed, with its unit** (value + unit), and never rounded. It is converted only for display, to the unit chosen in Settings, with at most 2 decimals (`app/src/lib/units.ts`). Heights typed in feet and inches are stored as total inches with unit `ft_in` (5 ft 10 in = 70).

## Tables
| Table | Fields | Feature | State |
|---|---|---|---|
| settings | id (always 1), weight_unit (`kg`/`lb`, default `kg`), height_unit (`cm`/`ft_in`, default `cm`), language (`en`/`ar`, default `en`), theme (`dark`/`light`, default `dark`), goal_weight_value and goal_weight_unit (`kg`/`lb`; both empty when there's no goal; migration 5) | `settings`, `body-metrics` (goal) | built (migrations 1, 5) |
| app_state | key, value | `settings` (internal flags, not user data, e.g. open Settings after a language restart) | built (migration 1) |
| exercise | id, builtin_key (unique; built-in only), name (custom only, as typed), muscle_group (one of 12, below), is_compound, target (custom only, optional), logs_weight (false = reps only), photo_path (optional, relative to the app's documents folder), is_custom, is_hidden (a deleted custom exercise that had been logged; migration 4) | `exercise-library`, `workout-logging` | built (migrations 2, 4) |
| routine | id, title (trimmed, up to 60 characters), created_at, updated_at (ISO 8601 UTC text) | `routines` | built (migration 3) |
| routine_exercise | id, routine_id, exercise_id, position (0, 1, 2… in routine order), superset_group (empty = regular exercise; rows of one routine sharing a number, 1, 2…, form one superset of at least 2) | `routines` | built (migration 3) |
| workout | id, routine_id (cleared if the routine is deleted), title (copied from the routine), started_at, ended_at (empty while in progress; at most one such row, enforced by a unique index), logged_later (1 = entered afterwards for an earlier date: no timer) | `workout-logging`, `workout-history`, `progress-charts` (reads) | built (migration 4) |
| workout_exercise | id, workout_id, exercise_id, position (0, 1, 2…), superset_group (copied from the routine at start; can change during the workout and when a past workout is edited; same numbering as routine_exercise) | `workout-logging`, `workout-history`, `progress-charts` (reads) | built (migration 4) |
| workout_set | id, workout_exercise_id, position (set number 1, 2, 3…; in a superset, the round number, shared by the round's sets), weight_value (empty for reps-only), weight_unit (`kg`/`lb`, as chosen when typed), reps (1 to 999), completed_at | `workout-logging`, `workout-history`, `progress-charts` (reads) | built (migration 4) |
| body_metric | id, measured_at (ISO 8601 with the phone's time zone offset), type, value (as typed), unit; indexed on (type, measured_at) | `body-metrics` | built (migration 5) |

body_metric `type` is one of: `weight` (unit `kg`/`lb`), `height` (unit `cm`/`ft_in`), `body_fat` (unit `%`), `lean_muscle_mass` (unit `kg`/`lb`). Logging several at once writes one row each, with the same `measured_at`, in one transaction. Any number a day; any row can be edited (value, unit, date and time) or deleted at any time. An edited value is saved as typed, in the unit chosen then; one not touched keeps its value and unit. Allowed values: weight, lean muscle mass and the goal 1 to 999.99; body fat 1 to 75; height 50 to 250 cm (20 to 98.43 total inches). No future `measured_at`. Queries are in `app/src/db/bodyRepo.ts`; the rules in `app/src/lib/body.ts`.

Computed, not stored (`body-metrics`):
- **Latest and change:** a metric's latest entry is the one with the latest `measured_at`, and with a tie the higher id. Its change is against the entry just before, in the unit shown now.
- **BMI:** latest weight in kg ÷ (latest height in m)², shown with 1 decimal.
- **Body composition:** of the latest weight, fat = weight × latest body fat %, lean muscle = the latest lean muscle mass, other = the rest. When fat + lean muscle is more than the weight, it isn't drawn.
- **Goal:** "to lose" or "to gain" is the latest weight minus the goal, in the unit shown now; under 0.05 apart is reached.

exercise `muscle_group` is one of: `glutes`, `quads`, `hamstrings`, `calves`, `lats`, `upper_back`, `lower_back`, `triceps`, `biceps`, `chest`, `shoulders`, `core`. Built-in exercises are listed in `app/src/db/builtinExercises.ts` and added (or kept in step) on every launch by `syncBuiltins`; their names and targets are in the translation files, and the other muscles they work (for the figure only) are in that list, not stored. Built-in rows can't be edited apart from `photo_path`, and can't be deleted. Custom rows can be deleted. Deleting one also deletes its `routine_exercise` rows, and a superset left with one exercise has its `superset_group` cleared, so it becomes a regular exercise (`routines`, owner-approved). If a `workout_exercise` points to it, the row is kept with `is_hidden = 1` instead: it leaves the Exercises list and every picker, but workouts keep its name, photo and sets (`workout-logging`, owner 2026-12-18). Otherwise the row is deleted and its photo file goes with it.

A routine's rows are rewritten as a whole on every save (delete, then insert in order), in one transaction. Deleting a routine deletes its `routine_exercise` rows and clears `workout.routine_id`; workouts keep their own copy of the title and exercises.

A workout copies its routine's title, exercises, order and supersets at Start, and never writes back to the routine. Each set is written the moment it's added; nothing waits for Finish. Finish needs at least one set, drops `workout_exercise` rows with no sets, and turns a superset left with one exercise into a regular one. Discard deletes the workout in progress with its rows. Times (`started_at`, `ended_at`, `completed_at`) are ISO 8601 text with the phone's time zone offset, e.g. `2026-12-17T18:00:00.000+03:00`. Queries are in `app/src/db/workoutRepo.ts`; the rules without a database are in `app/src/lib/workout.ts`. The editing rules (supersets of at least 2, no exercise twice, order) live in `app/src/lib/routines.ts`.

**Past workouts (`workout-history`, no new tables or fields).** History lists only finished workouts (`ended_at` set). It groups them by the month and day their `started_at` falls on in the phone's time zone, so a workout from 23:30 to 00:40 counts on its first day. Editing a past workout writes everything on Save, in one transaction (`saveWorkoutEdit`):
- **workout:** `started_at` and `ended_at`. The start and end can't be in the future, and the end must be after the start. `title` and `routine_id` are never written, and the routine itself is never touched.
- **workout_exercise:** rows are added, removed, reordered and regrouped. Rows with no sets are dropped, as at Finish.
- **workout_set:** sets are added, edited, deleted and renumbered.
  - A regular exercise's sets are numbered 1, 2, 3… with no gaps.
  - In a superset, sets keep their numbers, so making a superset pairs Set 1s into Round 1, and so on (owner). A round can then have no set for one of its exercises.
  - A set added afterwards gets the workout's `ended_at` as its `completed_at`.
  - An edited weight is saved as typed, with the unit chosen then. A weight not touched keeps its value and unit.
- **Nothing left:** a workout left with no sets isn't saved; the screen offers to delete it instead.

Deleting a finished workout (`deleteWorkout`) deletes its `workout_exercise` and `workout_set` rows, and nothing else. "Last" in workout logging reads finished workouts, so these edits and deletes show there straight away. The draft and month rules are in `app/src/lib/history.ts`.

Exercise photos are JPEG files in `photos/` under the app's documents folder (square, at most 1600 × 1600), not database rows: `data-export` must include them.

Computed, not stored (`progress-charts`, no new tables or fields). Progress reads every set of every finished workout with its workout's start (`listProgressSets`) and works the rest out each time a screen comes into view, so History's edits and deletes show straight away. The rules are in `app/src/lib/progress.ts`:
- Each weight is converted to the unit chosen in Settings before comparing or adding; the saved value and unit never change. Reps-only sets never count toward weight, 1RM or volume.
- **Training volume** (weight × reps summed): per workout (shown on the workout detail) and per week (weeks start on Sunday; a workout counts in the week its start day falls in).
- **Best set**: the highest weight, and with a tie the most reps at it; reps-only exercises, the most reps in a set.
- **Personal records**, all time: heaviest weight, best estimated 1RM (Epley: weight × (1 + reps ÷ 30); one rep is the weight), most reps in a set, most volume in a workout; reps-only: most reps in a set, most total reps in a workout. With a tie, the earlier workout keeps the record.

Export (`data-export`) writes every table to one JSON file with a format version, so an export can be imported back.

Rest timers were dropped by the owner (2026-12-17), so settings gets no rest default. Warm-up sets and workout notes are not stored for now (`workout.notes` and `workout_set.is_warmup` were dropped from the plan).
