pass

Run on 2026-12-18 from `app/`:
- `npx jest`: 12 suites, 247 tests passed:
  - 26 new in `__tests__/progress.test.ts`
  - 5 new in `__tests__/progressDb.test.ts`
  - 10 more in `i18n.test.ts`, which also covers the new screen and component files
  - every earlier suite still passes after the Workout detail and its editor moved into shared components
- `npm run typecheck` (app and tests): no errors
- `npx expo lint`: no errors, no warnings
- Extra: `npx expo export --platform android` bundled the app (5.6 MB) with every import resolved
