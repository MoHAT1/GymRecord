// New routine / Edit routine: title, exercises in order (drag to reorder), supersets edited in
// place, and Delete for an existing routine. Design: features/routines/02_design.md,
// "Routine editor", "Remove sheet", "Exercise options sheet" and "Delete sheet".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import ReorderableList, {
  useIsActive,
  useReorderableDrag,
  type ReorderableListReorderEvent,
} from 'react-native-reorderable-list';

import { createRoutine, deleteRoutine, updateRoutine, type Routine } from '@/db/routineRepo';
import { useExerciseList } from '@/db/useExercises';
import { exerciseName, exerciseTarget, type Exercise } from '@/lib/exercises';
import { pickSession, type PickMode, type PickResult } from '@/lib/pickSession';
import {
  addSingles,
  addSuperset,
  addToSuperset,
  countExercises,
  exerciseIdsOf,
  moveItem,
  removeExercise,
  sameDraft,
  singleIdsOf,
  supersetPartners,
  takeOutOfSuperset,
  TITLE_MAX,
  ungroup,
  validateRoutine,
  type RoutineDraft,
  type RoutineItem,
} from '@/lib/routines';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing, touch } from '@/theme/tokens';

import { AppText } from './AppText';
import { Badge } from './Badge';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { ConfirmSheet } from './ConfirmSheet';
import { DelayedSpinner } from './DelayedSpinner';
import { EmptyState } from './EmptyState';
import { ExerciseImage } from './ExerciseImage';
import { StackScreen } from './StackScreen';
import { TextField } from './TextField';

function applyPick(items: RoutineItem[], result: PickResult): RoutineItem[] {
  switch (result.request.mode) {
    case 'exercises':
      return addSingles(items, result.ids);
    case 'superset':
      return addSuperset(items, result.ids);
    case 'addToSuperset':
      return result.request.supersetKey
        ? addToSuperset(items, result.request.supersetKey, result.ids)
        : items;
  }
}

