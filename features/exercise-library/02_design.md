# Exercise library - design

Status: approved by the owner on 2026-12-17. The sketches show the dark theme in English unless they say otherwise. Arabic labels are placeholders: the final Arabic text is written in 03_build and reviewed by the owner.

## Acceptance criteria → screens

| # | Criterion (short) | Screen / state |
|---|---|---|
| 1 | Exercises button; list grouped by muscle; name, target, figure | Workout tab, Exercises |
| 2 | Filter row: 12 groups + Compound, with figures | Exercises (filter selected) |
| 3 | Search, alone and with a filter | Exercises (searching) |
| 4 | Pull-up and Weighted pull-up under Lats; Reps only mark | Exercises (row badges) |
| 5 | Create a custom exercise; Save blocked until name and group | New exercise form, Muscle group sheet |
| 6 | Photo from camera or gallery; shows instead of figure; remove brings figure back | Exercise detail, Photo source sheet, Photo viewer |
| 7 | Edit or delete a custom exercise; built-in only allows a photo | Exercise detail, Edit exercise form |
| 8 | Arabic, right to left, Arabic search; kept after restart | Exercises in Arabic; all screens |

## The GymR body figures
Every figure in this feature is drawn the same way, in the style of the owner's reference picture but in GymR's own colors:

| Part | Dark | Light |
|---|---|---|
| Body | `surface-raised` | `surface-raised` |
| Outline and muscle lines | `border` | `border` |
| Main muscle | `primary` | `primary` |
| Other muscles worked (built-in compound exercises) | `primary` at 45% opacity | `primary` at 45% opacity |

Three kinds of figure:
- **Muscle group figure** (filter row, muscle group sheet): cropped like the reference picture.
  - Upper body groups show the torso.
  - Lower body groups show the hips and legs.
  - Chest, Shoulders, Biceps, Core and Quads are seen from the front. Lats, Upper back, Lower back, Triceps, Glutes, Hamstrings and Calves are seen from the back.
- **Compound figure** (Compound filter): a full body, front view, with chest, shoulders, quads and core highlighted. It reads as "lots of muscles at once".
- **Exercise figure** (default image of an exercise):
  - At full size (detail screen): front and back views side by side.
  - As a thumbnail (list rows): only the view that shows its main muscle.

Figures are never mirrored in Arabic: a body looks the same either way.

```
 muscle group figure      exercise figure (detail)
   (Chest, front)          front        back
      .---.                 O            O
   .-'#####'-.            /###\        /:::\
  |  ##   ##  |          | ### |      | ::: |
  |     |     |          |  |  |      |  |  |
   '---' '---'            |   |        |   |
                         /     \      /     \
   # = main muscle    : = other muscles worked (lighter)
```

## Screens

### Workout tab (until `routines` is built)
- Purpose: the way into the exercise library. Routines will fill the rest of this tab in the next feature.
- Covers acceptance criteria: 1
- Layout:

```
+--------------------------------------------+
| Workout                      [≡ Exercises] |
|                                            |
|                                            |
|              [dumbbell icon]               |
|                Coming soon                 |
|        Routines are on their way.          |
|                                            |
|                                            |
+--------------------------------------------+
| tab bar (Workout active)                   |
+--------------------------------------------+
```

- **Exercises** is a secondary button in the header's end corner, with a list icon and a label. It stays there after `routines` fills the tab.
- States: filled only.
- Components: Button (secondary), Empty state (no action button).

### Exercises
- Purpose: browse, filter and search every exercise, and create your own.
- Covers acceptance criteria: 1, 2, 3, 4, 8
- Layout (no filter, no search):

