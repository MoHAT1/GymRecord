// Text in the theme's colors and the design system's type styles.
import { StyleSheet, Text, type TextProps } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import { type } from '@/theme/tokens';

type Variant = keyof typeof type;

export function AppText({
  variant = 'body',
  muted = false,
  style,
  ...rest
}: TextProps & { variant?: Variant; muted?: boolean }) {
  const { colors } = useSettings();
  return (
    <Text
      style={[styles.base, type[variant], { color: muted ? colors.textMuted : colors.text }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  // 'auto' aligns to the start of the line: left in English, right in Arabic.
  base: { textAlign: 'auto', writingDirection: 'auto' },
});
