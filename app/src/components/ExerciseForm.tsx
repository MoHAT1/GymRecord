// New exercise / Edit exercise. Design: features/exercise-library/02_design.md,
// "New exercise / Edit exercise form" and "Muscle group sheet".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter, usePreventRemove, useNavigation } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  createCustomExercise,
  setExercisePhoto,
  updateCustomExercise,
} from '@/db/exerciseRepo';
import {
  cleanCustom,
  NAME_MAX,
  validateCustom,
  type CustomExerciseInput,
  type Exercise,
} from '@/lib/exercises';
import { MUSCLE_GROUPS, type MuscleGroup } from '@/lib/muscles';
import { deletePhoto, photoUri, storePhoto } from '@/lib/photos';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing, touch } from '@/theme/tokens';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Card } from './Card';
import { ConfirmSheet } from './ConfirmSheet';
import { MuscleGroupFigure } from './figures/BodyFigure';
import { MuscleGroupTile } from './MuscleGroupTile';
import { PhotoSourceSheet } from './PhotoSourceSheet';
import { SegmentedControl } from './SegmentedControl';
import { StackScreen } from './StackScreen';
import { SwitchRow } from './SwitchRow';
import { TextField } from './TextField';

/** The photo as the form shows it: unchanged, a newly picked one, or taken off. */
type PhotoChange = { kind: 'keep' } | { kind: 'new'; uri: string } | { kind: 'remove' };