```
+--------------------------------------------+
| [←] Exercises                              |
|                                            |
| +----------------------------------------+ |
| | [🔍] Search exercises                   | |
| +----------------------------------------+ |
|                                            |
|  +------+ +------+ +------+ +------+ +---  |
|  |figure| |figure| |figure| |figure| |fi   |
|  |      | |      | |      | |      | |     |
|  |Compnd| |Glutes| |Quads | |Hamstr| |Ca   |  ← scrolls sideways
|  +------+ +------+ +------+ +------+ +---  |
|                                            |
| GLUTES · 4                                 |
| +----------------------------------------+ |
| | [fig] Hip thrust                       | |
| |       glutes                           | |
| |----------------------------------------| |
| | [fig] Bulgarian split squat            | |
| |       glutes, quads                    | |
| +----------------------------------------+ |
| ...                                        |
| LATS · 5                                   |
| +----------------------------------------+ |
| | [fig] Pull-up            [Reps only]   | |
| |       lats, biceps                     | |
| |----------------------------------------| |
| | [fig] Weighted pull-up                 | |
| |       lats, biceps                     | |
| |----------------------------------------| |
| | [pho] Cable row machine     [Custom]   | |
| |       mid back                         | |
| +----------------------------------------+ |
|                                            |
| [          + New exercise              ]   |
+--------------------------------------------+
| tab bar (Workout active)                   |
+--------------------------------------------+
```

- **Filter row:**
  - Compound comes first, then the 12 groups in the order of the owner's picture: Glutes, Quads, Hamstrings, Calves, Lats, Upper back, Lower back, Triceps, Biceps, Chest, Shoulders, Core.
  - Each tile is 80 wide and 96 high: the figure above the name.
  - The selected tile has a 2-pixel `primary` border, a `surface-raised` background and a `primary` label. Tapping it again clears the filter.
  - Only one tile can be selected at a time.
- **List:**
  - One section per muscle group, in the same order as the filter row. Each header shows the group's name and how many exercises it has, e.g. "LATS · 5", in the Label style.
  - Within a section, exercises are sorted A–Z by the name shown in the current language. Custom exercises are mixed in.
- **Each row:**
  - a 56 × 56 thumbnail: the exercise's photo if it has one, otherwise its exercise figure
  - the name, in the Body style
  - the target, in Label style in `text-muted`, on the line below
  - badges at the end of the row, as many as apply: **Custom**, **Reps only**, **Compound**
- **New exercise** is a primary button, 56 high and full width, fixed at the bottom above the tab bar. The list scrolls behind it, with bottom padding so the last row isn't hidden.
- **With a filter selected:**
  - Only that group's section is shown.
  - With Compound selected, there is one section, "COMPOUND · n", listing every compound exercise. Each row's target line starts with its main group, e.g. "Hamstrings · hamstrings, glutes, lower back", so you can see where it lives.
- **Searching:**
  - Results update as you type.
  - Only matching exercises are shown, still in their sections, and sections with no matches are hidden.
  - Search works together with the selected filter.
  - An ✕ in the field clears it.
