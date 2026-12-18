pass

Run on 2026-12-18 from `app/`:
- `npx jest`: 10 suites, 206 tests passed:
  - 20 new in `__tests__/history.test.ts`
  - 11 new in `__tests__/historyDb.test.ts`
  - 10 more in `i18n.test.ts`, which now also covers the new screen and component files
  - `workoutDb.test.ts` still passes after moving to the shared `testing/nodeSqliteMock.ts`
- `npm run typecheck` (app and tests): no errors
- `npx expo lint`: no errors, no warnings
- Extra: `npx expo export --platform android` bundled the app (5.6 MB) with every import resolved
