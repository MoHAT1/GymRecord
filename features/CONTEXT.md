# features - one record per app feature

Shelf: each subfolder is one feature of the app, named by a kebab-case slug from the roadmap in [product.md](../_shared/product.md) (e.g. `workout-logging`). Every record starts as a copy of `_templates/feature/`.

## Record shape

| File | Written by | Holds |
|---|---|---|
| `CONTEXT.md` | creation | frontmatter `title`, `description`, `status`; links to the files below |
| `01_spec.md` | 01_spec | user stories, scope, numbered acceptance criteria, data touched |
| `02_design.md` | 02_design | screens, states, navigation flow |
| `03_build-notes.md` | 03_build | what changed in `app/`, tests added, how to run |
| `check.md` | 03_build | latest automated check: first line `pass` or `fail: <why>` |
| `04_test-report.md` | 04_verify | each acceptance criterion on Android and iOS, bugs found |

## Lifecycle

`status:` in the record's `CONTEXT.md` names the stage the feature is in:

`spec → design → build → verify → done` (or `parked`)

The owner advances it after the current stage's check passes. A failed verify goes back to `build`.

## Create one

1. Copy the template: `Copy-Item -Recurse _templates/feature features/{slug}` (run from the workspace root).
2. Fill in `title` and `description` in its `CONTEXT.md`; leave `status: spec`.
3. Rebuild the board: `python -I _tools/index.py features`.
