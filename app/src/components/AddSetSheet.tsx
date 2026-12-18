// Add set / Add round for a past workout: steppers filled in with the last set (or round), and
// the new set goes at the end. Design: features/workout-history/02_design.md, "Add set sheet".
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { exerciseName, type Exercise } from '@/lib/exercises';
import type { Weight, WeightUnit } from '@/lib/units';
import { inputComplete, parseReps, weightToSave, type SetInput } from '@/lib/workout';
import { useSettings } from '@/settings/SettingsProvider';
import { spacing } from '@/theme/tokens';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { SetFields } from './WorkoutSheets';

export type AddTarget = {
  title: string;
  isRound: boolean;
  rows: { exerciseId: number; exercise?: Exercise; logsWeight: boolean; prefill: SetInput }[];
};

export type AddedSet = { exerciseId: number; weight: Weight | null; reps: number };

export function AddSetSheet({
  target,
  unit,
  onAdd,
  onClose,
}: {
  target: AddTarget | null;
  unit: WeightUnit;
  onAdd: (sets: AddedSet[]) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet visible={target !== null} onClose={onClose}>
      {target ? <AddSetContent target={target} unit={unit} onAdd={onAdd} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function AddSetContent({
  target,
  unit,
  onAdd,
  onClose,
}: {
  target: AddTarget;
  unit: WeightUnit;
  onAdd: (sets: AddedSet[]) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const [values, setValues] = useState<SetInput[]>(() => target.rows.map((r) => r.prefill));
  const [tried, setTried] = useState(false);
  const complete = target.rows.every((r, i) => inputComplete(values[i], r.logsWeight));

  const add = () => {
    if (!complete) {
      setTried(true);
      return;
    }
    onAdd(
      target.rows.map((r, i) => ({
        exerciseId: r.exerciseId,
        weight: weightToSave(values[i], r.logsWeight, unit),
        reps: parseReps(values[i].reps) ?? 1,
      })),
    );
  };

  return (
    <>
      <AppText variant="sectionTitle">{target.title}</AppText>
      {target.rows.map((r, i) => (
        <View key={r.exerciseId} style={styles.row}>
          {target.isRound && r.exercise ? <AppText numberOfLines={1}>{exerciseName(r.exercise, t)}</AppText> : null}
          <SetFields
            value={values[i]}
            logsWeight={r.logsWeight}
            unit={unit}
            compact={target.isRound}
            onChange={(next) => {
              setTried(false);
              setValues((current) => current.map((v, j) => (j === i ? next : v)));
            }}
          />
        </View>
      ))}
      {tried && !complete ? (
        <AppText variant="label" accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {target.rows.some((r) => r.logsWeight) ? t('workout.enterWeightReps') : t('workout.enterReps')}
        </AppText>
      ) : null}
      <View style={styles.buttons}>
        <Button
          icon="plus"
          label={target.isRound ? t('workout.addRound') : t('workout.addSet')}
          dimmed={!complete}
          onPress={add}
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={onClose} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xs },
  buttons: { gap: spacing.sm, marginTop: spacing.sm },
});