- States:
  - Loading: the list reads from the phone and is usually instant. If it takes longer than half a second, a spinner shows in the middle.
  - Error (the list can't be read): an Empty state, "Couldn't load exercises", with a **Try again** button.
  - Empty: there's always a built-in list, so the only empty state is a search with no matches. It reads "No exercises match "xyz"" with a **Create "xyz"** button, which opens the New exercise form with the name filled in.
  - Filled: as sketched.
- Components: Search field (**new**), Muscle group tile (**new**), Body figure (**new**), Card, List row (with a thumbnail and badges, **extended**), Badge (**new**), Button (primary), Empty state.

### Exercises in Arabic (right to left)
- Covers acceptance criteria: 8
- The same screen mirrored:
  - The back arrow points right and sits on the right.
  - The search icon sits on the right.
  - The filter row starts from the right and scrolls to the left.
  - Thumbnails sit at the start (right) of each row, and badges at the end (left).
  - Numbers stay in Western digits. The figures aren't mirrored.

```
+--------------------------------------------+
|                               التمارين [→] |
| +----------------------------------------+ |
| |                     ابحث عن تمرين [🔍] | |
| +----------------------------------------+ |
|   ---+ +------+ +------+ +------+ +------+ |
|     | |figure| |figure| |figure| |figure| |
|   ..| | خلفية| | أمامية| |  ألوية| |  مركبة| |
|   ---+ +------+ +------+ +------+ +------+ |
|                                            |
|                               الظهر العريض · 5 |
| +----------------------------------------+ |
| |   [تكرارات فقط]           عقلة [fig]       | |
| |                الظهر العريض، البايسبس    | |
| +----------------------------------------+ |
|                                            |
| [            + تمرين جديد              ]   |
+--------------------------------------------+
```

### Exercise detail
- Purpose: see one exercise in full, change its photo, and (for custom exercises) edit it.
- Covers acceptance criteria: 6, 7
- Layout (built-in, no photo):

```
+--------------------------------------------+
| [←]                                        |
| +----------------------------------------+ |
| |                                        | |
| |        front figure   back figure      | |
| |         (main muscle bright,           | |
| |          others lighter)               | |
| |                                        | |
| +----------------------------------------+ |
|                                            |
| Romanian deadlift                          |
| hamstrings, glutes, lower back             |
|                                            |
| +----------------------------------------+ |
| | Muscle group              Hamstrings   | |
| |----------------------------------------| |
| | Type                 Weight × reps     | |
| |----------------------------------------| |
| | Compound                        Yes    | |
| +----------------------------------------+ |
|                                            |
| [            Add photo                 ]   |
+--------------------------------------------+
```

- The name uses the Screen title style, and the target sits under it in Body style, `text-muted`.
- **Image area:**
  - A square card as wide as the screen padding allows.
  - It shows either the exercise figure (front and back) or the photo, filling the card with its corners rounded to 16.
  - Tapping a photo opens the **Photo viewer**. The figure isn't tappable.
- **Buttons at the bottom:**
  - With no photo: **Add photo** (secondary).
  - With a photo: **Change photo** (secondary) and **Remove photo** (danger) side by side.
  - Custom exercises also have **Edit** in the header's end corner. Built-in exercises have no Edit button: only their photo can change (AC 7).
- **Remove photo** asks first, in a bottom sheet: "Remove this photo? The figure will show instead." with **Remove** (danger) and **Cancel** (secondary).
- **Delete exercise** (added in 04_verify, owner 2026-12-17):
  - Custom exercises only: a danger button with a bin icon, under the photo buttons with extra space above it. Built-in exercises don't have it.
  - It asks first, in a bottom sheet: 'Delete "Cable fly"? It will be gone for good, with its photo.' with **Delete** (danger) and **Cancel** (secondary).
  - After deleting, the screen goes back to the list, which no longer shows the exercise.
  - Error: the exercise stays, and "Couldn't delete the exercise. Try again." shows above the button for 4 seconds.
- States:
  - Loading: none worth showing; the exercise is already in memory from the list.
  - Error (the photo can't be saved or removed): the image stays as it was, and a short message at the bottom says "Couldn't save the photo. Try again." It hides after 4 seconds, like Settings' save message.
  - Error (the photo file is missing from the phone): the figure is shown instead, as if there were no photo.
  - Filled: as sketched.
- Components: Card, Body figure, List row (no chevron, value at the end), Button (secondary, danger), Bottom sheet.

### Photo source sheet
- Purpose: choose where a photo comes from.
- Covers acceptance criteria: 6
- Layout:

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Add a photo                                |
|                                            |
| [📷]  Take photo                            |
| [🖼]  Choose from gallery                    |
|                                            |
| [               Cancel               ]     |
+--------------------------------------------+
```

- After the photo is taken or picked, the phone's own crop screen opens with a square frame, so every photo fits the square image area and thumbnails.
- States:
  - Permission denied: the sheet shows "GymR needs access to your camera to take a photo." (or "…to your photos…") with an **Open settings** button that opens the phone's settings for GymR.
  - Cancelled on the camera or gallery screen: back to where you were, with nothing changed.
- Components: Bottom sheet, List row (with an icon, no chevron), Button (secondary).

### Photo viewer
- Purpose: see a photo full size.
- Covers acceptance criteria: 6
- A full-screen black background with the photo fitted to the screen. An ✕ in the top corner closes it, and so does the phone's back gesture. Pinch to zoom.
- States: filled only.
- Components: Photo viewer (**new**).

### New exercise / Edit exercise form
- Purpose: create a custom exercise, or change one.
- Covers acceptance criteria: 5, 7
- Layout (New, partly filled):

```
+--------------------------------------------+
| [✕] New exercise                           |
|                                            |
| Name                                       |
| +----------------------------------------+ |
| | Cable fly                              | |
| +----------------------------------------+ |
|                                            |
| Muscle group                               |
| +----------------------------------------+ |
| | [fig] Chest                         >  | |
| +----------------------------------------+ |
|                                            |
| Target (optional)                          |
| +----------------------------------------+ |
| | inner chest                            | |
| +----------------------------------------+ |
|                                            |
| Type                                       |
| [ Weight × reps  |  Reps only ]            |
|                                            |
| +----------------------------------------+ |
| | Compound                      [ ○— ]   | |
| | Works several muscle groups            | |
| +----------------------------------------+ |
|                                            |
| Photo (optional)                           |
| +--------+                                 |
| |  + Add |                                 |
| +--------+                                 |
|                                            |
| [               Save                   ]   |
+--------------------------------------------+
```

- The title is **New exercise** or **Edit exercise**. ✕ closes the form.
- **Fields:**
  - **Name:** a single-line text input.
  - **Muscle group:** a row showing the chosen group's figure and name, or "Choose…" in `text-muted`. Tapping it opens the **Muscle group sheet**.
  - **Target:** a single-line text input.
  - **Type:** a segmented control. Weight × reps is the default.
  - **Compound:** a switch, off by default.
  - **Photo:** a 96 × 96 tile. With no photo it shows **+ Add**, which opens the Photo source sheet. With a photo it shows the photo with a small ✕ to remove it.
- **Save:**
  - A primary button, 56 high and full width, fixed at the bottom. It stays above the keyboard while you type.
  - Save looks disabled until both a name and a muscle group are set (AC 5).
  - Tapping it while disabled shows the reason under the empty field, in `danger`: "Enter a name" or "Choose a muscle group".
- **Edit mode:**
  - Opens with every field filled.
  - Saving changes the exercise everywhere it's used, including routines and past workouts (owner approved).
- **Unsaved changes:** closing the form with changes asks first, in a bottom sheet: "Discard changes?" with **Discard** (danger) and **Keep editing** (secondary).
- **After saving:**
  - A new exercise opens its Exercise detail, and the list behind it already shows it in its group.
  - An edit returns to the detail screen.
- States:
  - Error (can't save): the form stays filled, and the message "Couldn't save. Try again." shows above the Save button.
  - Filled: as sketched. There is no loading or empty state.
- Components: Text input (**new**), List row (with figure and chevron), Segmented control, Switch (**new**), Button (primary, danger, secondary), Bottom sheet.

### Muscle group sheet
- Purpose: pick a muscle group for a custom exercise.
- Covers acceptance criteria: 5
- Layout:

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Muscle group                               |
|                                            |
| +------+ +------+ +------+ +------+        |
| |Glutes| |Quads | |Hamstr| |Calves|        |
| +------+ +------+ +------+ +------+        |
| +------+ +------+ +------+ +------+        |
| | Lats | |Up bk | |Lo bk | |Tricep|        |
| +------+ +------+ +------+ +------+        |
| +------+ +------+ +------+ +------+        |
| |Biceps| |Chest | |Should| | Core |        |
| +------+ +------+ +------+ +------+        |
+--------------------------------------------+
```

- A 4 × 3 grid of muscle group tiles (each with its figure), in the order of the filter row, without Compound: Compound is the switch on the form, not a group.
- The current choice is shown selected. Tapping a tile chooses it and closes the sheet.
- States: filled only.
- Components: Bottom sheet, Muscle group tile.

## Navigation

```mermaid
flowchart LR
  Workout[Workout tab] -- Exercises --> List[Exercises]
  List -- tap a row --> Detail[Exercise detail]
  List -- New exercise / Create "xyz" --> Form[New exercise form]
  Form -- Muscle group row --> Groups[Muscle group sheet]
  Groups --> Form
  Form -- Photo tile --> Source[Photo source sheet]
  Source -- camera / gallery + crop --> Form
  Form -- Save --> Detail
  Detail -- Add / Change photo --> Source2[Photo source sheet]
  Source2 -- camera / gallery + crop --> Detail
  Detail -- tap photo --> Viewer[Photo viewer]
  Detail -- Edit, custom only --> EditForm[Edit exercise form]
  EditForm -- Save --> Detail
  Detail -- back --> List
  List -- back --> Workout
```

Exercises, Exercise detail and the forms open on top of the Workout tab: the tab bar stays visible, and Back goes one step back.

## Notes for build
- **New components:** add these to `_shared/design-system.md` under Components once this design is approved:
  - **Search field:** a `surface` input, 48 high, radius 12, with a search icon at the start and ✕ at the end once there is text.
  - **Text input:** the same container as the search field, without the icon, with its label above in the Label style.
  - **Switch:** the platform's switch, with `primary` when on.
  - **Badge:** a small rounded label (radius 8, Label style). Custom uses a `primary` outline. Reps only and Compound use `text-muted` on `surface-raised`.
  - **Body figure:** see "The GymR body figures".
  - **Muscle group tile:** a figure above a name, 80 × 96, selected state as described.
  - **Photo viewer:** see the Photo viewer screen.
- **List row** gains an optional leading thumbnail and trailing badges.
- **Figures:**
  - They are drawn as vector shapes, so they stay sharp at every size and take their colors from the theme.
  - The base body (front and back) is drawn once. Each muscle is a separate shape that can be highlighted.
  - The owner's reference picture is a guide for which muscles and the style only. None of it is copied.
- **Built-in exercises:**
  - For each built-in exercise, the app's built-in list holds its main group and the other muscles it works. The other muscles are used only for the lighter highlight.
  - About 40 exercises in all. Every one of the 12 groups gets at least one.
  - Pull-up, Dip and Push-up come with weighted versions.
- **Search:**
  - It matches anywhere in the name and ignores capitals.
  - In Arabic it also ignores harakat (vowel marks) and treats these letters as the same: أ, إ, آ and ا; ة and ه; ى and ي.
  - It searches the name in the current language only.
- **Names:**
  - Spaces at the start and end are trimmed when saving.
  - A name that is only spaces counts as empty.
  - At most 60 characters. Long names wrap to two lines in rows.
  - Duplicate names are allowed, since the spec doesn't forbid them.
- **Photos:**
  - Cropped square.
  - Scaled down to at most 1600 × 1600 and saved as JPEG at quality 0.8 in the app's own storage.
  - When a photo is replaced or removed, the old file is deleted.
  - Thumbnails use the same file, scaled.
- **Permissions:** the camera permission is asked only when Take photo is tapped, and the photo library permission only when Choose from gallery is tapped (if Android needs it at all). Never at app start.
- **Reuse:** the Exercises list is reused by `routines` and `workout-logging` as their exercise picker, so build it as one component with a browse mode (this feature) and a pick mode (added later).
- **Back on Android:** the back gesture closes an open sheet first. In a form with unsaved changes it shows the Discard sheet.
- Nothing in this feature uses the network.
