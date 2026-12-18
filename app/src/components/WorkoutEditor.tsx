// Edit workout: a past workout's times, sets, exercises and supersets, changed in a draft and
// written in one go on Save. Nothing is saved before that (owner).
// Design: features/workout-history/02_design.md, "Edit workout" and its sheets.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import ReorderableList, {
  useIsActive,
  useReorderableDrag,
  type ReorderableListReorderEvent,
} from 'react-native-reorderable-list';

import { listAllExercises } from '@/db/exerciseRepo';
import { useFocusLoad } from '@/db/useExercises';
import { deleteWorkout, getWorkout, saveWorkoutEdit } from '@/db/workoutRepo';
import { use24Hour } from '@/lib/clock';
import { exerciseName, type Exercise } from '@/lib/exercises';
import {
  addDraftSets,
  asSetRecord,
  deleteDraftSets,
  draftFromWorkout,
  draftRounds,
  draftSetsOf,
  editDraftSets,
  finalDraft,
  hasNoSets,
  itemExerciseIds,
  moveStart,
  nextDraftNumber,
  sameWorkoutDraft,
  timesValid,
  validateTimes,
  withItems,
  type DraftSet,
  type WorkoutDraft,
} from '@/lib/history';
import { pickSession, type PickResult } from '@/lib/pickSession';
import {
  addSingles,
  addToSuperset,
  countExercises,
  exerciseIdsOf,
  groupInPlace,
  moveItem,
  removeExercise,
  singleIdsOf,
  supersetPartners,
  takeOutOfSuperset,
  ungroup,
  type RoutineItem,
} from '@/lib/routines';
import type { WeightUnit } from '@/lib/units';
import { inputFromSet, withDate, withTime } from '@/lib/workout';
import { dateRowText, timeText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing, touch } from '@/theme/tokens';

import { AddSetSheet, type AddTarget } from './AddSetSheet';
import { AppText } from './AppText';
import { Badge } from './Badge';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { ConfirmSheet } from './ConfirmSheet';
import { DateTimeRow } from './DateTimeRow';
import { DelayedSpinner } from './DelayedSpinner';
import { EmptyState } from './EmptyState';
import { RoundRows, SetRows, Thumb } from './HistoryCards';
import { StackScreen } from './StackScreen';
import type { WorkoutStack } from './WorkoutDetail';
import { EditSetSheet, MakeSupersetSheet, type EditTarget, type GroupCandidate, type SetUpdate } from './WorkoutSheets';

async function loadEditor(id: number) {
  const [workout, exercises] = await Promise.all([getWorkout(id), listAllExercises()]);
  // Only a finished workout is edited here; the one in progress stays on the Workout tab.
  if (!workout || workout.endedAt === null) return null;
  return { workout, exercises: new Map(exercises.map((ex) => [ex.id, ex])) };
}

function applyPick(items: RoutineItem[], result: PickResult): RoutineItem[] {
  if (result.request.mode === 'exercises') return addSingles(items, result.ids);
  if (result.request.mode === 'addToSuperset' && result.request.supersetKey) {
    return addToSuperset(items, result.request.supersetKey, result.ids);
  }
  return items;
}

