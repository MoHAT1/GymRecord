pass

Run on 2026-12-18 from `app/`:
- `npx jest`: 14 suites, 281 tests passed:
  - 24 new in `__tests__/body.test.ts`
  - 4 new in `__tests__/bodyDb.test.ts`
  - 6 more in `i18n.test.ts`, which also covers the new screen and component files
  - `workoutDb.test.ts` now expects database version 5
- `npm run typecheck` (app and tests): no errors
- `npx expo lint`: no errors, no warnings
- Extra: `npx expo export --platform android` bundled the app (5.7 MB) with every import resolved
