// Workout screen: today's exercises with their sets, the current one outlined, and the logging
// panel pinned at the bottom. Everything is saved the moment it's done.
// Design: features/workout-logging/02_design.md, "Workout screen" and its sheets.
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { listAllExercises } from '@/db/exerciseRepo';
import { useFocusLoad } from '@/db/useExercises';
import {
  addSets,
  deleteSets,
  discardWorkout,
  finishWorkout,
  getWorkout,
  lastSets,
  saveWorkoutLayout,
  updateSets,
} from '@/db/workoutRepo';
import { use24Hour, useNow } from '@/lib/clock';
import { exerciseName, type Exercise } from '@/lib/exercises';
import { useHideTabBar } from '@/lib/fullScreen';
import { pickSession } from '@/lib/pickSession';
import { photoUri } from '@/lib/photos';
import { addSingles, groupInPlace, ungroupContaining } from '@/lib/routines';
import type { WeightUnit } from '@/lib/units';
import {
  blockEntries,
  blockHasSets,
  buildBlocks,
  initialCurrent,
  inputComplete,
  layoutOf,
  nextNumber,
  parseReps,
  prefill,
  roundsOf,
  setsOf,
  timerText,
  weightToSave,
  type Block,
  type Entry,
  type SetInput,
  type SetRecord,
} from '@/lib/workout';
import { lastText, setText, whenText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing, type } from '@/theme/tokens';

import { AppText } from './AppText';
import { Badge } from './Badge';
import { Button } from './Button';
import { ConfirmSheet } from './ConfirmSheet';
import { DelayedSpinner } from './DelayedSpinner';
import { EmptyState } from './EmptyState';
import { ExerciseImage } from './ExerciseImage';
import { PhotoViewer } from './PhotoViewer';
import { StackScreen } from './StackScreen';
import {
  EditSetSheet,
  FinishSheet,
  MakeSupersetSheet,
  SetFields,
  type EditTarget,
  type GroupCandidate,
  type SetUpdate,
} from './WorkoutSheets';

type Focus = { key: string } | null;

/**
 * Loads the workout. Exercises picked in the Exercise picker are added first (they go to the
 * end, and the first new one becomes current).
 */
async function loadSession(id: number) {
  let added: number | null = null;
  const result = pickSession.takeResult();
  if (result && result.request.purpose === 'workout' && result.ids.length > 0) {
    const before = await getWorkout(id);
    if (before) {
      await saveWorkoutLayout(id, addSingles(layoutOf(before.entries), result.ids));
      added = result.ids.find((x) => !before.entries.some((e) => e.exerciseId === x)) ?? null;
    }
  }
  const [workout, exercises] = await Promise.all([getWorkout(id), listAllExercises()]);
  if (!workout) return null;
  const singles = buildBlocks(workout.entries).flatMap((b) => (b.kind === 'single' ? [b.entry.exerciseId] : []));
  const last = await lastSets(singles, workout.startedAt, workout.id);
  const addedEntry = added === null ? undefined : workout.entries.find((e) => e.exerciseId === added);
  const focus: Focus = addedEntry ? { key: `e${addedEntry.id}` } : null;
  return { workout, exercises: new Map(exercises.map((ex) => [ex.id, ex])), last, focus };
}

type NoticeState =
  | { kind: 'finishNeedsSet' }
  | { kind: 'needTwo' }
  | { kind: 'ungroupBlocked'; key: string }
  | { kind: 'changeFailed' }
  | { kind: 'discardFailed' };

export function WorkoutSession({ id }: { id: number }) {
  const { t } = useTranslation();
  const router = useRouter();
  useHideTabBar();
  const load = useCallback(() => loadSession(id), [id]);
  const { state, retry, reload } = useFocusLoad(load);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (state.status === 'loading') {
    return (
      <StackScreen onBack={leave}>
        <DelayedSpinner />
      </StackScreen>
    );
  }
  if (state.status === 'error') {
    return (
      <StackScreen onBack={leave}>
        <EmptyState title={t('workout.loadFailed')} action={{ label: t('common.tryAgain'), onPress: retry }} />
      </StackScreen>
    );
  }
  if (!state.data) {
    return (
      <StackScreen onBack={leave}>
        <EmptyState title={t('workout.notFound')} />
      </StackScreen>
    );
  }
  return <Session data={state.data} reload={reload} leave={leave} />;
}

