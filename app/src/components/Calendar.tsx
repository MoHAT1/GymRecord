// The History tab's month bar, calendar and month picker.
// Design: features/workout-history/02_design.md, "History tab", "Month picker" and "Notes for build".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { I18nManager, Pressable, StyleSheet, View } from 'react-native';

import { calendarWeeks, isFutureMonth, sameMonth, type Month } from '@/lib/history';
import { monthText, shortDateText } from '@/lib/workoutText';
import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing, touch } from '@/theme/tokens';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';

/** ‹ and › point back and forward in reading order: mirrored in Arabic. */
const mirror = I18nManager.isRTL ? { transform: [{ scaleX: -1 }] } : undefined;

/** An arrow button in a 48 × 48 area. Dimmed when it can't go further. */
function StepButton({
  direction,
  label,
  disabled,
  onPress,
}: {
  direction: 'back' | 'forward';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const { colors } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.step, disabled && styles.dimmed]}>
      <MaterialCommunityIcons
        name={direction === 'back' ? 'chevron-left' : 'chevron-right'}
        size={28}
        color={colors.text}
        style={mirror}
      />
    </Pressable>
  );
}

/** ‹ December 2026 ▾ ›: the month name opens the Month picker. › stops at this month. */
export function MonthBar({
  month,
  now,
  onChange,
  onOpenPicker,
}: {
  month: Month;
  now: Date;
  onChange: (step: -1 | 1) => void;
  onOpenPicker: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const name = monthText(t, month);
  const atLatest = isFutureMonth({ year: month.year, month: month.month + 1 }, now);
  return (
    <View style={styles.bar}>
      <StepButton direction="back" label={t('history.previousMonth')} disabled={false} onPress={() => onChange(-1)} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('history.chooseMonth', { month: name })}
        onPress={onOpenPicker}
        style={styles.barTitle}>
        <AppText variant="sectionTitle">{name}</AppText>
        <MaterialCommunityIcons name="menu-down" size={24} color={colors.textMuted} />
      </Pressable>
      <StepButton direction="forward" label={t('history.nextMonth')} disabled={atLatest} onPress={() => onChange(1)} />
    </View>
  );
}

/**
 * The month's days in 7 columns, Sunday first in every language (owner). Workout days have a dot
 * and can be tapped; today has a ring; the picked day is filled; days after today are faded.
 * The grid follows the layout direction, so Sunday is on the right in Arabic.
 */
