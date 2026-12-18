// One body metric's input, with its unit after the box: weight and lean muscle mass in the weight
// unit, body fat in %, height in cm, or in feet and inches as two boxes.
// Design: features/body-metrics/02_design.md, "Log measurement" and "Edit entry sheet".
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { unitFor, type FieldText, type MetricType, type Units } from '@/lib/body';
import { cleanNumberText } from '@/lib/workout';
import { useSettings } from '@/settings/SettingsProvider';
import { spacing } from '@/theme/tokens';

import { AppText } from './AppText';
import { TextField, UnitBox } from './TextField';

export function MeasureField({
  type,
  field,
  units,
  onChange,
  error,
  hint,
  autoFocus,
}: {
  type: MetricType;
  field: FieldText;
  units: Units;
  onChange: (field: FieldText) => void;
  error?: string;
  hint?: string;
  autoFocus?: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const label = t(`body.names.${type}`);

  if (type === 'height' && units.heightUnit === 'ft_in') {
    return (
      <View style={styles.field}>
        <AppText variant="label" muted>
          {label}
        </AppText>
        <View style={styles.row}>
          <UnitBox
            value={field.feet}
            onChangeText={(text) => onChange({ ...field, feet: cleanNumberText(text) })}
            accessibilityLabel={`${label} (${t('units.ft')})`}
            error={Boolean(error)}
            maxLength={1}
            numeric
            autoFocus={autoFocus}
          />
          <AppText variant="label" muted style={styles.unit}>
            {t('units.ft')}
          </AppText>
          <UnitBox
            value={field.inches}
            onChangeText={(text) => onChange({ ...field, inches: cleanNumberText(text) })}
            accessibilityLabel={`${label} (${t('units.in')})`}
            error={Boolean(error)}
            maxLength={5}
            numeric
          />
          <AppText variant="label" muted style={styles.unit}>
            {t('units.in')}
          </AppText>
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

  const unit = unitFor(type, units);
  return (
    <TextField
      label={label}
      value={field.text}
      onChangeText={(text) => onChange({ ...field, text: cleanNumberText(text) })}
      unit={unit === '%' ? t('body.percent') : t(`units.${unit}`)}
      numeric
      maxLength={7}
      error={error}
      hint={hint}
      autoFocus={autoFocus}
    />
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  unit: { minWidth: 24 },
  tabular: { fontVariant: ['tabular-nums'] },
});