type SessionData = NonNullable<Awaited<ReturnType<typeof loadSession>>>;

function Session({ data, reload, leave }: { data: SessionData; reload: () => void; leave: () => void }) {
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const unit = settings.weightUnit;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { workout, exercises, last } = data;
  const startedAt = new Date(workout.startedAt);
  const sets = workout.sets;
  const blocks = buildBlocks(workout.entries);

  const [chosen, setChosen] = useState<Focus>(null);
  const [draft, setDraft] = useState<{ key: string; values: SetInput[] } | null>(null);
  const [triedAdd, setTriedAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [editTarget, setEditTarget] = useState<{ target: EditTarget; entryIds: number[] } | null>(null);
  const [makeOpen, setMakeOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishBusy, setFinishBusy] = useState(false);
  const [finishFailed, setFinishFailed] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);

  // An exercise just added from the picker becomes current, as if it had been tapped.
  const [seenFocus, setSeenFocus] = useState<Focus>(null);
  if (data.focus && data.focus !== seenFocus) {
    setSeenFocus(data.focus);
    setChosen(data.focus);
  }

  // The current card: the one last tapped (or added), else the most recent set's (or the first).
  const current =
    chosen && blocks.some((b) => b.key === chosen.key) ? chosen.key : initialCurrent(blocks, sets);
  const currentBlock = blocks.find((b) => b.key === current) ?? null;

  const exerciseOf = (entry: Entry) => exercises.get(entry.exerciseId);
  const logsWeight = (entry: Entry) => exerciseOf(entry)?.logsWeight ?? true;
  const nameOf = (entry: Entry) => {
    const ex = exerciseOf(entry);
    return ex ? exerciseName(ex, t) : '';
  };

  const values: SetInput[] =
    currentBlock && draft?.key === current ? draft.values : currentBlock ? prefill(currentBlock, sets, unit) : [];

  // Short messages go away after 4 seconds.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Keep the current card in view above the panel.
  const scrollRef = useRef<ScrollViewInstance>(null);
  const layouts = useRef(new Map<string, { y: number; height: number }>());
  const view = useRef({ y: 0, height: 0 });
  useEffect(() => {
    const box = current ? layouts.current.get(current) : undefined;
    if (!box) return;
    const { y, height } = view.current;
    if (box.y < y || box.y + box.height > y + height) {
      scrollRef.current?.scrollTo({ y: Math.max(0, box.y - spacing.sm), animated: true });
    }
  }, [current]);

  const select = (key: string) => {
    setChosen({ key });
    setDraft(null);
    setTriedAdd(false);
  };

  const change = async (work: () => Promise<void>) => {
    try {
      await work();
    } catch {
      setNotice({ kind: 'changeFailed' });
    }
    reload();
  };

  // ---- Logging ----

  const entriesNow = currentBlock ? blockEntries(currentBlock) : [];
  const complete = entriesNow.length > 0 && entriesNow.every((e, i) => inputComplete(values[i] ?? { weight: '', reps: '' }, logsWeight(e)));

  const add = async () => {
    if (!currentBlock) return;
    if (!complete) {
      setTriedAdd(true);
      return;
    }
    if (saving) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await addSets(
        entriesNow.map((e, i) => ({
          entryId: e.id,
          weight: weightToSave(values[i], logsWeight(e), unit),
          reps: parseReps(values[i].reps) ?? 1,
        })),
      );
      setDraft({ key: currentBlock.key, values }); // the next set starts with these numbers
      setTriedAdd(false);
      reload();
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  // ---- Editing ----

  const editSet = (entry: Entry, set: SetRecord) =>
    setEditTarget({
      entryIds: [entry.id],
      target: {
        title: t('workout.editSetTitle', { name: nameOf(entry), number: set.position }),
        number: set.position,
        isRound: false,
        rows: [{ exercise: exerciseOf(entry), set }],
      },
    });

  const editRound = (block: Extract<Block, { kind: 'superset' }>, position: number) => {
    const round = roundsOf(block, sets).find((r) => r.position === position);
    if (!round) return;
    setEditTarget({
      entryIds: block.entries.map((e) => e.id),
      target: {
        title: t('workout.editRoundTitle', { number: position }),
        number: position,
        isRound: true,
        rows: block.entries.flatMap((e, i) => {
          const set = round.sets[i];
          return set ? [{ exercise: exerciseOf(e), set }] : [];
        }),
      },
    });
  };

  const saveEdit = (changes: SetUpdate[]) => {
    setEditTarget(null);
    setDraft(null);
    change(() => updateSets(changes));
  };

  const deleteEdit = () => {
    if (!editTarget) return;
    const { entryIds, target } = editTarget;
    setEditTarget(null);
    setDraft(null);
    change(() => deleteSets(entryIds, target.number));
  };

  // ---- Today's exercises ----

  const addExercise = () => {
    pickSession.open({
      mode: 'exercises',
      purpose: 'workout',
      singleIds: workout.entries.map((e) => e.exerciseId),
      groupedIds: [],
    });
    router.push('/routines/pick');
  };

  const candidates: GroupCandidate[] = blocks.flatMap((b) =>
    blockEntries(b).map((e) => ({
      exerciseId: e.exerciseId,
      exercise: exerciseOf(e),
      status:
        b.kind === 'superset' ? 'inSuperset' : blockHasSets(b, sets) ? 'hasSets' : 'selectable',
    })),
  );
  const canGroup = candidates.filter((c) => c.status === 'selectable').length >= 2;

  const makeSuperset = (exerciseIds: number[]) => {
    setMakeOpen(false);
    const first = workout.entries.find((e) => e.exerciseId === exerciseIds[0]);
    change(async () => {
      await saveWorkoutLayout(workout.id, groupInPlace(layoutOf(workout.entries), exerciseIds));
      if (first) select(`e${first.id}`);
    });
  };

  const ungroupBlock = (block: Extract<Block, { kind: 'superset' }>) => {
    if (roundsOf(block, sets).length > 0) {
      setNotice({ kind: 'ungroupBlocked', key: block.key });
      return;
    }
    change(() =>
      saveWorkoutLayout(workout.id, ungroupContaining(layoutOf(workout.entries), block.entries[0].exerciseId)),
    );
  };

  // ---- Finish and discard ----

  const askFinish = () => (sets.length === 0 ? setNotice({ kind: 'finishNeedsSet' }) : setFinishOpen(true));

  const finish = async (endedAt: Date) => {
    setFinishBusy(true);
    setFinishFailed(false);
    try {
      await finishWorkout(workout.id, endedAt);
      setFinishOpen(false);
      leave();
    } catch {
      setFinishFailed(true);
    } finally {
      setFinishBusy(false);
    }
  };

  const discard = async () => {
    setDiscardOpen(false);
    try {
      await discardWorkout(workout.id);
      leave();
    } catch {
      setNotice({ kind: 'discardFailed' });
    }
  };

  const setCount = t('workout.setCount', { count: sets.length });
  const openPhoto = (ex?: Exercise) => {
    if (ex?.photoPath) setViewing(photoUri(ex.photoPath));
  };
  const remember = (key: string) => (e: LayoutChangeEvent) => {
    layouts.current.set(key, { y: e.nativeEvent.layout.y, height: e.nativeEvent.layout.height });
  };

  return (
    <StackScreen
      title={workout.title}
      onBack={leave}
      headerAction={
        <Button compact label={t('workout.finish')} dimmed={sets.length === 0} onPress={askFinish} />
      }>
      <TimerRow startedAt={startedAt} loggedLater={workout.loggedLater} setCount={setCount} />
      {notice?.kind === 'finishNeedsSet' ? <Notice text={t('workout.finishNeedsSet')} /> : null}
      {notice?.kind === 'changeFailed' ? <Notice text={t('workout.saveSetFailed')} /> : null}

      <ScrollView
        ref={scrollRef}
        style={styles.grow}
        contentContainerStyle={[styles.list, !currentBlock && { paddingBottom: spacing.xl + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onScroll={(e) => {
          view.current.y = e.nativeEvent.contentOffset.y;
        }}
        onLayout={(e) => {
          view.current.height = e.nativeEvent.layout.height;
        }}>
        {blocks.length === 0 ? <AppText muted>{t('workout.emptyList')}</AppText> : null}
        {blocks.map((block) =>
          block.kind === 'single' ? (
            <View key={block.key} onLayout={remember(block.key)}>
              <ExerciseCard
                exercise={exerciseOf(block.entry)}
                sets={setsOf(sets, block.entry.id)}
                last={last.get(block.entry.exerciseId)}
                unit={unit}
                isCurrent={block.key === current}
                onSelect={() => select(block.key)}
                onPhoto={openPhoto}
                onEditSet={(set) => editSet(block.entry, set)}
              />
            </View>
          ) : (
            <View key={block.key} onLayout={remember(block.key)}>
              <SupersetCard
                block={block}
                sets={sets}
                exercises={exercises}
                unit={unit}
                isCurrent={block.key === current}
                ungroupBlocked={notice?.kind === 'ungroupBlocked' && notice.key === block.key}
                onSelect={() => select(block.key)}
                onPhoto={openPhoto}
                onUngroup={() => ungroupBlock(block)}
                onEditRound={(position) => editRound(block, position)}
              />
            </View>
          ),
        )}

        <View style={styles.addRow}>
          <View style={styles.grow}>
            <Button kind="secondary" icon="plus" label={t('workout.addExercise')} onPress={addExercise} />
          </View>
          <View style={styles.grow}>
            <Button
              kind="secondary"
              icon="plus"
              label={t('workout.makeSuperset')}
              dimmed={!canGroup}
              onPress={() => (canGroup ? setMakeOpen(true) : setNotice({ kind: 'needTwo' }))}
            />
          </View>
        </View>
        {notice?.kind === 'needTwo' ? <Notice text={t('workout.needTwo')} /> : null}

        <View style={styles.discardArea}>
          {notice?.kind === 'discardFailed' ? <Notice text={t('workout.discardFailed')} /> : null}
          <Button kind="danger" icon="trash-can-outline" label={t('workout.discard')} onPress={() => setDiscardOpen(true)} />
        </View>
      </ScrollView>

      {currentBlock ? (
        <View
          style={[
            styles.panel,
            { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: spacing.md + insets.bottom },
          ]}>
          <AppText variant="label" muted style={styles.caps} numberOfLines={1}>
            {(currentBlock.kind === 'single'
              ? t('workout.panelSet', { name: nameOf(currentBlock.entry), number: nextNumber(currentBlock, sets) })
              : t('workout.panelRound', { number: nextNumber(currentBlock, sets) })
            ).toLocaleUpperCase()}
          </AppText>
          <PanelFields
            block={currentBlock}
            values={values}
            unit={unit}
            nameOf={nameOf}
            logsWeight={logsWeight}
            onChange={(i, next) => {
              setDraft({ key: currentBlock.key, values: values.map((v, j) => (j === i ? next : v)) });
              setTriedAdd(false);
            }}
          />
          {saveFailed ? <Notice text={t('workout.saveSetFailed')} /> : null}
          {triedAdd && !complete ? (
            <Notice
              text={entriesNow.some(logsWeight) ? t('workout.enterWeightReps') : t('workout.enterReps')}
            />
          ) : null}
          <Button
            icon="plus"
            label={currentBlock.kind === 'single' ? t('workout.addSet') : t('workout.addRound')}
            dimmed={!complete || saving}
            onPress={add}
          />
        </View>
      ) : null}

      <EditSetSheet
        target={editTarget?.target ?? null}
        unit={unit}
        onSave={saveEdit}
        onDelete={deleteEdit}
        onClose={() => setEditTarget(null)}
      />
      <MakeSupersetSheet
        visible={makeOpen}
        candidates={candidates}
        onMake={makeSuperset}
        onClose={() => setMakeOpen(false)}
      />
      <FinishSheet
        visible={finishOpen}
        startedAt={startedAt}
        loggedLater={workout.loggedLater}
        setCount={sets.length}
        failed={finishFailed}
        busy={finishBusy}
        onFinish={finish}
        onClose={() => {
          setFinishOpen(false);
          setFinishFailed(false);
        }}
      />
      <ConfirmSheet
        visible={discardOpen}
        title={t('workout.discardTitle')}
        message={sets.length > 0 ? t('workout.discardMessage', { sets: setCount }) : t('workout.discardEmpty')}
        confirmLabel={t('workout.discardConfirm')}
        cancelLabel={t('workout.keepGoing')}
        onConfirm={discard}
        onCancel={() => setDiscardOpen(false)}
      />
      <PhotoViewer uri={viewing} onClose={() => setViewing(null)} />
    </StackScreen>
  );
}

/** The timer (or a past workout's date and time) and the number of sets: it ticks on its own. */
function TimerRow({ startedAt, loggedLater, setCount }: { startedAt: Date; loggedLater: boolean; setCount: string }) {
  const { t } = useTranslation();
  const use24 = use24Hour();
  const now = useNow(!loggedLater);
  const timer = timerText(now.getTime() - startedAt.getTime());
  return (
    <View style={styles.timerRow}>
      {loggedLater ? (
        <AppText variant="sectionTitle" style={styles.grow}>
          {whenText(t, startedAt, now, use24)}
        </AppText>
      ) : (
        <AppText
          variant="bigNumber"
          accessibilityLabel={`${t('workout.timer')}, ${timer}`}
          style={[styles.grow, styles.ltr]}>
          {timer}
        </AppText>
      )}
      <AppText variant="label" muted>
        {setCount}
      </AppText>
    </View>
  );
}

function Notice({ text }: { text: string }) {
  const { colors } = useSettings();
  return (
    <AppText variant="label" accessibilityLiveRegion="polite" style={[styles.notice, { color: colors.danger }]}>
      {text}
    </AppText>
  );
}

/** The panel's steppers: big rows for one exercise; a name and a compact row each in a superset. */
function PanelFields({
  block,
  values,
  unit,
  nameOf,
  logsWeight,
  onChange,
}: {
  block: Block;
  values: SetInput[];
  unit: WeightUnit;
  nameOf: (e: Entry) => string;
  logsWeight: (e: Entry) => boolean;
  onChange: (index: number, next: SetInput) => void;
}) {
  const { height } = useWindowDimensions();
  if (block.kind === 'single') {
    return (
      <SetFields
        value={values[0] ?? { weight: '', reps: '' }}
        logsWeight={logsWeight(block.entry)}
        unit={unit}
        compact={false}
        onChange={(next) => onChange(0, next)}
      />
    );
  }
  return (
    <ScrollView style={{ maxHeight: height * 0.5 - 120 }} keyboardShouldPersistTaps="handled">
      <View style={styles.panelRows}>
        {block.entries.map((e, i) => (
          <View key={e.id} style={styles.panelRow}>
            <AppText numberOfLines={1}>{nameOf(e)}</AppText>
            <SetFields
              value={values[i] ?? { weight: '', reps: '' }}
              logsWeight={logsWeight(e)}
              unit={unit}
              compact
              onChange={(next) => onChange(i, next)}
            />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function ExerciseCard({
  exercise,
  sets,
  last,
  unit,
  isCurrent,
  onSelect,
  onPhoto,
  onEditSet,
}: {
  exercise?: Exercise;
  sets: SetRecord[];
  last?: SetRecord[];
  unit: WeightUnit;
  isCurrent: boolean;
  onSelect: () => void;
  onPhoto: (ex?: Exercise) => void;
  onEditSet: (set: SetRecord) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const name = exercise ? exerciseName(exercise, t) : '';
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: isCurrent ? colors.primary : 'transparent' },
      ]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isCurrent ? `${name}, ${t('workout.current')}` : name}
        accessibilityHint={isCurrent ? undefined : t('workout.makeCurrent')}
        onPress={onSelect}
        style={styles.cardHead}>
        <Thumb exercise={exercise} onPhoto={onPhoto} />
        <View style={styles.grow}>
          <AppText style={styles.name} numberOfLines={2}>
            {name}
          </AppText>
          {last && last.length > 0 ? (
            <AppText variant="label" muted numberOfLines={2}>
              {lastText(t, last, unit)}
            </AppText>
          ) : null}
        </View>
      </Pressable>
      {sets.length > 0 ? (
        <View style={[styles.setList, { borderTopColor: colors.border }]}>
          {sets.map((set) => (
            <Pressable
              key={set.id}
              accessibilityRole="button"
              onPress={() => onEditSet(set)}
              style={({ pressed }) => [styles.setRow, pressed && { backgroundColor: colors.surfaceRaised }]}>
              <AppText muted style={styles.grow}>
                {t('workout.setLabel', { number: set.position })}
              </AppText>
              <AppText style={styles.tabular}>{setText(t, set, unit)}</AppText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function SupersetCard({
  block,
  sets,
  exercises,
  unit,
  isCurrent,
  ungroupBlocked,
  onSelect,
  onPhoto,
  onUngroup,
  onEditRound,
}: {
  block: Extract<Block, { kind: 'superset' }>;
  sets: SetRecord[];
  exercises: Map<number, Exercise>;
  unit: WeightUnit;
  isCurrent: boolean;
  ungroupBlocked: boolean;
  onSelect: () => void;
  onPhoto: (ex?: Exercise) => void;
  onUngroup: () => void;
  onEditRound: (position: number) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const rounds = roundsOf(block, sets);
  const names = block.entries.map((e) => {
    const ex = exercises.get(e.exerciseId);
    return ex ? exerciseName(ex, t) : '';
  });
  return (
    <View
      style={[
        styles.card,
        styles.superset,
        {
          backgroundColor: colors.surface,
          borderColor: isCurrent ? colors.primary : 'transparent',
          borderStartColor: colors.primary,
        },
      ]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('routines.superset')}, ${names.join(t('routines.listSeparator'))}${isCurrent ? `, ${t('workout.current')}` : ''}`}
        accessibilityHint={isCurrent ? undefined : t('workout.makeCurrent')}
        onPress={onSelect}>
        <View style={styles.supersetHead}>
          <Badge tone="primary" label={t('routines.superset')} />
          <View style={styles.grow} />
          <Button
            kind="secondary"
            compact
            label={t('routines.ungroup')}
            dimmed={rounds.length > 0}
            onPress={onUngroup}
          />
        </View>
        {ungroupBlocked ? <Notice text={t('workout.ungroupBlocked')} /> : null}
        {block.entries.map((e, i) => (
          <View key={e.id} style={styles.memberRow}>
            <Thumb exercise={exercises.get(e.exerciseId)} onPhoto={onPhoto} size={40} />
            <AppText numberOfLines={2} style={[styles.grow, styles.name]}>
              {names[i]}
            </AppText>
          </View>
        ))}
      </Pressable>
      {rounds.length > 0 ? (
        <View style={[styles.setList, { borderTopColor: colors.border }]}>
          {rounds.map((round) => (
            <Pressable
              key={round.position}
              accessibilityRole="button"
              onPress={() => onEditRound(round.position)}
              style={({ pressed }) => [styles.roundRow, pressed && { backgroundColor: colors.surfaceRaised }]}>
              <AppText muted style={styles.roundLabel}>
                {t('workout.roundLabel', { number: round.position })}
              </AppText>
              <View style={styles.grow}>
                {round.sets.map((set, i) =>
                  set ? (
                    <View key={set.id} style={styles.roundLine}>
                      <AppText muted numberOfLines={1} style={styles.grow}>
                        {names[i]}
                      </AppText>
                      <AppText style={styles.tabular}>{setText(t, set, unit)}</AppText>
                    </View>
                  ) : null,
                )}
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** The exercise's picture; with a photo, tapping it opens the photo full size. */
function Thumb({
  exercise,
  onPhoto,
  size = 56,
}: {
  exercise?: Exercise;
  onPhoto: (ex?: Exercise) => void;
  size?: number;
}) {
  const { t } = useTranslation();
  if (!exercise) return <View style={{ width: size, height: size }} />;
  return (
    <Pressable
      disabled={!exercise.photoPath}
      accessibilityRole={exercise.photoPath ? 'imagebutton' : 'image'}
      accessibilityLabel={exercise.photoPath ? t('photos.openFull') : undefined}
      onPress={() => onPhoto(exercise)}>
      <ExerciseImage exercise={exercise} size={size} thumbnail />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  ltr: { writingDirection: 'ltr', textAlign: 'auto' },
  tabular: { fontVariant: ['tabular-nums'] },
  caps: { letterSpacing: 0.8 },
  name: { fontWeight: '600' },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: type.bigNumber.fontSize + spacing.md,
  },
  notice: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  list: { padding: spacing.lg, gap: spacing.sm },
  card: { borderRadius: radius.card, borderWidth: 2, overflow: 'hidden' },
  // The stripe is on the start edge: left in English, right in Arabic.
  superset: { borderStartWidth: 4 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  supersetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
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
  addRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  discardArea: { marginTop: spacing.xl, gap: spacing.sm },
  panel: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  panelRows: { gap: spacing.md },
  panelRow: { gap: spacing.xs },
});
