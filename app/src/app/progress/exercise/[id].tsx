// Exercise progress: one exercise over time. A switch (heaviest weight / volume, or most reps /
// total reps), the line chart with the picked point's panel, the time range, and all-time
// personal records. Design: features/progress-charts/02_design.md, "Exercise progress".
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { LineChart } from '@/components/LineChart';
import { SegmentedControl } from '@/components/SegmentedControl';
import { StackScreen } from '@/components/StackScreen';
import { StatTile } from '@/components/StatTile';
import { getExercise } from '@/db/exerciseRepo';
import { useFocusLoad } from '@/db/useExercises';
import { listProgressSets } from '@/db/workoutRepo';
import { exerciseName } from '@/lib/exercises';
import {
  DEFAULT_RANGE,
  METRICS,
  RANGES,
  groupedNumber,
  personalRecords,
  pointsInRange,
  timeDomain,
  timeTicks,
  valueScale,
  workoutPoints,
  type ExerciseKind,
  type Metric,
  type PersonalRecord,
  type Point,
  type Range,
} from '@/lib/progress';
import { shownWeight } from '@/lib/workout';
import { dayMonthText, dayMonthYearText, longDateText, setText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing } from '@/theme/tokens';

async function loadExercise(id: number) {
  // getExercise also finds hidden (deleted) custom exercises, so their progress still opens.
  const [exercise, sets] = await Promise.all([getExercise(id), listProgressSets(id)]);
  return { exercise, sets };
}

export default function ExerciseProgressScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exerciseId = Number(id);
  const { t } = useTranslation();
  const router = useRouter();
  const load = useCallback(() => loadExercise(exerciseId), [exerciseId]);
  // Loads again on coming back, so a workout edited or deleted from here shows at once.
  const { state, retry } = useFocusLoad(load);
  const back = () => router.back();
  const gone = state.status === 'ready' && (!state.data.exercise || state.data.sets.length === 0);

  // A workout deleted from here took this exercise's last sets: back to the Progress tab.
  useEffect(() => {
    if (gone) router.back();
  }, [gone, router]);

  if (state.status === 'loading' || gone) {
    return (
      <StackScreen onBack={back}>
        <DelayedSpinner />
      </StackScreen>
    );
  }
  if (state.status === 'error') {
    return (
      <StackScreen onBack={back}>
        <EmptyState title={t('progress.exerciseLoadFailed')} action={{ label: t('common.tryAgain'), onPress: retry }} />
      </StackScreen>
    );
  }
  const exercise = state.data.exercise!;
  const name = exerciseName(exercise, t);
  return (
    <StackScreen title={name} onBack={back}>
      <Progress
        name={name}
        kind={exercise.logsWeight ? 'weight' : 'reps'}
        sets={state.data.sets}
        onOpenWorkout={(workoutId) => router.push(`/progress/workout/${workoutId}`)}
      />
    </StackScreen>
  );
}

