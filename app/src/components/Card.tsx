import { StyleSheet, View, type ViewProps } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing } from '@/theme/tokens';

export function Card({ style, ...rest }: ViewProps) {
  const { colors } = useSettings();
  return <View style={[styles.card, { backgroundColor: colors.surface }, style]} {...rest} />;
}

/** A thin line between rows inside a card. */
export function Divider() {
  const { colors } = useSettings();
  return <View style={[styles.divider, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, padding: spacing.lg },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: spacing.md },
});
