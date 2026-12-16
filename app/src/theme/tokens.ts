// Typography and spacing from _shared/design-system.md.
import { TextStyle } from 'react-native';

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { card: 16, button: 12 } as const;

export const touch = { min: 48, main: 56 } as const;

export const type = {
  bigNumber: { fontSize: 36, fontWeight: '700', fontVariant: ['tabular-nums'] },
  screenTitle: { fontSize: 24, fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 16, fontWeight: '400' },
  label: { fontSize: 13, fontWeight: '500' },
} satisfies Record<string, TextStyle>;