function Progress({
  name,
  kind,
  sets,
  onOpenWorkout,
}: {
  name: string;
  kind: ExerciseKind;
  sets: Awaited<ReturnType<typeof listProgressSets>>;
  onOpenWorkout: (workoutId: number) => void;
}) {
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const unit = settings.weightUnit;
  const [metric, setMetric] = useState<Metric>(METRICS[kind][0]);
  const [range, setRange] = useState<Range>(DEFAULT_RANGE);
  // The picked point's workout; null is the newest point. It resets when the screen comes back.
  const [pickedWorkout, setPickedWorkout] = useState<number | null>(null);
  useFocusEffect(useCallback(() => setPickedWorkout(null), []));

  const now = new Date();
  const all = workoutPoints(sets, metric, unit);
  const shown = pointsInRange(all, range, now);
  const found = shown.findIndex((p) => p.workoutId === pickedWorkout);
  const selected = found >= 0 ? found : shown.length - 1;
  const picked: Point | undefined = shown[selected];
  const domain = timeDomain(all.length ? Date.parse(all[0].startedAt) : null, range, now);
  const fromZero = metric === 'volume' || metric === 'totalReps';
  const scale = valueScale(
    shown.map((p) => p.value),
    fromZero,
  );
  const isWeight = metric === 'heaviest' || metric === 'volume';
  const unitLabel = isWeight ? t(`units.${unit}`) : t('progress.reps');
  const valueText = (v: number) =>
    isWeight ? t('progress.valueUnit', { value: groupedNumber(v), unit: unitLabel }) : t('workout.repsCount', { count: v });
  const pointValue = (p: Point) => {
    switch (metric) {
      case 'heaviest':
        return t('progress.withDetail', { value: valueText(p.value), detail: setText(t, p.set!, unit) });
      case 'mostReps':
        return t('progress.withDetail', {
          value: valueText(p.value),
          detail: t('workout.setLabel', { number: p.set!.position }),
        });
      default:
        return t('progress.withDetail', {
          value: valueText(p.value),
          detail: t('workout.setCount', { count: p.setCount }),
        });
    }
  };
  const ticks = timeTicks(domain.from, domain.to, range).map((d) => ({
    at: d.getTime(),
    label: range === '1M' ? dayMonthText(t, d) : t(`dates.monthsShort.${d.getMonth()}`),
  }));
  const metricLabel = t(`progress.metrics.${metric}`);

  const changeMetric = (m: Metric) => {
    setMetric(m);
    setPickedWorkout(null);
  };
  const changeRange = (r: Range) => {
    setRange(r);
    setPickedWorkout(null);
  };

  return (
    <ScrollView contentContainerStyle={styles.list}>
      <SegmentedControl
        options={METRICS[kind].map((m) => ({ value: m, label: t(`progress.metrics.${m}`) }))}
        selected={metric}
        onSelect={changeMetric}
        accessibilityLabel={t('progress.metricSwitch')}
      />
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {shown.length === 0 ? (
          <View style={styles.emptyRange}>
            <AppText muted style={styles.center}>
              {t(`progress.emptyRange.${range}`, { name })}
            </AppText>
            <Button kind="secondary" compact label={t('progress.showAll')} onPress={() => changeRange('All')} />
          </View>
        ) : (
          <>
            <View style={styles.chart}>
              <LineChart
                points={shown.map((p) => ({
                  at: Date.parse(p.startedAt),
                  value: p.value,
                  accessibilityLabel: t('progress.pointA11y', {
                    date: longDateText(t, new Date(p.startedAt)),
                    value: pointValue(p),
                  }),
                }))}
                domain={domain}
                scale={scale}
                formatValue={groupedNumber}
                unitLabel={unitLabel}
                timeTicks={ticks}
                selected={selected}
                onSelect={(i) => setPickedWorkout(shown[i].workoutId)}
                accessibilityLabel={t('progress.chartA11y', {
                  metric: metricLabel,
                  point: picked ? longDateText(t, new Date(picked.startedAt)) : '',
                })}
              />
            </View>
            {picked ? (
              <View style={[styles.panel, { borderTopColor: colors.border }]}>
                <AppText style={styles.bold} accessibilityLiveRegion="polite">
                  {longDateText(t, new Date(picked.startedAt))}
                </AppText>
                <AppText style={styles.tabular}>{pointValue(picked)}</AppText>
                <OpenRow label={t('progress.openWorkout')} onPress={() => onOpenWorkout(picked.workoutId)} />
              </View>
            ) : null}
          </>
        )}
      </View>
      <SegmentedControl
        options={RANGES.map((r) => ({ value: r, label: t(`progress.ranges.${r}`) }))}
        selected={range}
        onSelect={changeRange}
        accessibilityLabel={t('progress.rangeSwitch')}
      />
      <Records kind={kind} sets={sets} onOpenWorkout={onOpenWorkout} />
    </ScrollView>
  );
}

/** "Open workout ›" in primary. */
function OpenRow({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.openRow, pressed && { backgroundColor: colors.surfaceRaised }]}>
      <AppText style={[styles.grow, styles.bold, { color: colors.primary }]}>{label}</AppText>
      <MaterialCommunityIcons name="chevron-right" size={22} color={colors.primary} style={styles.chevron} />
    </Pressable>
  );
}