export function Calendar({
  month,
  now,
  marked,
  selected,
  onSelect,
}: {
  month: Month;
  now: Date;
  marked: Set<number>;
  selected: number | null;
  onSelect: (day: number) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const weeks = calendarWeeks(month);
  const isThisMonth = sameMonth(month, { year: now.getFullYear(), month: now.getMonth() });
  const today = isThisMonth ? now.getDate() : null;

  return (
    <View style={styles.calendar}>
      <View style={styles.week} importantForAccessibility="no-hide-descendants">
        {[0, 1, 2, 3, 4, 5, 6].map((d) => (
          <View key={d} style={styles.cell}>
            <AppText variant="label" muted>
              {t(`dates.weekdayLetters.${d}`)}
            </AppText>
          </View>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((day, i) => {
            if (day === null) return <View key={`x${i}`} style={styles.cell} />;
            const has = marked.has(day);
            const picked = selected === day;
            const future = today !== null && day > today;
            const date = new Date(month.year, month.month, day);
            const dateText = shortDateText(t, date, now);
            return (
              <Pressable
                key={day}
                disabled={!has}
                accessibilityRole={has ? 'button' : 'text'}
                accessibilityState={has ? { selected: picked } : undefined}
                accessibilityLabel={has ? t('history.hasWorkout', { date: dateText }) : dateText}
                onPress={() => onSelect(day)}
                style={[styles.cell, future && styles.faded]}>
                <View
                  style={[
                    styles.day,
                    picked && { backgroundColor: colors.primary },
                    day === today && !picked && { borderWidth: 2, borderColor: colors.primary },
                  ]}>
                  <AppText style={[styles.dayNumber, picked && { color: colors.onPrimary }]}>{day}</AppText>
                </View>
                <View style={[styles.dot, has && { backgroundColor: colors.primary }]} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/**
 * Jump to any earlier month: a year bar and 12 month tiles. Months with workouts have a dot;
 * months after this one can't be picked; ‹ goes back to the year of the oldest workout.
 */
export function MonthPickerSheet({
  visible,
  month,
  now,
  oldestYear,
  monthsWithWorkouts,
  onPick,
  onClose,
}: {
  visible: boolean;
  month: Month;
  now: Date;
  oldestYear: number;
  monthsWithWorkouts: (year: number) => Set<number>;
  onPick: (m: Month) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      {visible ? (
        <MonthPickerContent
          month={month}
          now={now}
          oldestYear={oldestYear}
          monthsWithWorkouts={monthsWithWorkouts}
          onPick={onPick}
          onClose={onClose}
        />
      ) : null}
    </BottomSheet>
  );
}

function MonthPickerContent({
  month,
  now,
  oldestYear,
  monthsWithWorkouts,
  onPick,
  onClose,
}: {
  month: Month;
  now: Date;
  oldestYear: number;
  monthsWithWorkouts: (year: number) => Set<number>;
  onPick: (m: Month) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const [year, setYear] = useState(month.year);
  const dots = monthsWithWorkouts(year);
  const first = Math.min(oldestYear, month.year);

  return (
    <>
      <View style={styles.bar}>
        <StepButton
          direction="back"
          label={t('history.previousYear')}
          disabled={year <= first}
          onPress={() => setYear((y) => y - 1)}
        />
        <AppText variant="sectionTitle" style={styles.yearText}>
          {year}
        </AppText>
        <StepButton
          direction="forward"
          label={t('history.nextYear')}
          disabled={year >= now.getFullYear()}
          onPress={() => setYear((y) => y + 1)}
        />
      </View>
      <View style={styles.tiles}>
        {Array.from({ length: 12 }, (_, m) => {
          const future = isFutureMonth({ year, month: m }, now);
          const current = sameMonth({ year, month: m }, month);
          const name = t(`dates.monthsShort.${m}`);
          return (
            <Pressable
              key={m}
              accessibilityRole="button"
              accessibilityLabel={monthText(t, { year, month: m })}
              accessibilityState={{ disabled: future, selected: current }}
              disabled={future}
              onPress={() => onPick({ year, month: m })}
              style={[
                styles.tile,
                { backgroundColor: current ? colors.primary : colors.surfaceRaised },
                future && styles.dimmed,
              ]}>
              <AppText numberOfLines={1} style={current ? { color: colors.onPrimary } : undefined}>
                {name}
              </AppText>
              <View
                style={[
                  styles.dot,
                  dots.has(m) && { backgroundColor: current ? colors.onPrimary : colors.primary },
                ]}
              />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.buttons}>
        <Button kind="secondary" label={t('common.cancel')} onPress={onClose} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  barTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: touch.min,
    paddingHorizontal: spacing.sm,
  },
  step: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  dimmed: { opacity: 0.45 },
  faded: { opacity: 0.45 },
  calendar: { gap: 2 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, minHeight: 48, minWidth: 44, alignItems: 'center', justifyContent: 'center', gap: 2 },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dayNumber: { fontVariant: ['tabular-nums'] },
  dot: { width: 6, height: 6, borderRadius: 3 },
  yearText: { fontVariant: ['tabular-nums'] },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  tile: {
    width: '23%',
    flexGrow: 1,
    minHeight: 48,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: spacing.xs,
  },
  buttons: { gap: spacing.sm, marginTop: spacing.sm },
});
