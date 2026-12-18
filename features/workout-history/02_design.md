# Workout history - design

- **Approved by the owner on 2026-12-18**, with all eight choices as written:
  - the calendar always above the list
  - a separate Edit screen that saves on Save
  - Add set through a pre-filled sheet
  - Delete only on the detail screen
  - a start date change moving the end with it
  - a superset dragged as one block, with no handles inside it
  - a workout past midnight counting on the day it started
  - the month picker going back to the year of the oldest workout

## Acceptance criteria → screens

| AC | What | Where |
|---|---|---|
| 1 | Opens on this month; today marked; "Push day" row; nothing in progress; empty state → Workout tab | History tab |
| 2 | ‹ for last month; "No workouts in November 2026"; tap a day to see only its workouts | History tab (month bar, calendar), Month picker |
| 3 | Date, times, exercises and sets, reps only, rounds, lb | Workout detail |
| 4 | Read-only until Edit; Cancel with changes asks to discard | Workout detail, Edit workout, Discard sheet |
| 5 | Edit, delete and add sets; kept after Save and force-close; "Last:" follows | Edit workout, Edit set sheet, Add set sheet |
| 6 | Move start and end; end before start or in the future can't be saved | Edit workout (When section) |
| 7 | Add, remove, make superset, drag; routine unchanged; nothing left → asks to delete | Edit workout, Exercise picker, Make superset sheet, Remove sheet, Exercise options sheet, Delete on save sheet |
| 8 | Delete asks first, then it's gone from list and calendar | Workout detail, Delete sheet, History tab |

## Screens

### History tab
- Purpose: your finished workouts, a month at a time, with a calendar of the days you trained.
- Covers acceptance criteria: 1, 2, 8
- Layout (filled, no day picked):

```
+--------------------------------------------+
| History                                    |
|                                            |
|  [‹]      December 2026 ▾          [›]     |  ← › dimmed: this month
|                                            |
|   S    M    T    W    T    F    S          |
|             1    2    3    4    5          |
|   6    7    8    9   10   11   12          |
|        •         •         •               |
|  13   14   15   16   17  (18)  19          |  ← (18) today, outlined
|        •              •    •               |
|  20   21   22   23   24   25   26          |  ← after today: dimmed
|  27   28   29   30   31                    |
|                                            |
| +----------------------------------------+ |
| | Push day                            >  | |
| | Fri 18 Dec · 18:05 · 1 h 12 min        | |
| | 3 exercises · 7 sets                   | |
| +----------------------------------------+ |
| +----------------------------------------+ |
| | Legs                                >  | |
| | Thu 17 Dec · 18:00 · 58 min            | |
| | 5 exercises · 15 sets                  | |
| +----------------------------------------+ |
| ...                                        |
+--------------------------------------------+
| tab bar (History active)                   |
+--------------------------------------------+
```

- **Header:** "History", with no buttons.
- **Month bar:**
  - ‹ and › are 48 × 48. The month name in the middle, in Section title style with a ▾, opens the Month picker.
  - It opens on the current month.
  - › looks dimmed on the current month and does nothing. ‹ always works.
  - In Arabic the bar mirrors: ‹ (previous) sits on the right, pointing right.
- **Calendar:** see Notes for build.
  - A row of weekday letters, starting on **Sunday** in both languages (owner). Then the month's days in 7 columns.
  - A day with a finished workout has a `primary` dot under its number, and can be tapped.
  - Today has a 2-wide `primary` ring. Days after today are `text-muted` at 45%.
  - Other days can't be tapped.
  - **Picking a day:** tapping a marked day fills it with `primary` (number in `on-primary`), and the list shows only that day's workouts, under "Fri 18 Dec ✕".
    - Tapping the same day again, the ✕, or another month brings back the whole month.
    - Tapping another marked day picks that one instead.
- **List:** cards under the calendar, newest start first. The whole screen scrolls, so the calendar scrolls away above the list.
  - **Workout card:** a Card with a List row:
    - the title in Section title style
    - "Fri 18 Dec · 18:05 · 1 h 12 min" in Label style, `text-muted`: day, start time, duration
    - "3 exercises · 7 sets" in Label style
    - a chevron at the end
  - Tapping it opens the Workout detail.
  - **Duration:** "58 min" under an hour, "1 h 12 min" after.
  - No volume (owner).