export function ExerciseForm({
  existing,
  initialName = '',
  onCreated,
}: {
  /** The custom exercise being edited; absent for a new one. */
  existing?: Exercise;
  initialName?: string;
  /**
   * Opened from the Exercise picker: a new exercise is handed back here and the form goes back
   * to the picker, instead of opening the exercise's detail.
   */
  onCreated?: (id: number) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const router = useRouter();
  const navigation = useNavigation();

  const initial: CustomExerciseInput = useMemo(
    () => ({
      name: existing?.name ?? initialName,
      muscleGroup: existing?.muscleGroup ?? null,
      target: existing?.target ?? '',
      logsWeight: existing?.logsWeight ?? true,
      isCompound: existing?.isCompound ?? false,
    }),
    [existing, initialName],
  );
  const [input, setInput] = useState<CustomExerciseInput>(initial);
  const [photo, setPhoto] = useState<PhotoChange>({ kind: 'keep' });
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [done, setDone] = useState<{ id: number } | null>(null);
  const [groupSheet, setGroupSheet] = useState(false);
  const [sourceSheet, setSourceSheet] = useState(false);
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);

  const set = <K extends keyof CustomExerciseInput>(key: K, value: CustomExerciseInput[K]) =>
    setInput((current) => ({ ...current, [key]: value }));

  const errors = validateCustom(input);
  const valid = !errors.name && !errors.muscleGroup;
  const dirty =
    photo.kind !== 'keep' ||
    (Object.keys(initial) as (keyof CustomExerciseInput)[]).some((k) => input[k] !== initial[k]);

  // Closing with unsaved changes asks first (✕, Back gesture, Android back button).
  usePreventRemove(dirty && !done && !leaving, ({ data }) => {
    setPendingLeave(() => () => navigation.dispatch(data.action));
  });

  // Leave only once `done` has switched the guard off.
  useEffect(() => {
    if (!done) return;
    if (existing) router.back();
    else if (onCreated) {
      onCreated(done.id);
      router.back();
    } else router.replace(`/exercises/${done.id}`);
  }, [done, existing, onCreated, router]);

  // Discard works the same way: leaving straight from the sheet would hit the guard again
  // (it is still on until the next render) and ask a second time.
  useEffect(() => {
    leaving?.();
  }, [leaving]);

  const save = async () => {
    if (!valid || !input.muscleGroup) {
      setShowErrors(true);
      return;
    }
    if (saving) return;
    setSaving(true);
    setSaveFailed(false);
    let stored: string | null = null;
    try {
      const data = cleanCustom({ ...input, muscleGroup: input.muscleGroup });
      let id: number;
      if (existing) {
        id = existing.id;
        await updateCustomExercise(id, data);
      } else {
        id = await createCustomExercise(data);
      }
      const oldPhoto = existing?.photoPath ?? null;
      if (photo.kind === 'new') {
        stored = await storePhoto(photo.uri, id);
        await setExercisePhoto(id, stored);
        deletePhoto(oldPhoto);
      } else if (photo.kind === 'remove') {
        await setExercisePhoto(id, null);
        deletePhoto(oldPhoto);
      }
      setDone({ id });
    } catch {
      deletePhoto(stored);
      setSaveFailed(true);
      setSaving(false);
    }
  };

  const shownPhoto =
    photo.kind === 'new'
      ? photo.uri
      : photo.kind === 'keep' && existing?.photoPath
        ? photoUri(existing.photoPath)
        : null;

  return (
    <StackScreen
      title={existing ? t('exerciseForm.editTitle') : t('exerciseForm.newTitle')}
      backIcon="close"
      onBack={() => router.back()}
      footer={
        <>
          {saveFailed ? (
            <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              {t('errors.saveFailed')}
            </AppText>
          ) : null}
          <Button label={t('common.save')} dimmed={!valid || saving} onPress={save} />
        </>
      }>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField
          label={t('exerciseForm.name')}
          value={input.name}
          onChangeText={(v) => set('name', v)}
          maxLength={NAME_MAX}
          error={showErrors && errors.name ? t('exerciseForm.nameRequired') : undefined}
        />

        <View style={styles.field}>
          <AppText variant="label" muted>
            {t('exerciseLibrary.muscleGroup')}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('exerciseLibrary.muscleGroup')}
            onPress={() => setGroupSheet(true)}
            style={[
              styles.groupRow,
              {
                backgroundColor: colors.surface,
                borderColor: showErrors && errors.muscleGroup ? colors.danger : colors.surface,
              },
            ]}>
            {input.muscleGroup ? <MuscleGroupFigure filter={input.muscleGroup} size={36} /> : null}
            <AppText muted={!input.muscleGroup} style={styles.grow}>
              {input.muscleGroup ? t(`muscles.${input.muscleGroup}`) : t('exerciseForm.choose')}
            </AppText>
            <MaterialCommunityIcons name="chevron-down" size={22} color={colors.textMuted} />
          </Pressable>
          {showErrors && errors.muscleGroup ? (
            <AppText variant="label" accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              {t('exerciseForm.groupRequired')}
            </AppText>
          ) : null}
        </View>

        <TextField
          label={t('exerciseForm.target')}
          value={input.target}
          onChangeText={(v) => set('target', v)}
          maxLength={NAME_MAX}
        />

        <View style={styles.field}>
          <AppText variant="label" muted>
            {t('exerciseLibrary.type')}
          </AppText>
          <SegmentedControl
            accessibilityLabel={t('exerciseLibrary.type')}
            options={[
              { value: 'weight', label: t('exerciseLibrary.weightReps') },
              { value: 'reps', label: t('exerciseLibrary.repsOnly') },
            ]}
            selected={input.logsWeight ? 'weight' : 'reps'}
            onSelect={(v) => set('logsWeight', v === 'weight')}
          />
        </View>

        <Card>
          <SwitchRow
            title={t('muscles.compound')}
            subtitle={t('exerciseForm.compoundHint')}
            value={input.isCompound}
            onValueChange={(v) => set('isCompound', v)}
          />
        </Card>

        <View style={styles.field}>
          <AppText variant="label" muted>
            {t('exerciseForm.photo')}
          </AppText>
          {shownPhoto ? (
            <View style={styles.photoTile}>
              <Image source={{ uri: shownPhoto }} style={styles.photo} contentFit="cover" />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('photos.remove')}
                hitSlop={8}
                onPress={() => setPhoto(existing?.photoPath ? { kind: 'remove' } : { kind: 'keep' })}
                style={[styles.photoRemove, { backgroundColor: colors.background }]}>
                <MaterialCommunityIcons name="close" size={16} color={colors.text} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('photos.add')}
              onPress={() => setSourceSheet(true)}
              style={[styles.photoTile, styles.addPhoto, { backgroundColor: colors.surface }]}>
              <MaterialCommunityIcons name="plus" size={24} color={colors.text} />
              <AppText variant="label">{t('exerciseForm.addPhoto')}</AppText>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <BottomSheet visible={groupSheet} onClose={() => setGroupSheet(false)}>
        <AppText variant="sectionTitle">{t('exerciseLibrary.muscleGroup')}</AppText>
        <View style={styles.grid}>
          {MUSCLE_GROUPS.map((group: MuscleGroup) => (
            <MuscleGroupTile
              key={group}
              filter={group}
              selected={input.muscleGroup === group}
              onPress={() => {
                set('muscleGroup', group);
                setGroupSheet(false);
              }}
            />
          ))}
        </View>
      </BottomSheet>

      <PhotoSourceSheet
        visible={sourceSheet}
        onClose={() => setSourceSheet(false)}
        onPicked={(uri) => setPhoto({ kind: 'new', uri })}
        onError={() => setSaveFailed(true)}
      />

      <ConfirmSheet
        visible={pendingLeave !== null}
        title={t('exerciseForm.discardTitle')}
        confirmLabel={t('exerciseForm.discard')}
        cancelLabel={t('exerciseForm.keepEditing')}
        onConfirm={() => {
          setLeaving(() => pendingLeave);
          setPendingLeave(null);
        }}
        onCancel={() => setPendingLeave(null)}
      />
    </StackScreen>
  );
}

const PHOTO = 96;

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  field: { gap: spacing.xs },
  grow: { flex: 1 },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.main,
    borderRadius: radius.button,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
  },
  photoTile: { width: PHOTO, height: PHOTO, borderRadius: radius.button, overflow: 'hidden' },
  photo: { width: PHOTO, height: PHOTO },
  addPhoto: { alignItems: 'center', justifyContent: 'center', gap: 2 },
  photoRemove: {
    position: 'absolute',
    top: 4,
    end: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
});
