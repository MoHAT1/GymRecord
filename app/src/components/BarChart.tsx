// Bar chart: one series of vertical bars with a label under each. The picked bar is primary,
// the others primary at 45%, and an empty bar is a 2-high stub in border. No value axis: the
// numbers are in the tiles above it. It lays out with flexDirection 'row', so it mirrors in
// Arabic (newest bar on the left).
// Design: features/progress-charts/02_design.md, "Notes for build" ("Bar chart").
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import { spacing, touch } from '@/theme/tokens';

import { AppText } from './AppText';

export type Bar = { value: number; label: string; accessibilityLabel: string };

const BAR_HEIGHT = 96;
/** Narrower columns than this show every other label. */
const LABEL_ROOM = 44;

export function BarChart({
  bars,
  selected,
  onSelect,
  accessibilityLabel,
}: {
  bars: Bar[];
  selected: number;
  onSelect: (index: number) => void;
  accessibilityLabel: string;
}) {
  const { colors } = useSettings();
  const [width, setWidth] = useState(0);
  const max = Math.max(0, ...bars.map((b) => b.value));
  const column = bars.length ? width / bars.length : 0;
  const everyOther = column > 0 && column < LABEL_ROOM;
  const last = bars.length - 1;

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={styles.row}>
      {bars.map((bar, i) => {
        const picked = i === selected;
        const empty = bar.value <= 0;
        const height = empty || max <= 0 ? 2 : Math.max(4, (bar.value / max) * BAR_HEIGHT);
        // With every other label, this week's (the last) always shows.
        const showLabel = !everyOther || (last - i) % 2 === 0;
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityState={{ selected: picked }}
            accessibilityLabel={bar.accessibilityLabel}
            onPress={() => onSelect(i)}
            style={styles.column}>
            <View style={styles.barArea}>
              <View
                style={[
                  styles.bar,
                  {
                    height,
                    backgroundColor: empty ? colors.border : colors.primary,
                    opacity: empty || picked ? 1 : 0.45,
                  },
                ]}
              />
            </View>
            <AppText
              variant="label"
              muted={!picked}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[styles.label, styles.tabular, !showLabel && styles.hidden]}>
              {bar.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  column: { flex: 1, alignItems: 'center', minHeight: touch.min, gap: spacing.xs },
  barArea: { height: BAR_HEIGHT, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '60%', maxWidth: 28, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  label: { textAlign: 'center' },
  tabular: { fontVariant: ['tabular-nums'] },
  hidden: { opacity: 0 },
});
