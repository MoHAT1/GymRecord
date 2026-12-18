// Workout tab: the workout in progress (if any), your routines with Start, and Create routine.
// Design: features/routines/02_design.md, "Workout tab"; features/workout-logging/02_design.md,
// "Workout tab (changed)", "Start sheet", "Earlier date sheet" and "Workout in progress sheet".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { DateTimeRow } from '@/components/DateTimeRow';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { listExercises } from '@/db/exerciseRepo';
import { listRoutines, type RoutineSummary } from '@/db/routineRepo';
import { useFocusLoad } from '@/db/useExercises';
import { getActiveWorkout, startWorkout, WorkoutInProgressError, type ActiveWorkout } from '@/db/workoutRepo';
import { exerciseName, type Exercise } from '@/lib/exercises';
import { use24Hour, useNow } from '@/lib/clock';
import { defaultEarlierStart, timerText, validateStart, withDate, withTime } from '@/lib/workout';
import { dateRowText, timeText, whenText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing } from '@/theme/tokens';

async function loadWorkoutTab() {
  const [routines, exercises, active] = await Promise.all([
    listRoutines(),
    listExercises(),
    getActiveWorkout(),
  ]);
  return { routines, exercises: new Map(exercises.map((ex) => [ex.id, ex])), active };
}

type SheetState =
  | { kind: 'closed' }
  | { kind: 'start'; routine: RoutineSummary }
  | { kind: 'earlier'; routine: RoutineSummary; start: Date }
  | { kind: 'busy'; active: ActiveWorkout };

export default function WorkoutScreen() {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const router = useRouter();
  const { state, retry, reload } = useFocusLoad(loadWorkoutTab);
  const [sheet, setSheet] = useState<SheetState>({ kind: 'closed' });
  const [starting, setStarting] = useState(false);
  const [startFailed, setStartFailed] = useState(false);

  const create = () => router.push('/routines/new');
  const active = state.status === 'ready' ? state.data.active : null;
  const openWorkout = (id: number) => router.push(`/workout/${id}`);

  const closeSheet = () => {
    setSheet({ kind: 'closed' });
    setStartFailed(false);
  };

  const onStart = (routine: RoutineSummary) => {
    setStartFailed(false);
    setSheet(active ? { kind: 'busy', active } : { kind: 'start', routine });
  };

  const begin = async (routine: RoutineSummary, startedAt: Date, loggedLater: boolean) => {
    if (starting) return;
    setStarting(true);
    setStartFailed(false);
    try {
      const id = await startWorkout(routine.id, { startedAt, loggedLater });
      setSheet({ kind: 'closed' });
      openWorkout(id);
    } catch (e) {
      if (e instanceof WorkoutInProgressError) {
        setSheet({ kind: 'closed' });
        reload();
      } else {
        setStartFailed(true);
      }
    } finally {
      setStarting(false);
    }
  };

  const hasRoutines = state.status === 'ready' && state.data.routines.length > 0;

  return (
    <Screen
      title={t('tabs.workout')}
      headerAction={
        <Button
          kind="secondary"
          compact
          icon="format-list-bulleted"
          label={t('exerciseLibrary.title')}
          onPress={() => router.push('/exercises')}
        />
      }>
      {state.status === 'loading' ? <DelayedSpinner /> : null}
      {state.status === 'error' ? (
        <EmptyState
          title={t('routines.loadFailed')}
          action={{ label: t('common.tryAgain'), onPress: retry }}
        />
      ) : null}
      {state.status === 'ready' ? (
        <>
          {active || hasRoutines ? (
            <ScrollView style={styles.fill} contentContainerStyle={styles.list}>
              {active ? <ActiveCard active={active} onContinue={() => openWorkout(active.id)} /> : null}
              {state.data.routines.map((routine) => (
                <RoutineCard
                  key={routine.id}
                  routine={routine}
                  exercises={state.data.exercises}
                  startDimmed={active !== null}
                  onPress={() => router.push(`/routines/${routine.id}`)}
                  onStart={() => onStart(routine)}
                />
              ))}
            </ScrollView>
          ) : (
            <EmptyState
              icon={<MaterialCommunityIcons name="clipboard-text-outline" size={48} color={colors.textMuted} />}
              title={t('routines.emptyTitle')}
              message={t('routines.emptyMessage')}
            />
          )}
          {/* With routines to start, Create routine steps back so Start stands out. */}
          <Button
            kind={hasRoutines ? 'secondary' : 'primary'}
            icon="plus"
            label={t('routines.create')}
            onPress={create}
          />
        </>
      ) : null}

      <StartSheets
        sheet={sheet}
        setSheet={setSheet}
        starting={starting}
        startFailed={startFailed}
        onClose={closeSheet}
        onBegin={begin}
        onContinue={(id) => {
          closeSheet();
          openWorkout(id);
        }}
      />
    </Screen>
  );
}

