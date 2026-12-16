// features/settings/01_spec.md, acceptance criteria 1 and 4.
import { applyChange, DEFAULT_SETTINGS, isRTL, sanitize } from '@/settings/settings';

describe('defaults (criterion 1)', () => {
  it('starts in English, dark theme, kg and cm', () => {
    expect(DEFAULT_SETTINGS).toEqual({
      weightUnit: 'kg',
      heightUnit: 'cm',
      language: 'en',
      theme: 'dark',
    });
  });

  it('falls back to the default for missing or unknown values', () => {
    expect(sanitize({})).toEqual(DEFAULT_SETTINGS);
    expect(sanitize({ weightUnit: 'stone', theme: 'light' })).toEqual({
      ...DEFAULT_SETTINGS,
      theme: 'light',
    });
  });
});

describe('each setting changes only itself (criterion 4)', () => {
  it('choosing lb leaves height on cm', () => {
    const next = applyChange(DEFAULT_SETTINGS, 'weightUnit', 'lb');
    expect(next).toEqual({ ...DEFAULT_SETTINGS, weightUnit: 'lb' });
  });

  it('choosing ft/in leaves weight on kg', () => {
    const next = applyChange(DEFAULT_SETTINGS, 'heightUnit', 'ft_in');
    expect(next).toEqual({ ...DEFAULT_SETTINGS, heightUnit: 'ft_in' });
  });
});

describe('direction (criterion 5)', () => {
  it('Arabic is right to left, English left to right', () => {
    expect(isRTL('ar')).toBe(true);
    expect(isRTL('en')).toBe(false);
  });
});
