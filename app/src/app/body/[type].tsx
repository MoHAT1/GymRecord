// A metric's screen: every entry, newest first, each opening the Edit entry sheet. Weight also has
// its goal card, the bodyweight line chart (with the goal as a dashed line) and the range control.
// Design: features/body-metrics/02_design.md, "Weight screen" and "Body fat, Lean muscle mass and
// Height screens".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { AppText } from '@/components/AppText';
import { EditEntrySheet, GoalSheet, type EntryChange } from '@/components/BodySheets';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { LineChart } from '@/components/LineChart';
import { SegmentedControl } from '@/components/SegmentedControl';
import { StackScreen } from '@/components/StackScreen';
import {
  deleteBodyEntry,
  getGoalWeight,
  listBodyEntries,
  setGoalWeight,
  updateBodyEntry,
} from '@/db/bodyRepo';
import { useFocusLoad } from '@/db/useExercises';
import {
  entriesOf,
  goalStatus,
  isMetricType,
  latestOf,
  shownNumber,
  type BodyEntry,
  type MetricType,
  type Units,
} from '@/lib/body';
import { entryValueText, entryWhenText, weightAmountText } from '@/lib/bodyText';
import { use24Hour } from '@/lib/clock';
import {
  DEFAULT_RANGE,
  RANGES,
  groupedNumber,
  rangeStart,
  timeDomain,
  timeTicks,
  valueScale,
  type Range,
} from '@/lib/progress';
import { convertWeight, type Weight } from '@/lib/units';
import { shownWeight } from '@/lib/workout';
import { dayMonthText, longDateText, timeText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing } from '@/theme/tokens';

async function loadMetric() {
  const [entries, goal] = await Promise.all([listBodyEntries(), getGoalWeight()]);
  return { entries, goal };
}