function StartSheets({
  sheet,
  setSheet,
  starting,
  startFailed,
  onClose,
  onBegin,
  onContinue,
}: {
  sheet: SheetState;
  setSheet: (s: SheetState) => void;
  starting: boolean;
  startFailed: boolean;
  onClose: () => void;
  onBegin: (routine: RoutineSummary, startedAt: Date, loggedLater: boolean) => void;
  onContinue: (workoutId: number) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const use24 = use24Hour();
  const now = new Date();

  const failed = startFailed ? (
    <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
      {t('workout.startFailed')}
    </AppText>
  ) : null;

  let content: React.ReactNode = null;
  if (sheet.kind === 'start') {
    content = (
      <>
        <AppText variant="sectionTitle">{t('workout.startTitle', { title: sheet.routine.title })}</AppText>
        {failed}
        <View style={styles.sheetButtons}>
          <Button
            icon="play"
            label={t('workout.now')}
            dimmed={starting}
            onPress={() => onBegin(sheet.routine, new Date(), false)}
          />
          <Button
            kind="secondary"
            icon="calendar-month-outline"
            label={t('workout.earlierDate')}
            onPress={() =>
              setSheet({ kind: 'earlier', routine: sheet.routine, start: defaultEarlierStart(new Date()) })
            }
          />
          <Button kind="secondary" label={t('common.cancel')} onPress={onClose} />
        </View>
      </>
    );
  } else if (sheet.kind === 'earlier') {
    const error = validateStart(sheet.start, now);
    content = (
      <>
        <AppText variant="sectionTitle">{t('workout.earlierTitle')}</AppText>
        <DateTimeRow
          label={t('workout.date')}
          valueText={dateRowText(t, sheet.start, now)}
          value={sheet.start}
          mode="date"
          maximumDate={now}
          use24Hour={use24}
          onChange={(day) => setSheet({ ...sheet, start: withDate(sheet.start, day) })}
        />
        <DateTimeRow
          label={t('workout.startTime')}
          valueText={timeText(t, sheet.start, use24)}
          value={sheet.start}
          mode="time"
          use24Hour={use24}
          error={error === 'future' ? t('workout.futureTime') : undefined}
          onChange={(time) => setSheet({ ...sheet, start: withTime(sheet.start, time) })}
        />
        {failed}
        <View style={styles.sheetButtons}>
          <Button
            label={t('workout.start')}
            dimmed={error !== null || starting}
            onPress={() => {
              if (validateStart(sheet.start, new Date()) === null) onBegin(sheet.routine, sheet.start, true);
            }}
          />
          <Button kind="secondary" label={t('common.cancel')} onPress={onClose} />
        </View>
      </>
    );
  } else if (sheet.kind === 'busy') {
    content = (
      <>
        <AppText variant="sectionTitle">{t('workout.busyTitle')}</AppText>
        <AppText muted>{t('workout.busyMessage', { title: sheet.active.title })}</AppText>
        <View style={styles.sheetButtons}>
          <Button
            label={t('workout.continueNamed', { title: sheet.active.title })}
            onPress={() => onContinue(sheet.active.id)}
          />
          <Button kind="secondary" label={t('common.cancel')} onPress={onClose} />
        </View>
      </>
    );
  }

  return (
    <BottomSheet visible={sheet.kind !== 'closed'} onClose={onClose}>
      {content}
    </BottomSheet>
  );
}

/** The workout in progress, always first: title, live timer (or its date), sets, Continue. */
function ActiveCard({ active, onContinue }: { active: ActiveWorkout; onContinue: () => void }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const use24 = use24Hour();
  const now = useNow(!active.loggedLater);
  const started = new Date(active.startedAt);
  const when = active.loggedLater ? whenText(t, started, now, use24) : timerText(now.getTime() - started.getTime());
  const sets = t('workout.setCount', { count: active.setCount });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('workout.inProgress')}, ${active.title}, ${when}, ${sets}`}
      onPress={onContinue}
      style={({ pressed }) => [
        styles.card,
        styles.activeCard,
        { borderColor: colors.primary, backgroundColor: pressed ? colors.surfaceRaised : colors.surface },
      ]}>
      <AppText variant="label" style={[styles.caps, { color: colors.primary }]}>
        {t('workout.inProgress').toLocaleUpperCase()}
      </AppText>
      <View style={styles.titleRow}>
        <AppText variant="sectionTitle" numberOfLines={2} style={styles.fill}>
          {active.title}
        </AppText>
        <AppText variant="sectionTitle" style={styles.tabular}>
          {when}
        </AppText>
      </View>
      <AppText variant="label" muted>
        {sets}
      </AppText>
      <View style={styles.cardButton}>
        <Button label={t('workout.continue')} onPress={onContinue} />
      </View>
    </Pressable>
  );
}

function RoutineCard({
  routine,
  exercises,
  startDimmed,
  onPress,
  onStart,
}: {
  routine: RoutineSummary;
  exercises: Map<number, Exercise>;
  startDimmed: boolean;
  onPress: () => void;
  onStart: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const count = routine.exerciseIds.length;
  const countLine =
    count === 0
      ? t('routines.noExercises')
      : [
          t('routines.exerciseCount', { count }),
          routine.supersetCount > 0 ? t('routines.supersetCount', { count: routine.supersetCount }) : null,
        ]
          .filter(Boolean)
          .join(' · ');
  const names = routine.exerciseIds
    .map((id) => exercises.get(id))
    .filter((ex): ex is Exercise => ex !== undefined)
    .map((ex) => exerciseName(ex, t))
    .join(t('routines.listSeparator'));

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${routine.title}, ${countLine}`}
        onPress={onPress}
        style={({ pressed }) => [styles.cardTop, pressed && { opacity: 0.7 }]}>
        <View style={styles.cardText}>
          <AppText variant="sectionTitle" numberOfLines={2}>
            {routine.title}
          </AppText>
          <AppText variant="label" muted>
            {countLine}
          </AppText>
          {names ? (
            <AppText muted numberOfLines={1}>
              {names}
            </AppText>
          ) : null}
        </View>
        <MaterialCommunityIcons
          name="chevron-right"
          size={24}
          color={colors.textMuted}
          style={styles.chevron}
        />
      </Pressable>
      <View style={styles.cardButton}>
        <Button icon="play" label={t('workout.start')} dimmed={startDimmed} onPress={onStart} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { gap: spacing.md, paddingBottom: spacing.lg },
  card: { borderRadius: radius.card, padding: spacing.lg, gap: spacing.xs },
  activeCard: { borderWidth: 2 },
  caps: { letterSpacing: 0.8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  tabular: { fontVariant: ['tabular-nums'], writingDirection: 'ltr' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardText: { flex: 1, gap: spacing.xs },
  cardButton: { marginTop: spacing.md },
  sheetButtons: { gap: spacing.sm, marginTop: spacing.sm },
  // The chevron points forward: to the left in Arabic.
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
});
