# Workout logging - build notes

Built on 2026-12-18 to the approved spec and design, with all nine of the owner's approved choices.

## What changed

### Screens (in `app/src/app/`)
- `(workout)/index.tsx`, the **Workout tab**:
  - The **In progress** card comes first, with a live timer (or "Yesterday, 18:00"), the number of sets, and **Continue**.
  - Each routine card has a **▶ Start** button. It looks dimmed while a workout is in progress, and tapping it then opens the "A workout is in progress" sheet.
  - The **Start sheet** offers Now or Earlier date. The **Earlier date sheet** has date and time rows that open the phone's own pickers.
  - **Create routine** becomes an outlined button once there are routines.
- `(workout)/workout/[id].tsx` (new): the **Workout screen**, at `/workout/<id>`.
- `(workout)/routines/pick.tsx`: opened from a workout, the picker is titled "Add to workout".
- `(workout)/exercises/[id].tsx`: the delete sheet of a custom exercise that has been logged says "It will be taken out of the exercise list. Workouts you've logged with it stay in your history." Its photo is kept.
- `_layout.tsx` (root): the tab bar hides while the Workout screen is open (see `fullScreen.ts`).

### Components (in `app/src/components/`)
- **`WorkoutSession.tsx`** (new): the Workout screen.
  - **Cards:** exercise cards (with the "Last" line) and superset blocks (with rounds). The current card has a blue outline.
  - **Logging panel:** pinned at the bottom.
  - **Bottom of the list:** Add exercise, Make superset and Discard workout.
  - **Loading:** it reloads whenever it comes back into view. On the way, it adds anything picked in the Exercise picker, and the first new exercise becomes current.
- **`WorkoutSheets.tsx`** (new): the Edit set / Edit round sheet (with its delete confirmation), the Make superset sheet and the Finish sheet. The weight and reps steppers (`SetFields`) live here too.
- **`NumberStepper.tsx`** (new): − / number / +, in big and compact sizes. Tapping the number opens the number keyboard. Arabic digits typed on an Arabic keyboard become Western ones.
- **`DateTimeRow.tsx`** (new): a row that opens the phone's date or time picker (Android dialog; on iOS the picker sits in the row).
- **`SelectionCircle.tsx`** (moved out of `ExerciseBrowser.tsx`) so the Make superset sheet can use it too.

### Logic
- **`src/lib/workout.ts`** (new): the rules as plain functions:
  - parsing and checking typed numbers, and the steppers
  - pre-fill, set and round numbers
  - which card is current
  - the "Last" line's groups
  - the timer, and the past-date defaults and checks
  - how dates are named
- **`src/lib/workoutText.ts`** (new): the same in words: "60 kg × 8", "Last: 80 kg × 8, 8, 6", "Yesterday, Thu 17 Dec", "6:00 PM".
- **`src/lib/routines.ts`**: two new rules, used by Make superset and Ungroup during a workout:
  - `groupInPlace` puts the new superset where the topmost picked exercise was, in pick order.
  - `ungroupContaining` ungroups the superset that holds a given exercise.
- **`src/lib/pickSession.ts`**: a request can say it's for a workout.
- **`src/lib/clock.ts`** (new): a clock that ticks every second for the timer, and the phone's 12/24-hour setting.
- **`src/lib/fullScreen.ts`** (new): `useHideTabBar()`.
- **`src/db/workoutRepo.ts`** (new):
  - **Start** copies the routine, in one transaction, and refuses a second workout in progress.
  - **Sets and rounds:** add sets (a round is one set per exercise, all with the same number), edit sets, and delete a set or round (later ones renumber).
  - **Today's exercises:** saving them after Add exercise, Make superset or Ungroup touches only the workout.
  - **Finish** drops exercises with no sets. **Discard** deletes the workout.
  - **"Last" time** and a count of the workouts using an exercise.
