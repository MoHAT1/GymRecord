// The app-wide settings: their shape, defaults, and how one change is applied.
import type { HeightUnit, WeightUnit } from '@/lib/units';
import type { ThemeName } from '@/theme/colors';

export type Language = 'en' | 'ar';

export type Settings = {
  weightUnit: WeightUnit;
  heightUnit: HeightUnit;
  language: Language;
  theme: ThemeName;
};

export const DEFAULT_SETTINGS: Settings = {
  weightUnit: 'kg',
  heightUnit: 'cm',
  language: 'en',
  theme: 'dark',
};

export const OPTIONS = {
  weightUnit: ['kg', 'lb'],
  heightUnit: ['cm', 'ft_in'],
  language: ['en', 'ar'],
  theme: ['dark', 'light'],
} as const satisfies { [K in keyof Settings]: readonly Settings[K][] };

/** Applies one change; every other setting stays exactly as it was. */
export function applyChange<K extends keyof Settings>(
  settings: Settings,
  key: K,
  value: Settings[K],
): Settings {
  return { ...settings, [key]: value };
}

/** Keeps only known values; anything unknown falls back to the default. */
export function sanitize(raw: Partial<Record<keyof Settings, unknown>>): Settings {
  const pick = <K extends keyof Settings>(key: K): Settings[K] => {
    const v = raw[key];
    return (OPTIONS[key] as readonly unknown[]).includes(v)
      ? (v as Settings[K])
      : DEFAULT_SETTINGS[key];
  };
  return {
    weightUnit: pick('weightUnit'),
    heightUnit: pick('heightUnit'),
    language: pick('language'),
    theme: pick('theme'),
  };
}

export function isRTL(language: Language): boolean {
  return language === 'ar';
}
