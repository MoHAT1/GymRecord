# Body metrics - design

- **Approved by the owner on 2026-12-18**, with all eight choices as written (listed at the end).

## Acceptance criteria → screens

| AC | What | Where |
|---|---|---|
| 1 | Empty state → Log form; nothing filled in, future date and 120 % body fat refused | Body tab (empty), Log measurement |
| 2 | Four values on the tiles with today's date, kept after force-close; "▼ 0.8 kg since 10 Dec" | Log measurement, Body tab (tiles) |
| 3 | Weight chart, one point per entry in date and time order; ranges; tap a point | Weight screen |
| 4 | Edit value, date or time; delete asks first; everything follows | Metric screens, Edit entry sheet, Delete sheet |
| 5 | The pie: 18.5 % / 46.12 % / 35.38 % in yellow, red, blue; missing lean muscle says so | Body tab (Body composition card) |
| 6 | BMI 25.4, no label, in any units; missing height says so | Body tab (BMI card) |
| 7 | Goal on the Weight tile and as a line on the chart; "Goal reached"; Remove goal | Body tab (Weight tile), Weight screen, Goal sheet |
| 8 | lb and ft/in; Arabic, right to left | All screens |

## Screens

### Body tab
- Purpose: your latest measurements at a glance, your BMI and what your weight is made of.
- Covers acceptance criteria: 1, 2, 5, 6, 7, 8
- Layout (filled):

```
+--------------------------------------------+
| Body                              [+ Log]  |
|                                            |
| +-------------------+ +-------------------+|
| | Weight         >  | | Body fat       >  ||
| | 82.4 kg           | | 18.5 %            ||
| | Today, 08:00      | | Today, 08:00      ||
| | ▼ 0.8 kg since    | | ▼ 0.5 % since     ||
| |   10 Dec          | |   12 Nov          ||
| | Goal 78 kg ·      | |                   ||
| |   4.4 kg to lose  | |                   ||
| +-------------------+ +-------------------+|
| +-------------------+ +-------------------+|
| | Lean muscle    >  | | Height         >  ||
| | 38 kg             | | 180 cm            ||
| | Today, 08:00      | | 12 Nov            ||
| | ▲ 0.4 kg since    | |                   ||
| |   12 Nov          | |                   ||
| +-------------------+ +-------------------+|
|                                            |
| +----------------------------------------+ |
| | BMI                                    | |
| | 25.4                                   | |
| | From 82.4 kg (today) and 180 cm        | |
| +----------------------------------------+ |
|                                            |
| +----------------------------------------+ |
| | BODY COMPOSITION · TODAY               | |
| |        .-""-.                          | |
| |      /  ███  \     ● Fat               | |  ● yellow
| |     |  82.4kg |      18.5 % · 15.24 kg | |
| |      \  ▒▒▒  /     ● Lean muscle       | |  ● red
| |        '-..-'        46.12 % · 38 kg   | |
| |                    ● Other             | |  ● blue
| |                      35.38 % · 29.16 kg| |
| +----------------------------------------+ |
+--------------------------------------------+
| tab bar (Body active)                      |
+--------------------------------------------+
```

- **Header:** "Body", and a compact primary **+ Log** button. It opens Log measurement.
- **Metric tiles**, two across, in the order Weight, Body fat, Lean muscle, Height. Each is a tappable Stat tile:
  - **Label** and a chevron. The latest value is a big number with its unit, in the current unit with at most 2 decimals. Height in ft/in shows as "5 ft 10.87 in".
  - **When** it was measured: "Today, 08:00", "Yesterday, 21:15", or "Thu 10 Dec" for older ones.
  - **Change** since the entry before: "▼ 0.8 kg since 10 Dec". It's `text-muted` whether up or down (owner), and reads "No change since 10 Dec" when equal. With only one entry, there's no change line.
  - **Goal** (Weight tile only, when a goal is set): "Goal 78 kg · 4.4 kg to lose", "Goal 85 kg · 2.6 kg to gain", or "Goal reached" in `success`.
  - **Not logged yet:** the value is "–", with "Not logged yet" under it. Tapping the tile opens Log measurement with that field focused.
  - Otherwise, tapping opens the metric's screen.
