# Settings - build notes

## What changed
This was the first build, so it also created the app itself: `npx create-expo-app@latest app` (Expo SDK 58), with the template's example screens removed.

- `app/app.json`: name GymR, version 1.0.0 (build 1), navy splash and icon background, `expo-sqlite` plugin, right-to-left support switched on (`extra.supportsRTL`).
- `app/src/app/_layout.tsx`: the app shell. It loads the settings behind the splash screen, then shows the five-tab bar. After a language restart it opens the Settings tab.
- `app/src/app/settings.tsx`: the Settings screen (Units, Language, Appearance, About) and the language confirm sheet.
- `app/src/app/index.tsx`, `history.tsx`, `progress.tsx`, `body.tsx`: "Coming soon" placeholders.
- `app/src/settings/`: `settings.ts` (shape, defaults, one-change-at-a-time rule), `SettingsProvider.tsx` (loads, saves, undoes a failed save, switches language), `restart.ts`.
- `app/src/db/`: `database.ts` (the SQLite database and its migrations), `settingsRepo.ts` (the only code that reads or writes settings).
- `app/src/lib/units.ts`: the shared unit helper every later feature uses to show weights and heights.
- `app/src/i18n/`: `en.json`, `ar.json` and the i18next setup.
- `app/src/theme/`: color and type tokens copied from `_shared/design-system.md`.
- `app/src/components/`: AppText, Button, Card, SegmentedControl, BottomSheet, EmptyState, Screen, ComingSoon.

## Tests added
| Test file | Covers |
|---|---|
| `__tests__/settings.test.ts` | criterion 1 (defaults), criterion 4 (each unit changes only itself), criterion 5 (Arabic is right to left) |
| `__tests__/units.test.ts` | values kept exactly as typed; kg↔lb and cm↔ft/in shown with at most 2 decimals; no drift; never "12 in" |
| `__tests__/i18n.test.ts` | English and Arabic have the same keys and placeholders; no empty text; Arabic has Western digits only; no hard-coded words in screens |
| `__tests__/version.test.ts` | criterion 7 (version label format) |

Criteria 2, 3, 5 (the visible part), 6 and 8 are checked on the phone in 04_verify.

## Data model changes
`_shared/data-model.md` updated: the `settings` table (weight_unit, height_unit, language, theme) and an internal `app_state` table, both in migration 1; the storage rule (value + unit, never rounded); planned tables now use `weight_value` + `weight_unit`.

## How to try it
1. Install **Expo Go** from the Play Store on the S23 Ultra.
2. Put the phone and the PC on the same Wi-Fi.
3. From the workspace root: `cd app`, then `npx expo start`.
4. Open Expo Go and scan the QR code shown in the terminal.
5. The app opens on the Workout tab; tap **Settings** at the bottom right.

## React Native concepts used (first time)
- **Expo Router:** every file in `src/app/` is a screen; `_layout.tsx` wraps them all (here: the tab bar).
- **Context:** `SettingsProvider` holds the settings once, and any screen reads them with `useSettings()`, so a theme change repaints everything immediately.
- **Styles:** `StyleSheet.create` instead of CSS; layout is flexbox, and rows mirror automatically in right to left.
- **Expo Go:** a ready-made app that runs your code during development, so no Android build is needed yet.

## Arabic text for review
Draft translations, in `app/src/i18n/ar.json`. Approve or correct them during 04_verify.

| English | Arabic |
|---|---|
| Workout / History / Progress / Body / Settings | التمرين / السجل / التقدم / الجسم / الإعدادات |
| Coming soon | قريبًا |
| Workout logging is on its way. | تسجيل التمارين قادم قريبًا. |
| Your workout history will appear here. | سيظهر سجل تمارينك هنا. |
| Progress charts are on their way. | رسوم التقدم البيانية قادمة قريبًا. |
| Body metrics are on their way. | قياسات الجسم قادمة قريبًا. |
| Units / Weight / Height | الوحدات / الوزن / الطول |
| Language / Appearance / Theme | اللغة / المظهر / السمة |
| Dark / Light | داكن / فاتح |
| About / Version | حول التطبيق / الإصدار |
| kg / lb / cm / ft/in / ft / in | كغ / رطل / سم / قدم/إنش / قدم / إنش |
| Switch to {language}? | التبديل إلى {language}؟ |
| The app will restart to change the language. Your data stays as it is. | سيُعاد تشغيل التطبيق لتغيير اللغة. ستبقى بياناتك كما هي. |
| Restart now / Cancel | إعادة التشغيل الآن / إلغاء |
| Couldn't load your settings | تعذّر تحميل إعداداتك |
| Couldn't save. Try again. | تعذّر الحفظ. حاول مرة أخرى. |
| Try again | حاول مرة أخرى |

## Known limitations
- **Not yet run on a phone.** The language restart (`expo-updates` reload) and the right-to-left flip inside Expo Go are the parts most likely to behave differently on a device; 04_verify checks them.
- **Navigation bar color:** Android 15 and later draw apps edge to edge, so the bottom bar shows the app's own background instead of being colored separately. It still matches the theme.
- **Unused template packages** (`@expo/ui`, `expo-glass-effect`, `expo-symbols`, `expo-web-browser`, `expo-image`, `expo-device`) and the template's tab icon images are still installed. They're harmless and can be removed in a later cleanup.
- `npm audit` reports 3 moderate issues in development packages; not investigated.
- The npm registry was very slow from this PC (the first install took 13 minutes).
