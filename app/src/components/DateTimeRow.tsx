// A List row for a date or a time (Earlier date and Finish sheets): label, value and chevron.
// Tapping it opens the phone's own date or time picker. On iOS the picker sits in the row.
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { I18nManager, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import { spacing, touch } from '@/theme/tokens';

import { AppText } from './AppText';

export function DateTimeRow({
  label,
  valueText,
  value,
  mode,
  onChange,
  maximumDate,
  use24Hour,
  error,
}: {
  label: string;
  valueText: string;
  value: Date;
  mode: 'date' | 'time';
  onChange: (date: Date) => void;
  maximumDate?: Date;
  use24Hour: boolean;
  error?: string;
}) {
  const { colors, settings } = useSettings();

  const open = () =>
    DateTimePickerAndroid.open({
      value,
      mode,
      is24Hour: use24Hour,
      maximumDate: mode === 'date' ? maximumDate : undefined,
      onValueChange: (_event, date) => onChange(date),
    });

  const text = (
    <View style={styles.text}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      <AppText style={error ? { color: colors.danger } : undefined}>{valueText}</AppText>
    </View>
  );

  return (
    <View style={styles.wrap}>
      {Platform.OS === 'ios' ? (
        <View style={styles.row}>
          {text}
          <DateTimePicker
            value={value}
            mode={mode}
            display="compact"
            maximumDate={mode === 'date' ? maximumDate : undefined}
            themeVariant={settings.theme}
            onValueChange={(_event, date) => onChange(date)}
          />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${valueText}`}
          onPress={open}
          style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceRaised }]}>
          {text}
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} style={styles.chevron} />
        </Pressable>
      )}
      {error ? (
        <AppText variant="label" accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.main,
    borderRadius: 12,
  },
  text: { flex: 1, gap: 2 },
  // The chevron points forward: to the left in Arabic.
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
});