- **BMI card:**
  - "BMI" in Label style, the number big, 1 decimal, with no label (owner).
  - Under it, muted: "From 82.4 kg (today) and 180 cm".
  - **Missing weight or height:** "Log your height to see your BMI." (or weight, or both), with a compact secondary **Log** button.
- **Body composition card:**
  - **Heading:** "BODY COMPOSITION · TODAY", or the date when it isn't today. When the three latest entries are from different days, a muted line under the heading gives each date: "Weight 18 Dec · body fat 12 Nov · lean muscle 12 Nov".
  - **Donut** at the start (160 across), with the weight in its middle in Section title style. The slices run clockwise from the top: Fat (yellow), Lean muscle (red), Other (blue) (owner).
  - **Legend** at the end: a 12-wide color dot, the name, and "18.5 % · 15.24 kg" under it in Label style.
  - **Missing data:** "Log your lean muscle mass to see your body composition." (whichever are missing), with a compact secondary **Log** button. There's no donut.
  - **Doesn't fit** (fat + lean muscle > weight): "Your body fat and lean muscle add up to more than your weight. Check your latest entries." There's no donut.
- **States:**
  - **Empty (nothing logged):** an Empty state with a body icon, "No measurements yet", "Log your weight, body fat, lean muscle and height to see them here.", and **Log measurement**.
  - **Loading:** blank, with a Delayed spinner.
  - **Error:** "Couldn't load your measurements", with **Try again**.
  - **Filled:** as sketched. The tab reloads each time it comes into view.
- Components: Stack header (no back arrow on a tab root), Button (compact primary and secondary), Stat tile, Card, Empty state, Delayed spinner. New: **Pie chart** (see Notes for build).

### Log measurement
- Purpose: log any of the four metrics at once, now or for an earlier date and time.
- Covers acceptance criteria: 1, 2, 8
- Layout:

```
+--------------------------------------------+
| [✕] Log measurement                        |
|                                            |
| WHEN                                       |
| Date                                       |
| Today, Fri 18 Dec                       >  |
|--------------------------------------------|
| Time                                       |
| 08:00                                   >  |
|                                            |
| MEASUREMENTS                               |
| Weight                                     |
| [                               ] kg       |
| Last: 82.4 kg                              |
|                                            |
| Body fat                                   |
| [                               ] %        |
| Last: 18.5 %                               |
|                                            |
| Lean muscle mass                           |
| [                               ] kg       |
| Last: 38 kg                                |
|                                            |
| Height                                     |
| [                               ] cm       |  ← ft/in: [  ] ft  [  ] in
| Last: 180 cm                               |
+--------------------------------------------+
| [                Save                  ]   |
+--------------------------------------------+
```

- **Header:** ✕ and "Log measurement". It opens on top of the Body tab, with the tab bar showing.
- **When:** Date and Time rows, defaulting to now (owner). The date picker stops at today. A time later than now on today's date shows "Pick a time that has already passed." under Time.
- **Fields:** Text inputs with a decimal keyboard and the unit after the box. Under each, muted: "Last: 82.4 kg" (the latest entry, in the current unit), or nothing.
  - Weight and lean muscle mass are in the Settings weight unit, body fat in %, and height in the Settings height unit.
  - Height in **ft/in** has two boxes side by side: feet (whole numbers) and inches (0 to 11.99).
  - **Errors** show under the field in `danger`, with a `danger` outline:
    - "Enter a number from 1 to 75." for body fat; "from 1 to 999.99" for weights; "from 50 to 250" for cm, "from 1 ft 8 in to 8 ft 2 in" for ft/in.
- **Save:**
  - The primary button, pinned at the bottom above the keyboard.
  - With every field empty, it says "Fill in at least one measurement." above Save.
  - Each filled field is saved as its own entry at that date and time. Then the screen closes, and the tiles show them.
  - A field with an error stops the save and scrolls to it.
