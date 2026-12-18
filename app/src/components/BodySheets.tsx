// The Edit entry sheet (value, date and time; Delete entry) and the Weight goal sheet.
// Design: features/body-metrics/02_design.md, "Edit entry sheet" and "Goal sheet".
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { editedValue, fieldFromEntry, isFuture, readGoal, sameField, type BodyEntry, type Units } from '@/lib/body';
import { use24Hour } from '@/lib/clock';
import { cleanNumberText, shownWeight, withDate, withTime } from '@/lib/workout';
import { dateRowText, timeText } from '@/lib/workoutText';
import type { Weight } from '@/lib/units';
import { useSettings } from '@/settings/SettingsProvider';
import { spacing } from '@/theme/tokens';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { DateTimeRow } from './DateTimeRow';
import { MeasureField } from './MeasureField';
import { TextField } from './TextField';

export type EntryChange = { value: number; unit: BodyEntry['unit']; measuredAt: Date };

/**
 * Edit one entry. An untouched value keeps its saved value and unit (storage rule); a changed one
 * is saved as typed in the unit chosen now. Mount it with `key={entry.id}` so it opens fresh.
 */
export function EditEntrySheet({
  entry,
  units,
  onSave,
  onDelete,
  onClose,
  failed,
}: {
  entry: BodyEntry | null;
  units: Units;
  onSave: (change: EntryChange | null) => void;
  onDelete: () => void;
  onClose: () => void;
  /** Saving failed: say so and keep the sheet open. */
  failed: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const use24 = use24Hour();
  const [field, setField] = useState(() => (entry ? fieldFromEntry(entry, units) : null));
  const [when, setWhen] = useState(() => (entry ? new Date(entry.measuredAt) : new Date()));
  const [showErrors, setShowErrors] = useState(false);
  if (!entry || !field) return null;

  const now = new Date();
  const result = editedValue(entry, field, units);
  const future = isFuture(when, now);
  const unchanged = sameField(field, fieldFromEntry(entry, units)) && when.getTime() === new Date(entry.measuredAt).getTime();

  const save = () => {
    setShowErrors(true);
    if ('error' in result || future) return;
    onSave(unchanged ? null : { value: result.value, unit: result.unit, measuredAt: when });
  };

  return (
    <BottomSheet visible onClose={onClose}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <AppText variant="sectionTitle">{t(`body.editTitle.${entry.type}`)}</AppText>
        <MeasureField
          type={entry.type}
          field={field}
          units={units}
          onChange={setField}
          error={showErrors && 'error' in result ? t(`body.ranges.${result.error}`) : undefined}
        />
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
        {failed ? (
          <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
            {t('body.saveFailed')}
          </AppText>
        ) : null}
        <View style={styles.buttons}>
          <Button label={t('common.save')} onPress={save} />
          <Button kind="danger" icon="trash-can-outline" label={t('body.deleteEntry')} onPress={onDelete} />
          <Button kind="secondary" label={t('common.cancel')} onPress={onClose} />
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

/** Set, change or remove the goal weight. Mount it with a key so it opens fresh each time. */
export function GoalSheet({
  goal,
  latestText,
  onSave,
  onRemove,
  onClose,
  failed,
}: {
  goal: Weight | null;
  /** "82.4 kg": the latest weight, as a hint. */
  latestText: string | null;
  onSave: (goal: Weight) => void;
  onRemove: () => void;
  onClose: () => void;
  failed: boolean;
}) {
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const unit = settings.weightUnit;
  const [text, setText] = useState(() => (goal ? shownWeight(goal, unit) : ''));
  const [showErrors, setShowErrors] = useState(false);
  const value = readGoal(text);
  const initial = goal ? shownWeight(goal, unit) : '';

  const save = () => {
    setShowErrors(true);
    if (value === null) return;
    // Untouched, the goal keeps its saved value and unit (storage rule).
    onSave(goal && text.trim() === initial ? goal : { value, unit });
  };

  return (
    <BottomSheet visible onClose={onClose}>
      <AppText variant="sectionTitle">{t('body.goalTitle')}</AppText>
      <TextField
        label={t('body.goalLabel')}
        value={text}
        onChangeText={(s) => setText(cleanNumberText(s))}
        unit={t(`units.${unit}`)}
        numeric
        maxLength={7}
        autoFocus
        error={showErrors && value === null ? t('body.ranges.weight') : undefined}
        hint={latestText ? t('body.latestWeight', { value: latestText }) : undefined}
      />
      {failed ? (
        <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {t('body.saveFailed')}
        </AppText>
      ) : null}
      <View style={styles.buttons}>
        <Button label={t('common.save')} onPress={save} />
        {goal ? <Button kind="danger" label={t('body.removeGoal')} onPress={onRemove} /> : null}
        <Button kind="secondary" label={t('common.cancel')} onPress={onClose} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md },
  buttons: { gap: spacing.sm, marginTop: spacing.sm },
});
