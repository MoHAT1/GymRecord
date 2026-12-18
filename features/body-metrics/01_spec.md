# Body metrics - spec

Approved by the owner, 2026-12-18.

## Why
Strength is half the picture; the other half is how your body changes. Body metrics is where you log your weight, height, body fat % and lean muscle mass, whenever you measure them, and see how they change. It holds the bodyweight chart (moved here from `progress-charts`, owner), a pie of your body composition, your BMI, and a goal weight to work toward.

## User stories
- As a lifter, I want to log my bodyweight in a few taps after weighing myself, so that I keep doing it.
- As a lifter, I want to see my bodyweight over time on a chart, so that I can tell whether I'm cutting, bulking or holding steady.
- As a lifter with a smart scale, I want to see how much of my weight is fat and how much is lean muscle, so that I know what my weight change is made of.
- As a lifter, I want to set a goal weight and see how far I have to go, so that I stay on track.
- As a user, I want my BMI worked out from my weight and height, so that I don't have to calculate it.
- As a user who forgot to log, I want to log a measurement for an earlier date and time, so that my history is complete.
- As a user who typed a wrong number, I want to edit or delete any entry, whenever, so that my numbers stay accurate.

## Scope
- In:
  - **Body tab** (it shows "coming soon" today):
    - **Tiles** for Weight, Body fat, Lean muscle mass and Height. Each shows the latest value, its date, and the change since the entry before, e.g. "▼ 0.8 kg since 10 Dec", in neutral grey whether up or down (owner). Tapping a tile opens that metric's screen.
    - **Weight goal** on the Weight tile: "Goal 78 kg · 4.4 kg to lose" (or "to gain"), or "Goal reached" (owner; "to lose / to gain" from the approved design).
    - **BMI** card: weight (kg) ÷ height (m)², from the latest weight and the latest height, with 1 decimal (e.g. "BMI 24.6"). The number only, with no label such as "Overweight" (owner). Without a weight or a height, it says which one to log.
    - **Body composition** card, a pie chart (owner) of the latest weight split into fat, lean muscle mass and the rest (owner):
      - **Fat** = weight × body fat %; **lean muscle mass** as logged; **other** (bone, water, organs) = what's left.
      - Each slice shows its % and its weight, e.g. "Fat 18.5 % · 15.24 kg".
      - Colors (owner): **yellow** for fat, **red** for lean muscle, **blue** for the rest.
      - It uses the latest body fat, lean muscle mass and weight, and shows their date. With one of them missing, it says which to log. If fat and lean muscle add up to more than the weight, it says the numbers don't fit and shows no pie.
    - **Log button**, which opens the Log form.
    - With nothing logged yet, an empty state with a Log button.
  - **Log form** (owner):
    - One form with a field for each of the four metrics; fill in any of them, at least one. Each filled field is saved as its own entry, at the same date and time.
    - **Date and time** default to now (owner); an earlier date and time can be picked, a future one can't.
    - Weight and lean muscle mass in the weight unit from Settings; height in the height unit (feet and inches as two fields for ft/in); body fat in %.
    - **No limit** on entries: as many a day as you like, each its own entry (owner).
  - **Weight screen**, from the Weight tile:
    - A line chart of bodyweight over time, one point per entry, with the ranges 1M, 3M, 6M, 1Y and All, opening on 3M. Tapping a point shows its date, time and value.
    - The goal weight as a dashed line across the chart (owner).
    - **Set goal** / **Change goal**, and **Remove goal**: one goal at a time, with no target date (owner).
    - The pie doesn't replace this chart (owner).
    - Every weight entry, newest first.
  - **Body fat, Lean muscle mass and Height screens**: every entry of that metric, newest first, with its date, time and value. No line chart (owner: body fat and lean muscle mass are shown as the pie; height doesn't need one).
  - **Editing:** any entry, at any time (owner), opens to change its value, date and time, or to **delete** it (asks first). Tiles, the pie, BMI and the chart follow straight away.
  - **Numbers:**
    - Saved exactly as typed, with the unit chosen at that moment (storage rule); shown in the current unit with at most 2 decimals. A height typed as 5 ft 10 in is saved as 70 in (`ft_in`). The goal weight follows the same rule.
    - Allowed values (owner): weight, lean muscle mass and goal weight 1 to 999.99 (kg or lb); body fat 1 to 75 %; height 50 to 250 cm (1 ft 8 in to 8 ft 2 in). Out-of-range values say what's allowed.
  - Full Arabic and right-to-left support, with Western digits.
- Out (not this feature):
  - Line charts for body fat, lean muscle mass and height (owner).
  - Reminders to weigh in.
  - Working out lean muscle mass or body fat from each other: each is typed as measured.
  - Other measurements (waist, arms, chest) and progress photos.
  - Importing from a smart scale or health app (offline only).
  - Export: `data-export`.

## Acceptance criteria
Each one testable on a phone in under a minute.

1. With nothing logged, the Body tab shows an empty state; its Log button opens the Log form. Save with every field empty says one is needed, a future date can't be picked, and 120 % body fat says what's allowed.
2. Logging 82.4 kg, 18.5 % body fat, 38 kg lean muscle mass and 180 cm now shows them on the four tiles with today's date, and they're still there after force-closing the app. Logging 83.2 kg for 10 Dec at 08:00 shows "▼ 0.8 kg since 10 Dec" on the Weight tile.
3. The Weight screen shows a line chart with one point per entry, in date and time order, with two weigh-ins on one day as two points. The range chips change how far back it goes, and tapping a point shows its date, time and value.
4. Editing an entry's value, date or time updates its tile, the chart, the pie and BMI. Deleting one asks first, then it's gone from all of them.
5. The body composition pie for 82.4 kg, 18.5 % and 38 kg shows Fat 18.5 % (15.24 kg), Lean muscle 46.12 % (38 kg) and Other 35.38 % (29.16 kg), in yellow, red and blue. Without a lean muscle mass entry, it says to log one.
6. BMI shows 25.4 for 82.4 kg and 180 cm, with no label (and the same with lb and ft/in chosen). Without a height, it says to log one.
7. Setting a goal of 78 kg shows "Goal 78 kg · 4.4 kg to lose" on the Weight tile and a goal line on the chart; logging 78 kg shows "Goal reached"; Remove goal takes it away.
8. With lb and ft/in chosen, 82.4 kg shows as 181.66 lb and 180 cm as 5 ft 10.87 in; an entry typed in lb is saved in lb. In Arabic, the Body tab, the Log form and the metric screens are in Arabic and right to left, with Western digits.

Automated in 03_build (not a phone check):
- Every entry, and the goal, is saved exactly as typed, with its unit; 5 ft 10 in is saved as 70 `ft_in`. Switching units back and forth never changes a saved value.
- The latest value and the change since the entry before are picked by measured date and time, not by the order entered.
- BMI and the pie are worked out in one unit (kg and m), whatever units the entries were typed in.
- Out-of-range and future entries are refused.

## Data
- **body_metric** (planned → new table): id, `measured_at` (ISO 8601 with the phone's time zone offset, as workout times), `type` (`weight` | `height` | `body_fat` | `lean_muscle_mass`), `value` (as typed), `unit` (`kg`/`lb`, `cm`/`ft_in`, or `%`).
  - Logging several metrics at once writes one row each, with the same `measured_at`.
- **settings**: `goal_weight_value` and `goal_weight_unit` **(new; both empty when there's no goal)**. Reads `weight_unit` and `height_unit`.
- BMI, the pie and the change lines are computed, not stored.
- 03_build marks `body_metric` built and adds the goal fields (a new migration).

## Depends on
- `settings`: the weight and height units, the Body tab placeholder, the unit helper (ft/in included).
- `progress-charts`: the line chart, the range control and the Stat tile.
- `workout-logging`: the date and time rows and pickers.

## Decided (owner, 2026-12-18)
- One Log form with all four fields; any filled in, each saved as its own entry.
- No limit on entries a day; any entry can be edited at any time.
- Body fat and lean muscle mass are shown as a pie chart, not line charts.
- Height has no chart.
- The change line is neutral grey, up or down.
- Allowed values as proposed.
- BMI and a goal weight are in. BMI shows the number only, with no label.
- The pie has three slices of the latest weight: fat (yellow), lean muscle mass (red) and the rest (blue).
- One goal weight at a time, set from the Weight screen, shown on the Weight tile and as a dashed line on the chart; it can be changed or removed; no target date.
- The weight line chart stays on the Weight screen; the pie doesn't replace it.
- Each entry has a date and a time, defaulting to now.

## Open questions
None.