- **Not listed:** a workout in progress, which stays on the Workout tab.
- States:
  - **Empty (no finished workout at all):**

```
+--------------------------------------------+
| History                                    |
|                                            |
|              [history icon]                |
|            No workouts yet                 |
|   Finish a workout and it shows here.      |
|                                            |
| [            Go to Workout             ]   |
+--------------------------------------------+
```

  - **Empty month:** the month bar and calendar show as usual, with no dots. Where the list goes, there's a muted line: "No workouts in November 2026".
  - **Loading:** blank, with a Delayed spinner.
  - **Error:** an Empty state "Couldn't load your history" with **Try again**.
  - **Filled:** as sketched.
- Components: Stack header (no back arrow on a tab root), Card, List row, Empty state, Button, Delayed spinner. New: **Month bar**, **Calendar** (see Notes for build).

### Month picker
- Purpose: jump straight to an earlier month (owner).
- Covers acceptance criteria: 2

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
|  [‹]            2026               [›]     |
|                                            |
|  [ Jan• ] [ Feb  ] [ Mar  ] [ Apr• ]       |
|  [ May  ] [ Jun• ] [ Jul  ] [ Aug  ]       |
|  [ Sep  ] [ Oct• ] [ Nov  ] [(Dec•)]       |  ← (Dec) selected
|                                            |
| [              Cancel                  ]   |
+--------------------------------------------+
```

- It's a Bottom sheet with a year bar (‹ 2026 ›) and 12 month tiles in a 4 × 3 grid. Each tile is at least 48 high, radius 12, on `surface-raised`.
- Months with a workout have a `primary` dot. The month on screen is filled with `primary`.
- Months after the current month are dimmed and can't be picked. › stops at the current year.
- ‹ goes back as far as the year of the oldest workout.
- Tapping a month closes the sheet and shows it.
- Components: Bottom sheet, Button (secondary). New: **Month tile** (see Notes for build).

### Workout detail
- Purpose: one past workout, read-only, with Edit and Delete.
- Covers acceptance criteria: 3, 4, 8
- Layout:

```
+--------------------------------------------+
| [←] Push day                     [✎ Edit]  |
|                                            |
| +----------------------------------------+ |
| | Fri 18 Dec 2026                        | |
| | 18:05 – 19:17 · 1 h 12 min             | |
| | 3 exercises · 7 sets                   | |
| +----------------------------------------+ |
|                                            |
| +----------------------------------------+ |
| | [img] Bench press                      | |
| |----------------------------------------| |
| | Set 1                       60 kg × 8  | |
| | Set 2                       60 kg × 8  | |
| | Set 3                       62.5 kg × 6| |
| +----------------------------------------+ |
| +----------------------------------------+ |
| | [fig] Pull-up                          | |
| |----------------------------------------| |
| | Set 1                         12 reps  | |
| +----------------------------------------+ |
| ┃+--------------------------------------+ |
| ┃| [Superset]                           | |
| ┃| [fig] Lateral raise                  | |
| ┃| [fig] Face pull                      | |
| ┃|--------------------------------------| |
| ┃| Round 1   Lateral raise   10 kg × 12 | |
| ┃|           Face pull       20 kg × 15 | |
| ┃| Round 2   Lateral raise   10 kg × 10 | |
| ┃|           Face pull              –   | |  ← no set for it in this round
| ┃+--------------------------------------+ |
|                                            |
|           [🗑 Delete workout]               |
+--------------------------------------------+
| tab bar (History active)                   |
+--------------------------------------------+
```

- **Header:** back arrow, the workout's title, and a compact secondary **Edit** button with a pencil icon.
- **Summary card:**
  - The full date (with the year), in Section title style.
  - "18:05 – 19:17 · 1 h 12 min", with times in the phone's 12- or 24-hour format.
  - "3 exercises · 7 sets".
  - If the end is on a later day than the start, it shows with its date: "23:30 – Sat 19 Dec 00:40".
- **Exercises:**
  - The same cards as the Workout screen, read-only: no current outline, no "Last" line, no Ungroup.
  - A thumbnail with a photo opens the Photo viewer. Rows don't react to taps.
  - **Rounds:** an exercise with no set in a round shows "–" (owner).
- **Delete workout:** a danger button with a bin icon at the end, with 24 above it. It opens the Delete sheet.
- States:
  - Loading: blank, with a Delayed spinner.
  - Error: "Couldn't load this workout" with **Try again**.
  - Not found (deleted meanwhile): "This workout isn't here any more."
  - Filled: as sketched.
- Components: Stack header, Card, Set row (no done check), Superset block, Badge, Button (compact secondary, danger), Photo viewer, Empty state, Delayed spinner.

### Delete sheet
- Covers acceptance criteria: 8

```
+--------------------------------------------+
| Delete "Push day"?                         |
| Fri 18 Dec · 7 sets. This can't be undone. |
|                                            |
| [               Delete                 ]   |
| [               Cancel                 ]   |
+--------------------------------------------+
```

- **Delete** goes back to the History tab, on the same month (and day, if it still has workouts). The card and, if it was the day's only workout, the day's dot are gone.
- Components: Bottom sheet (confirmation), Button (danger, secondary).

### Edit workout
- Purpose: change a past workout's times, sets, exercises and supersets. Nothing is saved until Save (owner).
- Covers acceptance criteria: 4, 5, 6, 7
- It opens on top of the detail, from **Edit**.
- Layout:

```
+--------------------------------------------+
| [✕] Edit workout                           |
|                                            |
| Push day                                   |  ← title, can't be changed
|                                            |
| WHEN                                       |
| Start date                                 |
| Fri 18 Dec 2026                         >  |
|--------------------------------------------|
| Start time                                 |
| 18:05                                   >  |
|--------------------------------------------|
| End date                                   |
| Fri 18 Dec 2026                         >  |
|--------------------------------------------|
| End time                                   |
| 19:17                                   >  |
|                                            |
| EXERCISES · 4                              |
| +----------------------------------------+ |
| | [≡] [img] Bench press              [✕] | |
| |----------------------------------------| |
| |     Set 1                   60 kg × 8  | |
| |     Set 2                   60 kg × 8  | |
| |     + Add set                          | |
| +----------------------------------------+ |
| ┃+--------------------------------------+ |
| ┃| [≡] [Superset]           [Ungroup]   | |
| ┃|     [fig] Lateral raise          [✕] | |
| ┃|     [fig] Face pull              [✕] | |
| ┃|     + Add to superset                | |
| ┃|--------------------------------------| |
| ┃|     Round 1  Lateral raise 10 kg × 12| |
| ┃|              Face pull     20 kg × 15| |
| ┃|     + Add round                      | |
| ┃+--------------------------------------+ |
| +----------------------------------------+ |
| | [≡] [fig] Cable fly                [✕] | |
| |     No sets yet: it's left out when    | |
| |     you save.                          | |
| |     + Add set                          | |
| +----------------------------------------+ |
|                                            |
| [ + Add exercise ]  [ + Make superset ]    |
+--------------------------------------------+
| [                Save                  ]   |
+--------------------------------------------+
```

- **Header:** ✕ at the start and "Edit workout". There's no Delete here; that's on the detail.
- **Title:** the workout's title in Section title style, as plain text. It can't be renamed (owner).
- **When:**
  - Four Date / time rows (Start date, Start time, End date, End time). Each opens the phone's own picker, and the date pickers stop at today.
  - **Errors** show under the row in `danger`:
    - "The end must be after the start." under End time.
    - "Pick a time that has already passed." under whichever row is in the future.
  - **Changing the start date** moves the end by the same number of days, so the duration stays the same. The end can then be changed on its own.
- **Exercises:** cards as in the routine editor, with their sets.
  - **Exercise card:**
    - The top row has a drag handle, the thumbnail, the name, and a remove ✕.
    - Under a divider come its Set rows. Tapping one opens the Edit set sheet.
    - Then **+ Add set**, in `primary`. It opens the Add set sheet.
  - **Superset block:**
    - The header has a drag handle, a "Superset" Badge and **Ungroup**.
    - Then the exercise rows (thumbnail, name, ✕) and **+ Add to superset**.
    - Under a divider come the round rows. Tapping one opens the Edit round sheet.
    - Then **+ Add round**.
  - **No sets yet:** an exercise or superset with no sets shows "No sets yet: it's left out when you save." in `text-muted`.
  - **Reorder:** drag a card by its handle, as in the routine editor. A superset moves as one block. "Move up" and "Move down" are available for TalkBack.
  - **✕ on a regular exercise** opens the Remove sheet.
  - **✕ on an exercise in a superset** opens the Exercise options sheet, as in the routine editor:
    - **Take out of superset:** it becomes a regular exercise right after the block.
    - **Remove from workout:** it goes, with its sets.
    - Either way, a superset left with one exercise becomes a regular one in its place.
  - **Ungroup:** the exercises become separate cards in the same place. Each keeps its sets, numbered as they were (owner).
  - **+ Add to superset:** opens the Exercise picker in Add to superset mode. A regular exercise already in the workout moves into the superset with its sets. Its sets join the rounds by number.
- **Add exercise / Make superset:** two half-width secondary buttons under the list.
  - **Add exercise** opens the Exercise picker in Add exercises mode, titled "Add to workout". Exercises already in the workout show "Added", and new ones go to the end.
  - **Make superset** opens the Make superset sheet from `workout-logging`. Here, exercises that have sets can be picked too (owner).
    - When any picked exercise has sets, the sheet says "Their sets pair up into rounds by number."
    - It looks dimmed with fewer than 2 regular exercises, and explains why when tapped.
- **Save:**
  - The primary button, pinned at the bottom. It looks dimmed while a time is wrong, and tapping it then scrolls to the error.
  - **Leftovers:** exercises with no sets are left out.
  - **Nothing left:** if no sets are left at all, the Delete on save sheet opens instead.
  - **After saving:** it goes back to the detail, which shows the changes.
  - With no changes, Save just closes.
- **Leaving with unsaved changes** (✕, Back gesture, Android back): the "Discard changes?" sheet, with **Discard** and **Keep editing**, as in the exercise form and routine editor.
- States:
  - Loading: blank, with a Delayed spinner.
  - Error, loading: "Couldn't load this workout" with **Try again**.
  - Error, saving: "Couldn't save the workout. Try again." above Save. Everything stays as edited.
  - Filled: as sketched.
- Components: Stack header, Date / time row, Card, Drag handle, Superset block, Set row, Badge, Button (primary, secondary, compact, danger), Bottom sheet, Delayed spinner. Reused: the Exercise picker (`routines`); the Edit set / Edit round and Make superset sheets (`workout-logging`); the Remove, Exercise options and Discard sheets (`routines`).

### Add set sheet / Add round sheet
- Purpose: add a forgotten set (or round) to a past workout.
- Covers acceptance criteria: 5

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Bench press · Set 3                        |
|                                            |
| Weight (kg)              [−]   60   [+]    |
| Reps                     [−]    8   [+]    |
|                                            |
| [             + Add set                ]   |
| [              Cancel                  ]   |
+--------------------------------------------+
```

