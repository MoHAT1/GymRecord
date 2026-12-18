// Exercise detail: the exercise in full, its photo (add, change, remove), and Edit and Delete
// for custom ones.
// Design: features/exercise-library/02_design.md, "Exercise detail".
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card, Divider } from '@/components/Card';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { ExerciseImage } from '@/components/ExerciseImage';
import { PhotoSourceSheet } from '@/components/PhotoSourceSheet';
import { PhotoViewer } from '@/components/PhotoViewer';
import { StackScreen } from '@/components/StackScreen';
import { deleteCustomExercise, setExercisePhoto } from '@/db/exerciseRepo';
import { countRoutinesUsing } from '@/db/routineRepo';
import { countWorkoutsUsing } from '@/db/workoutRepo';
import { useExercise } from '@/db/useExercises';
import { exerciseName, exerciseTarget, type Exercise } from '@/lib/exercises';
import { deletePhoto, photoUri, storePhoto } from '@/lib/photos';
import { useSettings } from '@/settings/SettingsProvider';
import { spacing } from '@/theme/tokens';

export default function ExerciseDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, retry, reload } = useExercise(Number(id));

  const exercise = state.status === 'ready' ? state.data : null;

  return (
    <StackScreen
      onBack={() => router.back()}
      headerAction={
        exercise?.isCustom ? (
          <Button
            kind="secondary"
            compact
            icon="pencil-outline"
            label={t('common.edit')}
            onPress={() => router.push(`/exercises/edit/${exercise.id}`)}
          />
        ) : undefined
      }>
      {state.status === 'loading' ? <DelayedSpinner /> : null}
      {state.status === 'error' ? (
        <EmptyState
          title={t('exerciseLibrary.loadFailed')}
          action={{ label: t('common.tryAgain'), onPress: retry }}
        />
      ) : null}
      {state.status === 'ready' && !exercise ? (
        <EmptyState title={t('exerciseLibrary.notFound')} />
      ) : null}
      {exercise ? (
        <Detail exercise={exercise} onChanged={reload} onDeleted={() => router.back()} />
      ) : null}
    </StackScreen>
  );
}