export default function MetricScreen() {
  const { type: param } = useLocalSearchParams<{ type: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const { state, retry, reload } = useFocusLoad(loadMetric);
  const back = () => router.back();

  if (!isMetricType(param)) {
    return (
      <StackScreen onBack={back}>
        <EmptyState title={t('body.loadFailed')} />
      </StackScreen>
    );
  }
  const type = param;
  const title = t(`body.names.${type}`);
  const logButton = (
    <Button
      compact
      icon="plus"
      label={t('body.log')}
      onPress={() => router.push({ pathname: '/body/log', params: { focus: type } })}
    />
  );

  if (state.status === 'loading') {
    return (
      <StackScreen title={title} onBack={back}>
        <DelayedSpinner />
      </StackScreen>
    );
  }
  if (state.status === 'error') {
    return (
      <StackScreen title={title} onBack={back}>
        <EmptyState title={t('body.loadFailed')} action={{ label: t('common.tryAgain'), onPress: retry }} />
      </StackScreen>
    );
  }
  return (
    <StackScreen title={title} onBack={back} headerAction={logButton}>
      <Metric
        type={type}
        entries={state.data.entries}
        goal={state.data.goal}
        reload={reload}
        onLog={() => router.push({ pathname: '/body/log', params: { focus: type } })}
      />
    </StackScreen>
  );
}

function Metric({
  type,
  entries: all,
  goal,
  reload,
  onLog,
}: {
  type: MetricType;
  entries: BodyEntry[];
  goal: Weight | null;
  reload: () => void;
  onLog: () => void;
}) {
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const units: Units = { weightUnit: settings.weightUnit, heightUnit: settings.heightUnit };
  const use24 = use24Hour();
  const [editing, setEditing] = useState<BodyEntry | null>(null);
  const [editFailed, setEditFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<BodyEntry | null>(null);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalFailed, setGoalFailed] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);

  const now = new Date();
  const entries = entriesOf(all, type);

  const openEdit = (entry: BodyEntry) => {
    setEditFailed(false);
    setSheetKey((k) => k + 1);
    setEditing(entry);
  };
  const saveEdit = async (change: EntryChange | null) => {
    if (!editing) return;
    if (!change) {
      setEditing(null);
      return;
    }
    try {
      await updateBodyEntry(editing.id, change);
      setEditing(null);
      reload();
    } catch {
      setEditFailed(true);
    }
  };
  const doDelete = async () => {
    const entry = confirmDelete;
    setConfirmDelete(null);
    if (!entry) return;
    setDeleteFailed(false);
    try {
      await deleteBodyEntry(entry.id);
      reload();
    } catch {
      setDeleteFailed(true);
    }
  };
  const saveGoal = async (next: Weight | null) => {
    try {
      await setGoalWeight(next);
      setGoalOpen(false);
      reload();
    } catch {
      setGoalFailed(true);
    }
  };
  const latestWeight = latestOf(all, 'weight');

  return (
    <>
      <ScrollView contentContainerStyle={styles.list}>
        {type === 'weight' ? (
          <GoalCard
            goal={goal}
            entries={all}
            units={units}
            onOpen={() => {
              setGoalFailed(false);
              setSheetKey((k) => k + 1);
              setGoalOpen(true);
            }}
          />
        ) : null}
        {deleteFailed ? (
          <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
            {t('body.deleteFailed')}
          </AppText>
        ) : null}
        {entries.length === 0 ? (
          <View style={styles.empty}>
            <EmptyState title={t(`body.emptyMetric.${type}`)} action={{ label: t(`body.logMetric.${type}`), onPress: onLog }} />
          </View>
        ) : (
          <>
            {type === 'weight' ? (
              <WeightChart entries={entries} goal={goal} units={units} onEdit={openEdit} />
            ) : null}
            <AppText variant="label" muted accessibilityRole="header" style={styles.heading}>
              {t('body.entriesHeading', { count: entries.length })}
            </AppText>
            <View style={[styles.card, { backgroundColor: colors.surface }]}>
              {entries.map((entry, i) => {
                const value = entryValueText(t, entry, units);
                const when = entryWhenText(t, entry.measuredAt, now, use24);
                return (
                  <Pressable
                    key={entry.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${value}, ${when}`}
                    onPress={() => openEdit(entry)}
                    style={({ pressed }) => [
                      styles.row,
                      i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
                      pressed && { backgroundColor: colors.surfaceRaised },
                    ]}>
                    <View style={styles.grow}>
                      <AppText style={styles.tabular}>{value}</AppText>
                      <AppText variant="label" muted>
                        {when}
                      </AppText>
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} style={styles.chevron} />
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
      {editing ? (
        <EditEntrySheet
          key={`e${sheetKey}`}
          entry={editing}
          units={units}
          failed={editFailed}
          onSave={saveEdit}
          onDelete={() => {
            setConfirmDelete(editing);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      ) : null}
      <ConfirmSheet
        visible={confirmDelete !== null}
        title={t('body.deleteTitle')}
        message={
          confirmDelete
            ? t('body.deleteMessage', {
                value: entryValueText(t, confirmDelete, units),
                when: entryWhenText(t, confirmDelete.measuredAt, now, use24),
              })
            : undefined
        }
        confirmLabel={t('body.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete(null)}
      />
      {goalOpen ? (
        <GoalSheet
          key={`g${sheetKey}`}
          goal={goal}
          latestText={latestWeight ? entryValueText(t, latestWeight, units) : null}
          failed={goalFailed}
          onSave={(g) => saveGoal(g)}
          onRemove={() => saveGoal(null)}
          onClose={() => setGoalOpen(false)}
        />
      ) : null}
    </>
  );
}

/** "Goal 78 kg · 4.4 kg to lose" and Change goal, or Set goal. */
function GoalCard({
  goal,
  entries,
  units,
  onOpen,
}: {
  goal: Weight | null;
  entries: BodyEntry[];
  units: Units;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  if (!goal) {
    return (
      <View style={[styles.card, styles.goal, { backgroundColor: colors.surface }]}>
        <AppText muted style={styles.grow}>
          {t('body.goalHint')}
        </AppText>
        <Button kind="secondary" compact label={t('body.setGoal')} onPress={onOpen} />
      </View>
    );
  }
  const goalValue = t('body.valueUnit', { value: shownWeight(goal, units.weightUnit), unit: t(`units.${units.weightUnit}`) });
  const status = goalStatus(goal, entries, units);
  const text =
    status.kind === 'reached'
      ? `${t('body.goalOnly', { goal: goalValue })} · ${t('body.goalReached')}`
      : status.kind === 'noWeight'
        ? t('body.goalOnly', { goal: goalValue })
        : t(status.kind === 'lose' ? 'body.goalToLose' : 'body.goalToGain', {
            goal: goalValue,
            amount: weightAmountText(t, status.amount, units),
          });
  return (
    <View style={[styles.card, styles.goal, { backgroundColor: colors.surface }]}>
      <AppText style={[styles.grow, styles.tabular, status.kind === 'reached' && { color: colors.success }]}>{text}</AppText>
      <Button kind="secondary" compact label={t('body.changeGoal')} onPress={onOpen} />
    </View>
  );
}

/** Bodyweight over time: one point per entry, the goal as a dashed line, the range control. */
function WeightChart({
  entries,
  goal,
  units,
  onEdit,
}: {
  entries: BodyEntry[];
  goal: Weight | null;
  units: Units;
  onEdit: (entry: BodyEntry) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const use24 = use24Hour();
  const [range, setRange] = useState<Range>(DEFAULT_RANGE);
  // The picked entry; null is the newest in range. It resets when the screen comes back.
  const [pickedId, setPickedId] = useState<number | null>(null);
  useFocusEffect(useCallback(() => setPickedId(null), []));

  const now = new Date();
  const oldestFirst = [...entries].reverse();
  const start = rangeStart(range, now);
  const shown = start ? oldestFirst.filter((e) => Date.parse(e.measuredAt) >= start.getTime()) : oldestFirst;
  const found = shown.findIndex((e) => e.id === pickedId);
  const selected = found >= 0 ? found : shown.length - 1;
  const picked = shown[selected];
  const goalValue = goal ? convertWeight(goal.value, goal.unit, units.weightUnit) : null;
  const values = shown.map((e) => shownNumber(e, units));
  const scale = valueScale(goalValue === null ? values : [...values, goalValue], false);
  const domain = timeDomain(oldestFirst.length ? Date.parse(oldestFirst[0].measuredAt) : null, range, now);
  const ticks = timeTicks(domain.from, domain.to, range).map((d) => ({
    at: d.getTime(),
    label: range === '1M' ? dayMonthText(t, d) : t(`dates.monthsShort.${d.getMonth()}`),
  }));
  const whenOf = (e: BodyEntry) => {
    const date = new Date(e.measuredAt);
    return t('body.entryWhen', { date: longDateText(t, date), time: timeText(t, date, use24) });
  };

  const changeRange = (r: Range) => {
    setRange(r);
    setPickedId(null);
  };

  return (
    <>
      <View style={[styles.card, styles.chartCard, { backgroundColor: colors.surface }]}>
        {shown.length === 0 ? (
          <View style={styles.emptyRange}>
            <AppText muted style={styles.center}>
              {t(`body.emptyRange.${range}`)}
            </AppText>
            <Button kind="secondary" compact label={t('progress.showAll')} onPress={() => changeRange('All')} />
          </View>
        ) : (
          <>
            <View style={styles.chart}>
              <LineChart
                points={shown.map((e) => ({
                  at: Date.parse(e.measuredAt),
                  value: shownNumber(e, units),
                  accessibilityLabel: t('body.pointA11y', { date: whenOf(e), value: entryValueText(t, e, units) }),
                }))}
                domain={domain}
                scale={scale}
                formatValue={groupedNumber}
                unitLabel={t(`units.${units.weightUnit}`)}
                timeTicks={ticks}
                selected={selected}
                onSelect={(i) => setPickedId(shown[i].id)}
                accessibilityLabel={t('body.chartA11y', { point: picked ? whenOf(picked) : '' })}
                reference={goalValue === null ? undefined : { value: goalValue, label: t('body.goalLine') }}
              />
            </View>
            {picked ? (
              <View style={[styles.panel, { borderTopColor: colors.border }]}>
                <AppText style={styles.bold} accessibilityLiveRegion="polite">
                  {whenOf(picked)}
                </AppText>
                <AppText style={styles.tabular}>{entryValueText(t, picked, units)}</AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => onEdit(picked)}
                  style={({ pressed }) => [styles.openRow, pressed && { backgroundColor: colors.surfaceRaised }]}>
                  <AppText style={[styles.grow, styles.bold, { color: colors.primary }]}>{t('body.editEntry')}</AppText>
                  <MaterialCommunityIcons name="chevron-right" size={22} color={colors.primary} style={styles.chevron} />
                </Pressable>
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
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  card: { borderRadius: radius.card, overflow: 'hidden' },
  goal: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  chartCard: {},
  chart: { paddingHorizontal: spacing.sm, paddingTop: spacing.md },
  emptyRange: { padding: spacing.xl, gap: spacing.md, alignItems: 'center' },
  empty: { minHeight: 240 },
  center: { textAlign: 'center' },
  panel: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.xs },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    marginHorizontal: -spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  heading: { marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, minHeight: 64 },
  grow: { flex: 1 },
  bold: { fontWeight: '700' },
  tabular: { fontVariant: ['tabular-nums'] },
  // The chevron points forward: to the left in Arabic.
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
});
