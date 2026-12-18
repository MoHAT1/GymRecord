pass

Run on 2026-12-18 from `app/`:
- `npx jest`: 8 suites, 165 tests passed (25 new in `__tests__/workout.test.ts`, 18 new in `__tests__/workoutDb.test.ts`, and `i18n.test.ts` covers the 6 new screen and component files)
- `npm run typecheck` (app and tests): no errors
- `npx expo lint`: no errors, no warnings
- Extra: `npx expo export --platform android` bundled the app (5.5 MB) with every import resolved, including `@react-native-community/datetimepicker` and `expo-localization`
