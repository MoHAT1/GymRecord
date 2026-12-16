# Settings - spec

## Why
GymR is used by the owner and friends who think in different units and read different languages. Settings is built first because every later feature reads these choices: the weight and height units decide how numbers are shown, the language decides every word and the screen direction, and the theme decides every screen's colors.

## User stories
- As a lifter who thinks in kg, I want the app in kg from the first launch, so that I never have to set it up.
- As a friend who lifts in lb, I want weights in lb, so that the numbers match the plates in my gym, while my height stays in the unit I'm used to.
- As a user who measures height in feet and inches, I want to choose that unit on its own, without affecting weights.
- As an Arabic-speaking friend, I want the whole app in Arabic, laid out right to left, so that it reads naturally.
- As a user in a bright gym, I want to switch to the light theme, so that the screen is easy to read.
- As a user, I want my choices kept after I close the app or restart the phone, so that I set them only once.
- As a tester sharing builds with friends, I want to see the app version, so that I know which build someone has when they report a bug.

## Scope
- In:
  - A Settings screen with four sections: Units, Language, Appearance, About.
  - Units, two independent choices:
    - Weight: kg or lb (default kg).
    - Height: cm or ft/in (default cm).
    Changing one never changes the other.
  - Language: English or Arabic (default English). Arabic shows every word in Arabic and lays the app out right to left.
  - Appearance: dark or light theme (default dark).
  - About: app name (GymR) and version number.
  - Choices are saved on the phone and applied straight away.
  - **Numbers are saved exactly as typed, with the unit they were typed in:** no rounding up or down, and no conversion when saving. Typing 45 lb saves 45 lb.
  - **Recorded values follow the chosen unit:** when the weight or height unit changes, every recorded value is shown converted to the new unit. The saved original never changes, so switching back shows exactly what was typed (100 kg → lb → kg shows 100 kg again, with no drift).
  - Arabic uses Western digits (0 1 2 3), not Arabic-Indic digits.
  - Changing the language restarts the app for about a second, so the layout can flip direction. The other settings apply without a restart.
  - Arabic translations are drafted during 03_build. The owner reviews them in 04_verify, and the feature isn't `done` until they're approved.
  - **The app shell**, because this is the first feature built: the bottom tab bar from `_shared/design-system.md` (Workout, History, Progress, Body, Settings). The other four tabs show an empty "coming soon" state until their features are built.
- Out (not this feature):
  - Languages other than English and Arabic.
  - Export and import buttons: they belong to `data-export`, which will add its own rows to this screen.
  - Rest timer default: belongs to `rest-timer` (later).
  - Reset or delete all data.
  - Notifications, accounts.

## Acceptance criteria
Each one testable on a phone in under a minute.

1. On the very first launch, the app opens in English, in the dark theme, with kg and cm selected.
2. The Settings tab is reachable with one tap from any other tab, and the other four tabs each show a "coming soon" empty state.
3. Choosing the light theme changes every visible screen, tab bar included, to the light colors straight away. Choosing dark changes it back.
4. Choosing lb leaves height on cm, and choosing ft/in leaves weight on kg: each unit changes only itself.
5. Choosing Arabic restarts the app, which then shows every word on every screen in Arabic, with the layout mirrored right to left (tab bar order reversed, text aligned right) and numbers in Western digits. Choosing English restarts it back in English, left to right.
6. After choosing light, lb, ft/in and Arabic, force-closing the app and reopening it shows all four choices still selected.
7. The About section shows "GymR" and a version number that matches the installed build.
8. Every setting works in airplane mode.

Automated in 03_build (not a phone check):
- A shared unit helper keeps every value exactly as typed, with its unit: 45 lb is saved as 45 lb, and 180 cm as 180 cm.
- The same helper converts for display: 100 kg shows as 220.46 lb when lb is chosen, and back as exactly 100 kg when kg is chosen; 180 cm shows as 5 ft 10.87 in.
- Every word on screen comes from the English and Arabic translation files; no text is hard-coded in a screen.

## Data
- Settings **(new table)**, one row on the device:
  - `weight_unit` (`kg` | `lb`, default `kg`) **(renamed from `unit_system`)**
  - `height_unit` (`cm` | `ft_in`, default `cm`) **(new)**
  - `language` (`en` | `ar`, default `en`) **(new)**
  - `theme` (`dark` | `light`, default `dark`)
- **Storage rule (new, replaces "store kg and cm, convert for display"):** every weight and length is stored as the number typed plus its unit, e.g. WorkoutSet gets `weight_value` + `weight_unit` instead of `weight_kg`, and BodyMetric gets `value` + `unit`. 03_build updates `_shared/data-model.md` to match.
- The app version is read from the build, not stored.

## Depends on
None. This is the first feature, and it creates the app shell, the database and the translation files that the others build on.

## Decided
- **Decimals on converted values (approved by the owner):** a converted value is shown with at most 2 decimal places, with trailing zeros dropped (100 kg → 220.46 lb; 20 kg → 44.09 lb). This only affects what's on screen: the saved number is never rounded. Values shown in the unit they were typed in appear exactly as typed.

## Open questions
None. Spec approved by the owner on 2026-12-16.
