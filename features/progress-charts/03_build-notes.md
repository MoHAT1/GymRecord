# Progress charts - build notes

Built 2026-12-18 to the approved spec and design. The owner chose one thing during the build: charts are drawn with `react-native-svg` instead of `react-native-gifted-charts` (see "What changed").

## What changed
- **`app/src/lib/progress.ts` (new):** all the progress maths, with no React or database, so it is unit-tested.
  - **Weeks:** `startOfWeek` (Sunday) and `weekSummaries` (the last 8 weeks, with workouts and volume) and `change` (against the week before).
  - **Exercises:**
    - `bestSet` (the "Best:" line) and `exerciseSummaries` (the list, most recently trained first).
    - `workoutPoints` (one point per workout, for each metric), `rangeStart` and `pointsInRange`.
    - `personalRecords`, with ties going to the earlier workout.
  - **Charts:** `valueScale` (3 to 5 round numbers, from 0 or near the lowest value), `timeDomain`, `timeTicks`, `fraction` and `nearestIndex`.
  - **Numbers:** `volumeOf`, `estimatedOneRepMax` (Epley) and `groupedNumber` ("12,400").
- **`app/src/db/workoutRepo.ts`:** `listProgressSets(exerciseId?)` reads every set of every finished workout, with its workout's id and start.
- **Charts, drawn with `react-native-svg` (owner's choice, 2026-12-18):**
  - `app/src/components/LineChart.tsx` (new):
    - value axis, time axis, dots and the picked point's ring
    - right to left in Arabic
    - tap or drag to pick a point (React Native Gesture Handler), and TalkBack swipes up and down through the points
  - `app/src/components/BarChart.tsx` (new): the 8 weekly bars, mirrored in Arabic.
  - Why not the planned library: right-to-left time, dragging to pick and a value axis that doesn't start at 0 all needed workarounds in it. The SVG charts reuse a library the app already has, and their maths is tested.
- **`app/src/components/StatTile.tsx` (new):** a tile with a change line or a date and chevron. The summary tiles and the record tiles both use it.
- **Progress tab (`app/src/app/progress/`):**
  - `progress.tsx` (the "coming soon" placeholder) is replaced by a folder with a Stack `_layout.tsx`, like History.
  - `index.tsx` is the tab itself: the weekly summary card, the search field and the exercise list. It reloads when it comes into view, and opens on this week each time.
  - `exercise/[id].tsx` is Exercise progress: the metric switch, the line chart and the point panel, the range control (opens on 3M), and the record tiles.
    - The picked point resets to the newest when the metric or range changes, and on coming back to the screen.
    - If the exercise is left with no sets (its last workout deleted from here), the screen goes back to the Progress tab.
  - `workout/[id].tsx`, `edit/[id].tsx`, `pick.tsx` and `new-exercise.tsx` let the Workout detail, its editor, the picker and the exercise form open on the Progress stack. They are one-line routes, as History's are.
- **Workout detail and Edit workout, now shared between History and Progress:**
  - `app/src/components/WorkoutDetail.tsx` (new) is the screen that was in `app/src/app/history/[id].tsx`. That file is now a one-line route.
  - The detail takes a `stack` (`'history'` or `'progress'`), so Edit opens on the same tab's stack.
  - **New:** the summary card shows "Volume: 4,250 kg" when the workout has a weighted set.
  - `app/src/components/WorkoutEditor.tsx` takes the same `stack` prop, which picks `/history/pick` or `/progress/pick`.
  - After Delete on save, the editor now calls `router.dismiss(2)` instead of `dismissTo('/history')`. It goes back past the detail, to the History list or to the chart it was opened from.
- **`app/src/lib/workoutText.ts`:** `dayMonthText` ("13 Dec"), `dayMonthYearText` ("17 Dec 2026") and `weekRangeText` ("13–19 Dec", "29 Nov – 5 Dec").
- **`app/src/i18n/en.json` and `ar.json`:**
  - a new `progress` section, with the `workoutCount` plurals in all six Arabic forms
  - `dates.dayMonthShort` and `dates.dayMonthYearShort`
  - The Arabic text is drafted for the owner to review in 04_verify.
- **Shared docs:**
  - `_shared/design-system.md`: Bar chart (new); Line chart and Stat tile (extended).
  - `_shared/tech-stack.md`: SVG charts instead of gifted-charts; the shared Workout detail between two tabs.
  - `_shared/data-model.md`: what progress computes, and how.

## Tests added
- **`__tests__/progress.test.ts`, 26 tests:**
  - **AC 1:** the list order (most recent first, ties by name); best set, with a tie in weight going to more reps; reps-only best; kg and lb compared in one unit; search.
  - **AC 2:** weeks start on Sunday in local time; 8 weeks with this week last; a Saturday 23:30 workout counts in its own week; reps-only sets add no volume; the change line.
  - **AC 3:** the switch order; heaviest weight per workout, with its set; volume in kg and lb; most reps and total reps; two workouts on one day in start order.
  - **AC 4:** opens on 3M; where each range starts; only points in the range; time labels; the value axis (from 0 for volume, near the lowest value for weight, 3 to 5 ticks).
  - **AC 5:** the nearest point to a tap or drag.
  - **AC 6:**
    - Epley (100 × 5 = 116.67)
    - every record, with its workout and date, and the earlier workout keeping a tie
    - most reps counting weighted sets only
    - a heavier set later becoming the record
  - **AC 7 and 8:**
    - 100 kg shows as 220.46 lb
    - a workout's volume ("4,250"), with no line when there's no weighted set
    - English and Arabic week, date and "Best:" text
- **`__tests__/progressDb.test.ts`, 5 tests (real SQLite):**
  - only finished workouts count, and sets keep their unit
  - the list and the week totals come from the database
  - a heavier set logged and finished becomes the record and the newest point (AC 6)
  - an edit saved in History changes the chart, a deleted workout leaves it and its records, and showing lb never changes the saved kg (AC 7)
  - a workout's volume leaves out reps-only sets (AC 8)
- **`__tests__/i18n.test.ts`:** covers the new keys, plurals and placeholders in both languages, and checks the 10 new screen and component files for hard-coded text.

## Data model changes
No new tables or fields. `_shared/data-model.md` now says how Progress works out volume, best sets and records from finished workouts. It also lists `progress-charts` as a reader of `workout`, `workout_exercise` and `workout_set`.

## How to try it
1. From `app/`, run `npx expo start` and open the app in Expo Go.
2. Finish a workout or two from the Workout tab (or log some for earlier dates). Then open the **Progress** tab:
   - The weekly summary shows this week's workouts and volume, with 8 weekly bars.
   - Tap a bar to see that week; tap it again to come back to this week.
   - The exercise list shows "Best:" for each exercise; type in the search field to filter it.
3. Tap **Bench press**:
   - The chart opens on Heaviest weight, over 3M.
   - Switch to Volume and change the range.
   - Tap or drag on the chart to pick a point, then tap **Open workout**.
4. On the workout, tap Edit or Delete. Back on the chart, the point and the records have changed.
5. Open a workout from the **History** tab: its summary card shows "Volume: …".
6. Change the weight unit in Settings and come back: every number is in lb.
7. Switch to Arabic in Settings to check the right-to-left layout:
   - the bars run newest-first from the left
   - the chart's time runs right to left, with the value axis on the right

## Known limitations
- **Not yet checked on a phone:** the chart's drag gesture, inside the scrolling screen. The design leaves vertical swipes to the scroll; this needs confirming in 04_verify.
- **Same-day workouts:** two workouts on one day are placed by their start times. At 3M or more they sit very close together, and dragging picks between them.
- **Records vs Best:** "Best:" on the list breaks a tie in weight by reps, while the heaviest-weight record keeps the earlier workout (spec). With 100 kg × 3 in November and 100 kg × 5 in December:
  - the list says "Best: 100 kg × 5"
  - the record shows 100 kg, dated November
- **iOS:** not tested (no iPhone yet).