/** "A", "A and B", "A, B and C" in the current language. */
function joinNames(names: string[], separator: string, last: string): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(separator)}${last}${names[names.length - 1]}`;
}

export function RoutineEditor({ existing }: { existing?: Routine }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const router = useRouter();
  const navigation = useNavigation();
  const exerciseList = useExerciseList();

  const initial = useMemo<RoutineDraft>(
    () => ({ title: existing?.title ?? '', items: existing?.items ?? [] }),
    [existing],
  );
  const [draft, setDraft] = useState<RoutineDraft>(initial);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [done, setDone] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<number | null>(null);
  const [optionsTarget, setOptionsTarget] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);

  const exercises = useMemo(
    () =>
      new Map<number, Exercise>(
        exerciseList.state.status === 'ready' ? exerciseList.state.data.map((ex) => [ex.id, ex]) : [],
      ),
    [exerciseList.state],
  );
  const nameOf = useCallback(
    (id: number) => {
      const ex = exercises.get(id);
      return ex ? exerciseName(ex, t) : '';
    },
    [exercises, t],
  );

  const errors = validateRoutine(draft);
  const valid = !errors.title && !errors.exercises;
  const dirty = !sameDraft(draft, initial);
  const updateItems = (change: (items: RoutineItem[]) => RoutineItem[]) =>
    setDraft((current) => ({ ...current, items: change(current.items) }));

  // Unsaved changes ask first (✕, Back gesture, Android back button). Same pattern as the
  // exercise form: the guard is switched off before leaving, so it doesn't ask twice.
  usePreventRemove(dirty && !done && !leaving, ({ data }) => {
    setPendingLeave(() => () => navigation.dispatch(data.action));
  });
  useEffect(() => {
    leaving?.();
  }, [leaving]);
  useEffect(() => {
    if (done) router.back();
  }, [done, router]);

  useEffect(() => {
    if (!deleteFailed) return;
    const timer = setTimeout(() => setDeleteFailed(false), 4000);
    return () => clearTimeout(timer);
  }, [deleteFailed]);

  // Back from the Exercise picker: add what was picked.
  useFocusEffect(
    useCallback(() => {
      const result = pickSession.takeResult();
      if (result) setDraft((current) => ({ ...current, items: applyPick(current.items, result) }));
    }, []),
  );

  const openPicker = (mode: PickMode, supersetKey?: string) => {
    const singles = singleIdsOf(draft.items);
    pickSession.open({
      mode,
      supersetKey,
      singleIds: singles,
      groupedIds: exerciseIdsOf(draft.items).filter((id) => !singles.includes(id)),
    });
    router.push('/routines/pick');
  };

  const save = async () => {
    if (!valid) {
      setShowErrors(true);
      return;
    }
    if (saving) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      if (existing) await updateRoutine(existing.id, draft);
      else await createRoutine(draft);
      setDone(true);
    } catch {
      setSaveFailed(true);
      setSaving(false);
    }
  };

  const onDelete = async () => {
    setConfirmDelete(false);
    if (!existing) return;
    try {
      await deleteRoutine(existing.id);
      setDone(true);
    } catch {
      setDeleteFailed(true);
    }
  };

  const onReorder = ({ from, to }: ReorderableListReorderEvent) => updateItems((items) => moveItem(items, from, to));

  const count = countExercises(draft.items);

  const header = (
    <View style={styles.header}>
      <TextField
        label={t('routines.title')}
        value={draft.title}
        onChangeText={(title) => setDraft((current) => ({ ...current, title }))}
        maxLength={TITLE_MAX}
        error={showErrors && errors.title ? t('routines.titleRequired') : undefined}
      />
      <View style={styles.sectionHead}>
        <AppText variant="label" muted style={styles.sectionTitle}>
          {`${t('routines.exercises').toLocaleUpperCase()} · ${count}`}
        </AppText>
        {showErrors && errors.exercises ? (
          <AppText variant="label" accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
            {t('routines.exercisesRequired')}
          </AppText>
        ) : null}
        {draft.items.length === 0 ? <AppText muted>{t('routines.emptyList')}</AppText> : null}
      </View>
    </View>
  );

  const footer = (
    <View style={styles.listFooter}>
      <View style={styles.addRow}>
        <View style={styles.half}>
          <Button
            kind="secondary"
            icon="plus"
            label={t('routines.addExercise')}
            onPress={() => openPicker('exercises')}
          />
        </View>
        <View style={styles.half}>
          <Button
            kind="secondary"
            icon="plus"
            label={t('routines.addSuperset')}
            onPress={() => openPicker('superset')}
          />
        </View>
      </View>
      {existing ? (
        <View style={styles.deleteArea}>
          {deleteFailed ? (
            <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              {t('routines.deleteFailed')}
            </AppText>
          ) : null}
          <Button
            kind="danger"
            icon="trash-can-outline"
            label={t('routines.delete')}
            onPress={() => setConfirmDelete(true)}
          />
        </View>
      ) : null}
    </View>
  );

  const optionsPartners = optionsTarget === null ? [] : supersetPartners(draft.items, optionsTarget);

  return (
    <StackScreen
      title={existing ? t('routines.editTitle') : t('routines.newTitle')}
      backIcon="close"
      onBack={() => router.back()}
      footer={
        <>
          {saveFailed ? (
            <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              {t('routines.saveFailed')}
            </AppText>
          ) : null}
          <Button label={t('common.save')} dimmed={!valid || saving} onPress={save} />
        </>
      }>
      {exerciseList.state.status === 'loading' ? <DelayedSpinner /> : null}
      {exerciseList.state.status === 'error' ? (
        <EmptyState
          title={t('exerciseLibrary.loadFailed')}
          action={{ label: t('common.tryAgain'), onPress: exerciseList.retry }}
        />
      ) : null}
      {exerciseList.state.status === 'ready' ? (
        <ReorderableList
          data={draft.items}
          keyExtractor={(item) => item.key}
          onReorder={onReorder}
          shouldUpdateActiveItem
          ListHeaderComponent={header}
          ListFooterComponent={footer}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item, index }) => (
            <ItemCard
              item={item}
              index={index}
              total={draft.items.length}
              exercises={exercises}
              onMove={(from, to) => updateItems((items) => moveItem(items, from, to))}
              onRemoveSingle={setRemoveTarget}
              onSupersetExercise={setOptionsTarget}
              onUngroup={(key) => updateItems((items) => ungroup(items, key))}
              onAddToSuperset={(key) => openPicker('addToSuperset', key)}
            />
          )}
        />
      ) : null}

      <ConfirmSheet
        visible={removeTarget !== null}
        title={t('routines.removeTitle', { name: removeTarget === null ? '' : nameOf(removeTarget) })}
        message={t('routines.removeMessage')}
        confirmLabel={t('routines.remove')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => {
          const id = removeTarget;
          setRemoveTarget(null);
          if (id !== null) updateItems((items) => removeExercise(items, id));
        }}
        onCancel={() => setRemoveTarget(null)}
      />

      <BottomSheet visible={optionsTarget !== null} onClose={() => setOptionsTarget(null)}>
        <AppText variant="sectionTitle">{optionsTarget === null ? '' : nameOf(optionsTarget)}</AppText>
        {optionsPartners.length > 0 ? (
          <AppText muted>
            {t('routines.inSuperset', {
              names: joinNames(
                optionsPartners.map(nameOf),
                t('routines.listSeparator'),
                t('routines.listLast'),
              ),
            })}
          </AppText>
        ) : null}
        <View style={styles.sheetButtons}>
          <Button
            kind="secondary"
            label={t('routines.takeOut')}
            onPress={() => {
              const id = optionsTarget;
              setOptionsTarget(null);
              if (id !== null) updateItems((items) => takeOutOfSuperset(items, id));
            }}
          />
          <Button
            kind="danger"
            label={t('routines.removeFromRoutine')}
            onPress={() => {
              const id = optionsTarget;
              setOptionsTarget(null);
              if (id !== null) updateItems((items) => removeExercise(items, id));
            }}
          />
          <Button kind="secondary" label={t('common.cancel')} onPress={() => setOptionsTarget(null)} />
        </View>
      </BottomSheet>

      <ConfirmSheet
        visible={confirmDelete}
        title={t('routines.deleteTitle', { title: existing?.title ?? '' })}
        message={t('routines.deleteMessage')}
        confirmLabel={t('routines.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={onDelete}
        onCancel={() => setConfirmDelete(false)}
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

/** One draggable card: a regular exercise, or a superset block. */
function ItemCard({
  item,
  index,
  total,
  exercises,
  onMove,
  onRemoveSingle,
  onSupersetExercise,
  onUngroup,
  onAddToSuperset,
}: {
  item: RoutineItem;
  index: number;
  total: number;
  exercises: Map<number, Exercise>;
  onMove: (from: number, to: number) => void;
  onRemoveSingle: (exerciseId: number) => void;
  onSupersetExercise: (exerciseId: number) => void;
  onUngroup: (key: string) => void;
  onAddToSuperset: (key: string) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const drag = useReorderableDrag();
  const active = useIsActive();

  // A screen reader can't drag, so each card can also be moved one place at a time.
  const actions = [
    ...(index > 0 ? [{ name: 'moveUp', label: t('routines.moveUp') }] : []),
    ...(index < total - 1 ? [{ name: 'moveDown', label: t('routines.moveDown') }] : []),
  ];
  const onAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'moveUp') onMove(index, index - 1);
    if (e.nativeEvent.actionName === 'moveDown') onMove(index, index + 1);
  };

  const handle = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('routines.dragHandle')}
      onPressIn={drag}
      style={styles.iconButton}>
      <MaterialCommunityIcons name="drag-horizontal-variant" size={24} color={colors.textMuted} />
    </Pressable>
  );

  const cardStyle = [
    styles.card,
    { backgroundColor: active ? colors.surfaceRaised : colors.surface },
    active && styles.lifted,
  ];

  if (item.kind === 'single') {
    return (
      <View style={styles.cell} accessibilityActions={actions} onAccessibilityAction={onAction}>
        <View style={[cardStyle, styles.singleRow]}>
          {handle}
          <ExerciseRow exercise={exercises.get(item.exerciseId)} onRemove={() => onRemoveSingle(item.exerciseId)} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.cell} accessibilityActions={actions} onAccessibilityAction={onAction}>
      <View style={[cardStyle, styles.superset, { borderStartColor: colors.primary }]}>
        <View style={styles.supersetHead}>
          {handle}
          <Badge tone="primary" label={t('routines.superset')} />
          <View style={styles.grow} />
          <Button kind="secondary" compact label={t('routines.ungroup')} onPress={() => onUngroup(item.key)} />
        </View>
        {item.exerciseIds.map((id) => (
          <View key={id} style={[styles.supersetRow, { borderTopColor: colors.border }]}>
            <ExerciseRow exercise={exercises.get(id)} onRemove={() => onSupersetExercise(id)} />
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => onAddToSuperset(item.key)}
          style={[styles.addToSuperset, { borderTopColor: colors.border }]}>
          <MaterialCommunityIcons name="plus" size={20} color={colors.primary} />
          <AppText style={{ color: colors.primary }}>{t('routines.addToSuperset')}</AppText>
        </Pressable>
      </View>
    </View>
  );
}

/** Thumbnail, name and target, and the remove ✕. */
function ExerciseRow({ exercise, onRemove }: { exercise?: Exercise; onRemove: () => void }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  if (!exercise) return <View style={styles.grow} />;
  const name = exerciseName(exercise, t);
  const target = exerciseTarget(exercise, t);
  return (
    <>
      <ExerciseImage exercise={exercise} size={56} thumbnail />
      <View style={styles.rowText}>
        <AppText numberOfLines={2}>{name}</AppText>
        {target ? (
          <AppText variant="label" muted numberOfLines={2}>
            {target}
          </AppText>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('routines.removeExercise', { name })}
        onPress={onRemove}
        style={styles.iconButton}>
        <MaterialCommunityIcons name="close" size={22} color={colors.textMuted} />
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  header: { gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm },
  sectionHead: { gap: spacing.xs },
  sectionTitle: { letterSpacing: 0.8 },
  cell: { paddingBottom: spacing.sm },
  card: { borderRadius: radius.card, overflow: 'hidden' },
  lifted: {
    elevation: 6,
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  singleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingEnd: spacing.xs,
    minHeight: 72,
  },
  // The stripe is on the start edge: left in English, right in Arabic.
  superset: { borderStartWidth: 4 },
  supersetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingEnd: spacing.sm,
  },
  supersetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingStart: touch.min,
    paddingEnd: spacing.xs,
    minHeight: 72,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  addToSuperset: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.min,
    paddingStart: touch.min,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, gap: 2 },
  grow: { flex: 1 },
  iconButton: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  listFooter: { gap: spacing.lg, paddingTop: spacing.sm },
  addRow: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  deleteArea: { gap: spacing.sm, marginTop: spacing.lg },
  sheetButtons: { gap: spacing.sm, marginTop: spacing.sm },
});
