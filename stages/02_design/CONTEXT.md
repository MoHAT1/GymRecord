# 02_design - design the feature's screens

One job: turn an approved spec into screens, states and a navigation flow that the build can follow without guessing.

## Inputs
- Working (this run): `../../features/{slug}/01_spec.md`
- Reference (every run): `../../_shared/design-system.md`
- Reference (every run): `../../_shared/product.md` (principles section only)
- Template: `../../_templates/feature/02_design.md`

Do NOT load: `app/` source code, `_shared/data-model.md`, `_shared/tech-stack.md`, other features' designs (unless this feature changes their navigation).

## Process
1. If the spec is missing, or the record's status isn't `design`, stop and say which.
2. Map every acceptance criterion to at least one screen or state. A criterion with no screen means the design is incomplete.
3. Sketch each screen in ASCII, and give its empty, loading, error and filled states.
4. Draw navigation as a mermaid flowchart. Use only components from `design-system.md`. If a new component is needed, name it under Notes for build.

## Outputs
- `02_design.md` -> `../../features/{slug}/`

## Check
The owner walks the screens in the order of the user stories and confirms each acceptance criterion is reachable. On approval, they set `status: build`.
