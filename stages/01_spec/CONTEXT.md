# 01_spec - define what the feature does

One job: turn a feature idea into a spec with testable acceptance criteria.

## Inputs
- Working (this run): `../../features/{slug}/CONTEXT.md` (the feature record; create it first, see `features/CONTEXT.md`)
- Reference (every run): `../../_shared/product.md`
- Reference (every run): `../../_shared/data-model.md`
- Template: `../../_templates/feature/01_spec.md`

Do NOT load: `app/` source code, `_shared/design-system.md`, `_shared/tech-stack.md`, other features' records (except those this one depends on).

## Process
1. If `_shared/product.md` still says `status: undecided`, stop and route to `setup/questionnaire.md`.
2. If the record doesn't exist, create it by copying `_templates/feature/` (steps in `features/CONTEXT.md`).
3. Draft `01_spec.md` from the owner's description and `product.md`. Where the owner hasn't said something, ask. Don't invent requirements.
4. Write at most eight acceptance criteria, each testable on a phone in under a minute. If more are needed, propose splitting the feature.
5. List the entities the feature touches under Data. Propose new fields there; `data-model.md` itself is changed in 03_build.

## Outputs
- `01_spec.md` -> `../../features/{slug}/`

## Check
The owner reads the user stories and acceptance criteria and edits them in place. On approval, they set `status: design` in the record's `CONTEXT.md`.