- **Pre-filled** with the exercise's last set (or the superset's last round). Empty if there's none.
- **Reps-only** exercises show only Reps.
- **A round** has the name and one compact stepper row per exercise, titled "Superset · Round 3", with the button **+ Add round**. Every exercise must be filled in.
- **Adding** puts the set at the end, numbered after the last one. It's saved with the rest on Save.
- **The button** looks dimmed until the numbers are complete, and explains what's missing when tapped, as in the logging panel.
- Components: Bottom sheet, Number stepper (big for a set, compact for a round), Button (primary, secondary).

### Remove sheet
- Covers acceptance criteria: 7

```
+--------------------------------------------+
| Remove "Overhead press"?                   |
| Its 3 sets will be deleted when you save.  |
|                                            |
| [               Remove                 ]   |
| [               Cancel                 ]   |
+--------------------------------------------+
```

- With no sets, the message is "It will be taken out of this workout."
- Components: Bottom sheet (confirmation), Button (danger, secondary).

### Delete on save sheet
- Covers acceptance criteria: 7

```
+--------------------------------------------+
| Delete this workout?                       |
| It has no sets left, so it will be removed |
| from your history.                         |
|                                            |
| [               Delete                 ]   |
| [            Keep editing              ]   |
+--------------------------------------------+
```

