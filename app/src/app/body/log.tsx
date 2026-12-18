// Log measurement: any of weight, body fat, lean muscle mass and height at once, now or for an
// earlier date and time. Each filled field is saved as its own entry (owner).
// Design: features/body-metrics/02_design.md, "Log measurement".
import { useLocalSearchParams, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DateTimeRow } from '@/components/DateTimeRow';
import { MeasureField } from '@/components/MeasureField';
import { StackScreen } from '@/components/StackScreen';
import { addBodyEntries, listBodyEntries } from '@/db/bodyRepo';
import { useFocusLoad } from '@/db/useExercises';
import {
  EMPTY_FIELD,
  METRIC_TYPES,
  isFuture,
  isMetricType,
  latestOf,
  readLogForm,
  type FieldText,
  type MetricType,
  type Units,
} from '@/lib/body';
import { entryValueText } from '@/lib/bodyText';
import { use24Hour } from '@/lib/clock';
import { withDate, withTime } from '@/lib/workout';
import { dateRowText, timeText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { spacing } from '@/theme/tokens';

const EMPTY_FIELDS: Record<MetricType, FieldText> = {
  weight: EMPTY_FIELD,
  body_fat: EMPTY_FIELD,
  lean_muscle_mass: EMPTY_FIELD,
  height: EMPTY_FIELD,
};

export default function LogMeasurementScreen() {
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const focused = isMetricType(focus) ? focus : null;
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const units: Units = { weightUnit: settings.weightUnit, heightUnit: settings.heightUnit };
  const use24 = use24Hour();
  const router = useRouter();
  const navigation = useNavigation();
  // The latest entries, for the "Last:" hints.
  const { state } = useFocusLoad(listBodyEntries);
  const entries = state.status === 'ready' ? state.data : [];

  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [when, setWhen] = useState(() => {
    const d = new Date();
    d.setSeconds(0, 0);
    return d;
  });
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [done, setDone] = useState(false);
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);

  const now = new Date();
  const form = readLogForm(fields, units);
  const future = isFuture(when, now);
  const dirty = METRIC_TYPES.some((type) => {
    const f = fields[type];
    return f.text.trim() !== '' || f.feet.trim() !== '' || f.inches.trim() !== '';
  });

  // Closing with something typed asks first (✕, Back gesture, Android back button).
  usePreventRemove(dirty && !done && !leaving, ({ data }) => {
    setPendingLeave(() => () => navigation.dispatch(data.action));
  });
  useEffect(() => {
    leaving?.();
  }, [leaving]);
  useEffect(() => {
    if (done) router.back();
  }, [done, router]);

  const setField = (type: MetricType, field: FieldText) => setFields((current) => ({ ...current, [type]: field }));

  const save = async () => {
    setShowErrors(true);
    if (form.empty || future || Object.keys(form.errors).length > 0 || saving) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await addBodyEntries(form.entries, when);
      setDone(true);
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const lastHint = (type: MetricType) => {
    const latest = latestOf(entries, type);
    return latest ? t('body.last', { value: entryValueText(t, latest, units) }) : undefined;
  };

  return (
    <StackScreen
      title={t('body.logTitle')}
      backIcon="close"
      onBack={() => router.back()}
      footer={
        <>
          {showErrors && form.empty ? (
            <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              {t('body.needOne')}
            </AppText>
          ) : null}
          {saveFailed ? (
            <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              {t('body.saveFailed')}
            </AppText>
          ) : null}
          <Button label={t('common.save')} onPress={save} />
        </>
      }>
      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        <AppText variant="label" muted accessibilityRole="header">
          {t('body.whenHeading')}
        </AppText>
        <View>
          <DateTimeRow
            label={t('body.date')}
            valueText={dateRowText(t, when, now)}
            value={when}
            mode="date"
            maximumDate={now}
            use24Hour={use24}
            onChange={(day) => setWhen((current) => withDate(current, day))}
          />
          <DateTimeRow
            label={t('body.time')}
            valueText={timeText(t, when, use24)}
            value={when}
            mode="time"
            use24Hour={use24}
            error={future ? t('workout.futureTime') : undefined}
            onChange={(time) => setWhen((current) => withTime(current, time))}
          />
        </View>
        <AppText variant="label" muted accessibilityRole="header" style={styles.heading}>
          {t('body.measurementsHeading')}
        </AppText>
        {METRIC_TYPES.map((type) => (
          <MeasureField
            key={type}
            type={type}
            field={fields[type]}
            units={units}
            onChange={(f) => setField(type, f)}
            error={showErrors && form.errors[type] ? t(`body.ranges.${form.errors[type]}`) : undefined}
            hint={lastHint(type)}
            autoFocus={focused === type}
          />
        ))}
      </ScrollView>
      <ConfirmSheet
        visible={pendingLeave !== null}
        title={t('exerciseForm.discardTitle')}
        confirmLabel={t('exerciseForm.discard')}
        cancelLabel={t('exerciseForm.keepEditing')}
        onConfirm={() => {
          setLeaving(() => pendingLeave);
          setPendingLeave(null);
        }}
        onCancel={() => setPendingLeave(null)}
      />
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  heading: { marginTop: spacing.md },
});
