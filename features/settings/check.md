pass

Run on 2026-12-16 from `app/`:
- `npx jest`: 4 suites, 36 tests passed
- `npm run typecheck` (app and tests): no errors
- `npx expo lint`: no errors, no warnings
- Extra: `npx expo export --platform android` bundled the app (3.6 MB) with every import resolved