- **Delete** deletes the workout and goes back to the History tab (owner: a workout with no exercises is removed).
- Components: Bottom sheet (confirmation), Button (danger, secondary).

## Navigation

```mermaid
flowchart LR
  Tab[History tab] -- month name --> MP[Month picker]
  MP -- a month / Cancel --> Tab
  Tab -- tap a workout --> D[Workout detail]
  Tab -- Go to Workout, empty state --> W[Workout tab]
  D -- back --> Tab
  D -- thumbnail with a photo --> Photo[Photo viewer]
  D -- Delete workout --> Del[Delete sheet]
  Del -- Delete --> Tab
  Del -- Cancel --> D
  D -- Edit --> E[Edit workout]
  E -- Save --> D
  E -- Save with no sets left --> DS[Delete on save sheet]
  DS -- Delete --> Tab
  DS -- Keep editing --> E
  E -- ✕ with changes --> Disc[Discard changes? sheet]
  Disc -- Discard --> D
  E -- tap a set or round --> ES[Edit set / round sheet]
  E -- + Add set / + Add round --> AS[Add set / round sheet]
  E -- Add exercise / + Add to superset --> Pick[Exercise picker]
  Pick -- New exercise --> Form[Exercise form]
  Form -- Save --> Pick
  Pick -- Add / ✕ --> E
  E -- Make superset --> MS[Make superset sheet]
  E -- ✕ on a regular exercise --> Rm[Remove sheet]
  E -- ✕ on a superset exercise --> Opt[Exercise options sheet]
```

