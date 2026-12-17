# Exercise library - test report

Tested by the owner on 2026-12-17.

## Devices
| Platform | Device or simulator | OS version | Build |
|---|---|---|---|
| Android | Samsung Galaxy S23 Ultra, Expo Go | One UI 9, Android 17 | 1.0.0 (1), dev server |
| iOS | not tested (no iPhone yet) | - | - |

## Acceptance criteria
| # | Criterion | Android | iOS |
|---|---|---|---|
| 1 | Exercises grouped under the 12 muscle groups, each with name, target and figure | pass | not tested |
| 2 | Filter row of 12 groups and Compound; Chest filters and clears; Deadlift under Compound and Hamstrings | pass | not tested |
| 3 | "bench" finds only bench presses; Shoulders + "press" finds only shoulder presses | pass | not tested |
| 4 | Pull-up (reps only) and Weighted pull-up both under Lats | pass | not tested |
| 5 | Create Cable fly under Chest, marked custom; Save blocked while name or group is empty | pass | not tested |
| 6 | Photo from camera and gallery shows instead of the figure; removing brings the figure back | pass | not tested |
| 7 | Edit and delete a custom exercise; built-in offers only the photo | pass (after fixing bug 1; delete added on the owner's request) | not tested |
| 8 | Arabic and right to left, Arabic search works; everything kept after force-close | pass | not tested |

## Device checklist
All passed (confirmed by the owner).

## Arabic text
Approved by the owner as drafted (exercise names and targets, muscle group names, and the delete text).

## Bugs found
1. **Discard asked again (fixed, retested: pass).** Steps: Workout → Exercises → New exercise → type a name → ✕ → Discard. The "Discard changes?" sheet showed again instead of closing the form. Fix: the form switches its unsaved-changes guard off before leaving (`app/src/components/ExerciseForm.tsx`).

## Changes requested during verify
- **Delete custom exercises (built, retested: pass).** Custom exercises have a Delete exercise button on their detail screen, with a confirmation. Built-in exercises can't be deleted. Spec AC 7 and the design were updated.

## Verdict
**pass.** All 8 acceptance criteria and the device checklist pass on Android, and the Arabic text is approved. iOS is to be tested once an iPhone is available (see `stages/04_verify/CONTEXT.md`).
