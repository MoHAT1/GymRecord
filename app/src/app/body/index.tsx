// Body tab: the latest weight, body fat, lean muscle mass and height (with the change since the
// entry before and the goal), BMI, and the body composition pie.
// Design: features/body-metrics/02_design.md, "Body tab".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { PieChart } from '@/components/PieChart';
import { Screen } from '@/components/Screen';
import { getGoalWeight, listBodyEntries } from '@/db/bodyRepo';
import { useFocusLoad } from '@/db/useExercises';
import {
  METRIC_TYPES,
  bmiOf,
  bmiText,
  changeSince,
  compositionOf,
  goalStatus,
  latestOf,
  type BodyEntry,
  type MetricType,
  type Units,
} from '@/lib/body';
import {
  amountText,
  entryValueText,
  missingText,
  sinceDateText,
  tileWhenText,
  weightAmountText,
} from '@/lib/bodyText';
import { use24Hour } from '@/lib/clock';
import { formatConverted, type Weight } from '@/lib/units';
import { shownWeight } from '@/lib/workout';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing } from '@/theme/tokens';

async function loadBody() {
  const [entries, goal] = await Promise.all([listBodyEntries(), getGoalWeight()]);
  return { entries, goal };
}

const ARROWS = { up: '▲', down: '▼' } as const;

export default function BodyScreen() {
  const { t } = useTranslation();
  const { colors, settings } = useSettings();
  const router = useRouter();
  // Loads again whenever the tab comes into view: logged, edited or deleted entries, a new goal
  // and a unit change show straight away.
  const { state, retry } = useFocusLoad(loadBody);
  const units: Units = { weightUnit: settings.weightUnit, heightUnit: settings.heightUnit };

  const log = (focus?: MetricType) => router.push({ pathname: '/body/log', params: focus ? { focus } : {} });
  const logButton = <Button compact icon="plus" label={t('body.log')} onPress={() => log()} />;

  if (state.status === 'loading') {
    return (
      <Screen title={t('tabs.body')}>
        <DelayedSpinner />
      </Screen>
    );
  }
  if (state.status === 'error') {
    return (
      <Screen title={t('tabs.body')}>
        <EmptyState title={t('body.loadFailed')} action={{ label: t('common.tryAgain'), onPress: retry }} />
      </Screen>
    );
  }
  const { entries, goal } = state.data;
  if (entries.length === 0) {
    return (
      <Screen title={t('tabs.body')} headerAction={logButton}>
        <EmptyState
          icon={<MaterialCommunityIcons name="human" size={48} color={colors.textMuted} />}
          title={t('body.emptyTitle')}
          message={t('body.emptyMessage')}
          action={{ label: t('body.logMeasurement'), onPress: () => log() }}
        />
      </Screen>
    );
  }

  const rows: MetricType[][] = [METRIC_TYPES.slice(0, 2), METRIC_TYPES.slice(2)];
  return (
    <Screen title={t('tabs.body')} headerAction={logButton}>
      <ScrollView style={styles.fill} contentContainerStyle={styles.list}>
        {rows.map((row) => (
          <View key={row.join()} style={styles.tiles}>
            {row.map((type) => (
              <MetricTile
                key={type}
                type={type}
                entries={entries}
                units={units}
                goal={type === 'weight' ? goal : null}
                onPress={(hasEntries) => (hasEntries ? router.push(`/body/${type}`) : log(type))}
              />
            ))}
          </View>
        ))}
        <BmiCard entries={entries} units={units} onLog={() => log()} />
        <CompositionCard entries={entries} units={units} onLog={() => log()} />
      </ScrollView>
    </Screen>
  );
}

/** Label and chevron; the latest value; when; the change since the entry before; the goal. */
function MetricTile({
  type,
  entries,
  units,
  goal,
  onPress,
}: {
  type: MetricType;
  entries: BodyEntry[];
  units: Units;
  goal: Weight | null;
  onPress: (hasEntries: boolean) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const use24 = use24Hour();
  const now = new Date();
  const latest = latestOf(entries, type);
  const change = changeSince(entries, type, units);
  const label = t(`body.tileNames.${type}`);
  const value = latest ? entryValueText(t, latest, units) : '–';
  const when = latest ? tileWhenText(t, latest.measuredAt, now, use24) : t('body.notLogged');
  const changeText = !change
    ? null
    : change.direction === 'same'
      ? t('body.noChangeSince', { date: sinceDateText(t, change.since.measuredAt) })
      : t('body.changeSince', {
          arrow: ARROWS[change.direction],
          amount: amountText(t, type, change.amount, units),
          date: sinceDateText(t, change.since.measuredAt),
        });
  let goalText: string | null = null;
  let reached = false;
  if (goal) {
    const goalValue = t('body.valueUnit', { value: shownWeight(goal, units.weightUnit), unit: t(`units.${units.weightUnit}`) });
    const status = goalStatus(goal, entries, units);
    reached = status.kind === 'reached';
    goalText =
      status.kind === 'reached'
        ? t('body.goalReached')
        : status.kind === 'noWeight'
          ? t('body.goalOnly', { goal: goalValue })
          : t(status.kind === 'lose' ? 'body.goalToLose' : 'body.goalToGain', {
              goal: goalValue,
              amount: weightAmountText(t, status.amount, units),
            });
  }
  const a11y = [label, value, when, changeText, goalText].filter(Boolean).join(', ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => onPress(latest !== null)}
      style={({ pressed }) => [styles.tile, { backgroundColor: pressed ? colors.surfaceRaised : colors.surface }]}>
      <View style={styles.tileTop}>
        <AppText variant="label" muted numberOfLines={1} style={styles.grow}>
          {label}
        </AppText>
        <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textMuted} style={styles.chevron} />
      </View>
      <AppText variant="bigNumber" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
        {value}
      </AppText>
      <AppText variant="label" muted>
        {when}
      </AppText>
      {changeText ? (
        <AppText variant="label" muted style={styles.tabular}>
          {changeText}
        </AppText>
      ) : null}
      {goalText ? (
        <AppText variant="label" style={[styles.tabular, { color: reached ? colors.success : colors.text }]}>
          {goalText}
        </AppText>
      ) : null}
    </Pressable>
  );
}

