# Routines - design

## Acceptance criteria → screens

| AC | What | Where |
|---|---|---|
| 1 | Empty state and Create routine | Workout tab (empty) |
| 2 | Create Push day with 3 exercises; listed as "Push day · 3 exercises" | Routine editor, Exercise picker, Workout tab |
| 3 | Save blocked without a title or exercises; no exercise twice | Routine editor (errors), Exercise picker ("Added" rows) |
| 4 | Reorder and remove (after confirming), kept after saving | Routine editor, Remove sheet, Exercise options sheet |
| 5 | Add superset with 2 or more exercises; fewer can't confirm | Exercise picker (superset mode), Routine editor (superset block) |
| 6 | A superset moves as one block; Ungroup splits it; add to or take out of it in place | Routine editor, Exercise picker (add to superset), Exercise options sheet |
| 7 | Delete asks first, then the routine is gone | Routine editor (edit), Delete sheet, Workout tab |
| 8 | Kept after force-close; Arabic and right to left | every screen |

## Screens

### Workout tab
- Purpose: your routines, and the way to make a new one. `workout-logging` will add a **Start** button to each routine card. The rest of the card stays as designed here.
- Covers acceptance criteria: 1, 2, 7, 8
- Layout (filled):

```
+--------------------------------------------+
| Workout                      [≡ Exercises] |
|                                            |
| +----------------------------------------+ |
| | Push day                            >  | |
| | 3 exercises                            | |
| | Bench press, Overhead press, Tricep…   | |
| +----------------------------------------+ |
| +----------------------------------------+ |
| | Legs                                >  | |
| | 5 exercises · 1 superset               | |
| | Squat, Romanian deadlift, Leg press, … | |
| +----------------------------------------+ |
|                                            |
|                                            |
| [          + Create routine            ]   |
+--------------------------------------------+
| tab bar (Workout active)                   |
+--------------------------------------------+
```

- **Header:** "Workout" title, with the **Exercises** button from `exercise-library` kept in the end corner.
- **Routine card:** one Card per routine. Tapping anywhere on the card opens the Routine editor for that routine.
  - The title is in Section title style.
  - The count line is in Label style. A superset counts as its exercises, so 2 singles plus a superset of 2 is "4 exercises · 1 superset". The "· N supersets" part only shows when there is at least one.
  - Under it, the exercise names in Body style, `text-muted`, on one line, cut off with "…".
  - There's a chevron at the end, flipped in Arabic.
- **Order:** oldest routine first, so cards don't jump around. There's no manual sorting (out of scope).
- **Create routine:** a primary button, full width, at the bottom above the tab bar, always visible. The list scrolls above it.
- States:
  - Empty (AC 1):

```
+--------------------------------------------+
| Workout                      [≡ Exercises] |
|                                            |
|              [clipboard icon]              |
|              No routines yet               |
|   Every workout starts from a routine.     |
|   Make one with the exercises you do.      |
|                                            |
| [          + Create routine            ]   |
+--------------------------------------------+
```

  - Loading: blank, with a spinner only if it takes more than half a second (Delayed spinner, as in `exercise-library`).
  - Error: an Empty state "Couldn't load your routines" with **Try again**.
  - Filled: as sketched.
- Components: Stack header (no back arrow on a tab root), Card, List row, Button (primary, secondary compact), Empty state.

### Routine editor (New routine / Edit routine)
- Purpose: set the title, the exercises and their order, and the supersets. Edit mode can also delete the routine.
- Covers acceptance criteria: 2, 3, 4, 5, 6, 7, 8
- Layout (Edit, with a superset):

```
+--------------------------------------------+
| [✕] Edit routine                           |
|                                            |
| Title                                      |
| +----------------------------------------+ |
| | Push day                               | |
| +----------------------------------------+ |
|                                            |
| EXERCISES · 4                              |
| +----------------------------------------+ |
| | [≡] [fig] Overhead press           [✕] | |
| |           front and side shoulders     | |
| +----------------------------------------+ |
| +----------------------------------------+ |
| | [≡] [fig] Bench press              [✕] | |
| |           mid chest, front shoulders…  | |
| +----------------------------------------+ |
| ┃+--------------------------------------+ |
| ┃| [≡] [Superset]           [Ungroup]   | |
| ┃|--------------------------------------| |
| ┃|     [fig] Lateral raise          [✕] | |
| ┃|           side shoulders             | |
| ┃|--------------------------------------| |
| ┃|     [fig] Face pull              [✕] | |
| ┃|           rear shoulders, upper back | |
| ┃|--------------------------------------| |
| ┃|     + Add to superset                | |
| ┃+--------------------------------------+ |
|                                            |
| [ + Add exercise ]   [ + Add superset ]    |
|                                            |
|            [🗑 Delete routine]              |   ← Edit only
+--------------------------------------------+
| [                Save                  ]   |
+--------------------------------------------+
```

