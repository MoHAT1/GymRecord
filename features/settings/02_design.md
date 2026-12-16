# Settings - design

Status: approved by the owner on 2026-12-16. The sketches show the dark theme in English unless they say otherwise. Arabic labels are placeholders: the final Arabic text is written in 03_build and reviewed by the owner.

## Screens

### App shell (bottom tab bar)
- Purpose: the frame every screen sits in; one tap to any main area.
- Covers acceptance criteria: 2
- Layout: five tabs, each an icon above a label. The active tab is in `primary`; the others in `text-muted`. The app opens on the **Workout** tab.

```
+--------------------------------------------+
|                                            |
|              (current screen)              |
|                                            |
+--------------------------------------------+
|  [dumbbell] [clock] [chart] [body] [gear]  |
|   Workout   History Progress  Body Settings|
+--------------------------------------------+
```

- States: none of its own; it always shows.
- Components: Bottom tab bar.

### Coming soon (Workout, History, Progress, Body tabs)
- Purpose: a placeholder until each tab's feature is built.
- Covers acceptance criteria: 2
- Layout:

```
+--------------------------------------------+
| Workout                                    |
|                                            |
|                                            |
|              [dumbbell icon]               |
|                Coming soon                 |
|     Workout logging is on its way.         |
|                                            |
|                                            |
+--------------------------------------------+
| tab bar                                    |
+--------------------------------------------+
```

- States: filled only (static text, follows the current theme and language).
- Components: Empty state (with no action button: there is nothing to do yet).

### Settings
- Purpose: every app-wide choice in one place.
- Covers acceptance criteria: 1, 3, 4, 5, 6, 7
- Layout (dark, English, defaults):

```
+--------------------------------------------+
| Settings                                   |
|                                            |
| UNITS                                      |
| +----------------------------------------+ |
| | Weight            [ kg  |  lb  ]       | |
| |----------------------------------------| |
| | Height            [ cm  | ft/in ]      | |
| +----------------------------------------+ |
|                                            |
| LANGUAGE                                   |
| +----------------------------------------+ |
| |        [ English  |  العربية ]         | |
| +----------------------------------------+ |
|                                            |
| APPEARANCE                                 |
| +----------------------------------------+ |
| | Theme             [ Dark  |  Light ]   | |
| +----------------------------------------+ |
|                                            |
| ABOUT                                      |
| +----------------------------------------+ |
| | GymR                                   | |
| | Version 1.0.0 (1)                      | |
| +----------------------------------------+ |
+--------------------------------------------+
| tab bar (Settings active)                  |
+--------------------------------------------+
```

- The selected option of each segmented control is filled with `primary`; the other is plain.
- Section titles (UNITS, LANGUAGE…) use the Label style in `text-muted`.
- Tapping an option in Units or Appearance applies it straight away: no Save button.
- Tapping the language that isn't selected opens the **Language confirm sheet** (below); the selection doesn't change until it's confirmed.
- States:
  - Loading: the settings are read during the app's splash screen, so the Settings screen never shows a loading state.
  - Error (the settings can't be read or saved): an Empty state reading "Couldn't load your settings" with a **Try again** button. If a save fails, the control snaps back to the previous choice and a short message says "Couldn't save. Try again."
  - Empty: not possible; there are always defaults.
  - Filled: as sketched.
- Components: Card, segmented control (**new**, see Notes for build), List row (About, without a chevron).

### Settings in Arabic (right to left)
- Covers acceptance criteria: 5
- The same screen mirrored: titles and rows align right, segmented controls start from the right, and the tab bar order is reversed. Numbers stay in Western digits.

```
+--------------------------------------------+
|                                  الإعدادات |
|                                            |
|                                    الوحدات |
| +----------------------------------------+ |
| |       [ رطل  |  كغ ]              الوزن | |
| |----------------------------------------| |
| |   [ قدم/إنش  |  سم ]              الطول | |
| +----------------------------------------+ |
|                                            |
|                                      اللغة |
| +----------------------------------------+ |
| |         [ العربية  |  English ]        | |
| +----------------------------------------+ |
|                                            |
|                                     المظهر |
| +----------------------------------------+ |
| |      [ فاتح  |  داكن ]            السمة | |
| +----------------------------------------+ |
|                                            |
|                                        حول |
| +----------------------------------------+ |
| |                                   GymR | |
| |                       الإصدار 1.0.0 (1) | |
| +----------------------------------------+ |
+--------------------------------------------+
| الإعدادات  الجسم  التقدم  السجل  التمرين    |
+--------------------------------------------+
```

### Language confirm sheet
- Purpose: stop an accidental tap from restarting the app.
- Covers acceptance criteria: 5
- Layout (shown in the current language):

```
+--------------------------------------------+
|                  (dimmed)                  |
+--------------------------------------------+
| Switch to العربية?                         |
| The app will restart to change the         |
| language. Your data stays as it is.        |
|                                            |
| [            Restart now             ]     |
| [               Cancel               ]     |
+--------------------------------------------+
```

- States: filled only.
- Components: Bottom sheet, Button (primary for **Restart now**, secondary for **Cancel**).

## Navigation

```mermaid
flowchart LR
  Launch([App launch + splash: read settings]) --> Workout[Workout: coming soon]
  Workout <--> History[History: coming soon]
  Workout <--> Progress[Progress: coming soon]
  Workout <--> Body[Body: coming soon]
  Workout <--> Settings[Settings]
  Settings -- tap the other language --> Sheet[Language confirm sheet]
  Sheet -- Cancel --> Settings
  Sheet -- Restart now --> Restart([App restarts in the new language])
  Restart --> Settings
```

All five tabs are reachable from each other through the tab bar; the diagram shows Workout in the middle only to keep it readable.

## Notes for build
- **New component: segmented control.** Two or more options side by side in one rounded container (radius 12, `surface-raised` background, 48 high); the selected option is filled with `primary`, its text in `on-primary`. Add it to `_shared/design-system.md` under Components once this design is approved.
- **Language labels** are always written in their own language: "English" and "العربية", whichever language the app is in.
- **Right to left:** use start/end, never left/right, in every style, so the layout mirrors on its own. Icons that point a direction (chevrons, back arrows) flip in Arabic; the tab icons don't.
- **After a language restart,** the app opens on the Settings tab, not Workout, so the user sees the change they just made.
- **Theme switch** also changes the status bar text color (light text on dark, dark text on light) and Android's navigation bar color to `background`.
- **Version** comes from the build (app version plus build number), never hard-coded.
- **Tab icons:** a dumbbell, a clock, a line chart, a body figure and a gear, from the icon set bundled with Expo.
- **Coming-soon messages**, one per tab: "Workout logging is on its way.", "Your workout history will appear here.", "Progress charts are on their way.", "Body metrics are on their way."
- Nothing on these screens needs the network (acceptance criterion 8).
