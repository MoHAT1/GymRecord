# Exercise library - build notes

Built on 2026-12-17 to the approved spec and design.

## What changed

### New screens (in `app/src/app/`)
The Workout tab is now a **stack**: a folder group, `(workout)/`, with its own `_layout.tsx`. That's how Expo Router puts screens on top of a tab and keeps the tab bar visible. The brackets mean the folder name isn't part of the URL, so the Workout tab is still `/`.

- `(workout)/index.tsx`: Workout tab, still "coming soon" for routines, with the **Exercises** button in its title row. It replaces `src/app/index.tsx`.
- `(workout)/exercises/index.tsx`: Exercises screen (`/exercises`).
- `(workout)/exercises/[id].tsx`: Exercise detail (`/exercises/12`). `[id]` is a route parameter, read with `useLocalSearchParams`.
- `(workout)/exercises/new.tsx`: New exercise. It takes an optional `name` parameter, used by Create "xyz".
- `(workout)/exercises/edit/[id].tsx`: Edit exercise, for custom exercises only.
- `_layout.tsx`: the Workout tab now points at the `(workout)` group.

### Logic and data
- **`src/lib/muscles.ts`:**
  - the 12 muscle groups in the reference picture's order, plus Compound
  - which side of the body shows each group
  - each group's crop of the figure
- **`src/db/builtinExercises.ts`:**
  - the 46 built-in exercises, each with its main group, compound, weight × reps or reps only, and the other muscles it works (used for the figure)
  - Pull-up, Dip and Push-up each have a weighted version.
- **`src/lib/exercises.ts`:**
  - display name and target
  - search normalisation: ignores capitals, Arabic vowel marks, أ/إ/آ/ا, ة/ه and ى/ي
  - the sectioned, filtered, A–Z list
  - custom exercise validation and trimming
- **`src/db/database.ts`:**
  - Migration 2 creates the `exercise` table.
  - `syncBuiltins` adds any missing built-in exercise on every launch, so adding one to the list later is enough to ship it.
- **`src/db/exerciseRepo.ts`:** list, get, create and update custom exercises, and set the photo. Updates only touch rows with `is_custom = 1`.
- **`src/db/useExercises.ts`:** loads data whenever a screen comes into view (`useFocusEffect`), so a new exercise, an edit or a photo shows straight away.
- **`src/lib/photos.ts`:**
  - Camera or gallery, cropped square by the phone (`allowsEditing` + `aspect: [1, 1]`).
  - Shrunk to at most 1600 px and saved as JPEG at 0.8 quality.
  - Copied to `photos/` in the app's documents folder.
  - The old file is deleted only after the database points to the new one.
  - The camera permission is asked only when Take photo is tapped. The gallery uses the system photo picker, which needs no permission.

