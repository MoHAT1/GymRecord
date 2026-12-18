// Workout detail: one past workout, read-only, with Edit and Delete workout.
// Design: features/workout-history/02_design.md, "Workout detail" and "Delete sheet".
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { ReadOnlyBlock } from '@/components/HistoryCards';
import { PhotoViewer } from '@/components/PhotoViewer';
import { StackScreen } from '@/components/StackScreen';
import { listAllExercises } from '@/db/exerciseRepo';
import { useFocusLoad } from '@/db/useExercises';
import { deleteWorkout, getWorkout } from '@/db/workoutRepo';
import { use24Hour } from '@/lib/clock';
import { draftFromWorkout } from '@/lib/history';
import { countExercises } from '@/lib/routines';
import { photoUri } from '@/lib/photos';
import { countsText, durationText, longDateText, shortDateText, timeRangeText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing } from '@/theme/tokens';

async function loadDetail(id: number) {
  const [workout, exercises] = await Promise.all([getWorkout(id), listAllExercises()]);
  // The workout in progress isn't part of History.
  if (!workout || workout.endedAt === null) return null;
  // Hidden (deleted) custom exercises are included, so their names and photos still show.
  return { workout, view: draftFromWorkout(workout), exercises: new Map(exercises.map((ex) => [ex.id, ex])) };
}

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const workoutId = Number(id);
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const unit = settings.weightUnit;
  const use24 = use24Hour();
  const router = useRouter();
  const load = useCallback(() => loadDetail(workoutId), [workoutId]);
  // Loads again on coming back from Edit, so the saved changes show.
  const { state, retry } = useFocusLoad(load);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const back = () => router.back();

  if (state.status === 'loading') {
    return (
      <StackScreen onBack={back}>
        <DelayedSpinner />
      </StackScreen>
    );
  }
  if (state.status === 'error') {
    return (
      <StackScreen onBack={back}>
        <EmptyState title={t('workout.loadFailed')} action={{ label: t('common.tryAgain'), onPress: retry }} />
      </StackScreen>
    );
  }
  if (!state.data) {
    return (
      <StackScreen onBack={back}>
        <EmptyState title={t('workout.notFound')} />
      </StackScreen>
    );
  }

  const { workout, view, exercises } = state.data;
  const now = new Date();
  const start = view.startedAt;
  const end = view.endedAt;
  const setCount = view.sets.length;
  const counts = countsText(t, countExercises(view.items), setCount);

  const onDelete = async () => {
    setConfirmDelete(false);
    setDeleteFailed(false);
    try {
      await deleteWorkout(workout.id);
      router.back();
    } catch {
      setDeleteFailed(true);
    }
  };

  return (
    <StackScreen
      title={workout.title}
      onBack={back}
      headerAction={
        <Button
          kind="secondary"
          compact
          icon="pencil-outline"
          label={t('common.edit')}
          onPress={() => router.push(`/history/edit/${workout.id}`)}
        />
      }>
      <ScrollView contentContainerStyle={styles.list}>
        <View style={[styles.summary, { backgroundColor: colors.surface }]}>
          <AppText variant="sectionTitle">{longDateText(t, start)}</AppText>
          <AppText style={styles.tabular}>
            {`${timeRangeText(t, start, end, use24, now)} · ${durationText(t, start, end)}`}
          </AppText>
          <AppText variant="label" muted>
            {counts}
          </AppText>
        </View>
        {view.items.map((item) => (
          <ReadOnlyBlock
            key={item.key}
            item={item}
            exercises={exercises}
            sets={view.sets}
            unit={unit}
            onPhoto={(ex) => {
              if (ex.photoPath) setViewing(photoUri(ex.photoPath));
            }}
          />
        ))}
        <View style={styles.deleteArea}>
          {deleteFailed ? (
            <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              {t('history.deleteFailed')}
            </AppText>
          ) : null}
          <Button
            kind="danger"
            icon="trash-can-outline"
            label={t('history.deleteWorkout')}
            onPress={() => setConfirmDelete(true)}
          />
        </View>
      </ScrollView>
      <ConfirmSheet
        visible={confirmDelete}
        title={t('history.deleteTitle', { title: workout.title })}
        message={t('history.deleteMessage', {
          date: shortDateText(t, start, now),
          sets: t('workout.setCount', { count: setCount }),
        })}
        confirmLabel={t('history.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={onDelete}
        onCancel={() => setConfirmDelete(false)}
      />
      <PhotoViewer uri={viewing} onClose={() => setViewing(null)} />
    </StackScreen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.sm },
  tabular: { fontVariant: ['tabular-nums'] },
  summary: { borderRadius: radius.card, padding: spacing.lg, gap: spacing.xs, marginBottom: spacing.sm },
  deleteArea: { marginTop: spacing.xl, gap: spacing.sm },
});
