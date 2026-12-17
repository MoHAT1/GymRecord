# Exercise library - spec

## Why
Routines and workouts are built from exercises. Finding the right exercise has to be quick, whether you search by name or tap the muscle you want to train. Each exercise says exactly what it targets (e.g. upper chest), and shows GymR's body figure with those muscles highlighted. Your gym's machines don't always match a name, so you can add your own exercises, and put a photo of the machine on any exercise so you recognise it.

## User stories
- As a lifter, I want to tap a muscle group, shown as a figure with that muscle highlighted, and see only its exercises, so that I find what I need without knowing the exact name.
- As a lifter who builds workouts around big lifts, I want a Compound filter, so that I see all compound exercises in one place.
- As a lifter, I want to search exercises by name, so that I can jump straight to one I know.
- As a lifter, I want each exercise to say what it targets (e.g. "upper chest") and show a figure of the muscles it works, so that I pick the right one.
- As a lifter who does pull-ups and dips both with and without a belt, I want separate bodyweight and weighted versions, so that each is logged the right way.
- As a lifter whose gym has a machine that isn't in the list, I want to add my own exercise with a name, a muscle group and a target, so that I can use it in routines.
- As a lifter, I want to put a photo of my gym's machine on any exercise, so that I recognise it.
- As a lifter who named a custom exercise badly, I want to edit it, so that it reads right.
- As a lifter who added an exercise by mistake, I want to delete it, so that my list stays tidy.