### Components (in `src/components/`)
- **New:**
  - `figures/bodyShapes.ts` and `figures/BodyFigure.tsx`: the GymR body.
    - Each shape is drawn for the right half and mirrored, and the outlines are smoothed.
    - Colors come from the theme: main muscle `primary`, others `primary` at 45%.
    - The figures are never mirrored in Arabic.
  - `MuscleGroupTile`, `ExerciseImage` (the photo, or the figure if there's no photo or the file is missing), `ExerciseBrowser` (search + filter row + grouped list, reusable as a picker later)
  - `ExerciseForm`, which uses `usePreventRemove` for the "Discard changes?" sheet on ✕, Back and the Android back button
  - `StackScreen`, `SearchField`, `TextField`, `SwitchRow`, `Badge`, `ConfirmSheet`, `PhotoSourceSheet`, `PhotoViewer` (pinch to zoom, double-tap to reset), `DelayedSpinner` (appears only after half a second)
- **Changed:**
  - `Button`: `compact`, `icon` and `dimmed`. Dimmed still takes taps, so Save can explain what's missing.
  - `Screen` and `ComingSoon`: an optional `headerAction`.

### Translations
- `src/i18n/en.json` and `ar.json` gain these sections: muscles, exerciseLibrary, exerciseForm, photos, common, and every built-in exercise's name and target.
- The Workout coming-soon text now reads "Routines are on their way."

### Packages added
- `react-native-svg`, `expo-image-picker`, `expo-image-manipulator`, `expo-file-system`
- All of them are included in Expo Go, so no custom build is needed to try them.

### Shared files updated
- `_shared/data-model.md`: the exercise table, and the planned tables brought in line with the approved specs.
- `_shared/design-system.md`: the 8 new components, and the extended List row and Button.
- `_shared/tech-stack.md`: the new libraries, and the stack-in-a-tab folder convention.

### Changes from the owner's phone test (2026-12-17)
- **Bug fixed: Discard asked again.**
  - Pressing Discard on the "Discard changes?" sheet showed the sheet again instead of leaving.
  - Cause: the sheet left straight away, while the unsaved-changes guard was still on, so the guard caught the exit and asked again.
  - Fix: `ExerciseForm` now switches the guard off first and leaves in an effect on the next render, the same way Save already did. Expo Router clears the guard in a layout effect, which runs before that effect.
- **New: delete custom exercises** (owner's request; spec AC 7 and design updated).
  - Exercise detail has a **Delete exercise** button for custom exercises only. It asks first, then deletes the exercise and its photo file and goes back to the list.
  - `deleteCustomExercise` in `exerciseRepo.ts` only deletes rows with `is_custom = 1`, so a built-in exercise can't be deleted even by mistake.
  - Nothing refers to exercises yet. `routines` and `workout-logging` must decide what deleting one in a routine or past workout does; noted in `_shared/data-model.md`.

## Tests added
`__tests__/exercises.test.ts`, 43 tests:
- **Built-in list:**
  - About 40 exercises, with unique keys.
  - Every built-in has an English and an Arabic name and target.
  - No translation is left over without a built-in.
  - Every built-in has exactly one main group.
- **AC 1:** the list is grouped under the 12 groups, in the filter row's order.
- **AC 2:**
  - Every group and Compound has a figure shape and at least one exercise.
  - Chest shows only chest exercises.
  - Compound includes Deadlift, which is also under Hamstrings.
  - A custom exercise marked compound shows under Compound.
- **AC 3:**
  - "bench" finds only bench presses.
  - Shoulders + "press" finds exactly the two shoulder presses.
  - A search with no matches gives an empty list.
- **AC 4:** Pull-up is reps only, and Weighted pull-up is weight × reps, both under Lats. Push-up and Dip have weighted versions too.
- **AC 5:** a custom exercise is listed under its group by its own name.
- **AC 5 and 7:**
  - Save is blocked with an empty or blank name, or no group.
  - The name is trimmed.
  - An empty target is saved as none.
- **AC 8:**
  - Searching "الرفعة" finds the two deadlifts.
  - Search ignores vowel marks and treats the hamza, ta marbuta and alif maqsura forms as the same letter.
- **Offline:** no file in `src/` uses the network.
- **Existing:** `i18n.test.ts` now also covers the new keys (same keys in both languages, no Arabic-Indic digits) and the new screens (no hard-coded text).

Checked on the phone, not automated: AC 6 (camera, gallery, crop, viewer), the Discard and Delete flows (the project has no screen-level test setup yet), and the layout of every screen.

## Data model changes
- **`exercise` table (migration 2):**
  - id
  - builtin_key (unique)
  - name
  - muscle_group
  - is_compound
  - target
  - logs_weight
  - photo_path
  - is_custom
- `equipment` was dropped, as the spec says.
- Photos are files, not rows. `data-export` must include them.

## How to try it
1. From `app/`, run `npx expo start` and scan the QR code with Expo Go. The new packages are all in Expo Go.
2. On the Workout tab, tap **Exercises** in the top corner.
3. Scroll the figure tiles, tap one, then tap it again to clear the filter. Type in the search field.
4. Tap **New exercise**, or search for a name that isn't there and tap **Create "…"**.
5. Open any exercise and tap **Add photo**. The first time, the camera asks for permission.
6. For Arabic: Settings → Language → العربية.

## Known limitations
- **Arabic draft:** the exercise names, targets and muscle group names are my draft, for the owner to review in 04_verify.
  - "Glutes" is "الأرداف" and "Core" is "البطن".
  - Some gyms use transliterated names (e.g. "سكوات", "بنش"), and I've used them where they're common.
- **Small figures:** the biceps and triceps tiles show a full torso, like the reference picture, so the arm highlight is small. It can be zoomed in if it's hard to read on the phone.
- **Arabic filter row:** in Arabic, the filter row should start from the right. React Native's horizontal list in right to left needs checking on the phone.
- **Photo crop screen:** the camera and gallery crop screen is the phone's own (Samsung's on the S23), not GymR's, so it may look different from the app.
- **Leftover photo files:** a photo picked in the New exercise form and then abandoned stays in the phone's temporary cache until Android clears it. It is never copied into GymR's storage.
- **Dependency audit:** `npm audit` now reports 25 moderate issues, up from 3. None of them affect GymR in practice:
  - Most are in the test and build tools (Jest, `glob`, `minimatch`, through `expo`'s fingerprint tool), which never run on the phone.
  - One reaches the app: `react-native-svg` depends on `css-select` and `css-what`, which have parser issues with crafted CSS selectors. GymR only draws its own fixed shapes and never parses SVG or CSS from outside, so those code paths aren't used.
- **iOS:** untested until an iPhone is available.
