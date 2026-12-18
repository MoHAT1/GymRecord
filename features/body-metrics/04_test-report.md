# Body metrics - test report

Tested by the owner on 2026-12-18 ("everything seems working as intended for now").

## Devices
| Platform | Device or simulator | OS version | Build |
|---|---|---|---|
| Android | Samsung Galaxy S23 Ultra, Expo Go | One UI 9, Android 17 | 1.0.0 (1), dev server |
| iOS | not tested (no iPhone yet) | - | - |

## Acceptance criteria
| # | Criterion | Android | iOS |
|---|---|---|---|
| 1 | Empty state with Log; saving an empty form says one is needed; no future date; 120 % body fat says what's allowed | pass | not tested |
| 2 | 82.4 kg, 18.5 %, 38 kg and 180 cm show on the four tiles and survive a force-close; an earlier weigh-in gives the change line | pass | not tested |
| 3 | Weight chart, one point per entry in date and time order; ranges; tapping a point shows its date, time and value | pass | not tested |
| 4 | Editing an entry updates the tile, chart, pie and BMI; Delete asks first, then it's gone from all of them | pass | not tested |
| 5 | Pie for 82.4 kg, 18.5 % and 38 kg: Fat 18.5 % (15.24 kg), Lean muscle 46.12 % (38 kg), Other 35.38 % (29.16 kg) in yellow, red and blue; says what to log when missing | pass | not tested |
| 6 | BMI 25.4 for 82.4 kg and 180 cm, the same in lb and ft/in; says to log a height when missing | pass | not tested |
| 7 | Goal 78 kg shows "Goal 78 kg · 4.4 kg to lose" and the dashed line; 78 kg logged shows "Goal reached"; Remove goal takes it away | pass | not tested |
| 8 | 181.66 lb and 5 ft 10.87 in with lb and ft/in chosen; an lb entry stays in lb; Arabic and right to left with Western digits | pass | not tested |

## Device checklist
All passed (confirmed by the owner).

The build notes asked for one check on the phone: whether the goal line's label overlaps the newest dot when the goal is close to the latest weight. The owner reported no problem.

## Arabic text
Accepted by the owner as drafted, along with everything else ("everything seems working as intended"). That includes the tile, BMI, composition, goal, Log form and entry wording.

## Bugs found
None.

## Verdict
**pass.** All 8 acceptance criteria and the device checklist pass on Android. iOS will be tested once an iPhone is available (see `stages/04_verify/CONTEXT.md`).