- **Opened from a metric screen or an empty tile:** that field is focused, with the keyboard up.
- **Leaving with something typed:** the "Discard changes?" sheet, as in the other forms.
- States: Error, saving: "Couldn't save. Try again." above Save, keeping everything typed.
- Components: Stack header (✕), Date / time row, Text input (with a unit after it: see Notes for build), Button (primary), Bottom sheet (discard).

### Weight screen
- Purpose: bodyweight over time, with the goal, and every weigh-in.
- Covers acceptance criteria: 3, 4, 7, 8
- Layout:

```
+--------------------------------------------+
| [←] Weight                        [+ Log]  |
|                                            |
| +----------------------------------------+ |
| | Goal 78 kg · 4.4 kg to lose            | |
| |                        [Change goal]   | |
| +----------------------------------------+ |
|                                            |
| +----------------------------------------+ |
| | kg                                     | |
| | 84 ┤ ●──●                              | |
| | 82 ┤      ╲──●───●──◉                  | |
| | 80 ┤                                   | |
| | 78 ┤ - - - - - - - - - - - - - Goal    | |  ← dashed, success
| |    └────────────────────────────────   | |
| |      Oct        Nov         Dec        | |
| |----------------------------------------| |
| | Fri 18 Dec 2026 · 08:00                | |
| | 82.4 kg                                | |
| | Edit entry                          >  | |
| +----------------------------------------+ |
|                                            |
| [ 1M | 3M● | 6M | 1Y | All ]               |
|                                            |
| ENTRIES · 14                               |
| +----------------------------------------+ |
| | 82.4 kg                             >  | |
| | Fri 18 Dec · 08:00                     | |
| |----------------------------------------| |
| | 83.2 kg                             >  | |
| | Thu 10 Dec · 08:00                     | |
| +----------------------------------------+ |
+--------------------------------------------+
| tab bar (Body active)                      |
+--------------------------------------------+
```

- **Header:** back arrow, "Weight", and a compact primary **+ Log** button. It opens Log measurement with Weight focused.
- **Goal card:**
  - **With a goal:** "Goal 78 kg · 4.4 kg to lose" (or "to gain", or "Goal reached" in `success`), and a compact secondary **Change goal** button. Both open the Goal sheet.
  - **Without a goal:** a compact secondary **Set goal** button, with "Set a goal weight to see how far you have to go." beside it.
- **Chart card:** the Line chart from `progress-charts`.
  - **One point per entry** (owner: no limit a day), at its date and time, so two weigh-ins on one day are two points in time order.
  - The value axis starts near the lowest value, and takes in the goal so the goal line is always on the chart.
  - **Goal line:** a dashed 1.5-wide `success` line across the chart, with "Goal" at its end in Label style, `success`.
  - **Point panel:** the date and time, the value, and **Edit entry ›**, which opens the Edit entry sheet. The newest point in the range is picked when the screen opens.
  - **Empty range:** "No weigh-ins in the last 3 months", with **Show all**.
- **Range control:** a Segmented control with 1M, 3M, 6M, 1Y and All, opening on 3M.
- **Entries:** "ENTRIES · 14" in Label style, then a Card of List rows, newest first. Each row shows the value (Body, tabular figures), "Fri 18 Dec · 08:00" muted, and a chevron. Tapping a row opens the Edit entry sheet. All entries are listed, whatever the range.
- **States:**
  - **Every weight entry deleted:** an Empty state "No weigh-ins yet", with **Log weight**. The goal card stays.
  - **Loading** and **Error:** as on the Body tab.
- Components: Stack header, Button (compact primary and secondary), Card, Line chart (extended: goal line), Segmented control, List row, Empty state, Delayed spinner.

### Body fat, Lean muscle mass and Height screens
- Purpose: every entry of one metric, to check and fix them. No chart (owner).
- Covers acceptance criteria: 4, 8

