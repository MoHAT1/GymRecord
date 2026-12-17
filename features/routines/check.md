pass

Run on 2026-12-17 from `app/`:
- `npx jest`: 6 suites, 116 tests passed (32 new in `__tests__/routines.test.ts`; `i18n.test.ts` gains a plural-forms test and covers the 4 new screens)
- `npm run typecheck` (app and tests): no errors
- `npx expo lint`: no errors, no warnings
- Extra: `npx expo export --platform android` bundled the app (5.3 MB) with every import resolved, including `react-native-reorderable-list`
