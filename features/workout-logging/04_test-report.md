# Workout logging - test report

Tested by the owner on 2026-12-18.

## Devices
| Platform | Device or simulator | OS version | Build |
|---|---|---|---|
| Android | Samsung Galaxy S23 Ultra, Expo Go | One UI 9, Android 17 | 1.0.0 (1), dev server |
| iOS | not tested (no iPhone yet) | - | - |

## Acceptance criteria
| # | Criterion | Android | iOS |
|---|---|---|---|
| 1 | Start "Push day" Now: title, exercises in order, running timer; Finish and Discard ask first | pass | not tested |
| 2 | "Last: …" from the most recent finished workout, in the current unit; none when never done | pass | not tested |
| 3 | First set empty; next set pre-filled; edit Set 2; delete Set 1 and the rest renumber | pass | not tested |
| 4 | Pull-up asks reps only; Weighted pull-up asks weight and reps | pass | not tested |
| 5 | Superset: Add round logs one set per exercise as "Round 1"; next round pre-filled | pass | not tested |
| 6 | Add exercise and Make superset change today's workout only; the routine is unchanged | pass | not tested |
| 7 | After force-close: same workout, both sets, timer still counting from the start | pass | not tested |
| 8 | Earlier date yesterday 18:00, no timer; Finish offers 19:00, changed to 19:30 | pass | not tested |

## Device checklist
All passed (confirmed by the owner).

## Arabic text
Approved by the owner as drafted. That includes "جلسة" for a workout, "مجموعة" for a set, "جولة" for a round, "السابق" for Last, the plural forms, and the Arabic day and month names.

## Bugs found
None.

## Verdict
**pass.** All 8 acceptance criteria and the device checklist pass on Android, and the Arabic text is approved. iOS is to be tested once an iPhone is available (see `stages/04_verify/CONTEXT.md`).
