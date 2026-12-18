// A past workout's exercises and sets: the read-only cards on Workout detail, and the set and
// round rows the Edit workout screen reuses. Design: features/workout-history/02_design.md.
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { draftRounds, draftSetsOf, type DraftSet } from '@/lib/history';
import { exerciseName, type Exercise } from '@/lib/exercises';
import type { RoutineItem } from '@/lib/routines';
import type { WeightUnit } from '@/lib/units';
import { setText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing } from '@/theme/tokens';

import { AppText } from './AppText';
import { Badge } from './Badge';
import { ExerciseImage } from './ExerciseImage';

/** The exercise's picture; with a photo and `onPhoto`, tapping it opens the photo full size. */
export function Thumb({
  exercise,
  onPhoto,
  size = 56,
}: {
  exercise?: Exercise;
  onPhoto?: (ex: Exercise) => void;
  size?: number;
}) {
  const { t } = useTranslation();
  if (!exercise) return <View style={{ width: size, height: size }} />;
  const opens = Boolean(onPhoto && exercise.photoPath);
  return (
    <Pressable
      disabled={!opens}
      accessibilityRole={opens ? 'imagebutton' : 'image'}
      accessibilityLabel={opens ? t('photos.openFull') : undefined}
      onPress={() => onPhoto?.(exercise)}>
      <ExerciseImage exercise={exercise} size={size} thumbnail />
    </Pressable>
  );
}

/** "Set 1 … 60 kg × 8" rows. With `onPress` each row opens its set. */
export function SetRows({
  sets,
  unit,
  onPress,
}: {
  sets: DraftSet[];
  unit: WeightUnit;
  onPress?: (set: DraftSet) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  return (
    <>
      {sets.map((set) => (
        <Pressable
          key={set.ref}
          disabled={!onPress}
          accessibilityRole={onPress ? 'button' : undefined}
          onPress={() => onPress?.(set)}
          style={({ pressed }) => [styles.setRow, pressed && { backgroundColor: colors.surfaceRaised }]}>
          <AppText muted style={styles.grow}>
            {t('workout.setLabel', { number: set.position })}
          </AppText>
          <AppText style={styles.tabular}>{setText(t, set, unit)}</AppText>
        </Pressable>
      ))}
    </>
  );
}

/** A superset's rounds, one line per exercise, "–" where it has no set in that round (owner). */
export function RoundRows({
  exerciseIds,
  names,
  sets,
  unit,
  onPress,
}: {
  exerciseIds: number[];
  names: string[];
  sets: DraftSet[];
  unit: WeightUnit;
  onPress?: (position: number) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  return (
    <>
      {draftRounds(exerciseIds, sets).map((round) => (
        <Pressable
          key={round.position}
          disabled={!onPress}
          accessibilityRole={onPress ? 'button' : undefined}
          onPress={() => onPress?.(round.position)}
          style={({ pressed }) => [styles.roundRow, pressed && { backgroundColor: colors.surfaceRaised }]}>
          <AppText muted style={styles.roundLabel}>
            {t('workout.roundLabel', { number: round.position })}
          </AppText>
          <View style={styles.grow}>
            {round.sets.map((set, i) => (
              <View key={exerciseIds[i]} style={styles.roundLine}>
                <AppText muted numberOfLines={1} style={styles.grow}>
                  {names[i]}
                </AppText>
                <AppText style={styles.tabular}>{set ? setText(t, set, unit) : '–'}</AppText>
              </View>
            ))}
          </View>
        </Pressable>
      ))}
    </>
  );
}

/** One exercise or superset on Workout detail: its name and picture, and its sets or rounds. */
export function ReadOnlyBlock({
  item,
  exercises,
  sets,
  unit,
  onPhoto,
}: {
  item: RoutineItem;
  exercises: Map<number, Exercise>;
  sets: DraftSet[];
  unit: WeightUnit;
  onPhoto: (ex: Exercise) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const nameOf = (id: number) => {
    const ex = exercises.get(id);
    return ex ? exerciseName(ex, t) : '';
  };

  if (item.kind === 'single') {
    const mine = draftSetsOf(sets, item.exerciseId);
    return (
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.cardHead}>
          <Thumb exercise={exercises.get(item.exerciseId)} onPhoto={onPhoto} />
          <AppText style={[styles.grow, styles.name]} numberOfLines={2}>
            {nameOf(item.exerciseId)}
          </AppText>
        </View>
        {mine.length > 0 ? (
          <View style={[styles.setList, { borderTopColor: colors.border }]}>
            <SetRows sets={mine} unit={unit} />
          </View>
        ) : null}
      </View>
    );
  }

  const names = item.exerciseIds.map(nameOf);
  return (
    <View style={[styles.card, styles.superset, { backgroundColor: colors.surface, borderStartColor: colors.primary }]}>
      <View style={styles.supersetHead}>
        <Badge tone="primary" label={t('routines.superset')} />
      </View>
      {item.exerciseIds.map((id, i) => (
        <View key={id} style={styles.memberRow}>
          <Thumb exercise={exercises.get(id)} onPhoto={onPhoto} size={40} />
          <AppText numberOfLines={2} style={[styles.grow, styles.name]}>
            {names[i]}
          </AppText>
        </View>
      ))}
      <View style={[styles.setList, { borderTopColor: colors.border }]}>
        <RoundRows exerciseIds={item.exerciseIds} names={names} sets={sets} unit={unit} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  name: { fontWeight: '600' },
  card: { borderRadius: radius.card, overflow: 'hidden' },
  // The stripe is on the start edge: left in English, right in Arabic.
  superset: { borderStartWidth: 4 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  supersetHead: { flexDirection: 'row', paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  setList: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: spacing.xs },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
  },
  roundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  roundLabel: { minWidth: 72 },
  roundLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