- **Header:** ✕ at the start, and the title "New routine" or "Edit routine".
- **Title:**
  - A Text input, required, up to 60 characters, saved trimmed.
  - In a new routine the keyboard doesn't open by itself, so the whole screen stays visible.
  - Two routines may have the same title.
- **Exercises section:**
  - The heading is "EXERCISES · N", counting each exercise, including those in supersets.
  - **Single exercise:** a Card holding one List row: a drag handle (≡) at the start, a 56 × 56 thumbnail (photo or figure, as in the Exercises list), the name, the target under it, and a remove ✕ at the end.
  - **Superset block:** one Card with a 4-wide `primary` stripe down its start edge.
    - Its top row has a drag handle, a "Superset" Badge, and a compact secondary **Ungroup** button at the end.
    - Under that, one row per exercise in the order they were added, each with a thumbnail, name, target and remove ✕. These rows have no drag handle of their own.
    - The last row is **+ Add to superset**, in `primary`. It opens the Exercise picker in add-to-superset mode (below).
  - There are 8 between cards, so blocks are easy to tell apart.
- **Reorder (AC 4, 6):**
  - Press and drag a handle. The card lifts (`surface-raised`, slight shadow) and follows the finger, and the other cards slide out of the way. Releasing drops it.
  - The list scrolls by itself when you drag near its top or bottom edge.
  - A superset moves as one block. Its exercises keep the order they were added in; new ones go to its end.
- **Editing a superset in place (owner, 2026-12-17):** you never have to ungroup a superset and make it again.
  - **Add:** **+ Add to superset** in the block adds one or more exercises to its end. They can be new to the routine, or single exercises already in it, which then move into the superset.
  - **Take out or remove:** ✕ on a row in a superset opens the Exercise options sheet (below). From there you can move the exercise out of the superset as a regular exercise, or remove it from the routine.
  - **Auto-cancel:** when a superset drops below 2 exercises, it's cancelled on the spot. The exercise left becomes a regular exercise in the same place.
- **Remove ✕ on a regular exercise:** asks first, in the Remove sheet (below). Nothing is removed until you confirm.
- **Ungroup:** the superset's exercises become single cards, in the same place and order.
- **Add exercise / Add superset:**
  - Two secondary buttons side by side under the list, each half the width.
  - **Add exercise** opens the Exercise picker. New exercises go to the end.
  - **Add superset** opens the Exercise picker in superset mode. The new superset goes to the end.
  - With no exercises yet, the section shows a muted line in place of the list: "Add the exercises you do in this routine." The two buttons sit under it.
- **Save:**
  - The primary button, pinned at the bottom.
  - It looks dimmed until there is a title and at least one exercise. Tapped while dimmed, it explains what's missing (AC 3):
    - "Enter a title" under the title input, which also gets a `danger` outline.
    - "Add at least one exercise" under the Exercises heading, in `danger`.
  - Saving goes back to the Workout tab, where the routine shows with its new title and count.
- **Delete routine:**
  - Edit mode only: a danger button with a bin icon, at the end of the scrolling content, with 24 above it.
  - It opens the Delete sheet below.
- **Leaving with unsaved changes** (✕, the back gesture, Android back): the same "Discard changes?" sheet as the exercise form, with **Discard** (danger) and **Keep editing** (secondary).
  - Changes means anything different from when the editor opened: title, exercises, order or supersets.
  - With no changes, it closes straight away.
- States:
  - Empty (new routine): blank title, the "Add the exercises…" line, and Save dimmed.
  - Loading (edit): blank, with a Delayed spinner.
  - Error, loading: "Couldn't load this routine" with **Try again**.
  - Error, saving: "Couldn't save the routine. Try again." above Save. Everything stays as typed.
  - Error, deleting: "Couldn't delete the routine. Try again." above the Delete button, for 4 seconds.
  - Not found (the routine was deleted elsewhere): "This routine isn't here any more."
  - Filled: as sketched.
- Components: Stack header, Text input, Card, List row (thumbnail), Badge, Button (primary, secondary, compact, danger), Bottom sheet, Empty state, Delayed spinner. New: **Drag handle**, **Superset block** (see Notes for build).

