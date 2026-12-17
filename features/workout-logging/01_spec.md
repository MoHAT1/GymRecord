# Workout logging - spec

## Why
Logging is the core of GymR: history, progress charts and export all read the workouts recorded here. Every workout starts from a routine. Between sets you have sweaty hands and about a minute, so logging a set has to take one or two taps. Seeing what you lifted last time tells you what to aim for. A logged set must never be lost, even if the phone dies mid-workout. A workout you forgot to log can be entered afterwards for the day it happened.

## User stories
- As a lifter, I want to start a workout from one of my routines in one tap, so that its exercises are ready to log.
- As a lifter, I want to see my numbers from the last time I did an exercise, so that I know what to beat.
- As a lifter, I want to log each set as weight × reps (or just reps for bodyweight exercises), with the next set already filled in with the last one's numbers, so that a repeat set is a single tap.
- As a lifter doing a superset, I want to log one round across all of its exercises together, so that the log matches how I train.
- As a lifter whose machine is taken, I want to add a different exercise to today's workout only, so that my routine stays as it is.
- As a lifter who decides on the spot to pair two exercises, I want to make a superset during the workout, so that I can log them together today.
- As a lifter who made a typo, I want to edit or delete a set, so that my log is accurate.
- As a lifter whose phone died or whose app closed, I want my workout still there when I reopen it, so that I never lose sets.
- As a lifter who forgot to log yesterday, I want to enter a workout for a past date, so that my history and charts are complete.

