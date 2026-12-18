# Workout history - build notes

## What changed
**Routes and screens**
- `app/src/app/history/` (new; replaces `app/src/app/history.tsx`): the History tab is now a stack. Its screens:
  - `_layout.tsx`: the stack.
  - `index.tsx`: the History tab: month bar, calendar, day chip, and the month's workout cards. It also has the "No workouts yet" empty state, whose button opens the Workout tab.
  - `[id].tsx`: Workout detail, read-only, with Edit and Delete workout.
  - `edit/[id].tsx`: Edit workout.
  - `pick.tsx` and `new-exercise.tsx`: the Exercise picker and New exercise on the History stack, so adding an exercise doesn't switch tabs.

  **Expo Router concept:** a folder with a `_layout.tsx` that returns a `<Stack>` is a tab whose screens open on top of each other. Here the tab is called `history` and its address is `/history`.
- `app/src/components/WorkoutEditor.tsx` (new): Edit workout.
  - Times use four Date / time rows. Changing the start date moves the end with it.
  - Cards can be dragged; their sets and rounds show, with "+ Add set" and "+ Add round".
  - Supersets can be made, ungrouped, added to and taken apart. Exercises can be added or removed.
  - Leaving with changes asks "Discard changes?". Delete on save opens when nothing is left.
  - Every change only edits a draft in memory; Save writes it.
- `app/src/components/Calendar.tsx` (new): Month bar, Calendar (Sunday first) and the Month picker sheet.
- `app/src/components/HistoryCards.tsx` (new): the read-only cards. Rounds show "–" for an exercise with no set in that round. Also the set and round rows the editor reuses.
- `app/src/components/AddSetSheet.tsx` (new): Add set / Add round, filled in with the last set.
- `app/src/components/ExercisePickerScreen.tsx` (new): the Exercise picker as a component, moved out of `(workout)/routines/pick.tsx`. It's now used by both stacks. Exercises already in a workout show "In workout" instead of "In routine".
- `app/src/components/WorkoutSheets.tsx`: Make superset takes its own hint. When a picked exercise already has sets, it adds "Their sets pair up into rounds by number".
- `app/src/components/ExerciseBrowser.tsx`: the "already in the list" badge text can be changed.

**Logic and data**
- `app/src/lib/history.ts` (new): the rules, with no React or database in them.
  - Months and the calendar.
  - The editing draft: edit, add and delete sets and rounds, and change the exercises.
  - `finalDraft`: what Save writes.
  - Times validation.
- `app/src/lib/workoutText.ts`: month name ("December 2026"), short and long dates, duration ("1 h 12 min"), time range ("23:30 – Fri 18 Dec 00:40"), and counts ("3 exercises · 7 sets").
- `app/src/db/workoutRepo.ts`:
  - `getWorkout` now returns `endedAt`.
  - New: `listFinishedWorkouts`, `saveWorkoutEdit` (one transaction; refuses bad times and an empty workout) and `deleteWorkout` (finished workouts only).
- `app/src/lib/pickSession.ts`: a `history` purpose, and `takeResultFor(purpose)`, so a result goes back only to the screen that asked for it.
- `app/src/i18n/en.json` and `ar.json`: a `history` section; `dates.months`, `dates.weekdayLetters` and `dates.monthYear`; `picker.inWorkout`. The Arabic needs the owner's review.

**Tests and shared docs**
- `app/testing/nodeSqliteMock.ts` (new): the node:sqlite stand-in, shared by both database test files.
- `_shared/design-system.md`: Month bar, Calendar, Month tile and Filter chip.
- `_shared/tech-stack.md`: tab folders and shared screens; the test helper.

## Tests added
**`__tests__/history.test.ts`**
- "a month lists only workouts that started in it, newest start first": automated list. Also checks that a workout ending after midnight stays on its first day.
- "the calendar marks exactly the days with a finished workout", "tapping a day shows only that day": AC 2.
- "weeks start on Sunday": owner's decision. December 2026 starts on a Tuesday.
- "the Month picker…", "stepping months…": AC 2.
- Text in English and Arabic: AC 1 and AC 2, e.g. "No workouts in November 2026", "1 h 12 min", "ساعة واحدة و12 دقيقة" and "3 exercises · 7 sets".
- Editing sets: AC 5, and the automated renumbering and round rules.
- Exercises and supersets: AC 7. Covers pairing into rounds, ungrouping, gaps closing, empty exercises being dropped, and changes being noticed (AC 4).
- Times: AC 6. Covers the end moving with the start, and the validation rules.

**`__tests__/historyDb.test.ts`**
- "only finished workouts, newest start first, with their counts": AC 1.
- "Set 2 changed to 6 reps, Set 1 deleted, a set added…": AC 5, including "Last:" following the change.
- "an edited weight is saved as typed with its unit; an untouched one keeps…": the storage rule.
- "deleting a round deletes one set from each exercise in it": automated.
- "moving the start to the day before…" and "an end before the start, or a time in the future, can't be saved": AC 6.
- "add, remove, make a superset and drag; the routine is unchanged": AC 7.
- "an exercise left with no sets is dropped on Save; with nothing left, Save is refused": AC 7.
- "a save that fails halfway changes nothing": automated (all or nothing).
- "removes the workout with its exercises and sets, and nothing else; Last falls back": AC 8.
- "doesn't delete the workout in progress".

## Data model changes
No new tables or fields. `_shared/data-model.md` now describes how `workout-history` writes past workouts:
- Save writes everything in one transaction.
- Sets keep their numbers in supersets and close any gaps in regular exercises.
- Added sets get the workout's end time.
- Delete removes only the workout's own rows.
- Workouts are grouped into months in the phone's time zone.

## How to try it
1. Start the dev server from `app/` with `npx expo start` and open the app in Expo Go.
2. **History tab:** finish a workout on the Workout tab, then open **History**.
   - The month bar shows this month and today has a ring. The workout's day has a dot, and its card is first in the list.
   - Tap ‹ for last month, or tap the month name to open the month picker.
   - Tap a day with a dot to show only that day's workouts. Tap it again, or the chip's ✕, to see the whole month again.
3. **Detail:** tap a card. The detail is read-only.
4. **Edit:** tap **Edit**.
   - Change times, tap a set to edit or delete it, use "+ Add set", drag cards by ≡, use **Add exercise** and **Make superset**, then **Save**.
   - Tap ✕ after changing something to see "Discard changes?".
5. **Delete:** **Delete workout** on the detail asks first, then goes back to the list.
6. **Arabic:** switch the language in Settings to check the Arabic text and the right-to-left layout.

## Known limitations
- **Rounds with a "–":** the empty place can't be filled in on its own. Add a round, or delete the round and add it again.
- **Moving the start:** only the start date moves the end along. Changing the start time doesn't, so the end may need fixing after it.
- **Month picker range:** it opens on the year being shown, and it goes back only as far as the oldest workout's year.
- **iOS:** not tested yet (no iPhone). On iOS the date and time pickers sit in their rows, as in workout logging.
