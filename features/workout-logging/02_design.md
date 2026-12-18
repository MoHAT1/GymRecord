# Workout logging - design

## Acceptance criteria → screens

| AC | What | Where |
|---|---|---|
| 1 | Start "Push day" Now: title, exercises in order, running timer; Finish asks, then back to the routine list; Discard asks, then deletes | Workout tab, Start sheet, Workout screen, Finish sheet, Discard sheet |
| 2 | "Last: …" from the most recent finished workout, in the current unit; nothing when never done | Workout screen (exercise card) |
| 3 | First set empty; Add set; next set pre-filled; edit Set 2; delete Set 1 and the rest renumber | Workout screen (logging panel, set rows), Edit set sheet |
| 4 | Pull-up asks reps only; Weighted pull-up asks weight and reps | Workout screen (logging panel) |
| 5 | Superset: Add round logs one set per exercise, "Round 1"; next round pre-filled | Workout screen (superset block, logging panel) |
| 6 | Add Cable fly and make a superset today; the routine stays unchanged | Workout screen, Exercise picker, Make superset sheet |
| 7 | Force-close after two sets: the workout, both sets and the timer are still there | Workout tab (in-progress card), Workout screen |
| 8 | Earlier date: yesterday 18:00, no timer; Finish offers 19:00, changed to 19:30 | Start sheet, Earlier date sheet, Workout screen, Finish sheet |

## Screens

### Workout tab (changed)
- Purpose: start a workout from a routine, or get back to the one in progress. Everything else on the tab stays as designed in `routines`.
- Covers acceptance criteria: 1, 7, 8
- Layout (a workout in progress):

```
+--------------------------------------------+
| Workout                      [≡ Exercises] |
|                                            |
| +========================================+ |  ← primary outline
| | IN PROGRESS                            | |
| | Push day                       0:42:13 | |
| | 5 sets                                 | |
| | [            Continue              ]   | |
| +========================================+ |
|                                            |
| +----------------------------------------+ |
| | Push day                            >  | |
| | 3 exercises                            | |
| | Bench press, Overhead press, Tricep…   | |
| | [             ▶ Start              ]   | |  ← dimmed while one is in progress
| +----------------------------------------+ |
| +----------------------------------------+ |
| | Legs                                >  | |
| | 5 exercises · 1 superset               | |
| | Squat, Romanian deadlift, Leg press, … | |
| | [             ▶ Start              ]   | |
| +----------------------------------------+ |
|                                            |
| [          + Create routine            ]   |  ← secondary
+--------------------------------------------+
| tab bar (Workout active)                   |
+--------------------------------------------+
```

- **In-progress card**, only while a workout is in progress, always first:
  - A Card with a 2-wide `primary` outline.
  - "IN PROGRESS" in Label style, `primary`.
  - The workout's title in Section title style, with the timer at the end in Section title style, tabular figures, counting live. A past-date workout shows its date and start time instead, e.g. "Yesterday, 18:00".
  - The number of sets logged, in Label style ("5 sets", plural forms).
  - **Continue**: a primary button, 48 high, full width inside the card. Tapping anywhere on the card also continues.
- **Routine card:** as in `routines`, plus a primary **▶ Start** button, 48 high, full width, at the bottom of the card. Start catches its own tap. Tapping anywhere else on the card still opens the routine editor.
  - While a workout is in progress, every Start looks dimmed. Tapped, it opens the Workout in progress sheet (below).
  - A routine with no exercises can still be started. Its workout opens with an empty list, and exercises can be added there.
- **Create routine** becomes a secondary button once there is at least one routine, so the Start buttons stand out. With no routines it stays primary, as the empty state's only action.
- States:
  - Empty (no routines): unchanged from `routines`.
  - Loading and error: unchanged. The in-progress card loads with the routines.
  - Filled, no workout in progress: routine cards with Start, no in-progress card.
  - Filled, workout in progress: as sketched.
- Components: Stack header, Card, Button (primary, secondary), Empty state, Delayed spinner.