/** All-time personal records as Stat tiles, two across; each opens the workout that set it. */
function Records({
  kind,
  sets,
  onOpenWorkout,
}: {
  kind: ExerciseKind;
  sets: Awaited<ReturnType<typeof listProgressSets>>;
  onOpenWorkout: (workoutId: number) => void;
}) {
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const unit = settings.weightUnit;
  const records = personalRecords(sets, kind, unit);
  const unitLabel = t(`units.${unit}`);
  const dateOf = (r: PersonalRecord) => dayMonthYearText(t, new Date(r.startedAt));

  type Tile = {
    key: string;
    label: string;
    record: PersonalRecord | null;
    value: (v: number) => string;
    unit?: string;
    footer?: (r: PersonalRecord) => string;
  };
  const weightTile = (key: string, record: PersonalRecord | null): Tile => ({
    key,
    label: t(`progress.records.${key}`),
    record,
    value: groupedNumber,
    unit: unitLabel,
  });
  const repsTile = (key: string, record: PersonalRecord | null, footer?: Tile['footer']): Tile => ({
    key,
    label: t(`progress.records.${key}`),
    record,
    value: (v) => String(v),
    unit: t('progress.reps'),
    footer,
  });
  const tiles: Tile[] =
    records.kind === 'weight'
      ? [
          weightTile('heaviest', records.heaviest),
          weightTile('oneRepMax', records.oneRepMax),
          repsTile('mostReps', records.mostReps, (r) =>
            // "60 kg · 3 Nov 2026": the weight the most reps were done with.
            r.set?.weight
              ? t('progress.withDetail', {
                  value: t('progress.valueUnit', { value: shownWeight(r.set.weight, unit), unit: unitLabel }),
                  detail: dateOf(r),
                })
              : dateOf(r),
          ),
          weightTile('mostVolume', records.mostVolume),
        ]
      : [repsTile('mostReps', records.mostReps), repsTile('mostTotalReps', records.mostTotalReps)];
  const present = tiles.filter((tile) => tile.record !== null);
  const rows: Tile[][] = [];
  for (let i = 0; i < present.length; i += 2) rows.push(present.slice(i, i + 2));

  if (present.length === 0) return null;
  return (
    <View style={styles.records}>
      <AppText variant="label" muted accessibilityRole="header">
        {t('progress.recordsHeading')}
      </AppText>
      {rows.map((row) => (
        <View key={row.map((tile) => tile.key).join()} style={styles.tiles}>
          {row.map((tile) => {
            const r = tile.record!;
            const value = tile.value(r.value);
            const footer = tile.footer ? tile.footer(r) : dateOf(r);
            return (
              <StatTile
                key={tile.key}
                label={tile.label}
                value={value}
                unit={tile.unit}
                valueColor={colors.success}
                footer={footer}
                onPress={() => onOpenWorkout(r.workoutId)}
                accessibilityLabel={t('progress.recordA11y', {
                  label: tile.label,
                  value: tile.unit ? `${value} ${tile.unit}` : value,
                  date: footer,
                })}
              />
            );
          })}
          {row.length === 1 ? <View style={styles.grow} /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  card: { borderRadius: radius.card, overflow: 'hidden' },
  chart: { paddingHorizontal: spacing.sm, paddingTop: spacing.md },
  emptyRange: { padding: spacing.xl, gap: spacing.md, alignItems: 'center' },
  center: { textAlign: 'center' },
  panel: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.xs,
  },
  bold: { fontWeight: '700' },
  tabular: { fontVariant: ['tabular-nums'] },
  openRow: { flexDirection: 'row', alignItems: 'center', minHeight: 48, marginHorizontal: -spacing.lg, paddingHorizontal: spacing.lg },
  grow: { flex: 1 },
  records: { gap: spacing.md, marginTop: spacing.sm },
  tiles: { flexDirection: 'row', gap: spacing.md },
  // The chevron points forward: to the left in Arabic.
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
});