- **`src/db/exerciseRepo.ts`**:
  - The Exercises list and pickers leave out hidden exercises. `listAllExercises()` includes them, for workouts.
  - Deleting a logged custom exercise hides it instead.
- **`src/db/routineRepo.ts`**: deleting a routine clears its workouts' link to it.

### Translations
- New `workout` and `dates` sections in `en.json` and `ar.json`, plus `exerciseLibrary.deleteLogged`.
- Arabic plural forms for sets ("مجموعتان", "5 مجموعات"), reps ("12 تكرارًا") and minutes.
- A workout is "جلسة" in Arabic (as in the routines text), so "التمرين" stays the word for an exercise.
- Arabic month and day names are written out ("الخميس 17 ديسمبر"), with Western digits.

### Packages added
- `@react-native-community/datetimepicker` 9.2.1: the phone's own date and time pickers. Included in Expo Go.
- `expo-localization` 58.0.5: tells whether the phone uses a 12- or 24-hour clock. Included in Expo Go.
- `npm audit` is unchanged: 25 moderate, as before (see `exercise-library` build notes).

### Shared files updated
- `_shared/data-model.md`:
  - `workout`, `workout_exercise` and `workout_set` are built (migration 4).
  - Two new fields: `workout.logged_later` and `exercise.is_hidden`.
  - What Start, Finish and Discard do, and what deleting an exercise or a routine does now.
- `_shared/design-system.md`: Logging panel, Number stepper (compact), Current outline, the Set row without a check, and the Date / time row.
- `_shared/tech-stack.md`: the date/time packages, full-screen screens, and database tests on `node:sqlite`.

## Tests added
**`__tests__/workoutDb.test.ts`** (new, 18 tests) runs the real migrations and queries against Node's built-in SQLite, standing in for the phone's:
- **Database:** migrates to version 4 with the three workout tables.
- **AC 1 and the spec:**
  - Start copies "Push day" with its order and superset.
  - Editing or deleting the routine afterwards leaves the workout unchanged; only its link is cleared, and it stays in progress.
  - A second workout in progress is refused, by the app and by the database itself.
  - Finish is refused with no sets.
  - Finish saves, and drops exercises with no sets.
  - Discard deletes everything.
- **AC 3:**
  - The first set starts empty, and Set 2 is pre-filled with 60 and 8.
  - After editing Set 2 to 6 reps and deleting Set 1, one set is left: "Set 1, 60 kg × 6".
  - 102.5 kg is stored as `102.5` + `kg`, shows 225.97 lb, and shows exactly 102.5 kg again.
- **AC 4:** Pull-up is stored with reps and no weight.
- **AC 5:**
  - Add round logs one set per exercise as Round 1, and Round 2 is pre-filled from it.
  - Deleting Round 1 renumbers Round 2.
- **AC 6:** adding an exercise and making a superset mid-workout keep the logged sets, and leave the routine unchanged.
- **AC 7:** the workout in progress, both sets and the exact start time read back.
- **AC 8:** yesterday 18:00 to 19:30 is stored as such, marked as logged later.
- **AC 2:**
  - "Last" comes from the most recent finished workout from any routine, and exercises never done have none.
  - A past-date workout sees only what came before it.
- **Deleting a custom exercise:**
  - Never logged: deleted.
  - Logged: hidden, gone from the list and its routines, and kept in the workout.
  - Built-in: still can't be deleted.