### Start sheet
- Purpose: choose between a workout now and one on an earlier date.
- Covers acceptance criteria: 1, 8

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Start "Push day"                           |
|                                            |
| [            ▶ Now                     ]   |  ← primary
| [            📅 Earlier date            ]   |  ← secondary
| [              Cancel                  ]   |
+--------------------------------------------+
```

- **Now:** starts the workout and opens the Workout screen, with the timer at 0:00:00.
- **Earlier date:** swaps the sheet's content for the Earlier date sheet.
- Components: Bottom sheet, Button (primary, secondary).

### Earlier date sheet
- Purpose: pick when a forgotten workout started.
- Covers acceptance criteria: 8

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Earlier workout                            |
|                                            |
| Date                                       |
| Yesterday, Thu 17 Dec                   >  |
|--------------------------------------------|
| Start time                                 |
| 18:00                                   >  |
|                                            |
| [               Start                  ]   |
| [              Cancel                  ]   |
+--------------------------------------------+
```

- **Date** and **Start time** are List rows. Each opens the phone's own date or time picker. Times follow the phone's 12- or 24-hour setting.
- **Defaults:** yesterday, at the current hour rounded down (18:00 if it's 18:40 now).
- **Labels:** dates in the last week read "Today", "Yesterday" or the weekday. Older ones read "Thu 10 Dec", plus the year if it isn't this year.
- **Not in the future:** the date picker can't go past today. A start time later than now shows "Pick a time that has already passed." under the row, in `danger`, and Start looks dimmed.
- **Start** opens the Workout screen for that date and time, with no timer.
- Components: Bottom sheet, List row, Button (primary, secondary).

### Workout in progress sheet
- Purpose: explain why a second workout can't start, and offer the way back.

```
+--------------------------------------------+
| A workout is in progress                   |
| Finish or discard "Push day" before        |
| starting another one.                      |
|                                            |
| [          Continue Push day           ]   |  ← primary
| [              Cancel                  ]   |
+--------------------------------------------+
```

- Components: Bottom sheet, Button (primary, secondary).

### Workout screen
- Purpose: log the workout's sets. It's a copy of the routine taken at Start. Changes here are for today only.
- Covers acceptance criteria: 1, 2, 3, 4, 5, 6, 7, 8
- It opens full screen, above the tab bar, so the whole height goes to logging.
- Layout (started Now, Bench press current):

```
+--------------------------------------------+
| [←] Push day                    [Finish]   |
| 0:42:13                           5 sets   |
|                                            |
| +========================================+ |  ← current: primary outline
| | [img] Bench press                      | |
| |       Last: 80 kg × 8, 8, 6            | |
| |----------------------------------------| |
| | Set 1                       60 kg × 8  | |
| | Set 2                       60 kg × 8  | |
| +========================================+ |
| +----------------------------------------+ |
| | [fig] Overhead press                   | |
| |       Last: 40 kg × 10, 10 · 35 kg × 8 | |
| +----------------------------------------+ |
| +----------------------------------------+ |
| | [fig] Pull-up                          | |
| |       Last: 12, 10, 8 reps             | |
| +----------------------------------------+ |
| ┃+--------------------------------------+ |
| ┃| [Superset]               [Ungroup]   | |
| ┃| [fig] Lateral raise                  | |
| ┃| [fig] Face pull                      | |
| ┃|--------------------------------------| |
| ┃| Round 1   Lateral raise   10 kg × 12 | |
| ┃|           Face pull       20 kg × 15 | |
| ┃+--------------------------------------+ |
|                                            |
| [ + Add exercise ]  [ + Make superset ]    |
|                                            |
|           [🗑 Discard workout]              |
+--------------------------------------------+
| BENCH PRESS · SET 3                        |
| Weight (kg)              [−]   60   [+]    |
| Reps                     [−]    8   [+]    |
| [              + Add set               ]   |
+--------------------------------------------+
```

- **Header:**
  - The back arrow goes to the Workout tab. The workout stays in progress, so nothing is asked.
  - The title is the workout's own copy of the routine title.
  - **Finish:** a compact button at the end. It looks dimmed while no set is logged. Tapped then, "Log a set before finishing." shows under the timer row in `danger` for 4 seconds. Otherwise it opens the Finish sheet.
- **Timer row**, under the header:
  - Started now: the time since the start in Big number style, tabular figures, as 42:13 under an hour and 1:02:13 after that. It's worked out from the start time, so it keeps counting while the app is closed (AC 7).
  - Earlier date: "Yesterday, 18:00" in Section title style. There is no timer (AC 8).
  - The number of sets logged at the end, in Label style. A superset round counts one set per exercise.
- **Exercise card**, one per exercise not in a superset:
  - The top row has a 56 × 56 thumbnail, the name, and under it the "Last" line in Label style.
  - If the exercise has a photo, tapping the thumbnail opens the Photo viewer. Tapping anywhere else on the top row makes the card current.
  - **Last line (AC 2):**
    - It shows the sets from the most recent finished workout that included the exercise, in the current weight unit, with at most 2 decimals.
    - Sets in a row with the same weight share it, so "80 kg × 8, 8, 6" or "40 kg × 10, 10 · 35 kg × 8". Reps-only exercises show "12, 10, 8 reps".
    - It takes at most 2 lines, then ends in "…".
    - It's left out when the exercise has never been done.
  - **Set rows:** under a divider, one Set row per logged set: "Set 1" at the start, "60 kg × 8" (or "12 reps") at the end, in Body style with tabular figures. Each row is 48 high, and tapping it opens the Edit set sheet.
- **Superset block:**
  - It's the Superset block from `routines` without the drag handle or the ✕ on each row.
  - The header has a "Superset" Badge and a compact **Ungroup** button.
  - The exercises are listed with thumbnails, in order. A photo opens the Photo viewer.
  - Exercises in a superset have no "Last" line (owner's decision).
  - **Round rows:** "Round 1" at the start, then one line per exercise: its name and "10 kg × 12". Tapping a round opens the Edit round sheet.
  - **Ungroup:**
    - It splits the block into separate exercise cards, in the same place and order.
    - Once a round is logged, Ungroup looks dimmed. Tapped then, it shows "Delete its rounds to ungroup." under the header in `danger` for 4 seconds.
- **Current exercise:**
  - Exactly one exercise card or superset block is current. It's shown with a 2-wide `primary` outline, and it's what the logging panel logs to.
  - Tapping a card or block makes it current, and the list scrolls so it's in view above the panel.
  - When the screen opens, the current one is whichever got the most recently logged set. With nothing logged yet, it's the first in the list. The same rule applies after the app is force-closed.
- **Logging panel**, pinned at the bottom:
  - The heading is in Label style, in capitals: "BENCH PRESS · SET 3", or "SUPERSET · ROUND 2" for a superset. The number is the one the next set or round will get.
  - **Weight × reps exercise:**
    - A **Weight (kg)** row (or lb, from Settings) and a **Reps** row. Each has its label at the start and a Number stepper at the end.
    - The same applies to weighted versions such as Weighted pull-up (AC 4).
  - **Reps-only exercise:** only the Reps row (AC 4).
  - **Steppers:**
    - Weight steps by 2.5 kg or 5 lb, and can't go below 0.
    - Reps step by 1, and can't go below 1.
    - Tapping the number opens the number keyboard to type it.
    - On an empty stepper, + starts at one step (2.5 kg, 5 lb or 1 rep), and − does nothing.
  - **Pre-fill (AC 3):**
    - An exercise's first set starts empty, shown as "–" (owner's decision).
    - After Add set, the steppers keep that set's numbers, so a repeat set is one tap.
    - Switching to an exercise that already has sets fills in its last set.
  - **Add set:**
    - A primary button, 56 high, full width.
    - It looks dimmed until every value is filled in. Tapped then, it shows "Enter the weight and reps" (or "Enter the reps") in `danger` above it.
    - The set is saved on the phone at once. It appears at the bottom of the card, and the heading moves on to the next number.
  - **Superset (AC 5):**
    - Each exercise gets its name, then one row with two compact Number steppers side by side: weight with its unit, then reps. A reps-only exercise has just the reps stepper.
    - The button is **+ Add round**. It needs every exercise filled in, and logs one set for each.
    - After a round, the steppers keep that round's numbers.
  - The panel stays above the keyboard while typing. If a superset's rows don't fit in half the screen, they scroll inside the panel and Add round stays pinned.
  - It's hidden while the workout has no exercises.
- **Add exercise / Make superset** are two half-width secondary buttons under the list.
  - **Add exercise** opens the Exercise picker from `routines`, in Add exercises mode, titled "Add to workout". Exercises already in today's workout show "Added". New exercises go to the end of the workout, and the first one added becomes current.
  - **Make superset** opens the Make superset sheet. It looks dimmed until 2 exercises could be grouped. Tapped then, it shows "You need 2 exercises with no sets yet." under the buttons for 4 seconds.
- **Discard workout:** a danger button with a bin icon at the end of the scrolling content, with 24 above it. It opens the Discard sheet.
- States:
  - Empty (no exercises, e.g. from a routine that had none): the muted line "Add the exercises you're doing today." where the list goes, the two buttons under it, no panel, and Finish dimmed.
  - Loading: blank, with a Delayed spinner.
  - Error, loading: "Couldn't load your workout" with **Try again**.
  - Error, saving a set: "Couldn't save the set. Try again." above Add set, in `danger`. The typed values stay.
  - Filled: as sketched.
- Components: Stack header, Card, List row (thumbnail), Set row, Badge, Button (primary, secondary, compact, danger), Number stepper, Photo viewer, Superset block, Delayed spinner. New: **Logging panel**, **Number stepper (compact)** and the **current outline** (see Notes for build).

### Edit set sheet / Edit round sheet
- Purpose: fix a typo, or delete a set or round.
- Covers acceptance criteria: 3, 5

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Bench press · Set 2                        |
|                                            |
| Weight (kg)              [−]   60   [+]    |
| Reps                     [−]    6   [+]    |
|                                            |
| [               Save                   ]   |
| [            Delete set                ]   |  ← danger
| [              Cancel                  ]   |
+--------------------------------------------+
```

- The steppers start with the set's values in the current unit.
- **Save** updates the row in place. A weight that wasn't touched keeps the value and unit it was saved with, so nothing gets rounded.
- **Delete set:**
  - It swaps the sheet's content for a confirmation: 'Delete Set 2? 60 kg × 6' with **Delete** (danger) and **Cancel**.
  - After deleting, the sets that follow move up a number (Set 3 becomes Set 2).
- **Edit round** is the same sheet for a superset round. Its title is "Superset · Round 1", it has one compact stepper row per exercise, and **Delete round** removes the whole round. Later rounds renumber.
- Components: Bottom sheet, Number stepper (big for a set, compact for a round), Button (primary, danger, secondary).

### Make superset sheet
- Purpose: group two or more of today's exercises for this workout only (AC 6).
- Covers acceptance criteria: 6

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Make superset                              |
| Pick the exercises to do together today.   |
|                                            |
| [fig] Bench press          [Has sets]      |  ← 45%, can't pick
| [fig] Overhead press                  (1)  |
| [fig] Triceps pushdown                ( )  |
| [fig] Cable fly                       (2)  |
| [fig] Lateral raise     [In superset]      |  ← 45%, can't pick
|                                            |
| [        Make superset (2)             ]   |
| [              Cancel                  ]   |
+--------------------------------------------+
```

- It lists today's exercises in workout order, each with a Selection circle.
- **Can't be picked** (Badge, 45% opacity):
  - "Has sets" for an exercise that already has logged sets. Its sets aren't rounds, so they can't be grouped.
  - "In superset" for an exercise already in a superset.
- **Make superset (N)** looks dimmed until 2 are picked. Tapped then, "Select at least 2 exercises" turns `danger` above it.
- **The new block:**
  - It goes where the topmost picked exercise was, with its exercises in pick order. It becomes current.
  - Only the workout changes. The routine stays as it was (AC 6).
- If the list is longer than the sheet, it scrolls and the buttons stay pinned.
- Components: Bottom sheet, List row (thumbnail), Selection circle, Badge, Button (primary, secondary).

### Finish sheet
- Purpose: confirm the end of the workout and save its end time.
- Covers acceptance criteria: 1, 8
- Started Now:

```
+--------------------------------------------+
| Finish workout?                            |
| 42 min · 5 sets                            |
|                                            |
| [              Finish                  ]   |  ← primary
| [            Keep going                ]   |
+--------------------------------------------+
```

- Earlier date:

```
+--------------------------------------------+
| Finish workout?                            |
| Started yesterday, 18:00 · 5 sets          |
|                                            |
| End date                                   |
| Yesterday, Thu 17 Dec                   >  |
|--------------------------------------------|
| End time                                   |
| 19:00                                   >  |
|                                            |
| [              Finish                  ]   |
| [            Keep going                ]   |
+--------------------------------------------+
```

- **Now:** the end time is the moment you tap Finish.
- **Earlier date (AC 8):**
  - The end starts at 1 hour after the start, or now if that's sooner. The date and time rows open the phone's pickers.
  - An end at or before the start shows "The end must be after the start." in `danger`, and Finish looks dimmed. An end in the future does the same, with "Pick a time that has already passed."
- **Finish:**
  - It saves the end time and goes back to the Workout tab. The in-progress card is gone and the routine list shows (AC 1).
  - Exercises with no sets are left out of the saved workout, so history shows only what was done.
- Components: Bottom sheet, List row, Button (primary, secondary).

### Discard sheet
- Covers acceptance criteria: 1

```
+--------------------------------------------+
| Discard this workout?                      |
| Its 5 sets will be deleted. This can't be  |
| undone.                                    |
|                                            |
| [              Discard                 ]   |  ← danger
| [            Keep going                ]   |
+--------------------------------------------+
```

- **Discard** deletes the workout and its sets, then goes back to the Workout tab, where the Start buttons work again.
- With no sets logged, the message reads "Nothing has been logged yet."
- Components: Bottom sheet, Button (danger, secondary).

## Navigation

```mermaid
flowchart LR
  Tab[Workout tab] -- Start --> StartS[Start sheet]
  StartS -- Now --> W[Workout screen]
  StartS -- Earlier date --> Early[Earlier date sheet]
  Early -- Start --> W
  Tab -- Start while one is in progress --> Busy[Workout in progress sheet]
  Busy -- Continue --> W
  Tab -- Continue / in-progress card --> W
  W -- back --> Tab
  W -- tap a set or round --> EditS[Edit set / round sheet]
  EditS -- Save / Delete / Cancel --> W
  W -- Add exercise --> Pick[Exercise picker]
  Pick -- New exercise --> Form[Exercise form]
  Form -- Save --> Pick
  Pick -- Add / ✕ --> W
  W -- Make superset --> MS[Make superset sheet]
  MS -- Make superset / Cancel --> W
  W -- thumbnail with a photo --> Photo[Photo viewer]
  Photo -- ✕ / back --> W
  W -- Finish --> Fin[Finish sheet]
  Fin -- Finish --> Tab
  Fin -- Keep going --> W
  W -- Discard workout --> Dis[Discard sheet]
  Dis -- Discard --> Tab
  Dis -- Keep going --> W
```

The Workout screen opens full screen, above the tab bar. The picker, the exercise form and the photo viewer open on top of it, and Back goes one step back.

## Notes for build
- **Approved by the owner on 2026-12-18**, with all nine proposals as written: the pinned logging panel, Finish in the header, a Start button in each card, dimmed Start buttons while a workout is in progress, Make superset only for exercises with no sets, skipped exercises dropped at Finish, Earlier date defaulting to yesterday, a logged custom exercise hidden rather than deleted, and steppers of 2.5 kg / 5 lb / 1 rep.
- **New components** (add them to `_shared/design-system.md`):
  - **Logging panel:** pinned to the bottom of the screen, above the keyboard. `surface` background, a `border` line on top, top corners rounded 16, padding 16.
    - It holds a heading in Label style (capitals), the stepper rows, and the main button: 56 high, full width.
  - **Number stepper (compact):** 48 high, with the number 24 bold in tabular figures and − / + in 48 × 48 touch areas. The unit or "reps" goes in Label style next to the number. It's used for supersets and the Edit round sheet.
  - **Current outline:** a 2-wide `primary` border on a Card or Superset block, marking the one being logged.
  - **Set row:** used here without the done check. Every logged set is done (there are no planned sets), and tapping the row edits it.
- **The workout is a copy:**
  - At Start, the routine's title, exercises, order and supersets are copied into the workout.
  - Nothing done in the workout writes to the routine. Editing, deleting or starting from the routine later never changes the workout (automated).
  - Deleting a routine only clears the workout's link to it. A workout in progress carries on.
- **One workout in progress:** the database can hold at most one workout with no end time. Starting a second is refused even if the UI misses it.
- **Saving:**
  - Every Add set, Add round, edit and delete is written straight away. Nothing waits for Finish.
  - Values typed but not yet added are lost on force-close, which is fine.
  - The current exercise isn't stored: it's worked out from the most recent set.
- **Numbers:**
  - Weight is saved exactly as typed, with the unit chosen at that moment (product principle, automated).
  - Typing accepts up to 2 decimals and a `.`, `,` or Arabic `٫` separator. The highest values are 9999.99 for weight and 999 for reps.
  - Reps are whole numbers, 1 or more. Weight is 0 or more.
  - Everything shown is converted to the current unit, with at most 2 decimals. That includes the pre-filled steppers.
  - If the unit is changed in Settings mid-workout, the pre-fill shows the converted value.
- **The "Last" line:**
  - It comes from the most recent finished workout that included the exercise, from any routine, that started before this workout. A past-date workout therefore shows what came before it, not later ones.
  - Sets done in a superset last time count too.
  - It's shown only on exercises outside a superset.
- **Rounds:** a round is the set with the same number on each exercise in the superset. Deleting a round deletes those sets, and later rounds move up.
- **Make superset / Ungroup:**
  - Make superset groups only exercises with no sets. Ungroup is refused once a round is logged.
  - Use the superset rules already written for `routines` (`app/src/lib/routines.ts`), not a second copy.
- **Finish:**
  - It needs at least one set (automated).
  - A past-date end must be after the start and not in the future (automated).
  - Exercises with no sets are dropped from the workout as it's saved.
- **Deleting a custom exercise that's been logged** (left open by `routines`):
  - **Proposed:** the exercise is hidden instead of deleted. It disappears from the Exercises list and every picker, but past workouts and a workout in progress keep showing its name, photo and sets. Logged data is never lost.
  - Its delete sheet adds: "Workouts you've logged with it stay in your history."
  - An exercise that has never been logged is deleted for real, as now.
- **Time:**
  - Times are stored with the phone's time zone offset. They're shown in the phone's 12- or 24-hour format, with Western digits in Arabic.
  - The timer is worked out from the start time, never counted up in memory.
- **Counts in Arabic:** "N sets", "N min" and "Set N" / "Round N" use i18next plural forms, as in `routines`. Check in Arabic that "60 kg × 8" keeps weight first and reps second. The Arabic text is drafted in build and reviewed by the owner in 04_verify.
- **Back on the Workout screen:** Android back and the back gesture go to the Workout tab without asking, because nothing is lost. Bottom sheets close first.
