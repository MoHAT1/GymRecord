# Body metrics - build notes

Built 2026-12-18 to the approved spec and design. Nothing new was decided during the build.

## What changed
- **`app/src/lib/body.ts` (new):** all the body maths, with no React or database, so it is unit-tested.
  - **Order:** `entriesOf` and `latestOf` go by measured date and time; with a tie, the entry saved last wins.
  - **Change line:** `changeSince`, in the unit shown now, "same" when equal to 2 decimals.
  - **BMI and pie:** `bmiOf` and `bmiText` (1 decimal), and `compositionOf` (fat, lean muscle and the rest, or what's missing, or "doesn't fit").
  - **Goal:** `goalStatus` gives to lose, to gain, reached (under 0.05 apart) or no weight yet. `readGoal` reads a typed goal.
  - **Forms:** `readLogForm` turns the Log form into entries or range errors. `editedValue` keeps an untouched value and its unit; `isFuture`.
- **`app/src/lib/bodyText.ts` (new):** values with units ("82.4 kg", "5 ft 10.87 in"), the tile and entry dates, and "weight and height" for what's missing.
- **Database:**
  - `app/src/db/database.ts`: migration 5 adds the `body_metric` table (indexed by type and date) and the two goal columns on `settings`.
  - `app/src/db/bodyRepo.ts` (new): list, add several at once (one transaction, one date and time), update, delete, and get, set or clear the goal.
- **Components:**
  - `PieChart.tsx` (new): the donut with the weight in the middle and the legend beside it.
  - `LineChart.tsx`: an optional dashed reference line for the goal.
  - `TextField.tsx`: a unit inside the box, a hint line, the decimal keypad and autofocus. `UnitBox` is the bare box.
  - `MeasureField.tsx` (new): one metric's field; feet and inches as two boxes.
  - `BodySheets.tsx` (new): the Edit entry sheet and the Goal sheet.
- **`app/src/theme/colors.ts`:** `chartFat` (yellow), `chartMuscle` (red) and `chartOther` (blue), in dark and light.
- **Body tab (`app/src/app/body/`):** `body.tsx` (the placeholder) is replaced by a folder with a Stack `_layout.tsx`.
  - `index.tsx`: the 2×2 tiles, the BMI card and the composition card, with "+ Log" in the header. A tile opens its metric screen, or the Log form at that field when it has no entries.
  - `log.tsx`: the Log form. Date and time default to now, each field shows its "Last:" value, and leaving with something typed asks first.
  - `[type].tsx`: the metric screens. All four list their entries, newest first, and a tap opens the Edit sheet. Weight also has the goal card, the chart with the goal line, the point panel and the range control (opens on 3M).
- **`app/src/lib/progress.ts`:** `timeDomain` now takes the first point's time instead of a list of sets, so the weight chart can use it. Exercise progress passes its first workout's start.
- **`app/src/i18n/en.json` and `ar.json`:** a new `body` section. The Arabic text is drafted for the owner to review in 04_verify.
- **Shared docs:**
  - `_shared/data-model.md`: `body_metric` built and the goal fields (migration 5), with how the latest value, BMI, the pie and the goal are worked out.
  - `_shared/design-system.md`: the Pie chart and its three colour tokens; the Line chart's reference line; the Text input's unit and hint.
  - `_shared/tech-stack.md`: the Pie chart joins the SVG charts.

## Tests added
- **`__tests__/body.test.ts`, 24 tests:**
  - **Latest and change (AC 2):** by measured time, not the order saved; a tie goes to the one saved last; the change in lb; "same"; none with one entry.
  - **AC 5:** 82.4 kg, 18.5 % and 38 kg give 15.24 kg / 38 kg / 29.16 kg and 18.5 % / 46.12 % / 35.38 %, also in lb. It says what's missing, and when the numbers don't fit.
  - **AC 6:** BMI 25.4 for 82.4 kg and 180 cm, and the same from 181.66 lb and 70.87 in; what's missing.
  - **AC 7:** 4.4 kg to lose; to gain; reached; no weight yet; in lb; the goal's 1 to 999.99.
  - **Log form:** one field needed; each filled field saved in the unit chosen; 0 kg, 120 % and 300 cm refused; 5 ft 10 in is 70; 9 ft refused; no future time.
  - **Edit:** an untouched value keeps 82.4 kg when lb is chosen; a changed one is saved as 180 lb; empty and out-of-range are refused; a cm height opens as 5 ft 10.87 in.
  - **AC 8:** 82.4 kg shows as 181.66 lb; English and Arabic values, the goal line and "weight, body fat and height".
- **`__tests__/bodyDb.test.ts`, 4 tests (real SQLite):**
  - migration 5's table and columns
  - three metrics logged at once share one date and time, saved as typed in lb and ft/in (AC 1, 8)
  - three weigh-ins, two on one day; a year-old one edited to a new value, unit and date; one deleted (AC 2, 3)
  - the goal is set in kg, changed to lb, and removed
- **`__tests__/i18n.test.ts`:** covers the new keys and placeholders in both languages, and checks the new screen and component files for hard-coded text.
- **`__tests__/workoutDb.test.ts`:** now expects database version 5.

## Data model changes
`_shared/data-model.md`:
- `body_metric` is now built (migration 5).
- `settings` gains `goal_weight_value` and `goal_weight_unit`.
- A new section says how the latest value, BMI, the pie and the goal are worked out.

## How to try it
1. From `app/`, run `npx expo start` and open the app in Expo Go. The database moves to version 5 on launch; earlier workouts are kept.
2. Open the **Body** tab. It shows "No measurements yet". Tap **+ Log**:
   - Fill in Weight 82.4, Body fat 18.5, Lean muscle mass 38 and Height 180.
   - Save. All four tiles fill in; BMI shows 25.4; the pie shows Fat 18.5 %, Lean muscle 46.12 % and Other 35.38 %.
3. Log a second weight for an earlier date (change the date on the Log form). The Weight tile still shows the newest one, with a change line.
4. Tap the **Weight** tile:
   - Set a goal of 78. The tile says "Goal 78 kg · 4.4 kg to lose", and a dashed line appears on the chart.
   - Tap a point on the chart, then **Edit entry**. Change the value or date, or delete it.
   - Try the ranges; an empty one offers "Show all".
5. Open **Body fat**, **Lean muscle mass** and **Height**: entry lists, no chart.
6. Try 120 in Body fat, or a time later than now: the form refuses them.
7. Change to lb and ft/in in Settings: 82.4 kg shows as 181.66 lb, and 180 cm as 5 ft 10.87 in. Edit an entry without changing it: it stays in kg.
8. Switch to Arabic for the right-to-left layout and the Arabic text.

## Known limitations
- **Goal line labels:** the label sits at the end of the dashed line. When the goal is very close to the latest weight, it can overlap the newest dot. To be checked on the phone.
- **Height in ft/in:** inches accept up to 2 decimals. A height typed in cm and shown in ft/in rounds to 2 decimals (180 cm is 5 ft 10.87 in).
- **iOS:** not tested (no iPhone yet).