## Scope
- In:
  - **Starting:**
    - Each routine on the Workout tab has a Start button. It asks Now or Earlier date.
    - There is no way to start a workout without a routine.
  - **The workout copies the routine** at the moment it starts: its title, its exercises in order, and its supersets. Editing or deleting the routine later never changes a workout already done.
  - **One workout in progress at a time.** While one is in progress, the Workout tab shows it first. It stays in progress until it is finished or discarded, even across app restarts.
  - **Timer:** a workout started Now shows a timer of how long it has been running.
  - **Past date:**
    - You pick the date and start time.
    - No timer is shown.
    - At Finish you set the end time. It starts at 1 hour after the start time, and you can change it.
  - **Last time:**
    - Each exercise shows the sets from the most recent finished workout that included it, from any routine, e.g. "Last: 80 kg × 8, 8, 6".
    - It shows nothing if the exercise has never been done.
    - The weights are shown in the current unit.
    - Exercises inside a superset don't show it, for now (owner's decision).
  - **Changing today's workout only.** These never change the routine:
    - Add exercise: adds any exercise from the exercise picker (search and filter) to today's workout.
    - Make superset: asks you to select two or more of today's exercises and groups them.
    - Ungroup: turns a superset back into separate exercises. A superset that already has logged rounds can't be ungrouped.
  - **Logging sets:**
    - Each exercise has its own numbered list of sets (Set 1, Set 2, …).
    - A weight × reps exercise takes a weight and a whole number of reps.
      - The weight is typed in the weight unit chosen in Settings and saved exactly as typed, with that unit (storage rule).
      - Decimals are allowed (e.g. 102.5, 1.25).
    - A reps-only exercise (plain bodyweight) takes reps only.
    - **The first set is not pre-filled** (owner's decision).
    - After a set is added, the input for the next set is pre-filled with that set's weight and reps.
  - **Supersets:**
    - A superset's exercises are shown together in one block.
    - Add round logs one set for each exercise in it, each with its own weight and reps. Rounds are numbered.
    - After a round, the next round is pre-filled with that round's numbers.
  - **Each set is saved on the phone the moment it's added.** Nothing waits for Finish.
  - **Changing things:**
    - Edit or delete any set; the remaining sets renumber.
    - An exercise can be skipped by logging nothing for it.
  - **Photos:** an exercise's photo, if it has one, is shown as a thumbnail and can be opened full size.
  - **Finish:** asks for confirmation and saves the end time. It isn't available while the workout has no sets.
  - **Discard:** asks for confirmation, then deletes the workout in progress and its sets.
  - **Display:** sets are shown converted to the current weight unit (at most 2 decimals), like every value in the app.
  - Full Arabic and right-to-left support, with Western digits.
- Out (not this feature):
  - Viewing, editing or deleting finished workouts: `workout-history`.
  - Charts and personal records: `progress-charts`.
  - Warm-up sets: maybe later (owner's decision).
  - Workout notes: not for now (owner's decision).
  - Rest timers: dropped (owner's decision).
  - Saving today's added exercises or supersets back into the routine: edit the routine instead.
  - Target sets and reps: the routine doesn't plan them, they're logged here.
  - Cardio and timed exercises.

## Acceptance criteria
Each one testable on a phone in under a minute.

1. Tapping Start on "Push day" and choosing Now opens a workout titled "Push day", with its exercises in the routine's order and a running timer. Finish asks for confirmation and returns the Workout tab to the routine list. Discard on another workout asks for confirmation and deletes it.
2. An exercise done in an earlier finished workout shows "Last: …" with that workout's sets, in the current weight unit. An exercise never done before shows no "Last" line.
3. The first set's inputs start empty. Typing 60 and 8 and tapping Add set shows "Set 1: 60 kg × 8". The inputs then show 60 and 8, so tapping Add set again adds Set 2. Changing Set 2's reps to 6 updates it, and deleting Set 1 leaves one set, renumbered "Set 1: 60 kg × 6".
4. Pull-up asks only for reps and shows "Set 1: 12 reps". Weighted pull-up asks for the added weight and reps.
5. In a superset of Lateral raise and Face pull, Add round logs one set for each exercise with its own numbers, shown as "Round 1". The next round is pre-filled with Round 1's numbers.
6. During a workout, adding Cable fly and making a superset of two of the routine's exercises both show in today's workout. Opening the routine in the editor afterwards shows it unchanged.
7. After logging two sets, force-closing the app and reopening it shows the same workout in progress, with both sets and the timer still counting from the original start.
8. Tapping Start, choosing Earlier date and picking yesterday at 18:00 opens the workout with no timer. After a set is logged, Finish offers an end time of 19:00, which can be changed to 19:30. The workout is saved with yesterday's date and those times.

Automated in 03_build (not a phone check):
- A set's weight is saved exactly as typed, with the unit chosen at the time: 102.5 kg is saved as 102.5 + `kg`. It shows 225.97 lb when lb is chosen and exactly 102.5 kg when kg is chosen again.
- Reps must be a whole number of 1 or more, and weight must be 0 or more. Invalid input can't be added.
- Starting a workout copies the routine. Editing or deleting the routine afterwards leaves the workout's title and exercises unchanged.
- A past-date workout can't start in the future, and its end can't be before its start.
- Finish isn't available while the workout has no sets.
- Adding an exercise or making a superset during a workout changes only the workout's own copy, never the routine.

## Data
- **workout** (planned → new table):
  - `id`
  - `routine_id` **(new)**: the routine it was started from. Cleared if that routine is deleted.
  - `title` **(new)**: copied from the routine.
  - `started_at`
  - `ended_at`: empty while in progress.
  - `notes`: **(dropped)**, owner decided no workout notes.
- **workout_exercise (new table):**
  - `id`, `workout_id`, `exercise_id`, `position`, `superset_group`
  - Copied from the routine at start.
- **workout_set** (planned → new table):
  - `id`
  - `workout_exercise_id` **(changed: replaces `workout_id` + `exercise_id`)**
  - `position`: the set or round number.
  - `weight_value`: empty for reps-only exercises.
  - `weight_unit`: `kg` or `lb`.
  - `reps`
  - `completed_at`
  - `is_warmup`: **(dropped)**, owner decided no warm-up sets for now.
- Reads **routine**, **routine_exercise**, **exercise**, and `weight_unit` from **settings**.

## Depends on
- `routines`: every workout starts from a routine.
- `exercise-library`: exercise names, targets, photos, and weight × reps or reps-only.

## Decided (owner, 2026-12-17)
- Exercises can be added to today's workout only, without changing the routine.
- Supersets can be made during a workout as well as in the routine editor.
- A past-date workout's end time starts at 1 hour after its start time, and can be changed.
- No "last time" line inside supersets, for now.
- The first set isn't pre-filled. There are no warm-up sets and no workout notes for now.

## Open questions
None. Spec approved by the owner on 2026-12-17.
