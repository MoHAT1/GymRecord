# Workout history - test report

Tested by the owner on 2026-12-18.

## Devices
| Platform | Device or simulator | OS version | Build |
|---|---|---|---|
| Android | Samsung Galaxy S23 Ultra, Expo Go | One UI 9, Android 17 | 1.0.0 (1), dev server |
| iOS | not tested (no iPhone yet) | - | - |

## Acceptance criteria
| # | Criterion | Android | iOS |
|---|---|---|---|
| 1 | History opens on this month, today marked, "Push day" first with date, start time, duration and counts; nothing in progress listed; empty state opens the Workout tab | pass | not tested |
| 2 | ‹ shows last month with its own days; "No workouts in November 2026"; a marked day lists only its workouts | pass | not tested |
| 3 | Detail: date, start and end, exercises in order with their sets, reps only, rounds, weights in lb | pass | not tested |
| 4 | Read-only until Edit; Cancel after a change asks "Discard changes?" and discarding leaves it as it was | pass | not tested |
| 5 | Edit reps, delete Set 1, add a set: renumbered, kept after force-close, "Last:" follows | pass | not tested |
| 6 | Start moved to the day before and the end with it, listed under that day; a bad or future time can't be saved | pass | not tested |
| 7 | Add, remove, make a superset, drag; the routine is unchanged; removing everything asks to delete | pass | not tested |
| 8 | Delete asks first, then the workout leaves the list and the calendar; "Last:" falls back | pass | not tested |

## Device checklist
All passed (confirmed by the owner).

## Arabic text
Approved by the owner as drafted. That includes the month names, the weekday letters (ح ن ث ر خ ج س), the hour and minute plural forms ("ساعة واحدة و12 دقيقة"), and the History, detail and editor wording.

## Bugs found
None.

## Verdict
**pass.** All 8 acceptance criteria and the device checklist pass on Android, and the Arabic text is approved. iOS will be tested once an iPhone is available (see `stages/04_verify/CONTEXT.md`).