/** BMI from the latest weight and height, the number only (owner). */
function BmiCard({ entries, units, onLog }: { entries: BodyEntry[]; units: Units; onLog: () => void }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const result = bmiOf(entries);
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <AppText variant="label" muted accessibilityRole="header">
        {t('body.bmi')}
      </AppText>
      {result.kind === 'ok' ? (
        <>
          <AppText variant="bigNumber">{bmiText(result.bmi)}</AppText>
          <AppText variant="label" muted style={styles.tabular}>
            {t('body.bmiFrom', {
              weight: entryValueText(t, result.weight, units),
              height: entryValueText(t, result.height, units),
            })}
          </AppText>
        </>
      ) : (
        <View style={styles.needs}>
          <AppText muted style={styles.grow}>
            {t('body.bmiNeeds', { what: missingText(t, result.missing) })}
          </AppText>
          <Button kind="secondary" compact label={t('body.log')} onPress={onLog} />
        </View>
      )}
    </View>
  );
}

/** The latest weight as fat (yellow), lean muscle (red) and the rest (blue) (owner). */
function CompositionCard({ entries, units, onLog }: { entries: BodyEntry[]; units: Units; onLog: () => void }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const result = compositionOf(entries, units);
  const now = new Date();

  // "BODY COMPOSITION · TODAY" (or its date) when the three latest entries share a day; otherwise
  // the plain title, with each entry's date under it.
  let heading = t('body.compositionTitle');
  let dates: string | null = null;
  if (result.kind === 'ok') {
    const { weight, bodyFat, lean } = result.entries;
    const days = [weight, bodyFat, lean].map((e) => new Date(e.measuredAt).toDateString());
    const sameDay = days.every((d) => d === days[0]);
    if (sameDay) {
      const isToday = days[0] === now.toDateString();
      heading = t('body.compositionHeading', {
        date: isToday ? t('body.todayUpper') : sinceDateText(t, weight.measuredAt),
      });
    } else {
      dates = t('body.compositionDates', {
        weight: sinceDateText(t, weight.measuredAt),
        bodyFat: sinceDateText(t, bodyFat.measuredAt),
        lean: sinceDateText(t, lean.measuredAt),
      });
    }
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <AppText variant="label" muted accessibilityRole="header">
        {heading}
      </AppText>
      {dates ? (
        <AppText variant="label" muted>
          {dates}
        </AppText>
      ) : null}
      {result.kind === 'ok' ? (
        <PieChart
          center={weightAmountText(t, result.weight, units)}
          slices={[
            {
              label: t('body.slices.fat'),
              detail: t('body.sliceDetail', {
                percent: formatConverted(result.fatPercent),
                value: weightAmountText(t, result.fat, units),
              }),
              fraction: result.fat / result.weight,
              color: colors.chartFat,
            },
            {
              label: t('body.slices.muscle'),
              detail: t('body.sliceDetail', {
                percent: formatConverted(result.leanPercent),
                value: weightAmountText(t, result.lean, units),
              }),
              fraction: result.lean / result.weight,
              color: colors.chartMuscle,
            },
            {
              label: t('body.slices.other'),
              detail: t('body.sliceDetail', {
                percent: formatConverted(result.otherPercent),
                value: weightAmountText(t, result.other, units),
              }),
              fraction: result.other / result.weight,
              color: colors.chartOther,
            },
          ]}
        />
      ) : result.kind === 'doesNotFit' ? (
        <AppText muted>{t('body.doesNotFit')}</AppText>
      ) : (
        <View style={styles.needs}>
          <AppText muted style={styles.grow}>
            {t('body.compositionNeeds', { what: missingText(t, result.missing) })}
          </AppText>
          <Button kind="secondary" compact label={t('body.log')} onPress={onLog} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { gap: spacing.md, paddingBottom: spacing.lg },
  tiles: { flexDirection: 'row', gap: spacing.md },
  tile: { flex: 1, borderRadius: radius.card, padding: spacing.md, gap: spacing.xs },
  tileTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  card: { borderRadius: radius.card, padding: spacing.lg, gap: spacing.sm },
  needs: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  grow: { flex: 1 },
  tabular: { fontVariant: ['tabular-nums'] },
  // The chevron points forward: to the left in Arabic.
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
});
