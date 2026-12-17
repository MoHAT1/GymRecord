# Routines - test report

Tested by the owner on 2026-12-17.

## Devices
| Platform | Device or simulator | OS version | Build |
|---|---|---|---|
| Android | Samsung Galaxy S23 Ultra, Expo Go | One UI 9, Android 17 | 1.0.0 (1), dev server |
| iOS | not tested (no iPhone yet) | - | - |

## Acceptance criteria
| # | Criterion | Android | iOS |
|---|---|---|---|
| 1 | Empty Workout tab shows an empty state and Create routine | pass | not tested |
| 2 | Push day with 3 exercises listed as "Push day · 3 exercises" | pass | not tested |
| 3 | Save blocked without a title or exercises; no exercise twice | pass | not tested |
| 4 | Reorder by drag and remove (after confirming), kept after saving | pass | not tested |
| 5 | Add superset needs 2 or more exercises | pass | not tested |
| 6 | Superset moves as one block; ungroup; add to and take out of it in place | pass | not tested |
| 7 | Delete asks first, then the routine is gone | pass | not tested |
| 8 | Kept after force-close; Arabic and right to left | pass | not tested |

## Device checklist
All passed (confirmed by the owner).

## Arabic text
Approved by the owner as drafted (including "سوبر ست" and the plural forms).

## Bugs found
None.

## Verdict
**pass.** All 8 acceptance criteria and the device checklist pass on Android, and the Arabic text is approved. iOS is to be tested once an iPhone is available (see `stages/04_verify/CONTEXT.md`).
