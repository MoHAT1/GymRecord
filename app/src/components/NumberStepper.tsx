// Number stepper (design system): a number with − / + either side; tap the number to type it.
// Big (36, for one exercise) or compact (24, for supersets), with "–" while it's empty.
// Design: features/workout-logging/02_design.md, "Logging panel" and "Notes for build".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { cleanNumberText } from '@/lib/workout';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, touch, type } from '@/theme/tokens';

import { AppText } from './AppText';

export function NumberStepper({
  value,
  onChangeText,
  onStep,
  label,
  decimal,
  maxLength,
  compact = false,
  unit,
}: {
  value: string;
  onChangeText: (text: string) => void;
  onStep: (direction: 1 | -1) => void;
  /** What the number is ("Weight (kg)", "Reps"), for screen readers. */
  label: string;
  /** Weights take a decimal point; reps are whole numbers. */
  decimal: boolean;
  maxLength: number;
  compact?: boolean;
  /** Shown after the number in the compact stepper ("kg", "reps"). */
  unit?: string;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const iconSize = compact ? 22 : 26;
  const button = (direction: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(direction === 1 ? 'workout.increase' : 'workout.decrease', { what: label })}
      onPress={() => onStep(direction)}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? colors.border : colors.surfaceRaised },
      ]}>
      <MaterialCommunityIcons name={direction === 1 ? 'plus' : 'minus'} size={iconSize} color={colors.text} />
    </Pressable>
  );
  return (
    <View style={styles.row}>
      {button(-1)}
      <View style={styles.numberArea}>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={(text) => onChangeText(cleanNumberText(text))}
          placeholder="–"
          placeholderTextColor={colors.textMuted}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          maxLength={maxLength}
          selectTextOnFocus
          style={[
            compact ? styles.compactNumber : type.bigNumber,
            styles.number,
            compact ? styles.compactWidth : styles.bigWidth,
            { color: colors.text },
          ]}
        />
        {unit ? (
          <AppText variant="label" muted numberOfLines={1}>
            {unit}
          </AppText>
        ) : null}
      </View>
      {button(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  button: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberArea: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 2 },
  // Numbers read left to right in both languages, so the input never flips.
  number: { textAlign: 'center', writingDirection: 'ltr', padding: 0 },
  bigWidth: { minWidth: 88 },
  compactWidth: { minWidth: 52 },
  compactNumber: { fontSize: 24, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
