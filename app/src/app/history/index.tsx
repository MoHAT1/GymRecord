// History tab: a month at a time, with a calendar of the days you trained and the month's
// finished workouts, newest first. Design: features/workout-history/02_design.md, "History tab".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Calendar, MonthBar, MonthPickerSheet } from '@/components/Calendar';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { useFocusLoad } from '@/db/useExercises';
import { listFinishedWorkouts } from '@/db/workoutRepo';
import { use24Hour } from '@/lib/clock';
import {
  addMonths,
  isFutureMonth,
  markedDays,
  monthOf,
  monthsWithWorkouts,
  oldestYear,
  workoutsInMonth,
  workoutsOnDay,
  type Month,
  type WorkoutSummary,
} from '@/lib/history';
import { countsText, durationText, monthText, shortDateText, timeText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing, touch } from '@/theme/tokens';

export default function HistoryScreen() {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const router = useRouter();
  // Loads again whenever the tab comes into view, so a finished, edited or deleted workout shows.
  const { state, retry } = useFocusLoad(listFinishedWorkouts);
  const [month, setMonth] = useState<Month>(() => monthOf(new Date()));
  const [day, setDay] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const now = new Date();

  const all = state.status === 'ready' ? state.data : [];

  const showMonth = (m: Month) => {
    if (isFutureMonth(m, new Date())) return;
    setMonth(m);
    setDay(null);
  };

  if (state.status === 'loading') {
    return (
      <Screen title={t('tabs.history')}>
        <DelayedSpinner />
      </Screen>
    );
  }
  if (state.status === 'error') {
    return (
      <Screen title={t('tabs.history')}>
        <EmptyState title={t('history.loadFailed')} action={{ label: t('common.tryAgain'), onPress: retry }} />
      </Screen>
    );
  }
  if (all.length === 0) {
    return (
      <Screen title={t('tabs.history')}>
        <EmptyState
          icon={<MaterialCommunityIcons name="history" size={48} color={colors.textMuted} />}
          title={t('history.emptyTitle')}
          message={t('history.emptyMessage')}
          action={{ label: t('history.goToWorkout'), onPress: () => router.navigate('/') }}
        />
      </Screen>
    );
  }

  const monthList = workoutsInMonth(all, month);
  const marked = markedDays(all, month);
  // A picked day stays picked while it still has a workout (e.g. after one is deleted).
  const picked = day !== null && marked.has(day) ? day : null;
  const shown = picked === null ? monthList : workoutsOnDay(monthList, picked);

  return (
    <Screen title={t('tabs.history')}>
      <ScrollView style={styles.fill} contentContainerStyle={styles.list}>
        <MonthBar
          month={month}
          now={now}
          onChange={(step) => showMonth(addMonths(month, step))}
          onOpenPicker={() => setPickerOpen(true)}
        />
        <Calendar
          month={month}
          now={now}
          marked={marked}
          selected={picked}
          onSelect={(d) => setDay((current) => (current === d ? null : d))}
        />
        {picked !== null ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('history.showWholeMonth')}
            onPress={() => setDay(null)}
            style={[styles.chip, { backgroundColor: colors.surfaceRaised }]}>
            <AppText>{shortDateText(t, new Date(month.year, month.month, picked), now)}</AppText>
            <MaterialCommunityIcons name="close" size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
        {shown.length === 0 ? (
          <AppText muted style={styles.emptyMonth}>
            {t('history.emptyMonth', { month: monthText(t, month) })}
          </AppText>
        ) : (
          shown.map((w) => (
            <WorkoutCard key={w.id} workout={w} now={now} onPress={() => router.push(`/history/${w.id}`)} />
          ))
        )}
      </ScrollView>
      <MonthPickerSheet
        visible={pickerOpen}
        month={month}
        now={now}
        oldestYear={oldestYear(all, now)}
        monthsWithWorkouts={(year) => monthsWithWorkouts(all, year)}
        onPick={(m) => {
          setPickerOpen(false);
          showMonth(m);
        }}
        onClose={() => setPickerOpen(false)}
      />
    </Screen>
  );
}

/** Title; "Fri 18 Dec · 18:05 · 1 h 12 min"; "3 exercises · 7 sets"; chevron. */
function WorkoutCard({ workout, now, onPress }: { workout: WorkoutSummary; now: Date; onPress: () => void }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const use24 = use24Hour();
  const start = new Date(workout.startedAt);
  const end = new Date(workout.endedAt);
  const when = [shortDateText(t, start, now), timeText(t, start, use24), durationText(t, start, end)].join(' · ');
  const counts = countsText(t, workout.exerciseCount, workout.setCount);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${workout.title}, ${when}, ${counts}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: pressed ? colors.surfaceRaised : colors.surface },
      ]}>
      <View style={styles.cardText}>
        <AppText variant="sectionTitle" numberOfLines={2}>
          {workout.title}
        </AppText>
        <AppText variant="label" muted>
          {when}
        </AppText>
        <AppText variant="label">{counts}</AppText>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} style={styles.chevron} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { gap: spacing.md, paddingBottom: spacing.lg },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    minHeight: touch.min,
    paddingHorizontal: spacing.md,
    borderRadius: radius.button,
  },
  emptyMonth: { textAlign: 'center', paddingVertical: spacing.lg },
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
