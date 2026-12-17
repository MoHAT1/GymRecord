# Routines - build notes

Built on 2026-12-17 to the approved spec and design (with the owner's changes: confirm before removing, supersets edited in place, no drag handle inside a superset).

## What changed

### Screens (in `app/src/app/(workout)/`)
- `index.tsx`: the **Workout tab**. It shows your routines as cards (title, count, exercise names), the empty state, and **Create routine** pinned at the bottom. It reloads each time it comes into view. The "coming soon" message is gone.
- `routines/new.tsx`: **New routine**.
- `routines/[id].tsx`: **Edit routine**.
  - It reads the routine **once** when it opens, unlike the exercise screens, which reload every time they come back into view. Reloading here would wipe your unsaved changes each time you came back from the picker.
- `routines/pick.tsx`: the **Exercise picker**, in its three modes: Add exercises, Add superset, Add to superset.
- `exercises/new.tsx`: with `pick=1` (opened from the picker), saving returns to the picker with the new exercise selected, instead of opening its detail.
- `exercises/[id].tsx`: the exercise's delete sheet adds "It will also be removed from N routines." when it applies.
- `_layout.tsx` (root): the app is wrapped in `GestureHandlerRootView`, which dragging needs.

### Components (in `src/components/`)
- **`RoutineEditor.tsx`** (new): the editor.
  - Its list is a `ReorderableList` (see Packages). Each card's ≡ handle calls the library's `drag()` on `onPressIn`, so dragging starts as soon as the finger moves on it. The lifted card turns `surface-raised` with a shadow.
  - Each card also has "Move up" / "Move down" accessibility actions for TalkBack.
  - It contains the Remove sheet, the Exercise options sheet (take out of superset / remove from routine), the Delete sheet and the Discard sheet.
  - The Discard sheet uses the same pattern as the fixed exercise form: the unsaved-changes guard is switched off first, then the screen leaves.
- **`ExerciseBrowser.tsx`** (extended): a `pick` mode.
  - Each row has a selection circle with its pick number, or an "Added" badge (dimmed, can't be tapped), or an "In routine" badge.
  - A `listFooter` prop holds the picker's New exercise button.
  - Browse mode is unchanged.
- **`ExerciseForm.tsx`**: an optional `onCreated` callback, used by the picker.

### Logic
- **`src/lib/routines.ts`** (new): every editing rule as plain functions. `workout-logging` reuses them for mid-workout supersets.
  - add regular exercises
  - add a superset (2 or more)
  - add to a superset (a regular exercise already in the routine moves in, never copied)
  - remove
  - take out of a superset (lands right after the block)
  - auto-cancel below 2
  - ungroup
  - move
  - convert to and from database rows
  - spot unsaved changes
- **`src/lib/pickSession.ts`** (new): passes the picked exercises back from the picker to the editor.
  - React Native screens in a stack stay mounted underneath each other, so the editor's unsaved draft simply stays in its state while the picker is open.
  - Only the request (mode, which exercises are already in) and the result travel through this small module.
- **`src/db/routineRepo.ts`** (new): list, get, create, update and delete routines, plus a count of the routines using an exercise.
  - A save rewrites the routine's rows in one transaction, so a failed save never leaves half a routine.
- **`src/db/exerciseRepo.ts`**: deleting a custom exercise now also removes it from routines, and clears a superset left with one exercise, in one transaction.
- **`src/db/useExercises.ts`**: `useFocusLoad` is exported, and the Workout tab uses it.

### Translations
- New `routines` and `picker` sections in `en.json` and `ar.json`, plus `exerciseLibrary.deleteRoutines`.
- **Plurals:** "3 exercises" uses i18next plural keys. Arabic has six forms:
  - zero: لا تمارين
  - one: تمرين واحد
  - two: تمرينان
  - few: 3 تمارين
  - many: 11 تمرينًا
  - other: 100 تمرين
- **`src/i18n/pluralRules.ts`:** i18next chooses the form with the phone's `Intl.PluralRules`. If the phone's JavaScript engine doesn't have it, i18next would quietly fall back to English-style plurals. This file stands in only in that case.

### Packages added
- `react-native-reorderable-list` 0.18.3 (updated November 2026).
  - Pure JavaScript on top of Gesture Handler and Reanimated, which are already installed, so it runs in Expo Go.
  - It brings in no other packages. `npm audit` is unchanged (25 moderate, as before; see `exercise-library` build notes).

### Shared files updated
- `_shared/data-model.md`: `routine` and `routine_exercise` are built (migration 3). It also records what deleting an exercise or a routine does.
- `_shared/design-system.md`: Drag handle, Superset block, Selection circle.
- `_shared/tech-stack.md`: the drag library, the gesture root, and plural keys.

## Tests added
`__tests__/routines.test.ts`, 32 tests:
- **AC 2:** Push day with 3 exercises in the order picked. "3 exercises" in English, and every Arabic plural form (1, 2, 3, 11, 100).
- **AC 3:**
  - Save is blocked with an empty or blank title, or no exercises.
  - Adding an exercise already in the routine is skipped.
  - The picker marks it "Added".
- **AC 4:**
  - Move Overhead press above Bench press, and remove Triceps pushdown.
  - Both survive saving and reading back.
  - Out-of-range moves are ignored.
- **AC 5:**
  - Lateral raise + Face pull become one superset.
  - Fewer than 2 new exercises (or 2 where one is already in) does nothing.
  - The picker's minimum is 2.
- **AC 6:**
  - A superset moves as one block, and ungrouping restores separate exercises in place.
  - Add to superset appends new exercises, and moves (never copies) a regular one.
  - "In routine" is pickable only when adding to a superset.
  - Take out lands right after the block.
  - A superset left with one exercise is cancelled.
  - The options sheet names the other exercises.
- **AC 8 and the spec's automated checks:**
  - Rows keep every position and number each superset.
  - Two supersets survive a save exactly.
  - Rows are read back in position order.
  - A superset never has fewer than 2 exercises.
  - Unsaved changes are spotted, and card keys alone don't count as a change.
- **Picker:**
  - picking order and renumbering
  - the result is handed back once
  - a closed picker hands nothing back
  - a created exercise comes back once
- **Plurals without `Intl.PluralRules`:** the six Arabic forms, English's two, and the stand-in is used only when it's missing.
- **`i18n.test.ts`** now compares base keys (English and Arabic have different numbers of plural forms), and checks every counted text has all its forms. Its no-hard-coded-text check also covers the 4 new screen files.

Checked on the phone, not automated: dragging (AC 4, 6), the sheets, the picker screens, the Workout tab layout, persistence after force-close (AC 8) and Arabic layout. The project has no screen-level test setup, and the SQL itself runs only on the phone.

## Data model changes
- **Migration 3** adds two tables:
  - `routine`: id, title, created_at, updated_at
  - `routine_exercise`: id, routine_id, exercise_id, position, superset_group
  - It also adds indexes on (routine_id, position) and exercise_id.
- Deleting a custom exercise now also removes its `routine_exercise` rows, and clears a superset left with one exercise.

## How to try it
1. From `app/`, run `npx expo start`, then scan the QR code with Expo Go.
2. The Workout tab shows the empty state. Tap **Create routine**.
3. Type a title.
4. Tap **Add exercise**, tick a few exercises (watch the numbers), then tap **Add 3 exercises**.
5. Tap **Add superset**, tick 2 or more, and tap **Add superset (2)**.
6. Drag a card by its ≡ handle. Try **+ Add to superset**, and ✕ on any exercise.
7. Save. The card appears on the Workout tab. Tap it to edit, or to delete it at the bottom.
8. Force-close the app, then reopen it. For Arabic: Settings → Language → العربية.

## Known limitations
- **Dragging is the part to watch.** Everything else builds on parts already proven on the phone. Check that:
  - dragging feels right
  - the list scrolls by itself near the top and bottom edges
  - the Android back gesture from the screen edge doesn't fight with dragging
- **Arabic draft:**
  - "Superset" is transliterated as "سوبر ست", as gyms say it.
  - The counts use the proper Arabic plural forms.
  - The owner reviews all of it in 04_verify.
- **Order inside a superset:** exercises keep the order they were added in. There's no handle inside a superset (owner's decision). To change the order, take one out and add it again.
- **The picker forgets its ticks on ✕:** closing it with ✕ drops what was ticked, without asking (as designed).
- **Routine order:** routines are listed oldest first and can't be re-sorted (out of scope).
- **iOS:** untested until an iPhone is available.
