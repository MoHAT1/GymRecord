# Progress charts - test report

Tested by the owner on 2026-12-18 ("everything is working").

## Devices
| Platform | Device or simulator | OS version | Build |
|---|---|---|---|
| Android | Samsung Galaxy S23 Ultra, Expo Go | One UI 9, Android 17 | 1.0.0 (1), dev server |
| iOS | not tested (no iPhone yet) | - | - |

## Acceptance criteria
| # | Criterion | Android | iOS |
|---|---|---|---|
| 1 | Progress lists every logged exercise, most recent first, with "Best:"; search filters; empty state opens the Workout tab | pass | not tested |
| 2 | Weekly summary: this week's workouts and volume; 8 bars from Sunday; tapping a bar shows that week | pass | not tested |
| 3 | Heaviest weight chart, one point per workout; the switch to Volume and back; Most reps / Total reps for Pull-up | pass | not tested |
| 4 | 1M, 3M, 6M, 1Y and All change how far back the chart goes, opening on 3M; an empty range says so | pass | not tested |
| 5 | Tapping a point shows its date, value and set; Open workout opens it | pass | not tested |
| 6 | Records with their dates; a heavier set logged and finished updates the record and the chart | pass | not tested |
| 7 | Everything in lb when chosen; a workout edited or deleted in History changes the charts and records straight away | pass | not tested |
| 8 | Workout detail shows "Volume: …", the History list doesn't; Arabic and right to left | pass | not tested |

## Device checklist
All passed (confirmed by the owner).

The build notes flagged two things to check on the phone, and both work: dragging along the chart to move the pick (while up-and-down swipes still scroll the screen), and the right-to-left layout in Arabic (bars and time running newest first from the left).

## Arabic text
Accepted by the owner as drafted, with everything else ("everything is working"). That includes the summary, chart, range, record and volume wording, and the plural forms of the workout count ("جلستان", "3 جلسات").

## Bugs found
None.

## Verdict
**pass.** All 8 acceptance criteria and the device checklist pass on Android. iOS will be tested once an iPhone is available (see `stages/04_verify/CONTEXT.md`).
