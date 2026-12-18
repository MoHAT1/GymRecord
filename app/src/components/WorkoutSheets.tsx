// The Workout screen's sheets: Edit set / Edit round, Make superset, and Finish.
// Design: features/workout-logging/02_design.md.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { use24Hour } from '@/lib/clock';
import { exerciseName, type Exercise } from '@/lib/exercises';
import type { WeightUnit } from '@/lib/units';
import {
  defaultEnd,
  inputComplete,
  minutesBetween,
  parseReps,
  parseWeight,
  shownWeight,
  stepReps,
  stepWeight,
  validateEnd,
  withDate,
  withTime,
  type SetInput,
  type SetRecord,
} from '@/lib/workout';
import { dateRowText, setText, timeText, whenText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { spacing } from '@/theme/tokens';

import { AppText } from './AppText';
import { Badge } from './Badge';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { DateTimeRow } from './DateTimeRow';
import { ExerciseImage } from './ExerciseImage';
import { NumberStepper } from './NumberStepper';
import { SelectionCircle } from './SelectionCircle';

// ---- Steppers for one exercise ----

/** Weight and reps steppers for one exercise: big rows, or one compact row (supersets). */
export function SetFields({
  value,
  onChange,
  logsWeight,
  unit,
  compact,
}: {
  value: SetInput;
  onChange: (next: SetInput, weightTouched: boolean) => void;
  logsWeight: boolean;
  unit: WeightUnit;
  compact: boolean;
}) {
  const { t } = useTranslation();
  const weightLabel = t('workout.weightLabel', { unit: t(`units.${unit}`) });
  const repsLabel = t('workout.repsLabel');
  const weight = logsWeight ? (
    <NumberStepper
      value={value.weight}
      onChangeText={(weight) => onChange({ ...value, weight }, true)}
      onStep={(d) => onChange({ ...value, weight: stepWeight(value.weight, unit, d) }, true)}
      label={weightLabel}
      decimal
      maxLength={7}
      compact={compact}
      unit={compact ? t(`units.${unit}`) : undefined}
    />
  ) : null;
  const reps = (
    <NumberStepper
      value={value.reps}
      onChangeText={(r) => onChange({ ...value, reps: r }, false)}
      onStep={(d) => onChange({ ...value, reps: stepReps(value.reps, d) }, false)}
      label={repsLabel}
      decimal={false}
      maxLength={3}
      compact={compact}
      unit={compact ? repsLabel : undefined}
    />
  );
  if (compact) {
    return (
      <View style={styles.compactRow}>
        {weight}
        {reps}
      </View>
    );
  }
  return (
    <View style={styles.bigRows}>
      {weight ? (
        <View style={styles.fieldRow}>
          <AppText style={styles.fieldLabel}>{weightLabel}</AppText>
          {weight}
        </View>
      ) : null}
      <View style={styles.fieldRow}>
        <AppText style={styles.fieldLabel}>{repsLabel}</AppText>
        {reps}
      </View>
    </View>
  );
}

// ---- Edit set / Edit round ----

export type EditTarget = {
  title: string;
  /** "Set 2" or "Round 1", for the delete question. */
  number: number;
  isRound: boolean;
  rows: { exercise?: Exercise; set: SetRecord }[];
};

export type SetUpdate = { setId: number; weight: SetRecord['weight']; reps: number };

export function EditSetSheet({
  target,
  unit,
  onSave,
  onDelete,
  onClose,
}: {
  target: EditTarget | null;
  unit: WeightUnit;
  onSave: (changes: SetUpdate[]) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet visible={target !== null} onClose={onClose}>
      {target ? (
        <EditSetContent
          key={target.rows.map((r) => r.set.id).join('-')}
          target={target}
          unit={unit}
          onSave={onSave}
          onDelete={onDelete}
          onClose={onClose}
        />
      ) : null}
    </BottomSheet>
  );
}

function EditSetContent({
  target,
  unit,
  onSave,
  onDelete,
  onClose,
}: {
  target: EditTarget;
  unit: WeightUnit;
  onSave: (changes: SetUpdate[]) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState<SetInput[]>(() =>
    target.rows.map(({ set }) => ({
      weight: set.weight ? shownWeight(set.weight, unit) : '',
      reps: String(set.reps),
    })),
  );
  const [touched, setTouched] = useState<boolean[]>(() => target.rows.map(() => false));
  const [confirming, setConfirming] = useState(false);
  const logsWeight = (i: number) => target.rows[i].set.weight !== null;
  const valid = values.every((v, i) => inputComplete(v, logsWeight(i)));

  if (confirming) {
    const summary = target.rows.map(({ set }) => setText(t, set, unit)).join(' · ');
    return (
      <>
        <AppText variant="sectionTitle">
          {target.isRound
            ? t('workout.deleteRoundTitle', { number: target.number })
            : t('workout.deleteSetTitle', { number: target.number })}
        </AppText>
        <AppText muted>{summary}</AppText>
        <View style={styles.buttons}>
          <Button kind="danger" label={t('workout.deleteConfirm')} onPress={onDelete} />
          <Button kind="secondary" label={t('common.cancel')} onPress={() => setConfirming(false)} />
        </View>
      </>
    );
  }

  const save = () => {
    if (!valid) return;
    onSave(
      target.rows.map(({ set }, i) => {
        const reps = parseReps(values[i].reps) ?? set.reps;
        // A weight that wasn't touched keeps its value and unit, so nothing gets rounded.
        if (!set.weight || !touched[i]) return { setId: set.id, weight: set.weight, reps };
        const value = parseWeight(values[i].weight);
        return { setId: set.id, weight: value === null ? set.weight : { value, unit }, reps };
      }),
    );
  };

  return (
    <>
      <AppText variant="sectionTitle">{target.title}</AppText>
      {target.rows.map(({ exercise, set }, i) => (
        <View key={set.id} style={styles.editRow}>
          {target.isRound && exercise ? <AppText numberOfLines={1}>{exerciseName(exercise, t)}</AppText> : null}
          <SetFields
            value={values[i]}
            logsWeight={logsWeight(i)}
            unit={unit}
            compact={target.isRound}
            onChange={(next, weightTouched) => {
              setValues((current) => current.map((v, j) => (j === i ? next : v)));
              if (weightTouched) setTouched((current) => current.map((v, j) => (j === i ? true : v)));
            }}
          />
        </View>
      ))}
      <View style={styles.buttons}>
        <Button label={t('common.save')} dimmed={!valid} onPress={save} />
        <Button
          kind="danger"
          label={target.isRound ? t('workout.deleteRound') : t('workout.deleteSet')}
          onPress={() => setConfirming(true)}
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={onClose} />
      </View>
    </>
  );
}

// ---- Make superset ----

export type GroupCandidate = {
  exerciseId: number;
  exercise?: Exercise;
  status: 'selectable' | 'hasSets' | 'inSuperset';
  /** Selectable and already has sets (a past workout): its sets pair into rounds. */
  withSets?: boolean;
};

type MakeSupersetProps = {
  candidates: GroupCandidate[];
  onMake: (exerciseIds: number[]) => void;
  onClose: () => void;
  /** The line under the title; the workout's own by default. */
  hint?: string;
  /** Shown once a picked exercise already has sets. */
  pairNote?: string;
};

export function MakeSupersetSheet({ visible, ...props }: MakeSupersetProps & { visible: boolean }) {
  return (
    <BottomSheet visible={visible} onClose={props.onClose}>
      {visible ? <MakeSupersetContent {...props} /> : null}
    </BottomSheet>
  );
}

function MakeSupersetContent({ candidates, onMake, onClose, hint, pairNote }: MakeSupersetProps) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const { height } = useWindowDimensions();
  const [picked, setPicked] = useState<number[]>([]);
  const [tried, setTried] = useState(false);
  const enough = picked.length >= 2;
  const pairing = pairNote && candidates.some((c) => c.withSets && picked.includes(c.exerciseId));

  return (
    <>
      <AppText variant="sectionTitle">{t('workout.makeSuperset')}</AppText>
      <AppText muted>{hint ?? t('workout.makeSupersetHint')}</AppText>
      {pairing ? <AppText variant="label" muted>{pairNote}</AppText> : null}
      <ScrollView style={{ maxHeight: height * 0.45 }}>
        {candidates.map((c) => {
          const number = picked.indexOf(c.exerciseId) + 1;
          const blocked = c.status !== 'selectable';
          return (
            <Pressable
              key={c.exerciseId}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: number > 0, disabled: blocked }}
              disabled={blocked}
              onPress={() => {
                setTried(false);
                setPicked((cur) =>
                  cur.includes(c.exerciseId) ? cur.filter((x) => x !== c.exerciseId) : [...cur, c.exerciseId],
                );
              }}
              style={[
                styles.pickRow,
                number > 0 && { backgroundColor: colors.surfaceRaised },
                blocked && styles.blocked,
              ]}>
              {c.exercise ? <ExerciseImage exercise={c.exercise} size={40} thumbnail /> : null}
              <AppText numberOfLines={2} style={styles.grow}>
                {c.exercise ? exerciseName(c.exercise, t) : ''}
              </AppText>
              {c.status === 'hasSets' ? <Badge label={t('workout.hasSets')} /> : null}
              {c.status === 'inSuperset' ? <Badge label={t('workout.inSuperset')} /> : null}
              {c.status === 'selectable' ? <SelectionCircle number={number} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
      {!enough ? (
        <AppText
          variant="label"
          accessibilityLiveRegion="polite"
          style={{ color: tried ? colors.danger : colors.textMuted }}>
          {t('picker.selectTwo')}
        </AppText>
      ) : null}
      <View style={styles.buttons}>
        <Button
          label={t('workout.makeSupersetButton', { count: picked.length })}
          dimmed={!enough}
          onPress={() => (enough ? onMake(picked) : setTried(true))}
        />
        <Button kind="secondary" label={t('common.cancel')} onPress={onClose} />
      </View>
    </>
  );
}

// ---- Finish ----

export function FinishSheet({
  visible,
  startedAt,
  loggedLater,
  setCount,
  failed,
  busy,
  onFinish,
  onClose,
}: {
  visible: boolean;
  startedAt: Date;
  loggedLater: boolean;
  setCount: number;
  failed: boolean;
  busy: boolean;
  onFinish: (endedAt: Date) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      {visible ? (
        <FinishContent
          startedAt={startedAt}
          loggedLater={loggedLater}
          setCount={setCount}
          failed={failed}
          busy={busy}
          onFinish={onFinish}
          onClose={onClose}
        />
      ) : null}
    </BottomSheet>
  );
}

function FinishContent({
  startedAt,
  loggedLater,
  setCount,
  failed,
  busy,
  onFinish,
  onClose,
}: {
  startedAt: Date;
  loggedLater: boolean;
  setCount: number;
  failed: boolean;
  busy: boolean;
  onFinish: (endedAt: Date) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const use24 = use24Hour();
  const [now] = useState(() => new Date());
  const [end, setEnd] = useState(() => defaultEnd(startedAt, now));
  const sets = t('workout.setCount', { count: setCount });
  const error = loggedLater ? validateEnd(startedAt, end, new Date()) : null;
  const summary = loggedLater
    ? `${t('workout.startedAt', { when: whenText(t, startedAt, now, use24) })} · ${sets}`
    : `${t('workout.minutes', { count: minutesBetween(startedAt, now) })} · ${sets}`;

  return (
    <>
      <AppText variant="sectionTitle">{t('workout.finishTitle')}</AppText>
      <AppText muted>{summary}</AppText>
      {loggedLater ? (
        <>
          <DateTimeRow
            label={t('workout.endDate')}
            valueText={dateRowText(t, end, now)}
            value={end}
            mode="date"
            maximumDate={now}
            use24Hour={use24}
            onChange={(day) => setEnd(withDate(end, day))}
          />
          <DateTimeRow
            label={t('workout.endTime')}
            valueText={timeText(t, end, use24)}
            value={end}
            mode="time"
            use24Hour={use24}
            error={
              error === 'beforeStart'
                ? t('workout.endBeforeStart')
                : error === 'future'
                  ? t('workout.futureTime')
                  : undefined
            }
            onChange={(time) => setEnd(withTime(end, time))}
          />
        </>
      ) : null}
      {failed ? (
        <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {t('workout.finishFailed')}
        </AppText>
      ) : null}
      <View style={styles.buttons}>
        <Button
          label={t('workout.finish')}
          dimmed={error !== null || busy}
          onPress={() => {
            if (busy) return;
            if (!loggedLater) onFinish(new Date());
            else if (validateEnd(startedAt, end, new Date()) === null) onFinish(end);
          }}
        />
        <Button kind="secondary" label={t('workout.keepGoing')} onPress={onClose} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  buttons: { gap: spacing.sm, marginTop: spacing.sm },
  bigRows: { gap: spacing.sm },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  fieldLabel: { flex: 1 },
  compactRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  editRow: { gap: spacing.xs },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    borderRadius: 12,
  },
  blocked: { opacity: 0.45 },
  grow: { flex: 1 },
});