**`__tests__/workout.test.ts`** (new, 25 tests):
- **Typed numbers:** decimals, `,` and Arabic digits, no negatives, reps 1–999. Invalid input can't be added. The weight is saved as typed, with the unit chosen at that moment.
- **Steppers:** 2.5 kg / 5 lb / 1 rep, never below 0 or 1. On an empty stepper, + starts at one step and − does nothing.
- **AC 3 / 5:** pre-fill in the current unit, set and round numbers, and reps-only pre-fill.
- **AC 7:** the current card after reopening, and the timer format (42:13, 1:02:13).
- **AC 6:** Make superset in place and in pick order, the 2-exercise minimum, Ungroup.
- **AC 8:**
  - The Earlier date default and the 1-hour end default (or now, if that's sooner).
  - Start not in the future. End after the start and not in the future.
  - Times keep the phone's offset.
  - Date names, and the 12/24-hour clock.
- **Text in English and Arabic:**
  - English: "60 kg × 8", "12 reps", "1 rep", "Last: 80 kg × 8, 8, 6", "Last: 40 kg × 10, 10 · 35 kg × 8", "Yesterday, Thu 17 Dec", "6:00 PM".
  - Arabic: "60 كغ × 8", "12 تكرارًا", "مجموعتان", "السابق: 80 كغ × 8، 6", "أمس، 18:00".

**`i18n.test.ts`:** its no-hard-coded-text check now also covers the 6 new screen and component files.

Checked on the phone, not automated: the screens themselves (the panel above the keyboard, the sheets, the phone's date and time pickers, the hidden tab bar) and the Arabic layout.

## Data model changes
- **Migration 4** adds:
  - `workout`: id, routine_id, title, started_at, ended_at, logged_later
  - `workout_exercise`: id, workout_id, exercise_id, position, superset_group
  - `workout_set`: id, workout_exercise_id, position, weight_value, weight_unit, reps, completed_at
  - `exercise.is_hidden`
  - indexes, including a unique one that allows only one workout with no end time
- `workout.logged_later` is new, not in the spec's Data list: the app has to remember that a past-date workout shows no timer, even after a restart.
- Deleting a custom exercise that has been logged now hides it rather than deleting it (owner, 2026-12-18).

## How to try it
1. From `app/`, run `npx expo start`, then scan the QR code with Expo Go. The app needs a fresh load, because two packages were added: shake the phone → Reload.
2. **Start now:** on the Workout tab, tap **▶ Start** on a routine, then **Now**. The Workout screen opens without the tab bar, with the timer running.
3. **Log sets:** the first exercise has the blue outline, and the panel at the bottom logs to it.
   - Type a weight and reps (tap the number), or use − / +. Tap **Add set**.
   - The steppers keep the numbers, so tap **Add set** again for Set 2.
4. **Edit or delete:** tap a set to change it or delete it.
5. **Switch exercise:** tap another card to log to it. Tap a superset to log rounds with **Add round**.
6. **Change today only:** use **Add exercise** and **Make superset**.
7. **Leave and come back:** tap ← to go back to the Workout tab, where the In progress card shows. Force-close the app and reopen it: the workout is still there.
8. **Finish:** tap **Finish** in the header. Then start another workout, log a set and use **Discard workout**.
9. **Earlier date:** Start → **Earlier date**, pick yesterday at 18:00, log a set, then **Finish**. The end shows 19:00; change it to 19:30.
10. **"Last" line:** after one finished workout, start the routine again. Each exercise shows its "Last:" line.
11. **Arabic:** Settings → Language → العربية.

## Known limitations
- **Not yet seen on the phone:**
  - The logging panel above the keyboard, and the tab bar hiding.
  - The Android date and time dialogs. They follow the phone's own look and language.
  - Scrolling the current card into view.
- **The Start button** is the full 56-high main button rather than the 48 in the design. It's easier to hit, and matches Continue.
- **Typed but not added:** numbers typed into the panel but not yet added are lost if the app is closed (as designed). Every added set is saved at once.
- **Workout times:** they're saved with the phone's time zone at the moment. A workout logged in one time zone and viewed in another shows the right moment, in the new zone's clock.
- **Removing an exercise added by mistake:** it can't be removed from today's workout. Leave it empty; it's dropped at Finish (owner's choice 6).
- **Arabic draft:** the owner reviews it in 04_verify. Workout is "جلسة", set is "مجموعة", round is "جولة", and "Last" is "السابق".
- **iOS:** untested until an iPhone is available.
