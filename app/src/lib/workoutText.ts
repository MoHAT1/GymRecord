// Workout text in the current language: sets, the "Last" line, dates and times.
// Western digits always (product principle); the words come from the translation files.
import type { TFunction } from 'i18next';

import { durationParts, sameDay, type Month } from './history';
import type { WeightUnit } from './units';
import { clockText, dateLabel, lastGroups, shownWeight, type SetRecord } from './workout';

type Translate = TFunction;

/** "60 kg × 8", or "12 reps" for a reps-only set. */
export function setText(t: Translate, set: Pick<SetRecord, 'weight' | 'reps'>, unit: WeightUnit): string {
  if (!set.weight) return t('workout.repsCount', { count: set.reps });
  return t('workout.weightReps', {
    weight: shownWeight(set.weight, unit),
    unit: t(`units.${unit}`),
    reps: set.reps,
  });
}

/** "80 kg × 8, 8, 6 · 75 kg × 6", or "12, 10, 8 reps". */
export function lastText(t: Translate, sets: SetRecord[], unit: WeightUnit): string {
  const separator = t('routines.listSeparator');
  const groups = lastGroups(sets, unit).map((g) => {
    const reps = g.reps.join(separator);
    return g.weight === null
      ? t('workout.repsList', { reps })
      : t('workout.weightReps', { weight: g.weight, unit: t(`units.${unit}`), reps });
  });
  return t('workout.last', { sets: groups.join(' · ') });
}

/** "Today", "Yesterday", "Tuesday", or "Thu 10 Dec" (with the year if it isn't this year). */
export function dayText(t: Translate, date: Date, now: Date): string {
  const label = dateLabel(date, now);
  switch (label.kind) {
    case 'today':
      return t('dates.today');
    case 'yesterday':
      return t('dates.yesterday');
    case 'weekday':
      return t(`dates.weekdays.${label.weekday}`);
    case 'date':
      return fullDate(t, date, label.year !== null);
  }
}

function fullDate(t: Translate, date: Date, withYear: boolean): string {
  const parts = {
    weekday: t(`dates.weekdaysShort.${date.getDay()}`),
    day: date.getDate(),
    month: t(`dates.monthsShort.${date.getMonth()}`),
    year: date.getFullYear(),
  };
  return withYear ? t('dates.dayMonthYear', parts) : t('dates.dayMonth', parts);
}

/** The Date row: "Yesterday, Thu 17 Dec", or just "Thu 10 Dec" for older dates. */
export function dateRowText(t: Translate, date: Date, now: Date): string {
  const label = dateLabel(date, now);
  const full = fullDate(t, date, label.kind === 'date' && label.year !== null);
  return label.kind === 'date' ? full : t('dates.labelAndDate', { label: dayText(t, date, now), date: full });
}

/** "18:00", or "6:00 PM" on a 12-hour phone. */
export function timeText(t: Translate, date: Date, use24Hour: boolean): string {
  const { time, period } = clockText(date, use24Hour);
  return period ? t('dates.timeWithPeriod', { time, period: t(`dates.${period}`) }) : time;
}

/** "Yesterday, 18:00": when a past-date workout started. */
export function whenText(t: Translate, date: Date, now: Date, use24Hour: boolean): string {
  return t('dates.dayAndTime', { day: dayText(t, date, now), time: timeText(t, date, use24Hour) });
}

// ---- History (features/workout-history) ----

/** "December 2026". */
export function monthText(t: Translate, m: Month): string {
  return t('dates.monthYear', { month: t(`dates.months.${m.month}`), year: m.year });
}

/** "Fri 18 Dec", with the year when it isn't this year's. */
export function shortDateText(t: Translate, date: Date, now: Date): string {
  return fullDate(t, date, date.getFullYear() !== now.getFullYear());
}

/** "Fri 18 Dec 2026". */
export function longDateText(t: Translate, date: Date): string {
  return fullDate(t, date, true);
}

/** "58 min", "1 h 12 min" or "2 h". */
export function durationText(t: Translate, start: Date, end: Date): string {
  const { hours, minutes } = durationParts(start, end);
  if (hours === 0) return t('workout.minutes', { count: minutes });
  if (minutes === 0) return t('history.hours', { count: hours });
  return t('history.hoursMinutes', {
    hours: t('history.hours', { count: hours }),
    minutes: t('workout.minutes', { count: minutes }),
  });
}

/** "18:05 – 19:17", or "23:30 – Sat 19 Dec 00:40" when it ends on a later day. */
export function timeRangeText(t: Translate, start: Date, end: Date, use24Hour: boolean, now: Date): string {
  const endText = sameDay(start, end)
    ? timeText(t, end, use24Hour)
    : t('history.dateAndTime', { date: shortDateText(t, end, now), time: timeText(t, end, use24Hour) });
  return t('history.timeRange', { start: timeText(t, start, use24Hour), end: endText });
}

/** "3 exercises · 7 sets". */
export function countsText(t: Translate, exercises: number, sets: number): string {
  return `${t('routines.exerciseCount', { count: exercises })} · ${t('workout.setCount', { count: sets })}`;
}

// ---- Progress (features/progress-charts) ----

/** "13 Dec": a week's bar label and a week's first day. */
export function dayMonthText(t: Translate, date: Date): string {
  return t('dates.dayMonthShort', { day: date.getDate(), month: t(`dates.monthsShort.${date.getMonth()}`) });
}

/** "17 Dec 2026": a record's date. */
export function dayMonthYearText(t: Translate, date: Date): string {
  return t('dates.dayMonthYearShort', {
    day: date.getDate(),
    month: t(`dates.monthsShort.${date.getMonth()}`),
    year: date.getFullYear(),
  });
}

/** A week, Sunday to Saturday: "13–19 Dec", or "29 Nov – 5 Dec" across two months. */
export function weekRangeText(t: Translate, start: Date, end: Date): string {
  if (start.getMonth() === end.getMonth()) {
    return t('progress.daysInMonth', {
      start: start.getDate(),
      end: end.getDate(),
      month: t(`dates.monthsShort.${end.getMonth()}`),
    });
  }
  return t('progress.daySpan', { start: dayMonthText(t, start), end: dayMonthText(t, end) });
}