/** "A", "A and B", "A, B and C" in the current language. */
function joinNames(names: string[], separator: string, last: string): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(separator)}${last}${names[names.length - 1]}`;
}

export function WorkoutEditor({ id, stack }: { id: number; stack: WorkoutStack }) {
  const { t } = useTranslation();
  const router = useRouter();
  const load = useCallback(() => loadEditor(id), [id]);
  // Loads again on focus, so an exercise created from the picker has its name; the draft stays.
  const { state, retry } = useFocusLoad(load);
  const close = () => router.back();

  if (state.status === 'loading') {
    return (
      <StackScreen title={t('history.editTitle')} backIcon="close" onBack={close}>
        <DelayedSpinner />
      </StackScreen>
    );
  }
  if (state.status === 'error') {
    return (
      <StackScreen title={t('history.editTitle')} backIcon="close" onBack={close}>
        <EmptyState title={t('workout.loadFailed')} action={{ label: t('common.tryAgain'), onPress: retry }} />
      </StackScreen>
    );
  }
  if (!state.data) {
    return (
      <StackScreen title={t('history.editTitle')} backIcon="close" onBack={close}>
        <EmptyState title={t('workout.notFound')} />
      </StackScreen>
    );
  }
  return (
    <Editor id={id} stack={stack} title={state.data.workout.title} start={state.data} exercises={state.data.exercises} />
  );
}

type EditorStart = NonNullable<Awaited<ReturnType<typeof loadEditor>>>;

function Editor({
  id,
  stack,
  title,
  start,
  exercises,
}: {
  id: number;
  stack: WorkoutStack;
  title: string;
  start: EditorStart;
  exercises: Map<number, Exercise>;
}) {
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const unit = settings.weightUnit;
  const use24 = use24Hour();
  const router = useRouter();
  const navigation = useNavigation();

  // The draft starts from the workout as first loaded; later loads only refresh exercise names.
  const [initial] = useState<WorkoutDraft>(() => draftFromWorkout(start.workout));
  const [draft, setDraft] = useState<WorkoutDraft>(initial);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [done, setDone] = useState<'saved' | 'deleted' | null>(null);
  const [needTwo, setNeedTwo] = useState(false);
  const [editTarget, setEditTarget] = useState<{ target: EditTarget; exerciseIds: number[] } | null>(null);
  const [addTarget, setAddTarget] = useState<AddTarget | null>(null);
  const [removeTarget, setRemoveTarget] = useState<number | null>(null);
  const [optionsTarget, setOptionsTarget] = useState<number | null>(null);
  const [makeOpen, setMakeOpen] = useState(false);
  const [deleteOnSave, setDeleteOnSave] = useState(false);
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const listRef = useRef<FlatList<RoutineItem>>(null);

  const now = new Date();
  const errors = validateTimes(draft.startedAt, draft.endedAt, now);
  const valid = timesValid(errors);
  const dirty = !sameWorkoutDraft(draft, initial);

  const nameOf = (exerciseId: number) => {
    const ex = exercises.get(exerciseId);
    return ex ? exerciseName(ex, t) : '';
  };
  const logsWeight = (exerciseId: number) => exercises.get(exerciseId)?.logsWeight ?? true;
  const changeItems = (change: (items: RoutineItem[]) => RoutineItem[]) =>
    setDraft((d) => withItems(d, change(d.items)));

  // Unsaved changes ask first (✕, Back gesture, Android back button), as in the routine editor.
  usePreventRemove(dirty && done === null && !leaving, ({ data }) => {
    setPendingLeave(() => () => navigation.dispatch(data.action));
  });
  useEffect(() => {
    leaving?.();
  }, [leaving]);
  useEffect(() => {
    if (done === 'saved') router.back();
    // Deleted: back past the detail, to the History list or the chart it was opened from.
    if (done === 'deleted') router.dismiss(2);
  }, [done, router]);

  useEffect(() => {
    if (!needTwo) return;
    const timer = setTimeout(() => setNeedTwo(false), 4000);
    return () => clearTimeout(timer);
  }, [needTwo]);

  // Back from the Exercise picker: add what was picked.
  useFocusEffect(
    useCallback(() => {
      const result = pickSession.takeResultFor('history');
      if (result) setDraft((d) => withItems(d, applyPick(d.items, result)));
    }, []),
  );

  const openPicker = (mode: 'exercises' | 'addToSuperset', supersetKey?: string) => {
    const singles = singleIdsOf(draft.items);
    pickSession.open({
      mode,
      purpose: 'history',
      supersetKey,
      singleIds: singles,
      groupedIds: exerciseIdsOf(draft.items).filter((x) => !singles.includes(x)),
    });
    router.push(stack === 'progress' ? '/progress/pick' : '/history/pick');
  };

  // ---- Sets ----

  const editSet = (set: DraftSet) =>
    setEditTarget({
      exerciseIds: [set.exerciseId],
      target: {
        title: t('workout.editSetTitle', { name: nameOf(set.exerciseId), number: set.position }),
        number: set.position,
        isRound: false,
        rows: [{ exercise: exercises.get(set.exerciseId), set: asSetRecord(set) }],
      },
    });

  const editRound = (exerciseIds: number[], position: number) => {
    const round = draftRounds(exerciseIds, draft.sets).find((r) => r.position === position);
    if (!round) return;
    setEditTarget({
      exerciseIds,
      target: {
        title: t('workout.editRoundTitle', { number: position }),
        number: position,
        isRound: true,
        rows: round.sets.flatMap((s) => (s ? [{ exercise: exercises.get(s.exerciseId), set: asSetRecord(s) }] : [])),
      },
    });
  };

  const saveEdit = (changes: SetUpdate[]) => {
    setEditTarget(null);
    setDraft((d) => editDraftSets(d, changes.map((c) => ({ ref: c.setId, weight: c.weight, reps: c.reps }))));
  };

  const deleteEdit = () => {
    if (!editTarget) return;
    const { exerciseIds, target } = editTarget;
    setEditTarget(null);
    setDraft((d) => deleteDraftSets(d, exerciseIds, target.number));
  };

  /** Add set (one exercise) or Add round (a superset), filled in with each one's last set. */
  const openAdd = (exerciseIds: number[]) => {
    const isRound = exerciseIds.length > 1;
    const number = nextDraftNumber(draft.sets, exerciseIds);
    setAddTarget({
      title: isRound
        ? t('workout.editRoundTitle', { number })
        : t('workout.editSetTitle', { name: nameOf(exerciseIds[0]), number }),
      isRound,
      rows: exerciseIds.map((exerciseId) => {
        const mine = draftSetsOf(draft.sets, exerciseId);
        const last = mine[mine.length - 1];
        return {
          exerciseId,
          exercise: exercises.get(exerciseId),
          logsWeight: logsWeight(exerciseId),
          prefill: inputFromSet(last ? asSetRecord(last) : undefined, unit),
        };
      }),
    });
  };

  // ---- Exercises and supersets ----

  const candidates: GroupCandidate[] = draft.items.flatMap((it) =>
    itemExerciseIds(it).map((exerciseId) => ({
      exerciseId,
      exercise: exercises.get(exerciseId),
      status: it.kind === 'superset' ? 'inSuperset' : 'selectable',
      withSets: it.kind === 'single' && !hasNoSets(draft.sets, [exerciseId]),
    })),
  );
  const canGroup = singleIdsOf(draft.items).length >= 2;

  // ---- Save ----

  const save = async () => {
    if (saving) return;
    if (!timesValid(validateTimes(draft.startedAt, draft.endedAt, new Date()))) {
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
      return;
    }
    if (!dirty) {
      setDone('saved');
      return;
    }
    const final = finalDraft(draft);
    if (final.items.length === 0) {
      setDeleteOnSave(true);
      return;
    }
    setSaving(true);
    setSaveFailed(false);
    try {
      await saveWorkoutEdit(id, final);
      setDone('saved');
    } catch {
      setSaveFailed(true);
      setSaving(false);
    }
  };

  const deleteAll = async () => {
    setDeleteOnSave(false);
    setSaving(true);
    setSaveFailed(false);
    try {
      await deleteWorkout(id);
      setDone('deleted');
    } catch {
      setSaveFailed(true);
      setSaving(false);
    }
  };

  const onReorder = ({ from, to }: ReorderableListReorderEvent) => changeItems((items) => moveItem(items, from, to));

  // ---- Layout ----

  const removeSets = removeTarget === null ? 0 : draftSetsOf(draft.sets, removeTarget).length;
  const optionsPartners = optionsTarget === null ? [] : supersetPartners(draft.items, optionsTarget);

  const header = (
    <View style={styles.header}>
      <AppText variant="sectionTitle">{title}</AppText>
      <View style={styles.section}>
        <AppText variant="label" muted style={styles.caps}>
          {t('history.when').toLocaleUpperCase()}
        </AppText>
        <DateTimeRow
          label={t('history.startDate')}
          valueText={dateRowText(t, draft.startedAt, now)}
          value={draft.startedAt}
          mode="date"
          maximumDate={now}
          use24Hour={use24}
          onChange={(day) => setDraft((d) => moveStart(d, withDate(d.startedAt, day)))}
        />
        <DateTimeRow
          label={t('workout.startTime')}
          valueText={timeText(t, draft.startedAt, use24)}
          value={draft.startedAt}
          mode="time"
          use24Hour={use24}
          error={errors.start === 'future' ? t('workout.futureTime') : undefined}
          onChange={(time) => setDraft((d) => ({ ...d, startedAt: withTime(d.startedAt, time) }))}
        />
        <DateTimeRow
          label={t('workout.endDate')}
          valueText={dateRowText(t, draft.endedAt, now)}
          value={draft.endedAt}
          mode="date"
          maximumDate={now}
          use24Hour={use24}
          onChange={(day) => setDraft((d) => ({ ...d, endedAt: withDate(d.endedAt, day) }))}
        />
        <DateTimeRow
          label={t('workout.endTime')}
          valueText={timeText(t, draft.endedAt, use24)}
          value={draft.endedAt}
          mode="time"
          use24Hour={use24}
          error={
            errors.end === 'beforeStart'
              ? t('workout.endBeforeStart')
              : errors.end === 'future'
                ? t('workout.futureTime')
                : undefined
          }
          onChange={(time) => setDraft((d) => ({ ...d, endedAt: withTime(d.endedAt, time) }))}
        />
      </View>
      <AppText variant="label" muted style={styles.caps}>
        {`${t('routines.exercises').toLocaleUpperCase()} · ${countExercises(draft.items)}`}
      </AppText>
    </View>
  );

  const footer = (
    <View style={styles.listFooter}>
      <View style={styles.addRow}>
        <View style={styles.grow}>
          <Button kind="secondary" icon="plus" label={t('workout.addExercise')} onPress={() => openPicker('exercises')} />
        </View>
        <View style={styles.grow}>
          <Button
            kind="secondary"
            icon="plus"
            label={t('workout.makeSuperset')}
            dimmed={!canGroup}
            onPress={() => (canGroup ? setMakeOpen(true) : setNeedTwo(true))}
          />
        </View>
      </View>
      {needTwo ? (
        <AppText variant="label" accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {t('history.needTwo')}
        </AppText>
      ) : null}
    </View>
  );

  return (
    <StackScreen
      title={t('history.editTitle')}
      backIcon="close"
      onBack={() => router.back()}
      footer={
        <>
          {saveFailed ? (
            <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              {t('history.saveFailed')}
            </AppText>
          ) : null}
          <Button label={t('common.save')} dimmed={!valid || saving} onPress={save} />
        </>
      }>
      <ReorderableList
        ref={listRef}
        data={draft.items}
        keyExtractor={(item) => item.key}
        onReorder={onReorder}
        shouldUpdateActiveItem
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => (
          <EditCard
            item={item}
            index={index}
            total={draft.items.length}
            sets={draft.sets}
            unit={unit}
            exercises={exercises}
            onMove={(from, to) => changeItems((items) => moveItem(items, from, to))}
            onRemoveSingle={setRemoveTarget}
            onSupersetExercise={setOptionsTarget}
            onUngroup={(key) => changeItems((items) => ungroup(items, key))}
            onAddToSuperset={(key) => openPicker('addToSuperset', key)}
            onEditSet={editSet}
            onEditRound={editRound}
            onAdd={openAdd}
          />
        )}
      />

      <EditSetSheet
        target={editTarget?.target ?? null}
        unit={unit}
        onSave={saveEdit}
        onDelete={deleteEdit}
        onClose={() => setEditTarget(null)}
      />
      <AddSetSheet
        target={addTarget}
        unit={unit}
        onAdd={(sets) => {
          setAddTarget(null);
          setDraft((d) => addDraftSets(d, sets));
        }}
        onClose={() => setAddTarget(null)}
      />
      <MakeSupersetSheet
        visible={makeOpen}
        candidates={candidates}
        hint={t('history.makeSupersetHint')}
        pairNote={t('history.pairHint')}
        onMake={(ids) => {
          setMakeOpen(false);
          changeItems((items) => groupInPlace(items, ids));
        }}
        onClose={() => setMakeOpen(false)}
      />
      <ConfirmSheet
        visible={removeTarget !== null}
        title={t('routines.removeTitle', { name: removeTarget === null ? '' : nameOf(removeTarget) })}
        message={
          removeSets > 0
            ? t('history.removeWithSets', { sets: t('workout.setCount', { count: removeSets }) })
            : t('history.removeNoSets')
        }
        confirmLabel={t('routines.remove')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => {
          const exerciseId = removeTarget;
          setRemoveTarget(null);
          if (exerciseId !== null) changeItems((items) => removeExercise(items, exerciseId));
        }}
        onCancel={() => setRemoveTarget(null)}
      />
      <BottomSheet visible={optionsTarget !== null} onClose={() => setOptionsTarget(null)}>
        <AppText variant="sectionTitle">{optionsTarget === null ? '' : nameOf(optionsTarget)}</AppText>
        {optionsPartners.length > 0 ? (
          <AppText muted>
            {t('routines.inSuperset', {
              names: joinNames(optionsPartners.map(nameOf), t('routines.listSeparator'), t('routines.listLast')),
            })}
          </AppText>
        ) : null}
        <View style={styles.sheetButtons}>
          <Button
            kind="secondary"
            label={t('routines.takeOut')}
            onPress={() => {
              const exerciseId = optionsTarget;
              setOptionsTarget(null);
              if (exerciseId !== null) changeItems((items) => takeOutOfSuperset(items, exerciseId));
            }}
          />
          <Button
            kind="danger"
            label={t('history.removeFromWorkout')}
            onPress={() => {
              const exerciseId = optionsTarget;
              setOptionsTarget(null);
              if (exerciseId !== null) changeItems((items) => removeExercise(items, exerciseId));
            }}
          />
          <Button kind="secondary" label={t('common.cancel')} onPress={() => setOptionsTarget(null)} />
        </View>
      </BottomSheet>
      <ConfirmSheet
        visible={deleteOnSave}
        title={t('history.deleteOnSaveTitle')}
        message={t('history.deleteOnSaveMessage')}
        confirmLabel={t('history.deleteConfirm')}
        cancelLabel={t('exerciseForm.keepEditing')}
        onConfirm={deleteAll}
        onCancel={() => setDeleteOnSave(false)}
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

/** One draggable card: an exercise with its sets, or a superset with its rounds. */
function EditCard({
  item,
  index,
  total,
  sets,
  unit,
  exercises,
  onMove,
  onRemoveSingle,
  onSupersetExercise,
  onUngroup,
  onAddToSuperset,
  onEditSet,
  onEditRound,
  onAdd,
}: {
  item: RoutineItem;
  index: number;
  total: number;
  sets: DraftSet[];
  unit: WeightUnit;
  exercises: Map<number, Exercise>;
  onMove: (from: number, to: number) => void;
  onRemoveSingle: (exerciseId: number) => void;
  onSupersetExercise: (exerciseId: number) => void;
  onUngroup: (key: string) => void;
  onAddToSuperset: (key: string) => void;
  onEditSet: (set: DraftSet) => void;
  onEditRound: (exerciseIds: number[], position: number) => void;
  onAdd: (exerciseIds: number[]) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const drag = useReorderableDrag();
  const active = useIsActive();
  const nameOf = (exerciseId: number) => {
    const ex = exercises.get(exerciseId);
    return ex ? exerciseName(ex, t) : '';
  };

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

  const removeButton = (exerciseId: number, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('routines.removeExercise', { name: nameOf(exerciseId) })}
      onPress={onPress}
      style={styles.iconButton}>
      <MaterialCommunityIcons name="close" size={22} color={colors.textMuted} />
    </Pressable>
  );

  const addRow = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.addLine}>
      <MaterialCommunityIcons name="plus" size={20} color={colors.primary} />
      <AppText style={{ color: colors.primary }}>{label}</AppText>
    </Pressable>
  );

  const ids = itemExerciseIds(item);
  const empty = hasNoSets(sets, ids);
  const noSets = empty ? (
    <AppText variant="label" muted style={styles.noSets}>
      {t('history.noSetsYet')}
    </AppText>
  ) : null;

  const cardStyle = [
    styles.card,
    { backgroundColor: active ? colors.surfaceRaised : colors.surface },
    active && styles.lifted,
  ];

  if (item.kind === 'single') {
    const mine = draftSetsOf(sets, item.exerciseId);
    return (
      <View style={styles.cell} accessibilityActions={actions} onAccessibilityAction={onAction}>
        <View style={cardStyle}>
          <View style={styles.headRow}>
            {handle}
            <Thumb exercise={exercises.get(item.exerciseId)} />
            <AppText numberOfLines={2} style={[styles.grow, styles.name]}>
              {nameOf(item.exerciseId)}
            </AppText>
            {removeButton(item.exerciseId, () => onRemoveSingle(item.exerciseId))}
          </View>
          <View style={[styles.setList, { borderTopColor: colors.border }]}>
            <SetRows sets={mine} unit={unit} onPress={onEditSet} />
            {noSets}
            {addRow(t('workout.addSet'), () => onAdd([item.exerciseId]))}
          </View>
        </View>
      </View>
    );
  }

  const names = item.exerciseIds.map(nameOf);
  return (
    <View style={styles.cell} accessibilityActions={actions} onAccessibilityAction={onAction}>
      <View style={[cardStyle, styles.superset, { borderStartColor: colors.primary }]}>
        <View style={styles.supersetHead}>
          {handle}
          <Badge tone="primary" label={t('routines.superset')} />
          <View style={styles.grow} />
          <Button kind="secondary" compact label={t('routines.ungroup')} onPress={() => onUngroup(item.key)} />
        </View>
        {item.exerciseIds.map((exerciseId, i) => (
          <View key={exerciseId} style={[styles.memberRow, { borderTopColor: colors.border }]}>
            <Thumb exercise={exercises.get(exerciseId)} size={40} />
            <AppText numberOfLines={2} style={[styles.grow, styles.name]}>
              {names[i]}
            </AppText>
            {removeButton(exerciseId, () => onSupersetExercise(exerciseId))}
          </View>
        ))}
        <View style={{ borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth }}>
          {addRow(t('routines.addToSuperset'), () => onAddToSuperset(item.key))}
        </View>
        <View style={[styles.setList, { borderTopColor: colors.border }]}>
          <RoundRows
            exerciseIds={item.exerciseIds}
            names={names}
            sets={sets}
            unit={unit}
            onPress={(position) => onEditRound(item.exerciseIds, position)}
          />
          {noSets}
          {addRow(t('workout.addRound'), () => onAdd(item.exerciseIds))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  caps: { letterSpacing: 0.8 },
  name: { fontWeight: '600' },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  header: { gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.sm },
  section: { gap: spacing.xs },
  cell: { paddingBottom: spacing.sm },
  card: { borderRadius: radius.card, overflow: 'hidden' },
  lifted: {
    elevation: 6,
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  // The stripe is on the start edge: left in English, right in Arabic.
  superset: { borderStartWidth: 4 },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingEnd: spacing.xs,
    minHeight: 72,
  },
  supersetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingEnd: spacing.sm,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
    paddingStart: touch.min,
    paddingEnd: spacing.xs,
    minHeight: 56,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  setList: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: spacing.xs },
  noSets: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  addLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.min,
    paddingHorizontal: spacing.lg,
  },
  iconButton: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  listFooter: { gap: spacing.sm, paddingTop: spacing.sm },
  addRow: { flexDirection: 'row', gap: spacing.md },
  sheetButtons: { gap: spacing.sm, marginTop: spacing.sm },
});
