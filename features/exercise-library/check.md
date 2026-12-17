pass

Run on 2026-12-17 from `app/`, after the Discard fix and custom-exercise delete:
- `npx jest`: 5 suites, 79 tests passed (the translation tests cover the new delete keys in both languages)
- `npm run typecheck` (app and tests): no errors
- `npx expo lint`: no errors, no warnings

First build, same day: also `npx expo export --platform android` bundled the app (5.2 MB) with every import resolved.
