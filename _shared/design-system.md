---
status: decided
---
# Design system - how GymRecord looks

Every design in 02_design uses only what is listed here; a new component is added here first.

## Name and feel
**GymRecord.** Dark, focused and calm: clean cards, big numbers, lots of breathing room. Reference apps for the feel (not to copy): Liftoff and Samsung Health. Default theme is **dark**; light is available in settings.

## Colors
Starting values: change them here and every screen follows.

| Token | Dark (default) | Light | Used for |
|---|---|---|---|
| background | `#0A1628` deep navy | `#FFFFFF` white | screens |
| surface | `#13233D` navy | `#EEF5FD` pale blue | cards, sheets, inputs |
| surface-raised | `#1C3154` | `#DCEBFB` | selected rows, pressed states |
| primary | `#4C9BFF` bright blue | `#1F6FD1` blue | main buttons, active tab, chart lines |
| on-primary | `#0A1628` | `#FFFFFF` | text on primary buttons |
| text | `#EAF1FB` | `#0A1628` | body text, numbers |
| text-muted | `#8FA3BF` | `#5A6B82` | labels, units, secondary info |
| border | `#24395C` | `#C9DCF2` | dividers, input outlines |
| success | `#3DD68C` | `#1E9E5E` | personal records, saved |
| warning | `#FFB547` | `#C77700` | unsaved changes |
| danger | `#FF5C6C` | `#D32F3F` | delete, errors |
| chart-fat | `#FFB547` yellow | `#C77700` | body fat slice (added with `body-metrics`) |
| chart-muscle | `#FF5C6C` red | `#D32F3F` | lean muscle slice (added with `body-metrics`) |
| chart-other | `#4C9BFF` blue | `#1F6FD1` | the rest of the weight (added with `body-metrics`) |

## Typography
System font (Roboto on Android, SF Pro on iOS).
- Big number (weight, reps, timer): 36, bold, tabular figures
- Screen title: 24, bold
- Section title: 18, semibold
- Body: 16, regular
- Label / unit: 13, medium, text-muted

## Spacing and touch targets
- Spacing scale: 4, 8, 12, 16, 24, 32.
- Screen padding: 16. Card corner radius: 16. Button corner radius: 12.
- Minimum touch target: 48 × 48. Main actions (log set, finish workout): 56 high, full width, reachable by thumb at the bottom of the screen.

