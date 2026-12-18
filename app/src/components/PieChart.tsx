// Pie chart, drawn as a donut: slices run clockwise from the top in the legend's order, with a
// small gap between them, and the total in the middle. The legend sits beside it (a dot, the
// name, and its % and value). Never mirrored in Arabic: the order stays clockwise.
// Design: features/body-metrics/02_design.md, "Notes for build" ("Pie chart").
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useSettings } from '@/settings/SettingsProvider';
import { spacing } from '@/theme/tokens';

import { AppText } from './AppText';

export type Slice = { label: string; detail: string; fraction: number; color: string };

const SIZE = 160;
const RING = 28;
const GAP = 2;

export function PieChart({ slices, center }: { slices: Slice[]; center: string }) {
  const { colors } = useSettings();
  const r = (SIZE - RING) / 2;
  const circumference = 2 * Math.PI * r;
  const shown = slices.filter((s) => s.fraction > 0);
  // Where each slice starts along the ring: the sum of the slices before it.
  const starts = shown.map((_, i) => shown.slice(0, i).reduce((sum, s) => sum + s.fraction * circumference, 0));
  return (
    <View style={styles.row}>
      <View style={styles.donut} accessible={false} importantForAccessibility="no-hide-descendants">
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={r} stroke={colors.surfaceRaised} strokeWidth={RING} fill="none" />
          {shown.map((s, i) => {
            const length = s.fraction * circumference;
            const visible = Math.max(0, length - (shown.length > 1 ? GAP : 0));
            const dash = `${visible} ${circumference - visible}`;
            // Starts at the top (−90°) and runs clockwise.
            return (
              <Circle
                key={s.label}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={r}
                stroke={s.color}
                strokeWidth={RING}
                fill="none"
                strokeDasharray={dash}
                strokeDashoffset={-starts[i]}
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              />
            );
          })}
        </Svg>
        <View style={styles.center} pointerEvents="none">
          <AppText variant="sectionTitle" numberOfLines={1} adjustsFontSizeToFit style={styles.centerText}>
            {center}
          </AppText>
        </View>
      </View>
      <View style={styles.legend}>
        {slices.map((s) => (
          <View key={s.label} accessible accessibilityLabel={`${s.label}, ${s.detail}`} style={styles.item}>
            <View style={[styles.dot, { backgroundColor: s.color }]} />
            <View style={styles.itemText}>
              <AppText>{s.label}</AppText>
              <AppText variant="label" muted style={styles.tabular}>
                {s.detail}
              </AppText>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  donut: { width: SIZE, height: SIZE },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: RING + 6 },
  centerText: { textAlign: 'center', fontVariant: ['tabular-nums'] },
  legend: { flex: 1, gap: spacing.md },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  dot: { width: 12, height: 12, borderRadius: 6, marginTop: 5 },
  itemText: { flex: 1, gap: 2 },
  tabular: { fontVariant: ['tabular-nums'] },
});