### Remove sheet (regular exercise)
- Purpose: confirm taking a regular exercise out of the routine (owner, 2026-12-17).
- Covers acceptance criteria: 4

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Remove "Triceps pushdown"?                 |
| It will be taken out of this routine.      |
|                                            |
| [               Remove                 ]   |
| [               Cancel                 ]   |
+--------------------------------------------+
```

- **Remove** takes it out of the editor's list. The routine itself only changes on Save, so ✕ → Discard still undoes it.
- Components: Bottom sheet (confirmation), Button (danger, secondary).

### Exercise options sheet (exercise in a superset)
- Purpose: take an exercise out of a superset, or remove it from the routine, with a confirmation either way.
- Covers acceptance criteria: 4, 6

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Lateral raise                              |
| In a superset with Face pull.              |
|                                            |
| [      Take out of superset            ]   |  ← secondary
| [      Remove from routine             ]   |  ← danger
| [               Cancel                 ]   |
+--------------------------------------------+
```

- **Take out of superset:** the exercise becomes a regular exercise, placed right after the superset block.
- **Remove from routine:** the exercise is taken out of the routine altogether.
- Either way, a superset left with one exercise is cancelled, and that exercise becomes a regular exercise in the block's place. With 3 or more exercises, the superset carries on with the rest.
- The message names the other exercises in the superset: "In a superset with Face pull and Cable fly."
- Components: Bottom sheet, Button (secondary, danger, secondary).

### Delete sheet
- Purpose: confirm deleting a routine.
- Covers acceptance criteria: 7

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Delete "Push day"?                         |
| Workouts you've done with it stay in your  |
| history.                                   |
|                                            |
| [               Delete                 ]   |
| [               Cancel                 ]   |
+--------------------------------------------+
```

- **Delete** goes straight back to the Workout tab, where the card is gone. There's no Discard question, because the routine no longer exists.
- Components: Bottom sheet (confirmation), Button (danger, secondary).

### Exercise picker (Add exercise / Add superset)
- Purpose: choose exercises for the routine, several at a time.
- Covers acceptance criteria: 2, 3, 5
- It's the Exercises list from `exercise-library` in **pick mode**: the same search field, filter row, grouped list, Create "xyz" and New exercise. Tapping a row selects it instead of opening its detail.
- Layout (Add superset, 1 selected):

```
+--------------------------------------------+
| [✕] Add superset                           |
| +----------------------------------------+ |
| | [🔍] Search exercises                   | |
| +----------------------------------------+ |
|  +------+ +------+ +------+ +------+ +---  |
|  |figure| |figure| |figure| |figure| |fi   |
|  |Compnd| |Glutes| |Quads | |Hamstr| |Ca   |
|  +------+ +------+ +------+ +------+ +---  |
|                                            |
| SHOULDERS · 6                              |
| +----------------------------------------+ |
| | [fig] Face pull                    (1) | |  ← selected
| |       rear shoulders, upper back       | |
| |----------------------------------------| |
| | [fig] Lateral raise                ( ) | |
| |       side shoulders                   | |
| |----------------------------------------| |
| | [fig] Overhead press         [Added]   | |  ← already in the routine
| |       front and side shoulders         | |
| +----------------------------------------+ |
| ...                                        |
| [          + New exercise              ]   |
+--------------------------------------------+
| Select at least 2 exercises                |
| [         Add superset (1)             ]   |  ← dimmed below 2
+--------------------------------------------+
```

- **Three modes:**

| Mode | Opened by | Title | Least to pick | Bottom button |
|---|---|---|---|---|
| Add exercises | Add exercise | Add exercises | 1 | "Add 3 exercises", or "Add exercise" for one |
| Add superset | Add superset | Add superset | 2 | "Add superset (N)" |
| Add to superset | + Add to superset in a block | Add to superset | 1 | "Add to superset (N)" |

- ✕ closes the picker without adding anything, with no question asked.
- **Selecting:**
  - Tapping a row toggles it.
  - A selected row has a `surface-raised` background and a filled `primary` circle at the end, holding its pick number (1, 2, 3…). An unselected row has an empty circle outline.
  - Exercises are added in the order they were picked, and unpicking renumbers the rest.
  - Selections stay while you change the filter or search, so you can pick from Chest, then switch to Shoulders.
- **Already in the routine (AC 3):** the row shows an "Added" Badge instead of the circle, at 45% opacity, and can't be selected. The one exception is below.
- **Add to superset mode:**
  - A regular exercise already in the routine shows an "In routine" Badge next to its circle, and can be selected. Adding it moves it into the superset, so it's never in the routine twice.
  - Exercises already in this superset or another one show "Added" and can't be selected.
- **Bottom button**, pinned:
  - It's dimmed until the mode's minimum is selected. Tapped while dimmed, it explains what's missing:
    - "Select an exercise" in the two modes that need 1.
    - "Select at least 2 exercises" in Add superset (AC 5). That line shows above the button in `text-muted` until 2 are selected, and turns `danger` if tapped while dimmed.
  - Tapping it adds the selection and goes back to the editor:
    - new exercises go to the end of the routine
    - a new superset goes to the end of the routine
    - added superset exercises go to the end of that superset
- **New exercise / Create "xyz":**
  - Opens the exercise form from `exercise-library`.
  - After Save, it comes back to the picker, not to the exercise's detail, with the new exercise already selected.
- States: as the Exercises list, plus the selection above. With every exercise in a group already added, the group still shows, its rows marked "Added".
- Components: everything the Exercises list uses, plus Badge ("Added"). New: **Selection circle** (see Notes for build).

## Navigation

```mermaid
flowchart LR
  Tab[Workout tab] -- Create routine --> New[Routine editor: new]
  Tab -- tap a routine --> Edit[Routine editor: edit]
  Tab -- Exercises --> Lib[Exercises, from exercise-library]
  New -- Add exercise / Add superset / Add to superset --> Pick[Exercise picker]
  Edit -- Add exercise / Add superset / Add to superset --> Pick
  Edit -- ✕ on a regular exercise --> Remove[Remove sheet]
  Edit -- ✕ on a superset exercise --> Options[Exercise options sheet]
  Remove -- Remove / Cancel --> Edit
  Options -- Take out / Remove / Cancel --> Edit
  Pick -- Add / ✕ --> Back[back to the editor]
  Pick -- New exercise / Create --> Form[Exercise form]
  Form -- Save --> PickSel[picker, new exercise selected]
  New -- Save --> Tab
  Edit -- Save --> Tab
  Edit -- Delete routine --> Sheet[Delete sheet]
  Sheet -- Delete --> Tab
  Sheet -- Cancel --> Edit
  New -- ✕ with changes --> Discard[Discard changes? sheet]
  Edit -- ✕ with changes --> Discard
  Discard -- Discard --> Tab
