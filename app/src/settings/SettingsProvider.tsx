// Loads the settings once at launch (behind the splash screen) and gives every screen
// the current settings, the theme's colors, and the functions that change them.
import * as SplashScreen from 'expo-splash-screen';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { I18nManager } from 'react-native';

import { loadSettings, saveSetting, setFlag } from '@/db/settingsRepo';
import { initI18n } from '@/i18n';
import { palettes, type Palette } from '@/theme/colors';

import { restartApp } from './restart';
import { applyChange, DEFAULT_SETTINGS, isRTL, type Language, type Settings } from './settings';

export const OPEN_SETTINGS_FLAG = 'open_settings_after_restart';

type SettingsContextValue = {
  settings: Settings;
  colors: Palette;
  /** Applies a change straight away and saves it; on failure the change is undone. */
  setSetting: <K extends Exclude<keyof Settings, 'language'>>(key: K, value: Settings[K]) => void;
  /** Saves the language, then restarts the app so the layout direction can flip. */
  switchLanguage: (language: Language) => Promise<void>;
  saveFailed: boolean;
  dismissSaveFailed: () => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

type Status = 'loading' | 'ready' | 'error';

function applyDirection(language: Language) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(isRTL(language));
}

/** Reads the saved settings and sets up language and direction. null means they couldn't be read. */
async function readSettings(): Promise<Settings | null> {
  try {
    const loaded = await loadSettings();
    initI18n(loaded.language);
    applyDirection(loaded.language); // keeps direction in step if it ever drifted
    return loaded;
  } catch {
    initI18n(DEFAULT_SETTINGS.language);
    return null;
  } finally {
    SplashScreen.hideAsync().catch(() => {});
  }
}

export function SettingsProvider({
  children,
  renderError,
}: {
  children: React.ReactNode;
  /** Shown when the settings can't be read; it runs with the default settings. */
  renderError: (retry: () => void) => React.ReactNode;
}) {
  const [status, setStatus] = useState<Status>('loading');
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [saveFailed, setSaveFailed] = useState(false);

  const onRead = useCallback((loaded: Settings | null) => {
    if (loaded) {
      setSettings(loaded);
      setStatus('ready');
    } else {
      setStatus('error');
    }
  }, []);

  // First load, while the splash screen shows (status starts as 'loading').
  useEffect(() => {
    readSettings().then(onRead);
  }, [onRead]);

  // "Try again" after a failed load.
  const retry = useCallback(() => {
    setStatus('loading');
    readSettings().then(onRead);
  }, [onRead]);

  const setSetting: SettingsContextValue['setSetting'] = useCallback(
    (key, value) => {
      const previous = settings[key];
      setSettings((current) => applyChange(current, key, value));
      setSaveFailed(false);
      saveSetting(key, value).catch(() => {
        setSettings((current) => applyChange(current, key, previous));
        setSaveFailed(true);
      });
    },
    [settings],
  );

  const switchLanguage = useCallback(async (language: Language) => {
    try {
      await saveSetting('language', language);
      await setFlag(OPEN_SETTINGS_FLAG, '1');
    } catch {
      setSaveFailed(true);
      return;
    }
    applyDirection(language);
    await restartApp();
  }, []);

  const colors = palettes[settings.theme];

  if (status === 'loading') return null; // the splash screen is still showing

  return (
    <SettingsContext.Provider
      value={{
        settings,
        colors,
        setSetting,
        switchLanguage,
        saveFailed,
        dismissSaveFailed: () => setSaveFailed(false),
      }}>
      {status === 'error' ? renderError(retry) : children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
