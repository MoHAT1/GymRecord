// Workout tab: your routines, and Create routine. `workout-logging` adds Start to each card.
// Design: features/routines/02_design.md, "Workout tab".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { listExercises } from '@/db/exerciseRepo';
import { listRoutines, type RoutineSummary } from '@/db/routineRepo';
import { useFocusLoad } from '@/db/useExercises';
import { exerciseName, type Exercise } from '@/lib/exercises';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing } from '@/theme/tokens';

async function loadWorkoutTab() {
  const [routines, exercises] = await Promise.all([listRoutines(), listExercises()]);
  return { routines, exercises: new Map(exercises.map((ex) => [ex.id, ex])) };
}

export default function WorkoutScreen() {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const router = useRouter();
  const { state, retry } = useFocusLoad(loadWorkoutTab);

  const create = () => router.push('/routines/new');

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
      {state.status === 'ready' && state.data.routines.length === 0 ? (
        <>
          <EmptyState
            icon={<MaterialCommunityIcons name="clipboard-text-outline" size={48} color={colors.textMuted} />}
            title={t('routines.emptyTitle')}
            message={t('routines.emptyMessage')}
          />
          <Button icon="plus" label={t('routines.create')} onPress={create} />
        </>
      ) : null}
      {state.status === 'ready' && state.data.routines.length > 0 ? (
        <>
          <ScrollView style={styles.fill} contentContainerStyle={styles.list}>
            {state.data.routines.map((routine) => (
              <RoutineCard
                key={routine.id}
                routine={routine}
                exercises={state.data.exercises}
                onPress={() => router.push(`/routines/${routine.id}`)}
              />
            ))}
          </ScrollView>
          <Button icon="plus" label={t('routines.create')} onPress={create} />
        </>
      ) : null}
    </Screen>
  );
}

function RoutineCard({
  routine,
  exercises,
  onPress,
}: {
  routine: RoutineSummary;
  exercises: Map<number, Exercise>;
  onPress: () => void;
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
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${routine.title}, ${countLine}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: pressed ? colors.surfaceRaised : colors.surface },
      ]}>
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
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { gap: spacing.md, paddingBottom: spacing.lg },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.card,
    padding: spacing.lg,
  },
  cardText: { flex: 1, gap: spacing.xs },
  // The chevron points forward: to the left in Arabic.
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
});