## Scope
- In:
  - **Exercises screen:** opened from an Exercises button on the Workout tab. Routines and workouts reuse the same list as their exercise picker.
  - **Built-in list:** about 40 common exercises. Each has:
    - a name
    - one main muscle group, which is where it is listed
    - a short target description, e.g. Incline bench press, upper chest; Romanian deadlift, hamstrings, glutes and lower back
    - Names and targets come in English and Arabic. The owner reviews the Arabic in 04_verify, as with Settings.
  - **Built-in exercises stay as they are:** their name, group and target can't be edited, and they can't be deleted. Only their photo can be changed.
  - **Bodyweight exercises come in two versions:**
    - The plain version (e.g. Pull-up, Dip, Push-up) logs reps only.
    - The weighted version (e.g. Weighted pull-up) logs added weight × reps.
  - **Muscle groups**, 12 of them, from the owner's reference picture:
    - Lower body: Glutes, Quads, Hamstrings, Calves
    - Upper body: Lats, Upper back, Lower back, Triceps, Biceps, Chest, Shoulders, Core
  - **Compound exercises** (squat, deadlift, bench press, overhead press, rows, pull-ups and the like) work several muscle groups. Each is listed under its main muscle group, and also under Compound.
  - **Filter row:**
    - The 12 muscle groups and Compound, each with its name and a body figure with that muscle highlighted. Compound's figure highlights several groups.
    - Tapping one shows only its exercises, and tapping it again clears the filter.
    - The figures are drawn for GymR in its own colors, in the style of the reference picture. The picture itself isn't used: it is someone else's artwork and carries their watermark.
  - **Default image (owner's decision):**
    - Every exercise without its own photo shows GymR's body figure with the muscles it trains highlighted: its main group strongest, and for built-in compound exercises the other groups it works lighter.
    - A custom exercise's figure highlights its main group.
  - **Search** by name. It works together with the filter, and in Arabic it searches the Arabic names.
  - **Custom exercises:**
    - name: required, saved exactly as typed
    - muscle group: required, one of the 12
    - compound: a yes/no toggle
    - target description: optional
    - whether it is weight × reps or reps only
    - Custom exercises are marked as custom in the list.
    - You can edit everything about a custom exercise at any time.
    - You can delete a custom exercise, after confirming. Its photo is deleted with it.
  - **Photos:**
    - A photo can go on any exercise, built-in or custom, from the camera or the gallery. It replaces the default figure.
    - Removing it brings the default figure back. You can also replace it.
    - It is copied into the app's own storage, so deleting it from the gallery doesn't remove it from GymR.
    - It is shown as a thumbnail in the list, and full size when you open the exercise.
  - Everything works offline and is kept after the app closes.
- Out (not this feature):
  - Using exercises in routines and workouts: `routines` and `workout-logging`.
  - Exercise history and records: `workout-history` and `progress-charts`.
  - Videos and how-to instructions.
  - What deleting a custom exercise does to routines and past workouts that use it: decided in `routines` and `workout-logging`. Nothing can use an exercise yet.
  - Cardio and timed exercises.

## Acceptance criteria
Each one testable on a phone in under a minute.

1. Tapping Exercises on the Workout tab shows the built-in exercises, grouped under the 12 muscle groups. Each one shows its name, its target (e.g. "Incline bench press - upper chest") and a figure with the muscles it trains highlighted.
2. The filter row shows the 12 muscle groups and Compound, each with its name and a figure. Tapping Chest shows only chest exercises, and tapping it again shows all of them. Tapping Compound shows Deadlift, which is also listed under its main group, Hamstrings.
3. Typing "bench" in search shows only the bench press exercises. With Shoulders selected, typing "press" shows only shoulder presses.
4. Pull-up and Weighted pull-up are both listed under Lats. Pull-up is marked as reps only.
5. Creating "Cable fly" under Chest with target "inner chest" lists it under Chest, marked as custom, with the Chest figure. Saving is blocked while the name or muscle group is empty.
6. Adding a photo to Cable fly from the camera, and to the built-in Leg press from the gallery, shows each photo instead of the figure, in the list and full size. Removing a photo brings the figure back.
7. Renaming Cable fly to "Cable crossover" and moving it to Shoulders updates it in the list. Deleting Cable crossover asks first, then removes it from the list. A built-in exercise offers only the photo to change: no Edit and no Delete.
8. In Arabic, the list, the filter and the custom exercise form are in Arabic and right to left, and searching an Arabic name finds the exercise. After force-closing and reopening the app, custom exercises, edits and photos are still there.

Automated in 03_build (not a phone check):
- Every built-in exercise has an English and an Arabic name and target, and exactly one main muscle group.
- Every muscle group and Compound has a figure, and at least one built-in exercise.
- A custom exercise's name is saved exactly as typed.
- Everything works offline: no part of this feature uses the network.

## Data
- **exercise** (planned → new table):
  - `id`
  - `builtin_key` **(new)**: for built-in exercises, the key their translated name and target are looked up by; empty for custom exercises.
  - `name`: custom exercises only, saved as typed.
  - `muscle_group`: the main group, one of `glutes`, `quads`, `hamstrings`, `calves`, `lats`, `upper_back`, `lower_back`, `triceps`, `biceps`, `chest`, `shoulders`, `core`.
  - `is_compound` **(new)**
  - `target` **(new)**: custom exercises only, optional.
  - `logs_weight` **(new)**: true for weight × reps, false for reps only.
  - `photo_path` **(new)**: optional, a file in the app's storage. When it's empty, the default figure is shown.
  - `is_custom`
  - `equipment`: **(dropped)**, not needed by any feature yet.
- The built-in exercises are added by a migration.
- The other muscles a built-in exercise works, used only to highlight its figure, are defined with the built-in list in the app's code. They aren't stored.
- Photos are files on the phone, not database rows. `data-export` will have to include them.

## Depends on
- `settings`: done. Uses its app shell, database, translations and Workout tab.

## Decided (owner, 2026-12-17)
- Your own photo can go on any exercise. Without one, each exercise shows GymR's figure with its muscles highlighted.
- Compound exercises are listed under their main muscle group, and also under a Compound filter.
- Custom exercises can be edited. Built-in exercises stay as they are, apart from their photo.
- Added in 04_verify (owner, 2026-12-17): custom exercises can be deleted; built-in ones can't.

## Open questions
None. Spec approved by the owner on 2026-12-17.
