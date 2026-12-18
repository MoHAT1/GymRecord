# Progress charts - design

- **Approved by the owner on 2026-12-18**, with all eight choices as written (listed at the end).

## Acceptance criteria → screens

| AC | What | Where |
|---|---|---|
| 1 | Exercises with logged sets, most recent first; "Best:"; search; empty state → Workout tab | Progress tab |
| 2 | This week's workouts and volume; 8 weekly bars from Sunday; tap a bar for that week | Progress tab (weekly summary) |
| 3 | Heaviest weight line, one point per workout; switch to Volume; reps-only shows Most reps / Total reps | Exercise progress |
| 4 | 1M, 3M, 6M, 1Y, All, opening on 3M; empty range says so | Exercise progress (range control) |
| 5 | Tap a point: date, value, set; link opens the workout | Exercise progress (point panel) → Workout detail |
| 6 | Records with dates; a new heavier set updates record and chart | Exercise progress (records) |
| 7 | Everything in lb when chosen; edits and deletes show straight away | Progress tab, Exercise progress (reload on focus) |
| 8 | Volume on the workout detail, not the list; Arabic, right to left | Workout detail (from `workout-history`), all screens |

## Screens

### Progress tab
- Purpose: how much you trained each week, and the way into each exercise's progress.
- Covers acceptance criteria: 1, 2, 7, 8
- Layout (filled):

```
+--------------------------------------------+
| Progress                                   |
|                                            |
| +----------------------------------------+ |
| | THIS WEEK · 13–19 Dec                  | |
| | +-----------------+ +-----------------+| |
| | | Workouts        | | Volume          || |
| | | 3               | | 12,400 kg       || |
| | | ▲ 1 vs last week| | ▲ 2,100 kg      || |
| | +-----------------+ +-----------------+| |
| |                                        | |
| |  ▂   ▃   ▅   ▁   ▆   ▄   ▇   █         | |  ← 8 weeks, this week last
| |  25O 1N  8N  15N 22N 29N 6D  13D       | |    (picked bar full primary)
| +----------------------------------------+ |
|                                            |
| [🔍 Search exercises                    ]  |
|                                            |
| EXERCISES · 12                             |
| +----------------------------------------+ |
| | [img] Bench press                   >  | |
| |       Best: 100 kg × 5                 | |
| |----------------------------------------| |
| | [fig] Pull-up                       >  | |
| |       Best: 15 reps                    | |
| |----------------------------------------| |
| | [fig] Squat                         >  | |
| |       Best: 140 kg × 3                 | |
| +----------------------------------------+ |
| ...                                        |
+--------------------------------------------+
| tab bar (Progress active)                  |
+--------------------------------------------+
```

- **Header:** "Progress", with no buttons.
- **Weekly summary card:**
  - **Heading** in Label style: "THIS WEEK · 13–19 Dec", or "WEEK OF 29 Nov – 5 Dec" when another week is picked.
  - **Two Stat tiles** side by side:
    - **Workouts:** the number of finished workouts that started that week.
    - **Volume:** weight × reps over every weighted set of those workouts, in the current unit, with a thousands separator ("12,400 kg").
    - **Change** under each, against the week before: "▲ 1 vs last week", "▼ 900 kg", or "Same as last week". Up is in `success`; down is in `text-muted`, never `danger`, because a lighter week isn't a mistake.
  - **Bar chart** of total volume for the last 8 weeks, oldest first, this week last.
    - Each week's label is its Sunday's day and short month ("13 Dec") in Label style. Where they don't fit, only every other one shows.
    - The picked week's bar is full `primary`; the others are `primary` at 45%. A week with no volume shows a 2-high stub in `border`, so it's clear the week is there.
    - **Tapping a bar** picks that week: the heading and the two tiles switch to it. Tapping the picked bar again goes back to this week. The tab opens on this week each time it comes into view.
  - A week with workouts but only reps-only sets shows its workouts, and "0 kg" volume.
- **Search field** under the card: filters the list by name as you type, ignoring case and accents, as in the exercise library. The summary card stays above it.
- **Exercise list:**
  - The heading "EXERCISES · 12" in Label style, then one Card with divided List rows.
  - **Order:** the most recently trained first (the start of the latest finished workout that had it). Ties go by name.
  - **Each row:** thumbnail (photo, or figure), the name, "Best: 100 kg × 5" in Label style, and a chevron.
    - **Best** is the heaviest set ever: the highest weight in the current unit, and with a tie, the most reps at that weight.
    - Reps-only exercises: "Best: 15 reps", the most reps in one set.
  - **Hidden** custom exercises (deleted after being logged) are listed like any other (owner).
  - Tapping a row opens Exercise progress.
- States:
  - **Empty (no finished workout at all):** an Empty state with a chart icon, "No progress yet", "Finish a workout and your progress shows here.", and **Go to Workout**. No summary card.
  - **No search match:** under the search field, a muted line: "No exercises match “xyz”". The summary card stays.
  - **Loading:** blank, with a Delayed spinner.
  - **Error:** an Empty state "Couldn't load your progress" with **Try again**.
  - **Filled:** as sketched.
