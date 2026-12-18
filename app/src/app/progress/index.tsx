// Progress tab: a weekly summary (this week's workouts and volume, and 8 weeks of volume bars),
// then every exercise you've logged, the most recently trained first, with search.
// Design: features/progress-charts/02_design.md, "Progress tab".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BarChart } from '@/components/BarChart';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { Thumb } from '@/components/HistoryCards';
import { Screen } from '@/components/Screen';
import { SearchField } from '@/components/SearchField';
import { StatTile } from '@/components/StatTile';
import { listAllExercises } from '@/db/exerciseRepo';
import { useFocusLoad } from '@/db/useExercises';
import { listFinishedWorkouts, listProgressSets } from '@/db/workoutRepo';
import { exerciseName, matchesQuery, type Exercise } from '@/lib/exercises';
import {
  change,
  exerciseSummaries,
  groupedNumber,
  weekSummaries,
  type ExerciseSummary,
  type WeekSummary,
} from '@/lib/progress';
import { dayMonthText, setText, weekRangeText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing } from '@/theme/tokens';

async function loadProgress() {
  const [workouts, sets, exercises] = await Promise.all([
    listFinishedWorkouts(),
    listProgressSets(),
    // Hidden (deleted) custom exercises that were logged stay in the list (owner).
    listAllExercises(),
  ]);
  return { workouts, sets, exercises: new Map(exercises.map((ex) => [ex.id, ex])) };
}

const ARROWS = { up: '▲', down: '▼' } as const;

