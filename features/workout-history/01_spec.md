# Workout history - spec

Final draft, 2026-12-18, with every one of the owner's answers in.

## Why
Every finished workout is saved, but so far there's nowhere to see it. History is where you look back at what you did and when, and check a past session's sets. It's also where you fix a workout after Finish, or remove one logged by accident. Progress charts and personal records read the same workouts later, so the data has to stay correct.

## User stories
- As a lifter, I want to see my past workouts month by month, newest first, so that I know when I trained and what I did.
- As a lifter, I want a calendar that marks the days I trained, so that I can see my consistency at a glance and jump to a day.
- As a lifter, I want to open a past workout and see every set, grouped by exercise and superset, so that I can check exactly what I lifted.
- As a lifter who notices a mistake after finishing, I want to edit a past workout, so that my history and charts stay accurate. That means its sets, its times, and its exercises and supersets.
- As a lifter, I want editing to need a tap on Edit first, so that I can't change a past workout by accident.
- As a lifter who logged a workout by accident, I want to delete it, so that it doesn't count anywhere.

## Scope
- In:
  - **History tab, month by month (owner):**
    - A month bar at the top: ‹ December 2026 ›. It opens on the current month, and the arrows step back and forward. It can't go past the current month.
    - Under it, that month's **calendar**. Days with a finished workout are marked, and today is outlined.
      - Tapping a marked day shows only that day's workouts. Tapping it again, or another day, changes that.
      - Tapping the month name opens a month picker, to jump straight to any earlier month (owner).
    - Under the calendar, the **list** of that month's finished workouts, newest first. Each one shows:
      - its title
      - its date and start time
      - how long it took
      - "3 exercises · 7 sets"
    - Total volume isn't shown; it waits for progress charts (owner).
    - A month with no workouts says so: "No workouts in November 2026".
    - With no finished workouts at all, an empty state has a button that opens the Workout tab.
    - A workout in progress isn't listed; it stays on the Workout tab until it's finished.
  - **Workout detail**, opened from the list. It's read-only until Edit is tapped (owner). It shows:
    - the title, the date, the start and end times, and the duration
    - each exercise in order: its name, its photo or figure, and its sets ("Set 1: 60 kg × 8", or "Set 1: 12 reps")
    - supersets as one block, with numbered rounds
    - every weight in the current unit, with at most 2 decimals
    - **Delete workout**, which asks first
  - **Editing a past workout** (owner: Edit first, bigger changes allowed):
    - **Edit** turns the detail into an editor. Nothing is saved until **Save**.
      - Cancel, Back or ✕ with unsaved changes asks "Discard changes?". With no changes, it closes straight away.
    - **Sets:**
      - Edit a set's weight or reps, or delete it. The sets after it renumber.
      - Add a set to any exercise. It's numbered after the last one.
      - A superset round is added, edited or deleted as a whole.
    - **Times:** change the start date and time, and the end date and time. The end must be after the start, and neither can be in the future.
    - **Exercises:**
      - Add exercises with the exercise picker.
      - Remove an exercise, along with its sets. It asks first.
      - Reorder by dragging, as in the routine editor.
    - **Supersets:**
      - Make a superset, and ungroup one.
      - Add to a superset, and take an exercise out, in place, as in the routine editor.
      - A superset left with one exercise becomes a regular one.
      - Making a superset of exercises that already have sets pairs their sets up by number into rounds: Set 1 + Set 1 is Round 1, and so on. Extra sets on one exercise become rounds with only that exercise, shown with a "–" for the others. Ungrouping goes the other way: each exercise keeps its sets, numbered as they were (owner).
    - **Title:** a past workout can't be renamed. It keeps the routine's title from when it started (owner).
    - **Leftovers:** on Save, an exercise left with no sets is dropped, as at Finish.
    - **Nothing left:** if nothing is left, Save asks "Delete this workout?" (owner: a workout with no exercises is removed).
    - **The routine is never changed** by editing a past workout.
    - **Weights:** an edited weight is saved exactly as typed, with the unit chosen at that moment (storage rule). A weight that isn't touched keeps its original value and unit.
  - **Old data stays readable:**
    - A deleted routine leaves its workouts as they were.
    - A deleted custom exercise (hidden) still shows its name and photo, but can't be added again.
  - Full Arabic and right-to-left support, with Western digits. The calendar's week starts on Sunday in both languages (owner).
