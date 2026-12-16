---
status: decided
---
# Design system - how GymR looks

Every design in 02_design uses only what is listed here; a new component is added here first.

## Name and feel
**GymR.** Dark, focused and calm: clean cards, big numbers, lots of breathing room. Reference apps for the feel (not to copy): Liftoff and Samsung Health. Default theme is **dark**; light is available in settings.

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
- **Stat tile**: label, big number, unit, change since last time.
- **Line chart**: primary line on surface card; one series per chart.
- **Segmented control**: two or more options side by side in one rounded container (radius 12, `surface-raised` background, 48 high); the selected option is filled with `primary`, its text in `on-primary`. Mirrors in right to left. A label too long for its segment stays on one line and shrinks to fit, down to 80% of its size. (Added with `settings`.)
- **Bottom tab bar**: Workout, History, Progress, Body, Settings.
- **Bottom sheet**: for pickers (exercise picker, date picker).
- **Empty state**: short message plus one action button.