```
+--------------------------------------------+
| [←] Body fat                      [+ Log]  |
|                                            |
| ENTRIES · 6                                |
| +----------------------------------------+ |
| | 18.5 %                              >  | |
| | Fri 18 Dec · 08:00                     | |
| |----------------------------------------| |
| | 19 %                                >  | |
| | Thu 12 Nov · 07:45                     | |
| +----------------------------------------+ |
+--------------------------------------------+
```

- The same header and entries list as the Weight screen, for that metric. **+ Log** focuses that metric's field.
- **Every entry deleted:** an Empty state "No body fat entries yet" (or lean muscle mass, or height), with **Log body fat**.
- Components: Stack header, Button (compact primary), Card, List row, Empty state.

### Edit entry sheet
- Covers acceptance criteria: 4

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Edit weight                                |
|                                            |
| Weight                                     |
| [ 82.4                          ] kg       |
| Date                                       |
| Fri 18 Dec 2026                         >  |
| Time                                       |
| 08:00                                   >  |
|                                            |
| [                Save                  ]   |
| [           🗑 Delete entry             ]   |
| [               Cancel                 ]   |
+--------------------------------------------+
```

- A Bottom sheet with the entry's value, Date and Time.
- **The value** opens as saved, shown in the current unit. If it isn't changed, it keeps its saved value and unit (storage rule). If it is changed, it's saved as typed in the current unit.
- **Errors** follow the same rules as the Log form (range, future time).
- **Save** closes the sheet, and the screen behind reloads. With no changes, it just closes.
- **Delete entry** (danger) opens the Delete sheet: "Delete this entry? 82.4 kg · Fri 18 Dec, 08:00. This can't be undone." with **Delete** and **Cancel**.
- Components: Bottom sheet, Text input (with unit), Date / time row, Button (primary, danger, secondary), Bottom sheet (confirmation).

### Goal sheet
- Covers acceptance criteria: 7

```
+--------------------------------------------+
| Weight goal                                |
|                                            |
| Goal weight                                |
| [ 78                            ] kg       |
| Your latest weight: 82.4 kg                |
|                                            |
| [                Save                  ]   |
| [            Remove goal               ]   |  ← only when a goal is set
| [               Cancel                 ]   |
+--------------------------------------------+
```

- A Bottom sheet with one Text input in the weight unit, opening with the current goal (or empty), and the latest weight under it as a hint.
- **Save** stores it exactly as typed, with its unit. 1 to 999.99, with the same error text as the Log form.
- **Remove goal** (danger) removes it straight away. There's nothing to lose, so it doesn't ask.
- Components: Bottom sheet, Text input (with unit), Button (primary, danger, secondary).

## Navigation

```mermaid
flowchart LR
  Tab[Body tab] -- + Log / empty state / empty tile / Log in a card --> Log[Log measurement]
  Log -- Save / ✕ --> Tab
  Log -- ✕ with something typed --> Disc[Discard changes? sheet]
  Tab -- Weight tile --> W[Weight screen]
  Tab -- Body fat / Lean muscle / Height tile --> M[Metric screen]
  W -- + Log --> Log
  M -- + Log --> Log
  W -- Set / Change goal --> G[Goal sheet]
  W -- an entry / Edit entry --> E[Edit entry sheet]
  M -- an entry --> E
  E -- Delete entry --> Del[Delete sheet]
  W -- back --> Tab
  M -- back --> Tab
```

The Body tab becomes a stack, like History and Progress. Log measurement and the metric screens open on top of it, with the tab bar showing. Log measurement returns to the screen it was opened from.

## Notes for build
- **New component** (add it to `_shared/design-system.md`):
  - **Pie chart:**
    - A donut (ring 28 wide, 160 across) drawn with `react-native-svg`. Its slices run clockwise from the top in the legend's order, with a 2-wide `surface` gap between slices.
    - The total goes in the middle in Section title style. The legend sits beside it, at the end: a 12-wide dot, the name, and its % and value in Label style.
    - Never mirrored in Arabic: the order stays clockwise.
    - TalkBack reads the legend as text.
- **New color tokens** (owner) for the body composition slices, in both themes:
  - `chart-fat`: yellow, the `warning` values (`#FFB547` / `#C77700`)
  - `chart-muscle`: red, the `danger` values (`#FF5C6C` / `#D32F3F`)
  - `chart-other`: blue, the `primary` values

  They are separate tokens because these slices aren't warnings or errors.
