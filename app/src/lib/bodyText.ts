// Body metrics text in the current language: values with their units, when an entry was
// measured, the change line, the goal line. Western digits always; words from the translations.
// Design: features/body-metrics/02_design.md.
import type { TFunction } from 'i18next';

import { shownNumberText, unitFor, type BodyEntry, type MetricType, type Units } from './body';
import { groupedNumber } from './progress';
import { feetAndInches, formatConverted, type HeightUnit } from './units';
import { dateLabel } from './workout';
import { dayMonthText, shortDateText, timeText, whenText } from './workoutText';

type Translate = TFunction;

function unitLabel(t: Translate, type: MetricType, units: Units): string {
  const unit = unitFor(type, units);
  return unit === '%' ? t('body.percent') : t(`units.${unit}`);
}

/** "82.4 kg", "18.5 %", "180 cm" or "5 ft 10.87 in", in the units chosen now. */
export function entryValueText(t: Translate, entry: Pick<BodyEntry, 'type' | 'value' | 'unit'>, units: Units): string {
  if (entry.type === 'height' && units.heightUnit === 'ft_in') {
    // Exactly as typed when logged in ft/in; converted from cm and rounded to 2 decimals otherwise.
    const { feet, inches } = feetAndInches({ value: entry.value, unit: entry.unit as HeightUnit });
    return t('body.feetInches', { feet, inches });
  }
  return t('body.valueUnit', { value: shownNumberText(entry, units), unit: unitLabel(t, entry.type, units) });
}

/** An amount of a metric in the units chosen now: "0.8 kg", "0.5 %", "2 cm", "0.5 in". */
export function amountText(t: Translate, type: MetricType, amount: number, units: Units): string {
  const unit = type === 'height' && units.heightUnit === 'ft_in' ? t('units.in') : unitLabel(t, type, units);
  return t('body.valueUnit', { value: formatConverted(amount), unit });
}

/** A weight in the weight unit, with "," between thousands: "82.4 kg". */
export function weightAmountText(t: Translate, amount: number, units: Units): string {
  return t('body.valueUnit', { value: groupedNumber(amount), unit: t(`units.${units.weightUnit}`) });
}

/** The tile's "when": "Today, 08:00", "Yesterday, 21:15", or "Thu 10 Dec" for older ones. */
export function tileWhenText(t: Translate, measuredAt: string, now: Date, use24Hour: boolean): string {
  const date = new Date(measuredAt);
  const kind = dateLabel(date, now).kind;
  return kind === 'today' || kind === 'yesterday' ? whenText(t, date, now, use24Hour) : shortDateText(t, date, now);
}

/** An entry row's "Fri 18 Dec · 08:00". */
export function entryWhenText(t: Translate, measuredAt: string, now: Date, use24Hour: boolean): string {
  const date = new Date(measuredAt);
  return t('body.entryWhen', { date: shortDateText(t, date, now), time: timeText(t, date, use24Hour) });
}

/** "10 Dec": the "since" date and the composition dates. */
export function sinceDateText(t: Translate, measuredAt: string): string {
  return dayMonthText(t, new Date(measuredAt));
}

/** "weight", "weight and height", "weight, body fat and height": what still needs logging. */
export function missingText(t: Translate, types: MetricType[]): string {
  const words = types.map((type) => t(`body.inSentence.${type}`));
  if (words.length <= 1) return words[0] ?? '';
  return t('body.and', { first: words.slice(0, -1).join(t('routines.listSeparator')), last: words[words.length - 1] });
}
