// Workout text in the current language: sets, the "Last" line, dates and times.
// Western digits always (product principle); the words come from the translation files.
import type { TFunction } from 'i18next';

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