- Components: Stack header (no back arrow on a tab root), Card, Stat tile, Search field, List row (with thumbnail), Empty state, Button, Delayed spinner. New: **Bar chart** (see Notes for build).

### Exercise progress
- Purpose: one exercise over time: its chart and its records.
- Covers acceptance criteria: 3, 4, 5, 6, 7
- Layout (weight exercise, filled):

```
+--------------------------------------------+
| [←] Bench press                            |
|                                            |
| [ Heaviest weight |      Volume      ]     |  ← Segmented control
|                                            |
| +----------------------------------------+ |
| | kg                                     | |
| | 100 ┤                          ●──◉    | |  ← ◉ picked point
| |  90 ┤              ●───●──●╱           | |
| |  80 ┤   ●───●───●╱                     | |
| |     └──────────────────────────────    | |
| |       Oct        Nov         Dec       | |
| |----------------------------------------| |
| | Thu 17 Dec 2026                        | |
| | 100 kg  ·  100 kg × 5                  | |
| | Open workout                        >  | |
| +----------------------------------------+ |
|                                            |
| [ 1M | 3M● | 6M | 1Y | All ]               |  ← Segmented control
|                                            |
| PERSONAL RECORDS                           |
| +-----------------+ +-----------------+    |
| | Heaviest weight | | Est. 1RM        |    |
| | 100 kg          | | 116.67 kg       |    |
| | 17 Dec 2026  >  | | 17 Dec 2026  >  |    |
| +-----------------+ +-----------------+    |
| +-----------------+ +-----------------+    |
| | Most reps       | | Most volume     |    |
| | 12              | | 2,400 kg        |    |
| | 60 kg · 3 Nov > | | 10 Dec 2026  >  |    |
| +-----------------+ +-----------------+    |
+--------------------------------------------+
| tab bar (Progress active)                  |
+--------------------------------------------+
```

- **Header:** back arrow and the exercise's name.
- **Metric switch:** a Segmented control.
  - Weight exercises: **Heaviest weight** (picked when the screen opens) | **Volume**.
  - Reps-only exercises: **Most reps** (picked when it opens) | **Total reps**.
- **Chart card:** a Line chart.
  - **One point per workout** in the range that had this exercise, at the workout's start day. Two workouts on one day are two points, side by side in start order.
  - **The value axis** is on the start side, with its unit on top ("kg", "lb", "reps") and 3 to 5 round numbers. For Heaviest weight and Most reps it starts a little below the lowest value, so small gains show. For Volume and Total reps it starts at 0.
  - **The time axis** runs along the bottom with month labels (or week labels for 1M). In Arabic it runs right to left, newest on the left.
  - **Points:** 8-wide dots on the line. The picked one gets a 2-wide `primary` ring on `background`, 16 across.
  - **A single point** shows as a dot with no line.
- **Point panel**, inside the chart card under a divider:
  - The picked workout's full date, in Body bold.
  - The value and the set behind it, in Body:
    - Heaviest weight: "100 kg · 100 kg × 5" (value · the heaviest set).
    - Volume: "2,400 kg · 6 sets" (value · the sets that made it).
    - Most reps: "15 reps · Set 2". Total reps: "38 reps · 3 sets".
  - **Open workout ›**, a List row in `primary`. It opens that workout's Workout detail (owner).
  - **Picking:** the newest point in the range is picked when the screen opens and when the range or the metric changes. Tapping anywhere on the chart picks the nearest point by date, and dragging a finger along it moves the pick.
- **Range control:** a Segmented control with 1M, 3M, 6M, 1Y and All, opening on 3M (owner). The range ends today and goes back that far. All starts at the first workout with this exercise.
- **Personal records:** the heading "PERSONAL RECORDS" in Label style, then Stat tiles, two across.
  - **Weight exercises:** Heaviest weight, Est. 1RM, Most reps, Most volume (one workout).
  - **Reps-only exercises:** Most reps, Most total reps (one workout), on one row.
  - Each tile shows the label, the value as a big number in `success`, and its date in Label style with a chevron.
    - **Most reps** on a weight exercise also shows the weight: "60 kg · 3 Nov". With a tie, the earlier date keeps the record (spec).
  - **Records cover all time**, whatever range is picked.
  - **Tapping a tile** opens the workout where the record was set.
- States:
  - **Empty range:** the chart card shows "No Bench press workouts in the last 3 months" in `text-muted`, with a compact secondary **Show all** button that picks All. The records still show.
  - **Loading:** blank, with a Delayed spinner.
  - **Error:** "Couldn't load this exercise" with **Try again**.
  - **Filled:** as sketched. Reps-only exercises have the same layout, with their own switch and records.
- Components: Stack header, Segmented control, Card, Line chart, List row, Stat tile, Button (compact secondary), Empty state, Delayed spinner.

### Workout detail (changed, from `workout-history`)
- Covers acceptance criteria: 5, 8
- **Volume line:** the summary card gets one more line, under "3 exercises · 7 sets":

