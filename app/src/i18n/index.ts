// Every word on screen comes from en.json / ar.json through t('key').
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import type { Language } from '@/settings/settings';

import ar from './ar.json';
import en from './en.json';
import { ensurePluralRules } from './pluralRules';

ensurePluralRules();

export const resources = {
  en: { translation: en },
  ar: { translation: ar },
} as const;

const i18n = createInstance();

export function initI18n(language: Language) {
  if (!i18n.isInitialized) {
    i18n.use(initReactI18next).init({
      resources,
      lng: language,
      fallbackLng: 'en',
      interpolation: { escapeValue: false }, // React already escapes
      initAsync: false, // resources are bundled, so set up synchronously
    });
  } else if (i18n.language !== language) {
    i18n.changeLanguage(language);
  }
  return i18n;
}

export default i18n;
