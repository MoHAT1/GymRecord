# Settings - test report

In progress: the owner is testing on the phone.

## Devices
| Platform | Device or simulator | OS version | Build |
|---|---|---|---|
| Android | Samsung Galaxy S23 Ultra, Expo Go | One UI 9, Android 17 | 1.0.0 (1), dev server |
| iOS | not tested (no iPhone yet) | - | - |

## Acceptance criteria
| # | Criterion | Android | iOS |
|---|---|---|---|
| 1 | First launch: English, dark, kg, cm | pending | not tested |
| 2 | Settings one tap from any tab; other tabs show "coming soon" | pending | not tested |
| 3 | Light/dark theme applies straight away | pending | not tested |
| 4 | Each unit changes only itself | pending | not tested |
| 5 | Arabic restarts the app, right to left, Western digits; English restores | pending (bug 1 found, fixed) | not tested |
| 6 | All four choices kept after force-close | pending | not tested |
| 7 | About shows GymR and the version | pending | not tested |
| 8 | Works in airplane mode | pending | not tested |

## Device checklist
Pending.

## Bugs found
1. **Arabic height label overflows (fixed, awaiting retest).** In Arabic, the height unit option "قدم/إنش" didn't fit in its segment. Steps: Settings → choose العربية → Restart now → look at the Height row. Fix: segment labels stay on one line and shrink to fit, down to 80% of their size (`app/src/components/SegmentedControl.tsx`); only labels that don't fit get smaller.

## Verdict
Pending.