```
| +----------------------------------------+ |
| | Fri 18 Dec 2026                        | |
| | 18:05 – 19:17 · 1 h 12 min             | |
| | 3 exercises · 7 sets                   | |
| | Volume: 4,250 kg                       | |
| +----------------------------------------+ |
```

  - It's the total over every weighted set, in the current unit, with a thousands separator.
  - A workout with only reps-only sets has no volume line.
  - The History list doesn't show volume (owner).
- **Opened from Progress:**
  - It opens on top of the Progress stack, with the tab bar showing Progress, and Back returns to the chart.
  - Edit and Delete work there as in History, so a point that looks wrong can be fixed on the spot.
  - After Delete, it goes back to Exercise progress, which reloads. If that exercise has no sets left, it goes back to the Progress tab.

## Navigation

```mermaid
flowchart LR
  Tab[Progress tab] -- Go to Workout, empty state --> W[Workout tab]
  Tab -- tap an exercise --> EP[Exercise progress]
  EP -- back --> Tab
  EP -- Open workout / a record tile --> D[Workout detail]
  D -- back --> EP
  D -- Edit --> E[Edit workout]
  E -- Save / ✕ --> D
  D -- Delete --> EP
  D -- Delete, exercise left with no sets --> Tab
  H[History tab] --> D2[Workout detail with Volume line]
```

The Progress tab becomes a stack, like History. Exercise progress, the Workout detail and the screens it opens (the editor, the exercise picker and the exercise form) open on top of it, with the tab bar showing.

## Notes for build
- **New component** (add it to `_shared/design-system.md`):
  - **Bar chart:** one series of vertical bars on a surface card, with a label under each in Label style. The picked bar is `primary`, the others `primary` at 45%, and an empty bar is a 2-high stub in `border`. Each bar's touch area is at least 48 high and as wide as its column. It mirrors in Arabic, so the newest bar is on the left. No value axis: the numbers are in the tiles above.
- **Changed components** in `design-system.md`:
  - **Line chart:** add a value axis with its unit, a time axis, 8-wide point dots, a picked point (a 16-wide `primary` ring), a single point drawn without a line, and right-to-left time in Arabic.
  - **Stat tile:** the change line can be `success` (up) or `text-muted` (down), and the tile can end with a date and chevron, which makes it tappable (records).
- **Every number comes from the saved sets of finished workouts**, worked out each time the screen comes into view. Nothing is stored. Each weight is converted to the current unit before comparing or adding, and shown with at most 2 decimals (storage rule).
  - **Volume** = Σ weight × reps over a workout's weighted sets. Reps-only sets never count.
  - **Heaviest weight** in a workout = its highest set weight. With a tie in the whole history, the set with more reps is "Best".
  - **Estimated 1RM** = weight × (1 + reps ÷ 30) (the Epley formula). One rep gives the weight itself. 100 kg × 5 = 116.67 kg.
  - **Most reps** = the highest reps in one set. **Total reps** = Σ reps in a workout.
  - **Records:** the highest value over all time. With a tie, the earlier workout keeps it (spec).
- **Dates and weeks:**
  - A point's date is the workout's start day in the phone's time zone, as in History.
  - Weeks start on Sunday in both languages (owner), and a workout belongs to the week its start day falls in.
  - The 8 weeks end with this week, including empty weeks.
  - "Last week" in the change line is the week before the one shown.
- **Ranges** end today and go back 1, 3, 6 or 12 calendar months from today. All has no start.
- **Coming back:** the Progress tab and Exercise progress reload each time they come into view. So a workout finished, edited or deleted anywhere shows straight away (AC 6, 7), and a unit change in Settings shows too. Exercise progress keeps its metric and range when it reloads; the picked point resets to the newest.
- **Workout detail reuse:** it's the same screen as in History, opened on top of the Progress stack, as the exercise picker was opened on top of History. Its editor, picker and exercise form must stay in that stack too.
- **Numbers in Arabic:** Western digits with "," for thousands, as elsewhere. Month and day names come from the translation files. Plural forms for workouts, sets and reps. The Arabic text is drafted in build and reviewed by the owner in 04_verify.
- **Accessibility:** each bar and point has a TalkBack label (e.g. "Week of 13 Dec: 3 workouts, 12,400 kg"; "17 Dec 2026: 100 kg"). Swiping through the points moves the pick.

## Choices (approved by the owner)
1. **Weekly summary:** two tiles (workouts and volume, each with a change against last week) above an 8-week bar chart. Tapping a bar switches the tiles to that week, rather than opening a popup.
2. **A lighter week** shows its change in muted grey, not red.
3. **The point panel** sits under the chart, not as a floating bubble, and opens on the newest point, so it's never empty.
4. **The chart's value axis** for heaviest weight and most reps starts near the lowest value, so small gains show. Volume and total reps start at 0.
5. **An empty range** has a **Show all** button.
6. **Records cover all time**, whatever the range, and tapping a record opens the workout where it was set.
7. **A workout opened from Progress** can be edited and deleted right there, as in History.
8. **Estimated 1RM** uses the Epley formula: 100 kg × 5 = 116.67 kg.