The History tab becomes a stack, like the Workout tab. The detail, the editor, the picker and the exercise form open on top of it, with the tab bar showing, and Back goes one step back.

## Notes for build
- **New components** (add them to `_shared/design-system.md`):
  - **Month bar:** ‹ and › in 48 × 48 areas, with the month and year in Section title style between them, followed by ▾. The arrows mirror in Arabic. A button that can't go further looks dimmed.
  - **Calendar:**
    - A 7-column grid with weekday letters on top in Label style, `text-muted`, Sunday first in both languages (owner). Each day cell is at least 44 × 48, with the number in Body style and tabular figures.
    - **Marked day:** a 6-wide `primary` dot under the number.
    - **Today:** a 2-wide `primary` ring.
    - **Picked:** filled `primary`, with the number in `on-primary`.
    - **Future days:** at 45%.
    - The grid mirrors in Arabic, so Sunday is on the right. The numbers stay Western digits.
  - **Month tile:** a 48-high rounded tile in a 4 × 3 grid (Month picker). It can have a dot, and the picked one is filled `primary`.
- **Weekday letters and month names** come from the translation files: S M T W T F S in English; ح ن ث ر خ ج س in Arabic.
- **Months and days** are worked out in the phone's time zone, from each workout's start. A workout from 23:30 to 00:40 belongs to the day it started.
- **The editor works on a copy:**
  - It loads the workout into a draft.
  - Every change (times, sets, exercises, supersets, order) changes only the draft.
  - **Save** writes the whole draft in one transaction, so a failed save changes nothing.
  - Dirty means anything different from when the editor opened.
- **Rounds when grouping and ungrouping (owner):**
  - A round is the sets with the same number across a superset's exercises. Making a superset keeps every set's number as it is, so Set 1s become Round 1, and so on.
  - An exercise with more sets fills the later rounds on its own, and the others show "–".
  - Ungroup keeps the numbers too.
  - **Adding a round** gives every exercise in the superset a set numbered after the highest number in it.
  - **Deleting a round** deletes the sets with that number, and the higher ones move down.
- **Superset rules:** use the ones in `app/src/lib/routines.ts`, not a second copy. That means the 2-exercise minimum, take out placed right after the block, add to superset moving a regular exercise in, and no exercise twice.
- **Picker reuse:** the Exercise picker must open on top of the History stack, not switch to the Workout tab. Hidden custom exercises (deleted after being logged) aren't offered, but an exercise already in the workout stays as it is.
- **Storage rule:**
  - An edited or added weight is saved exactly as typed, with the unit chosen at that moment.
  - Weights not touched keep their value and unit, even if the set's reps changed.
  - Times keep the phone's time zone offset, as in `workout-logging`.
- **The routine is never touched.** The workout's link to it stays as it is.
- **Keyboard:** Save stays above the keyboard, as in the routine editor.
- **Coming back:**
  - The History tab reloads each time it comes into view, so a finished, edited or deleted workout shows straight away.
  - It keeps the month (and the picked day, while that day still has a workout).
  - After Delete, if the month's list is empty it shows the empty-month line, not the full empty state, unless there are no workouts at all.
- **"Last:" in workout logging** reads finished workouts, so edits and deletes here change it with no extra work. That's what AC 5 and 8 check.
- **Counts and durations in Arabic:** plural forms for exercises, sets, minutes and hours, as before. The Arabic text is drafted in build and reviewed by the owner in 04_verify.