function Detail({
  exercise,
  onChanged,
  onDeleted,
}: {
  exercise: Exercise;
  onChanged: () => void;
  onDeleted: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const { width } = useWindowDimensions();
  const [sourceOpen, setSourceOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [routinesUsing, setRoutinesUsing] = useState(0);
  const [workoutsUsing, setWorkoutsUsing] = useState(0);
  const [viewing, setViewing] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  useEffect(() => {
    if (!saveFailed) return;
    const timer = setTimeout(() => setSaveFailed(false), 4000);
    return () => clearTimeout(timer);
  }, [saveFailed]);

  useEffect(() => {
    if (!deleteFailed) return;
    const timer = setTimeout(() => setDeleteFailed(false), 4000);
    return () => clearTimeout(timer);
  }, [deleteFailed]);

  // The sheet says how many routines will lose the exercise (routines design), and that logged
  // workouts keep it (workout-logging).
  const askDelete = () => {
    Promise.all([
      countRoutinesUsing(exercise.id).catch(() => 0),
      countWorkoutsUsing(exercise.id).catch(() => 0),
    ])
      .then(([routines, workouts]) => {
        setRoutinesUsing(routines);
        setWorkoutsUsing(workouts);
      })
      .finally(() => setConfirmDelete(true));
  };

  const onDelete = async () => {
    setConfirmDelete(false);
    let outcome: Awaited<ReturnType<typeof deleteCustomExercise>> = null;
    try {
      outcome = await deleteCustomExercise(exercise.id);
      if (!outcome) throw new Error('not deleted');
    } catch {
      setDeleteFailed(true);
      return;
    }
    // A hidden exercise keeps its photo: logged workouts still show it.
    if (outcome === 'deleted') deletePhoto(exercise.photoPath); // only after the row is gone
    onDeleted();
  };

  const deleteMessage = [
    workoutsUsing > 0 ? t('exerciseLibrary.deleteLogged') : t('exerciseLibrary.deleteMessage'),
    routinesUsing > 0 ? t('exerciseLibrary.deleteRoutines', { count: routinesUsing }) : null,
  ]
    .filter(Boolean)
    .join(' ');

  const replacePhoto = async (newPath: string | null) => {
    const old = exercise.photoPath;
    await setExercisePhoto(exercise.id, newPath);
    deletePhoto(old); // only after the database points to the new one
    onChanged();
  };

  const onPicked = async (tempUri: string) => {
    let stored: string | null = null;
    try {
      stored = await storePhoto(tempUri, exercise.id);
      await replacePhoto(stored);
    } catch {
      deletePhoto(stored);
      setSaveFailed(true);
    }
  };

  const onRemove = async () => {
    setConfirmRemove(false);
    try {
      await replacePhoto(null);
    } catch {
      setSaveFailed(true);
    }
  };

  const imageSize = width - spacing.lg * 2;
  const target = exerciseTarget(exercise, t);

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          disabled={!exercise.photoPath}
          accessibilityRole={exercise.photoPath ? 'imagebutton' : 'image'}
          accessibilityLabel={exercise.photoPath ? t('photos.openFull') : undefined}
          onPress={() => setViewing(true)}>
          <ExerciseImage exercise={exercise} size={imageSize} />
        </Pressable>

        <View style={styles.titles}>
          <AppText variant="screenTitle" accessibilityRole="header">
            {exerciseName(exercise, t)}
          </AppText>
          {target ? <AppText muted>{target}</AppText> : null}
        </View>

        <Card>
          <InfoRow label={t('exerciseLibrary.muscleGroup')} value={t(`muscles.${exercise.muscleGroup}`)} />
          <Divider />
          <InfoRow
            label={t('exerciseLibrary.type')}
            value={exercise.logsWeight ? t('exerciseLibrary.weightReps') : t('exerciseLibrary.repsOnly')}
          />
          <Divider />
          <InfoRow
            label={t('muscles.compound')}
            value={exercise.isCompound ? t('common.yes') : t('common.no')}
          />
        </Card>

        {saveFailed ? (
          <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
            {t('photos.saveFailed')}
          </AppText>
        ) : null}

        {exercise.photoPath ? (
          <View style={styles.buttonRow}>
            <View style={styles.half}>
              <Button kind="secondary" label={t('photos.change')} onPress={() => setSourceOpen(true)} />
            </View>
            <View style={styles.half}>
              <Button kind="danger" label={t('photos.remove')} onPress={() => setConfirmRemove(true)} />
            </View>
          </View>
        ) : (
          <Button
            kind="secondary"
            icon="camera-plus-outline"
            label={t('photos.add')}
            onPress={() => setSourceOpen(true)}
          />
        )}

        {exercise.isCustom ? (
          <View style={styles.deleteArea}>
            {deleteFailed ? (
              <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
                {t('exerciseLibrary.deleteFailed')}
              </AppText>
            ) : null}
            <Button
              kind="danger"
              icon="trash-can-outline"
              label={t('exerciseLibrary.delete')}
              onPress={askDelete}
            />
          </View>
        ) : null}
      </ScrollView>

      <PhotoSourceSheet
        visible={sourceOpen}
        onClose={() => setSourceOpen(false)}
        onPicked={onPicked}
        onError={() => setSaveFailed(true)}
      />
      <ConfirmSheet
        visible={confirmRemove}
        title={t('photos.removeTitle')}
        message={t('photos.removeMessage')}
        confirmLabel={t('photos.remove')}
        cancelLabel={t('common.cancel')}
        onConfirm={onRemove}
        onCancel={() => setConfirmRemove(false)}
      />
      <ConfirmSheet
        visible={confirmDelete}
        title={t('exerciseLibrary.deleteTitle', { name: exerciseName(exercise, t) })}
        message={deleteMessage}
        confirmLabel={t('exerciseLibrary.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={onDelete}
        onCancel={() => setConfirmDelete(false)}
      />
      <PhotoViewer
        uri={viewing && exercise.photoPath ? photoUri(exercise.photoPath) : null}
        onClose={() => setViewing(false)}
      />
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <AppText style={styles.infoLabel}>{label}</AppText>
      <AppText muted>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  titles: { gap: spacing.xs },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  infoLabel: { flex: 1 },
  buttonRow: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  deleteArea: { gap: spacing.sm, marginTop: spacing.lg },
});
