# 04_verify - test on Android (and iOS when available)

One job: confirm on the test phones that every acceptance criterion and the device checklist passes.

Deliberate break from "verify on both platforms": the owner has only an Android phone and no Mac. Until an iPhone is available, a feature passes on Android alone, and the iOS column of the test report says `not tested`. When an iPhone becomes available, test every `done` feature on it once.

## Inputs
- Working (this run): `../../features/{slug}/01_spec.md` (acceptance criteria only)
- Working (this run): `../../features/{slug}/03_build-notes.md`
- Working (this run): `../../features/{slug}/check.md` (must start with `pass`)
- Reference (every run): `references/device-checklist.md`
- Reference (every run): `../../_shared/tech-stack.md` (the run commands only)
- Template: `../../_templates/feature/04_test-report.md`

Do NOT load: `02_design.md` (test against the spec, not the design), `app/` source, other features.

## Process
1. If `check.md` is missing or doesn't start with `pass`, stop: the feature belongs in build.
2. Run the app on the Android test phone (and on an iPhone if one is available) with the commands in `tech-stack.md`.
3. Try each acceptance criterion on each available platform, then the device checklist.
4. Fill in `04_test-report.md`, with exact reproduction steps for every bug.

## Outputs
- `04_test-report.md` -> `../../features/{slug}/`

## Check
The owner runs the feature on a real phone and confirms the report. If everything passes on every platform tested, set `status: done`. Otherwise set `status: build` and list the bugs in the report.
