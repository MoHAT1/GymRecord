# Setup questionnaire - configure the factory once

Answers are written into `_shared/`, and each answered file's `status:` changes to `decided`. No feature run asks these again.

1. **Audience.** Is this app just for you, for friends, or for the public on Google Play and the App Store? Free or paid? → `_shared/product.md` (Who it's for)
2. **MVP.** In the roadmap in `_shared/product.md`, which features are in the first release, which can wait, and what's missing? → `_shared/product.md` (Roadmap, Out of scope)
3. **Data.** Should data stay on the phone only, or should there be accounts with cloud sync and backup? → `_shared/product.md` (`backup-sync`) and `_shared/tech-stack.md`
4. **Stack.** React Native + Expo, Flutter, or something else? Do you have a Mac, an iPhone, an Android phone? Have you used any of these before? → `_shared/tech-stack.md`
5. **Look and feel.** App name, colors, light/dark mode, and one or two apps whose look you like. → `_shared/design-system.md`
6. **Defaults.** kg or lb by default? Default rest time between sets? → `_shared/product.md` and `_shared/data-model.md` (Settings)
7. **Testing.** Which phones will you test on? → `stages/04_verify/references/device-checklist.md` and the Devices table in each test report