export default function ProgressScreen() {
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const unit = settings.weightUnit;
  const router = useRouter();
  // Loads again whenever the tab comes into view: finished, edited or deleted workouts and a unit
  // change show straight away.
  const { state, retry } = useFocusLoad(loadProgress);
  const [query, setQuery] = useState('');
  // The picked week's index in the 8 bars; null is this week. The tab opens on this week.
  const [pickedWeek, setPickedWeek] = useState<number | null>(null);
  useFocusEffect(useCallback(() => setPickedWeek(null), []));

  if (state.status === 'loading') {
    return (
      <Screen title={t('tabs.progress')}>
        <DelayedSpinner />
      </Screen>
    );
  }
  if (state.status === 'error') {
    return (
      <Screen title={t('tabs.progress')}>
        <EmptyState title={t('progress.loadFailed')} action={{ label: t('common.tryAgain'), onPress: retry }} />
      </Screen>
    );
  }
  const { workouts, sets, exercises } = state.data;
  if (workouts.length === 0) {
    return (
      <Screen title={t('tabs.progress')}>
        <EmptyState
          icon={<MaterialCommunityIcons name="chart-line" size={48} color={colors.textMuted} />}
          title={t('progress.emptyTitle')}
          message={t('progress.emptyMessage')}
          action={{ label: t('history.goToWorkout'), onPress: () => router.navigate('/') }}
        />
      </Screen>
    );
  }

  const now = new Date();
  // Nine weeks, so the first bar has a week before it to compare with.
  const nine = weekSummaries(workouts, sets, unit, now, 9);
  const weeks = nine.slice(1);
  const index = pickedWeek ?? weeks.length - 1;
  const nameOf = (id: number) => {
    const ex = exercises.get(id);
    return ex ? exerciseName(ex, t) : '';
  };
  const kindOf = (id: number) => (exercises.get(id)?.logsWeight === false ? 'reps' : 'weight');
  const summaries = exerciseSummaries(sets, kindOf, unit, nameOf);
  const shown = summaries.filter((s) => matchesQuery(nameOf(s.exerciseId), query));

  const volumeText = (v: number) => t('progress.valueUnit', { value: groupedNumber(v), unit: t(`units.${unit}`) });
  const workoutCount = (n: number) => t('progress.workoutCount', { count: n });

  return (
    <Screen title={t('tabs.progress')}>
      <ScrollView style={styles.fill} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        <WeekCard
          weeks={weeks}
          index={index}
          previous={index === 0 ? nine[0] : weeks[index - 1]}
          isThisWeek={index === weeks.length - 1}
          volumeText={volumeText}
          onPick={(i) => setPickedWeek(i === index && pickedWeek !== null ? null : i)}
          barLabel={(w) =>
            t('progress.weekBar', {
              date: dayMonthText(t, w.start),
              workouts: workoutCount(w.workouts),
              volume: volumeText(w.volume),
            })
          }
        />
        <SearchField value={query} onChangeText={setQuery} placeholder={t('progress.searchPlaceholder')} />
        {shown.length === 0 ? (
          <AppText muted style={styles.noMatch}>
            {t('progress.noMatch', { query: query.trim() })}
          </AppText>
        ) : (
          <>
            <AppText variant="label" muted style={styles.heading}>
              {t('progress.exercisesHeading', { count: shown.length })}
            </AppText>
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              {shown.map((s, i) => (
                <ExerciseRow
                  key={s.exerciseId}
                  summary={s}
                  exercise={exercises.get(s.exerciseId)}
                  name={nameOf(s.exerciseId)}
                  divider={i > 0}
                  onPress={() => router.push(`/progress/exercise/${s.exerciseId}`)}
                  bestText={(best) => t('progress.best', { set: setText(t, best, unit) })}
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

/** The weekly summary card: heading, two tiles, and the 8 weekly volume bars. */
function WeekCard({
  weeks,
  index,
  previous,
  isThisWeek,
  volumeText,
  onPick,
  barLabel,
}: {
  weeks: WeekSummary[];
  index: number;
  previous: WeekSummary;
  isThisWeek: boolean;
  volumeText: (v: number) => string;
  onPick: (index: number) => void;
  barLabel: (w: WeekSummary) => string;
}) {
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const unit = settings.weightUnit;
  const week = weeks[index];
  const range = weekRangeText(t, week.start, week.end);
  const workoutsChange = change(week.workouts, previous.workouts);
  const volumeChange = change(week.volume, previous.volume);
  const same = t(isThisWeek ? 'progress.sameAsLast' : 'progress.sameAsBefore');
  const workoutsChangeText =
    workoutsChange.direction === 'same'
      ? same
      : t(isThisWeek ? 'progress.changeWorkouts' : 'progress.changeWorkoutsBefore', {
          arrow: ARROWS[workoutsChange.direction],
          amount: workoutsChange.amount,
        });
  const volumeChangeText =
    volumeChange.direction === 'same'
      ? same
      : t('progress.changeVolume', {
          arrow: ARROWS[volumeChange.direction],
          amount: groupedNumber(volumeChange.amount),
          unit: t(`units.${unit}`),
        });

  return (
    <View style={[styles.card, styles.weekCard, { backgroundColor: colors.surface }]}>
      <AppText variant="label" muted accessibilityRole="header" accessibilityLiveRegion="polite">
        {t(isThisWeek ? 'progress.thisWeek' : 'progress.weekOf', { range })}
      </AppText>
      <View style={styles.tiles}>
        <StatTile
          raised
          label={t('progress.workouts')}
          value={String(week.workouts)}
          change={{ text: workoutsChangeText, direction: workoutsChange.direction }}
          accessibilityLabel={`${t('progress.workouts')}: ${week.workouts}. ${workoutsChangeText}`}
        />
        <StatTile
          raised
          label={t('progress.volume')}
          value={groupedNumber(week.volume)}
          unit={t(`units.${unit}`)}
          change={{ text: volumeChangeText, direction: volumeChange.direction }}
          accessibilityLabel={`${t('progress.volume')}: ${volumeText(week.volume)}. ${volumeChangeText}`}
        />
      </View>
      <BarChart
        bars={weeks.map((w) => ({ value: w.volume, label: dayMonthText(t, w.start), accessibilityLabel: barLabel(w) }))}
        selected={index}
        onSelect={onPick}
        accessibilityLabel={t('progress.weeklyChart')}
      />
    </View>
  );
}

/** Thumbnail, name, "Best: 100 kg × 5", chevron. */
function ExerciseRow({
  summary,
  exercise,
  name,
  divider,
  onPress,
  bestText,
}: {
  summary: ExerciseSummary;
  exercise: Exercise | undefined;
  name: string;
  divider: boolean;
  onPress: () => void;
  bestText: (best: NonNullable<ExerciseSummary['best']>) => string;
}) {
  const { colors } = useSettings();
  const best = summary.best ? bestText(summary.best) : '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={best ? `${name}, ${best}` : name}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
        pressed && { backgroundColor: colors.surfaceRaised },
      ]}>
      <Thumb exercise={exercise} />
      <View style={styles.rowText}>
        <AppText numberOfLines={2}>{name}</AppText>
        {best ? (
          <AppText variant="label" muted style={styles.tabular}>
            {best}
          </AppText>
        ) : null}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} style={styles.chevron} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { gap: spacing.md, paddingBottom: spacing.lg },
  card: { borderRadius: radius.card, overflow: 'hidden' },
  weekCard: { padding: spacing.lg, gap: spacing.md },
  tiles: { flexDirection: 'row', gap: spacing.md },
  heading: { marginTop: spacing.sm },
  noMatch: { textAlign: 'center', paddingVertical: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, minHeight: 72 },
  rowText: { flex: 1, gap: spacing.xs },
  tabular: { fontVariant: ['tabular-nums'] },
  // The chevron points forward: to the left in Arabic.
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
});
