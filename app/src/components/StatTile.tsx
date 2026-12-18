// Stat tile: a label, a big number with its unit, and either the change against last time
// (up in success, down in text-muted: a lighter week isn't a mistake) or a date with a chevron,
// which makes the tile tappable (personal records).
// Design: _shared/design-system.md ("Stat tile"); features/progress-charts/02_design.md.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { I18nManager, Pressable, StyleSheet, View } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing } from '@/theme/tokens';

import { AppText } from './AppText';

export function StatTile({
  label,
  value,
  unit,
  valueColor,
  change,
  footer,
  onPress,
  accessibilityLabel,
  raised = false,
}: {
  label: string;
  value: string;
  unit?: string;
  valueColor?: string;
  /** The change line: "▲ 1 vs last week". */
  change?: { text: string; direction: 'up' | 'down' | 'same' };
  /** A date (or "60 kg · 3 Nov") shown with a chevron; the tile is tappable with `onPress`. */
  footer?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** On a surface card, the tile sits on surface-raised. */
  raised?: boolean;
}) {
  const { colors } = useSettings();
  const background = raised ? colors.surfaceRaised : colors.surface;
  const content = (
    <>
      <AppText variant="label" muted numberOfLines={1}>
        {label}
      </AppText>
      <View style={styles.valueRow}>
        <AppText
          variant="bigNumber"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={[styles.value, valueColor ? { color: valueColor } : null]}>
          {value}
        </AppText>
        {unit ? (
          <AppText variant="label" muted>
            {unit}
          </AppText>
        ) : null}
      </View>
      {change ? (
        <AppText
          variant="label"
          numberOfLines={2}
          style={[styles.tabular, { color: change.direction === 'up' ? colors.success : colors.textMuted }]}>
          {change.text}
        </AppText>
      ) : null}
      {footer ? (
        <View style={styles.footer}>
          <AppText variant="label" muted numberOfLines={2} style={[styles.grow, styles.tabular]}>
            {footer}
          </AppText>
          {onPress ? (
            <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textMuted} style={styles.chevron} />
          ) : null}
        </View>
      ) : null}
    </>
  );
  if (!onPress) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel} style={[styles.tile, { backgroundColor: background }]}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: pressed ? (raised ? colors.border : colors.surfaceRaised) : background },
      ]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, borderRadius: radius.card, padding: spacing.md, gap: spacing.xs, minHeight: 48 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs },
  value: { flexShrink: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  grow: { flex: 1 },
  // The chevron points forward: to the left in Arabic.
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
});