- Out (not this feature):
  - Total volume, charts, personal records and best sets: `progress-charts` (owner).
  - "Repeat this workout": every workout starts from a routine (owner).
  - Search by name or exercise, and filtering by routine.
  - Renaming a past workout (owner).
  - Export: `data-export`.

## Acceptance criteria
Each one testable on a phone in under a minute.

1. After finishing "Push day" today, the History tab opens on this month. Today is marked in the calendar, and the list shows "Push day" at the top with today's date, its start time, its duration and "3 exercises · 7 sets". A workout in progress isn't listed, and with no finished workouts the empty state's button opens the Workout tab.
2. Tapping ‹ shows last month, with its own marked days and only its workouts. A month with none says "No workouts in November 2026". Tapping a marked day lists only that day's workouts.
3. Opening "Push day" shows its date, start and end times, and each exercise in order with its sets ("Set 1: 60 kg × 8"). Pull-up shows "Set 1: 12 reps", a superset shows its rounds, and with lb chosen the weights show in lb (60 kg → 132.28 lb).
4. The detail can't be changed until Edit is tapped. After changing something, Cancel asks "Discard changes?", and discarding leaves the workout as it was.
5. In Edit:
   - Set 2's reps are changed from 8 to 6, Set 1 is deleted, and a set is added to Bench press.
   - After Save, the sets are renumbered and still there after force-closing the app.
   - The next workout's "Last:" line shows the change.
6. In Edit:
   - The start is moved to the day before and the end to 1 hour after it. After Save, the workout is listed under that day.
   - An end before the start, or a time in the future, can't be saved.
7. In Edit:
   - Cable fly is added, Overhead press is removed, two exercises are made into a superset, and Bench press is dragged to the end.
   - After Save, the detail shows exactly that, and the routine "Push day" is unchanged.
   - Removing every exercise and tapping Save asks to delete the workout.
8. Delete workout asks first, then removes the workout from the list and the calendar. "Last:" for its exercises falls back to the workout before it.

Automated in 03_build (not a phone check):
- Only finished workouts are listed, newest start first. A month shows only workouts that started in it, in the phone's time zone.
- The calendar marks exactly the days with a finished workout.
- Weights show in the current unit with at most 2 decimals. An edited weight is saved exactly as typed, with its unit. One left untouched keeps its original value and unit.
- Deleting a set renumbers the sets after it. Deleting a round deletes one set from each exercise in it.
- Save writes every change in one go, or none if it fails. Exercises left with no sets are dropped.
- Deleting a workout deletes its exercises and sets, and nothing else. Editing never changes a routine.
- A past workout's start and end can't be in the future, and the end must be after the start.

## Data
- Reads **workout** (finished only: `ended_at` set), **workout_exercise**, **workout_set**, **exercise** (hidden ones too, for names and photos), and `weight_unit` from **settings**.
- Writes, all on Save, in one transaction:
  - **workout**: `started_at` and `ended_at`, or the whole row on delete. Never `title`.
  - **workout_exercise**: add, remove, `position`, `superset_group`.
  - **workout_set**: add, edit, delete, renumber.
- No new tables or fields.

## Depends on
- `workout-logging`: the workouts and sets, and its set and round editing.
- `routines`: the drag-to-reorder list and the superset rules.
- `exercise-library`: the exercise picker.
- `settings`: the weight unit.

## Decided (owner, 2026-12-18)
- Month headings: yes. No total volume for now; it waits for progress charts.
- Adding a forgotten set or round to a past workout: yes.
- Changing a past workout's start and end: yes.
- Bigger changes in a past workout are allowed: add and remove exercises, supersets, reorder.
- A workout with no exercises left is removed from history.
- History has a calendar and a month filter.
- No "repeat this workout".
- Past workouts open read-only, and an Edit button is needed before anything can change.
- A past workout can't be renamed.
- Making a superset from exercises with sets pairs their sets up by number into rounds; ungrouping keeps each exercise's sets.
- A month picker opens from the month name.
- The calendar's week starts on Sunday, in English and Arabic.

## Open questions
None.
