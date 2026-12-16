# Gym Tracker - workspace entry

A cross-platform (Android + iOS) gym tracking app, built one feature at a time. What leaves this workspace is the app in `app/` and, later, store builds.

## Where things live

| Folder | What it holds |
|---|---|
| `stages/` | how each step works: one contract per step, in order (01 spec → 04 verify) |
| `features/` | one record per feature: its spec, design, build notes, test report and status ([board](features/_index.md)) |
| `app/` | the app's source code; created by the first build run, with the stack in `_shared/tech-stack.md` |
| `_shared/` | factory: product scope, tech stack, design system, data model |
| `_templates/` | blank starters; a new feature is a copy of `_templates/feature/` |
| `_tools/` | `links.py` checks links and input paths; `index.py` rebuilds the feature board |
| `setup/` | one-time questions that fill `_shared/` |

## Route by what just happened

| If | Go to | Then stop at |
|---|---|---|
| a `_shared/` file still says `status: undecided` | [questionnaire](setup/questionnaire.md) | answers written to `_shared/` |
| starting a new feature | [01_spec](stages/01_spec/CONTEXT.md) | spec approved by the owner |
| a feature's status is `design` | [02_design](stages/02_design/CONTEXT.md) | design approved by the owner |
| a feature's status is `build` | [03_build](stages/03_build/CONTEXT.md) | `check.md` says `pass` |
| a feature's status is `verify` | [04_verify](stages/04_verify/CONTEXT.md) | owner passes it on Android (iOS once an iPhone is available) |
| asked for status | run `python -I _tools/index.py features`, read the board | report what it shows |
| changing what the app is or how it's built | the matching file in `_shared/` | owner confirms the change |

How the pipeline and the feature records fit together: [CONTEXT.md](CONTEXT.md).

## The one rule

A feature moves to the next stage only when its current check passes and the `status:` line in its record says so.