- **Changed components:**
  - **Line chart:** an optional reference line: dashed, 1.5 wide, in `success`, with a label at its end. The value axis always takes it in.
  - **Text input:** can have a unit after the box (Label style, `text-muted`), and use a decimal keyboard.
- **Numbers:**
  - Saved exactly as typed, with the unit chosen at that moment.
  - Shown in the current unit with at most 2 decimals (the `settings` unit helper, ft/in included).
  - A comma typed as a decimal point is read as a point, as in workout logging.
  - Allowed: weight, lean muscle and goal 1 to 999.99; body fat 1 to 75; height 50 to 250 cm, or 20 to 98.43 in for ft/in (1 ft 8 in to 8 ft 2 in).
- **Latest and change:**
  - The latest entry of a metric has the latest `measured_at`. With a tie, the one saved last wins.
  - "Since" compares it with the entry just before it in time.
  - "No change" means the two are equal once both are converted to the current unit and rounded to 2 decimals.
- **BMI** = weight in kg ÷ (height in m)², from the latest of each, converted first. It's shown with 1 decimal: 82.4 kg and 180 cm give 25.4.
- **Body composition:**
  - Fat = weight × body fat ÷ 100; lean muscle as logged; other = weight − fat − lean muscle. All are in the current unit.
  - % = each part ÷ weight × 100, with at most 2 decimals. The three can add up to 100.01 after rounding, which is fine.
  - It uses the latest weight, body fat and lean muscle entries, even when they come from different days, and shows those days.
- **Goal:**
  - It's saved in `settings` with its unit.
  - "To lose" or "to gain" is the difference between the latest weight and the goal, in the current unit.
  - "Goal reached" shows when that difference is under 0.05 (in the shown unit), so logging exactly 78 kg reaches a 78 kg goal.
  - With no weight logged, the card shows only "Goal 78 kg".
- **Time zone:** `measured_at` keeps the phone's offset, as workout times do. Dates and times show in the phone's time zone and 12- or 24-hour setting.
- **Coming back:** the Body tab and the metric screens reload each time they come into view. So after Log, Edit, Delete or a unit change in Settings, everything follows straight away (AC 4, 8).
- **Arabic:** labels and plural forms (entries) come from the translation files. The tiles, cards and lists mirror, but the donut's clockwise order doesn't. The Arabic text is drafted in build and reviewed by the owner in 04_verify.

## Choices (approved by the owner)
1. **Log button:** a compact **+ Log** in the header of the Body tab and of each metric screen, not a big button pinned at the bottom. Logging isn't a mid-workout action, so it doesn't need the thumb zone.
2. **Body tab order:** the four tiles first (2 × 2), then BMI, then the body composition card.
3. **Donut:** the pie is drawn as a donut, with your weight in the middle. A solid pie would have nowhere to put it.
4. **Goal wording:** "4.4 kg to lose" or "2.6 kg to gain" instead of "4.4 kg to go". It stays correct if you go past your goal, and "Goal reached" shows when you're within 0.05 of it.
5. **Log form:** a full screen, with empty fields and "Last: 82.4 kg" under each. Opened from a metric screen or an empty tile, it focuses that field.
6. **Edit entry and Goal** are bottom sheets. Removing the goal doesn't ask first; deleting an entry does.
7. **A tile with nothing logged** shows "–" and "Not logged yet", and tapping it opens the Log form at that field.
8. **The weight chart's scale** always takes in the goal, so the dashed goal line is always visible.
