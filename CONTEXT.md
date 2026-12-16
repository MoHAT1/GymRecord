# Gym Tracker - the feature pipeline

The flow in one line: spec a feature, design its screens, build it, verify it on Android (and iOS once an iPhone is available).

| Stage | Job | Writes into `features/{slug}/` |
|---|---|---|
| [01_spec](stages/01_spec/CONTEXT.md) | define what and why | `01_spec.md` |
| [02_design](stages/02_design/CONTEXT.md) | screens, states, navigation | `02_design.md` |
| [03_build](stages/03_build/CONTEXT.md) | implement in `app/` with tests | code in `app/`, `03_build-notes.md`, `check.md` |
| [04_verify](stages/04_verify/CONTEXT.md) | test on Android (iOS later) | `04_test-report.md` |

One run = one feature. Record shape and lifecycle: [features/CONTEXT.md](features/CONTEXT.md).

Factory (stable, every run): `_shared/product.md`, `_shared/tech-stack.md`, `_shared/design-system.md`, `_shared/data-model.md`
Product (new each run): `features/{slug}/` and the code in `app/`

## Why outputs live in the record, not in `stages/*/output/`

This deliberately breaks the pipeline default. Many features pass through the same four stages, and they are often at different stages at the same time. Keeping one feature's artifacts together in `features/{slug}/` means one folder tells that feature's whole story, and its `status:` line drives the board. `stages/` holds contracts only.

## Status

The board is `features/_index.md`. Generate it with `python -I _tools/index.py features` and never edit it by hand.
