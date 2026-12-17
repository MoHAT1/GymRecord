# Routines - spec

## Why
In GymR every workout starts from a routine: a titled plan such as "Push day" or "Legs", with its exercises in order. There is no empty one-off workout. Building the routine once makes every workout start in one tap. Supersets, two or more exercises done back to back, are part of the plan, so they're set up here.

## User stories
- As a lifter, I want to create a routine with a title and a list of exercises, so that I can start the same workout every week.
- As a lifter who does supersets, I want to pick two or more exercises and group them as a superset, so that the workout shows them together.
- As a lifter whose program changes, I want to edit a routine (rename it, add, remove or reorder exercises), so that it matches what I actually do.
- As a lifter, I want to delete a routine I no longer use, without losing the workouts I did with it.

## Scope
- In:
  - **Workout tab:**
    - It lists your routines. Each shows its title and how many exercises it has.
    - There is a Create routine button.
    - With no routines yet, an empty state explains that a routine is needed to start a workout.
  - **Routine editor:**
    - title: required
    - exercises: at least one, added with the exercise picker from `exercise-library` (search and muscle-group filter)
    - Exercises can be reordered and removed.
    - The same exercise can't be added twice to one routine.
  - **Supersets:**
    - Add superset asks you to select two or more exercises. They are added as one superset block, shown grouped and labelled "Superset".
    - A superset can be ungrouped back into separate exercises.
    - It moves as one block when reordering.
    - It can be edited in place: exercises can be added to it, taken out of it, or removed. When it drops below 2 exercises it is cancelled, and the exercise left becomes a regular exercise.
  - **Removing** an exercise from the routine asks for confirmation first.
  - **Edit:** opening a routine lets you change everything above.
  - **Delete:** asks for confirmation. Workouts already done with the routine keep their own copy of its title and exercises (see `workout-logging`).
  - Everything works offline and is kept after the app closes. Full Arabic and right-to-left support.
- Out (not this feature):
  - Starting and logging a workout: `workout-logging`. That feature also lets you make supersets during a workout, for that day only.
  - Target sets and reps per exercise: sets and reps are logged during the workout, not planned in the routine (owner's decision).
  - Rest timers: dropped by the owner.
  - Copying a routine, or sharing one with a friend.
  - Folders or categories of routines.

## Acceptance criteria
Each one testable on a phone in under a minute.

1. With no routines, the Workout tab shows an empty state and a Create routine button.
2. Creating "Push day" with Bench press, Overhead press and Triceps pushdown, then saving, lists "Push day - 3 exercises" on the Workout tab.
3. Saving is blocked while the title is empty or there are no exercises. Adding an exercise that's already in the routine isn't possible.
4. In the editor, moving Overhead press above Bench press changes the order, and removing Triceps pushdown takes it out. Both changes are kept after saving.
5. Tapping Add superset and selecting Lateral raise and Face pull adds them as one block labelled "Superset". Choosing fewer than two exercises can't confirm the superset.
6. Moving a superset moves both of its exercises together. Ungrouping it turns them back into two separate exercises.
7. Deleting a routine asks for confirmation, then removes it from the Workout tab.
8. After force-closing the app and reopening it, all routines, with their order and supersets, are still there. In Arabic, the Workout tab and the editor are in Arabic and right to left.

Automated in 03_build (not a phone check):
- A superset always has at least two exercises. Removing exercises from a superset until one is left turns it back into a single exercise.
- Exercise order is kept exactly as saved.

## Data
- **routine (new table)**, replacing the planned `routines` feature's tables:
  - `id`, `title`, `created_at`, `updated_at`
- **routine_exercise (new table):**
  - `id`, `routine_id`, `exercise_id`, `position`
  - `superset_group`: empty for a single exercise. Exercises in one routine that share a value form one superset.
- Reads **exercise** (from `exercise-library`).

## Depends on
- `exercise-library`: its exercise list and picker.

## Decided (owner, 2026-12-17)
- Routines don't store target sets or reps. They're logged during the workout.
- Supersets can be made both in the routine editor (this feature) and during a workout (`workout-logging`).
- Added in 02_design (owner, 2026-12-17):
  - Supersets are edited in place (add, take out, remove) without ungrouping them first. Below 2 exercises a superset is cancelled automatically.
  - Removing an exercise asks for confirmation.
  - Deleting a custom exercise takes it out of every routine that has it, after a warning.

## Open questions
None. Spec approved by the owner on 2026-12-17.