## Components
- **Button**: primary (filled), secondary (outlined), danger (text in danger color).
- **Card**: surface background, radius 16, padding 16.
- **Number stepper**: big number with − / + buttons; tap the number to type.
- **Set row**: set number, weight, reps, done check.
- **List row**: title, subtitle, chevron.
- **Stat tile**: label, big number, unit, change since last time. The change is `success` when up and `text-muted` when down (never `danger`: a lighter week isn't a mistake). A tile can end with a date and a chevron instead, which makes it tappable (personal records, number in `success`). On a surface card it sits on `surface-raised`. (Extended with `progress-charts`.)
- **Line chart**: primary line on surface card; one series per chart. A value axis on the start side with its unit on top, 3 to 5 round numbers and faint `border` grid lines; a time axis along the bottom. Points are 8-wide dots; the picked one gets a 16-wide `primary` ring on `background`. A single point is a dot with no line. In Arabic, time runs right to left (newest on the left) and the value axis is on the right. Tap picks the nearest point by date, a horizontal drag moves the pick, and TalkBack swipes through the points. Drawn with `react-native-svg`. (Extended with `progress-charts`.) An optional reference line (a goal): dashed `success`, with its label at the end, and kept inside the value axis. (Added with `body-metrics`.)
- **Pie chart**: a donut 160 across with a 28-wide ring, slices clockwise from the top with a 2 gap between them, an empty ring in `surface-raised`, a big number in the middle, and a legend beside it (colour dot, name, then the detail in Label style). The legend carries the numbers for TalkBack; the drawing is hidden from it. (Added with `body-metrics`.)
- **Bar chart**: one series of vertical bars on a surface card, with a label under each in Label style (every other one when they don't fit). The picked bar is `primary`, the others `primary` at 45%, and an empty bar is a 2-high stub in `border`. Each bar's touch area is at least 48 high and as wide as its column. No value axis: the numbers go in tiles above it. Mirrors in Arabic, newest bar on the left. (Added with `progress-charts`.)
- **Segmented control**: two or more options side by side in one rounded container (radius 12, `surface-raised` background, 48 high); the selected option is filled with `primary`, its text in `on-primary`. Mirrors in right to left. A label too long for its segment stays on one line and shrinks to fit, down to 80% of its size. (Added with `settings`.)
- **Bottom tab bar**: Workout, History, Progress, Body, Settings.
- **Bottom sheet**: for pickers (exercise picker, date picker) and confirmations (danger button + secondary Cancel).
- **Empty state**: short message plus one action button.
- **Stack header**: back arrow (or ✕ on forms) at the start, screen title, an optional compact secondary button at the end. The back arrow flips in Arabic. (Added with `exercise-library`.)
- **Search field**: `surface` input, 48 high, radius 12, search icon at the start, ✕ at the end once there is text. (Added with `exercise-library`.)
- **Text input**: same container as the search field without the icon; label above in the Label style; error text under it in `danger`, with a `danger` outline. (Added with `exercise-library`.) It can end with a unit in Label style inside the box, and have a muted hint under it; numbers open the decimal keypad. Feet and inches are two boxes side by side. (Extended with `body-metrics`.)
- **Switch**: the platform switch, `primary` when on, in a row with a title and an optional muted explanation. (Added with `exercise-library`.)
- **Badge**: small rounded label (radius 8, Label style). Primary outline for "Custom"; `text-muted` on `surface-raised` for the others. (Added with `exercise-library`.)
- **Body figure**: the GymRecord body (front and back, drawn as vector shapes) with muscles highlighted: body `surface-raised`, lines `border`, main muscle `primary`, other muscles worked `primary` at 45%. Never mirrored in Arabic. (Added with `exercise-library`.)
- **Muscle group tile**: figure above a name, 80 × 96, radius 12; selected = 2 px `primary` border, `surface-raised` background, `primary` label. (Added with `exercise-library`.)
- **Photo viewer**: full-screen black, photo fitted, pinch to zoom, ✕ or Back closes. (Added with `exercise-library`.)
- **List row** may have a leading 56 × 56 thumbnail and trailing badges. (Extended with `exercise-library`.)
- **Button** also comes compact (48 high, as wide as its label, optional icon) for headers, and can look dimmed while still explaining on tap what's missing. (Extended with `exercise-library`.)
- **Drag handle**: a ≡ icon in a 48 × 48 touch area, `text-muted`, at the start of a card. Dragging starts as soon as the finger moves on it, with no long press. The lifted card turns `surface-raised` with a shadow, and the others slide out of the way. Each draggable card also offers "Move up" / "Move down" accessibility actions for TalkBack. (Added with `routines`.)
- **Superset block**: a Card with a 4-wide `primary` stripe on its start edge (right in Arabic). Its header row has a drag handle, a "Superset" Badge (primary) and a compact Ungroup button. Under it are divided exercise rows, then a "+ Add to superset" row in `primary`. (Added with `routines`.)
- **Logging panel**: pinned to the bottom of the screen, above the keyboard and the phone's gesture bar. `surface` background, a `border` line on top, top corners rounded 16, padding 16. It holds a heading in Label style (capitals, e.g. "BENCH PRESS · SET 3"), the stepper rows, and the main button (56 high, full width). (Added with `workout-logging`.)
- **Number stepper (compact)**: 48 high; the number 24 bold in tabular figures, with the unit (or "reps") after it in Label style; − / + in 48 × 48 areas on `surface-raised`. Used for supersets and the Edit round sheet. Empty steppers show "–". Numbers never flip in Arabic. (Added with `workout-logging`.)
- **Current outline**: a 2-wide `primary` border on a Card or Superset block, marking the one being logged. Other cards keep a transparent border of the same width, so nothing shifts. (Added with `workout-logging`.)
- **Set row** is used without the done check in workout logging: every logged set is done (there are no planned sets), and tapping the row edits it. (Changed with `workout-logging`.)
- **Date / time row**: a List row with a label (Label style) over its value (Body) and a chevron; it opens the phone's own date or time picker. On iOS the picker sits in the row. (Added with `workout-logging`.)
- **Month bar**: ‹ and › in 48 × 48 areas, with the month and year between them in Section title style, followed by ▾. The arrows mirror in Arabic. A button that can't go further is dimmed (45%). (Added with `workout-history`.)
- **Calendar**: a 7-column grid with weekday letters on top in Label style, `text-muted`, Sunday first in every language. Each day cell is at least 44 × 48, with the number in Body style and tabular figures, in a 36 circle. Marked day: a 6-wide `primary` dot under the number. Today: a 2-wide `primary` ring. Picked: a filled `primary` circle, with the number in `on-primary`. Days after today are at 45%. The grid follows the layout direction, so Sunday is on the right in Arabic; numbers stay Western digits. (Added with `workout-history`.)
- **Month tile**: a tile at least 48 high, radius 12, on `surface-raised`, 4 across in the Month picker. A dot under the name marks a month with workouts. The month on screen is filled `primary`, and months after this one are at 45%. (Added with `workout-history`.)
- **Filter chip**: a 48-high `surface-raised` chip, radius 12, holding the filter's text and a ✕. Tapping it clears the filter. (Added with `workout-history`, for the picked day.)
- **Selection circle**: 28 across, at the end of a pickable row. Unselected: a 2-wide `border` ring. Selected: filled `primary` with the pick number (1, 2, 3…) in `on-primary`, and the row turns `surface-raised`. Rows that can't be picked show an "Added" Badge instead, at 45% opacity. (Added with `routines`.)