```

All of these screens open on top of the Workout tab, like the exercise screens: the tab bar stays visible, and Back goes one step back.

## Notes for build
- **New components** (add them to `_shared/design-system.md`):
  - **Drag handle:** a ≡ icon in a 48 × 48 touch area, `text-muted`. Dragging starts as soon as the finger moves on it; no long press is needed.
    - For TalkBack, each draggable card also offers "Move up" and "Move down" accessibility actions, because a screen reader can't drag.
  - **Superset block:** a Card with a 4-wide `primary` stripe on its start edge (it moves to the right in Arabic), a header row (drag handle, "Superset" Badge, Ungroup), and divided rows.
  - **Selection circle:** 28 across, inside a 48 × 48 touch area.
    - Unselected: a 2-wide `border` ring.
    - Selected: filled `primary`, with the pick number in `on-primary`, Label style, bold.
- **Drag-and-drop library:**
  - It must run in Expo Go with the Reanimated and Gesture Handler versions already in the app.
  - If no library works, stop and tell the owner before swapping drag for something else (e.g. arrow buttons). Reordering by drag is part of this design.
- **Picker reuse:** add the pick mode to the existing Exercises list component (`exercise-library` planned for this), not a second copy. Browse mode must stay exactly as it is.
- **Passing picks back:** the editor's unsaved state (title, exercises, supersets) must survive opening the picker and the exercise form, and come back intact. It isn't saved to the database until Save.
- **Superset rules (spec and owner, automated):**
  - A superset always has at least 2 exercises. When one drops to 1, by removing or taking an exercise out, it's cancelled, and the exercise left becomes a regular exercise in the block's place.
  - Taking an exercise out of a superset places it right after the block, as a regular exercise.
  - Adding to a superset puts the exercises at its end. A regular exercise already in the routine moves into it rather than being copied.
  - The same exercise can't be in a routine twice, in a superset or not.
  - Order is saved exactly as shown.
  - Keep these rules in one place in the code: `workout-logging` edits supersets mid-workout with the same rules.
- **Counts in Arabic:** "N exercises" and "N supersets" use i18next plural forms, which Arabic needs: one, two, few (3–10), many (11–99) and other. Western digits as always. The Arabic text is drafted in build and reviewed by the owner in 04_verify.
- **Deleting a custom exercise that's in a routine** (the question `exercise-library` left to this feature):
  - **Proposed:** the exercise is taken out of every routine that has it. A superset left with one exercise becomes a single exercise.
  - The exercise's delete sheet says so when it applies: 'Delete "Cable fly"? It will also be removed from 2 routines.'
  - A routine left with no exercises stays on the Workout tab as "No exercises", and its editor asks for at least one before it can be saved.
  - What happens to past workouts is for `workout-logging`. Workouts keep their own copy, so history isn't affected.
- **Delete routine:** deleting a routine also deletes its exercise list. Past workouts aren't touched: they keep their own copy of the title and exercises (`workout-logging`).
- **Workout tab:** the "coming soon" message goes. The tab reloads its routines each time it comes into view, so a save or delete shows straight away.
- **Keyboard:** Save stays above the keyboard while typing the title, as in the exercise form.
