// Color tokens from _shared/design-system.md. Change them there first, then here.
export type ThemeName = 'dark' | 'light';

export type Palette = {
  background: string;
  surface: string;
  surfaceRaised: string;
  primary: string;
  onPrimary: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  warning: string;
  danger: string;
  /** Body composition slices (owner): yellow fat, red lean muscle, blue the rest. */
  chartFat: string;
  chartMuscle: string;
  chartOther: string;
};

export const palettes: Record<ThemeName, Palette> = {
  dark: {
    background: '#0A1628',
    surface: '#13233D',
    surfaceRaised: '#1C3154',
    primary: '#4C9BFF',
    onPrimary: '#0A1628',
    text: '#EAF1FB',
    textMuted: '#8FA3BF',
    border: '#24395C',
    success: '#3DD68C',
    warning: '#FFB547',
    danger: '#FF5C6C',
    chartFat: '#FFB547',
    chartMuscle: '#FF5C6C',
    chartOther: '#4C9BFF',
  },
  light: {
    background: '#FFFFFF',
    surface: '#EEF5FD',
    surfaceRaised: '#DCEBFB',
    primary: '#1F6FD1',
    onPrimary: '#FFFFFF',
    text: '#0A1628',
    textMuted: '#5A6B82',
    border: '#C9DCF2',
    success: '#1E9E5E',
    warning: '#C77700',
    danger: '#D32F3F',
    chartFat: '#C77700',
    chartMuscle: '#D32F3F',
    chartOther: '#1F6FD1',
  },
};
