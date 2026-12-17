import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing, touch } from '@/theme/tokens';

import { AppText } from './AppText';

type Kind = 'primary' | 'secondary' | 'danger';

export function Button({
  label,
  onPress,
  kind = 'primary',
  icon,
  compact = false,
  dimmed = false,
}: {
  label: string;
  onPress: () => void;
  kind?: Kind;
  /** A Material Community icon name shown before the label. */
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  /** 48 high and only as wide as its label (e.g. in a header), instead of a 56-high main button. */
  compact?: boolean;
  /** Looks disabled but still takes taps, so the screen can explain what's missing. */
  dimmed?: boolean;
}) {
  const { colors } = useSettings();
  const filled = kind === 'primary';
  const color = filled ? colors.onPrimary : kind === 'danger' ? colors.danger : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: dimmed }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact ? styles.compact : styles.full,
        filled && { backgroundColor: colors.primary },
        kind === 'secondary' && { borderWidth: 1.5, borderColor: colors.border },
        dimmed && { opacity: 0.45 },
        pressed && !dimmed && { opacity: 0.8 },
      ]}>
      {icon ? <MaterialCommunityIcons name={icon} size={20} color={color} /> : null}
      <AppText style={[styles.label, { color }]}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  full: { minHeight: touch.main, alignSelf: 'stretch' },
  compact: { minHeight: touch.min, alignSelf: 'auto', paddingHorizontal: spacing.md },
  label: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
});
