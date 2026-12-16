# 03_build - implement the feature in app/

One job: build the designed feature in `app/`, with tests, until the stack's automated checks pass.

## Inputs
- Working (this run): `../../features/{slug}/01_spec.md`
- Working (this run): `../../features/{slug}/02_design.md`
- Working (this run): `../../app/` (only the files the feature touches)
- Reference (every run): `../../_shared/tech-stack.md`
- Reference (every run): `../../_shared/data-model.md`
- Template: `../../_templates/feature/03_build-notes.md`

Do NOT load: other features' records, `_shared/product.md`, the whole of `app/`.

## Process
1. If `_shared/tech-stack.md` says `status: undecided`, stop and route to `setup/questionnaire.md`.
2. If `app/` doesn't exist yet (first build only), create it with the init command in `tech-stack.md`. Then commit.
3. Implement to the design and the conventions in `tech-stack.md`. Where the design is silent, ask the owner. Don't guess.
4. Add at least one test per acceptance criterion that can be automated.
5. If entities or fields changed, update `_shared/data-model.md` in the same change.
6. Run the test and lint commands from `tech-stack.md`. Write `check.md` in the record: first line `pass`, or `fail: <why>` followed by the failing output.
7. Write `03_build-notes.md`.

## Outputs
- code changes -> `../../app/`
- `03_build-notes.md`, `check.md` -> `../../features/{slug}/`

## Check
Script: the test and lint commands in `tech-stack.md` must pass, recorded in `check.md`. On `pass`, set `status: verify`. On `fail`, stay in build.
