# Settings - test report

Tested by the owner on 2026-12-16.

## Devices
| Platform | Device or simulator | OS version | Build |
|---|---|---|---|
| Android | Samsung Galaxy S23 Ultra, Expo Go | One UI 9, Android 17 | 1.0.0 (1), dev server |
| iOS | not tested (no iPhone yet) | - | - |

## Acceptance criteria
| # | Criterion | Android | iOS |
|---|---|---|---|
| 1 | First launch: English, dark, kg, cm | pass | not tested |
| 2 | Settings one tap from any tab; other tabs show "coming soon" | pass | not tested |
| 3 | Light/dark theme applies straight away | pass | not tested |
| 4 | Each unit changes only itself | pass | not tested |
| 5 | Arabic restarts the app, right to left, Western digits; English restores | pass (after fixing bug 1) | not tested |
| 6 | All four choices kept after force-close | pass | not tested |
| 7 | About shows GymR and the version | pass | not tested |
| 8 | Works in airplane mode | pass | not tested |

## Device checklist
All passed (confirmed by the owner).

## Arabic text
Approved by the owner as drafted (table in `03_build-notes.md`).

## Bugs found
1. **Arabic height label overflowed (fixed, retested: pass).** In Arabic, the height unit option "قدم/إنش" didn't fit in its segment. Steps: Settings → choose العربية → Restart now → look at the Height row. Fix: segment labels stay on one line and shrink to fit, down to 80% of their size (`app/src/components/SegmentedControl.tsx`).

## Verdict
**pass.** All 8 acceptance criteria and the device checklist pass on Android, and the Arabic text is approved. iOS is to be tested once an iPhone is available (see `stages/04_verify/CONTEXT.md`).
