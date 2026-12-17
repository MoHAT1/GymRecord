pass

Run on 2026-12-17 from `app/`:
- `npx jest`: 5 suites, 79 tests passed (43 new in `__tests__/exercises.test.ts`)
- `npm run typecheck` (app and tests): no errors
- `npx expo lint`: no errors, no warnings
- Extra: `npx expo export --platform android` bundled the app (5.2 MB) with every import resolved
