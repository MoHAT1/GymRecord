// A labelled single-line text input, with an optional error under it. A number field can have
// its unit after the box, a decimal keyboard and a muted hint under it ("Last: 82.4 kg").
// Design: _shared/design-system.md ("Text input"); features/body-metrics/02_design.md.
import { StyleSheet, TextInput, View } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing, touch, type } from '@/theme/tokens';

import { AppText } from './AppText';

export function TextField({
  label,
  value,
  onChangeText,
  error,
  maxLength,
  unit,
  numeric = false,
  hint,
  autoFocus,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  maxLength?: number;
  /** Shown after the box, e.g. "kg". */
  unit?: string;
  /** A decimal keyboard. */
  numeric?: boolean;
  /** A muted line under the box (when there's no error). */
  hint?: string;
  autoFocus?: boolean;
}) {
  const { colors } = useSettings();
  return (
    <View style={styles.field}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      <View style={styles.row}>
        <UnitBox
          value={value}
          onChangeText={onChangeText}
          accessibilityLabel={unit ? `${label} (${unit})` : label}
          error={Boolean(error)}
          maxLength={maxLength}
          numeric={numeric}
          autoFocus={autoFocus}
        />
        {unit ? (
          <AppText variant="label" muted style={styles.unit}>
            {unit}
          </AppText>
        ) : null}
      </View>
      {error ? (
        <AppText variant="label" accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="label" muted style={styles.tabular}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

/** The box alone: for fields drawn by hand, like height in feet and inches (two boxes). */
export function UnitBox({
  value,
  onChangeText,
  accessibilityLabel,
  error,
  maxLength,
  numeric,
  autoFocus,
}: {
  value: string;
  onChangeText: (text: string) => void;
  accessibilityLabel: string;
  error: boolean;
  maxLength?: number;
  numeric?: boolean;
  autoFocus?: boolean;
}) {
  const { colors } = useSettings();
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      accessibilityLabel={accessibilityLabel}
      maxLength={maxLength}
      keyboardType={numeric ? 'decimal-pad' : 'default'}
      autoFocus={autoFocus}
      style={[
        styles.input,
        type.body,
        numeric && styles.tabular,
        {
          color: colors.text,
          backgroundColor: colors.surface,
          borderColor: error ? colors.danger : colors.surface,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  unit: { minWidth: 24 },
  tabular: { fontVariant: ['tabular-nums'] },
  // 'left' is mirrored to the right under forceRTL, so Arabic text starts on the right.
  input: {
    flex: 1,
    height: touch.min,
    borderRadius: radius.button,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    paddingVertical: 0,
    textAlign: 'left',
  },
});
