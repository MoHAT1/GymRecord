// Body metrics logic with no React or database in it, so it can be tested directly: the latest
// entry and the change since the one before, BMI, body composition, the goal weight, and the
// Log and Edit forms' numbers. Spec and design: features/body-metrics/01_spec.md and 02_design.md.
import {
  convertHeight,
  convertWeight,
  formatConverted,
  formatExact,
  type HeightUnit,
  type Weight,
  type WeightUnit,
} from './units';
import { cleanNumberText } from './workout';

export const METRIC_TYPES = ['weight', 'body_fat', 'lean_muscle_mass', 'height'] as const;
export type MetricType = (typeof METRIC_TYPES)[number];
export type MetricUnit = WeightUnit | HeightUnit | '%';

export function isMetricType(value: unknown): value is MetricType {
  return (METRIC_TYPES as readonly unknown[]).includes(value);
}

/** One body_metric row: a value exactly as typed, with its unit. Heights in ft_in are total inches. */
export type BodyEntry = {
  id: number;
  /** ISO 8601 with the phone's time zone offset. */
  measuredAt: string;
  type: MetricType;
  value: number;
  unit: MetricUnit;
};

export type Units = { weightUnit: WeightUnit; heightUnit: HeightUnit };

/** Weight and lean muscle mass are weights: they follow the weight unit. */
export function isWeightType(type: MetricType): boolean {
  return type === 'weight' || type === 'lean_muscle_mass';
}

/** The unit a metric is typed and shown in, from Settings. */
export function unitFor(type: MetricType, units: Units): MetricUnit {
  if (type === 'body_fat') return '%';
  if (type === 'height') return units.heightUnit;
  return units.weightUnit;
}

// ---- Order, latest and change ----

/** Newest first: by measured date and time; with a tie, the one saved last first. */
export function newestFirst(a: BodyEntry, b: BodyEntry): number {
  return Date.parse(b.measuredAt) - Date.parse(a.measuredAt) || b.id - a.id;
}

/** One metric's entries, newest first. */
export function entriesOf(entries: readonly BodyEntry[], type: MetricType): BodyEntry[] {
  return entries.filter((e) => e.type === type).sort(newestFirst);
}

export function latestOf(entries: readonly BodyEntry[], type: MetricType): BodyEntry | null {
  return entriesOf(entries, type)[0] ?? null;
}

/**
 * An entry's value in the unit shown now, unrounded: weights in the weight unit, heights in cm or
 * total inches, body fat as is.
 */
export function shownNumber(entry: Pick<BodyEntry, 'type' | 'value' | 'unit'>, units: Units): number {
  if (entry.type === 'body_fat') return entry.value;
  if (entry.type === 'height') return convertHeight(entry.value, entry.unit as HeightUnit, units.heightUnit);
  return convertWeight(entry.value, entry.unit as WeightUnit, units.weightUnit);
}

/** The number as shown: exactly as typed in its own unit, else converted with at most 2 decimals. */
export function shownNumberText(entry: Pick<BodyEntry, 'type' | 'value' | 'unit'>, units: Units): string {
  const same = entry.unit === unitFor(entry.type, units);
  return same ? formatExact(entry.value) : formatConverted(shownNumber(entry, units));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export type Change = { direction: 'up' | 'down' | 'same'; amount: number; since: BodyEntry };

/**
 * The change from the entry just before the latest one, in the unit shown now. "Same" when both
 * round to the same 2 decimals. null with fewer than 2 entries.
 */
export function changeSince(entries: readonly BodyEntry[], type: MetricType, units: Units): Change | null {
  const [latest, previous] = entriesOf(entries, type);
  if (!latest || !previous) return null;
  const diff = round2(shownNumber(latest, units)) - round2(shownNumber(previous, units));
  if (Math.abs(diff) < 0.005) return { direction: 'same', amount: 0, since: previous };
  return { direction: diff > 0 ? 'up' : 'down', amount: round2(Math.abs(diff)), since: previous };
}

// ---- BMI ----

function weightKg(entry: BodyEntry): number {
  return convertWeight(entry.value, entry.unit as WeightUnit, 'kg');
}

function heightCmOf(entry: BodyEntry): number {
  return convertHeight(entry.value, entry.unit as HeightUnit, 'cm');
}

/** BMI = kg ÷ m², from the latest weight and the latest height, or what's missing. */
export function bmiOf(
  entries: readonly BodyEntry[],
): { kind: 'ok'; bmi: number; weight: BodyEntry; height: BodyEntry } | { kind: 'missing'; missing: MetricType[] } {
  const weight = latestOf(entries, 'weight');
  const height = latestOf(entries, 'height');
  if (!weight || !height) {
    return { kind: 'missing', missing: [!weight && 'weight', !height && 'height'].filter(Boolean) as MetricType[] };
  }
  const m = heightCmOf(height) / 100;
  return { kind: 'ok', bmi: weightKg(weight) / (m * m), weight, height };
}

/** BMI with 1 decimal: 25.4. */
export function bmiText(bmi: number): string {
  return (Math.round(bmi * 10) / 10).toFixed(1);
}

// ---- Body composition ----

export type Composition =
  | { kind: 'missing'; missing: MetricType[] }
  | { kind: 'doesNotFit' }
  | {
      kind: 'ok';
      /** All in the weight unit shown now. */
      weight: number;
      fat: number;
      lean: number;
      other: number;
      /** % of the weight. */
      fatPercent: number;
      leanPercent: number;
      otherPercent: number;
      entries: { weight: BodyEntry; bodyFat: BodyEntry; lean: BodyEntry };
    };

/**
 * The latest weight split into fat (weight × body fat %), lean muscle mass (as logged) and the
 * rest. Uses the latest of each, even from different days.
 */
export function compositionOf(entries: readonly BodyEntry[], units: Units): Composition {
  const weight = latestOf(entries, 'weight');
  const bodyFat = latestOf(entries, 'body_fat');
  const lean = latestOf(entries, 'lean_muscle_mass');
  if (!weight || !bodyFat || !lean) {
    const missing = (
      [
        [weight, 'weight'],
        [bodyFat, 'body_fat'],
        [lean, 'lean_muscle_mass'],
      ] as const
    )
      .filter(([e]) => !e)
      .map(([, type]) => type as MetricType);
    return { kind: 'missing', missing };
  }
  const w = shownNumber(weight, units);
  const fat = (w * bodyFat.value) / 100;
  const leanValue = shownNumber(lean, units);
  const other = w - fat - leanValue;
  if (other < -1e-9) return { kind: 'doesNotFit' };
  return {
    kind: 'ok',
    weight: w,
    fat,
    lean: leanValue,
    other: Math.max(0, other),
    fatPercent: bodyFat.value,
    leanPercent: (leanValue / w) * 100,
    otherPercent: (Math.max(0, other) / w) * 100,
    entries: { weight, bodyFat, lean },
  };
}

// ---- Goal weight ----

export type GoalStatus =
  | { kind: 'noWeight' }
  | { kind: 'reached' }
  | { kind: 'lose' | 'gain'; amount: number };

/**
 * How far the latest weight is from the goal, in the weight unit shown now: "to lose", "to gain",
 * or reached when under 0.05 away (design).
 */
export function goalStatus(goal: Weight, entries: readonly BodyEntry[], units: Units): GoalStatus {
  const latest = latestOf(entries, 'weight');
  if (!latest) return { kind: 'noWeight' };
  const diff = shownNumber(latest, units) - convertWeight(goal.value, goal.unit, units.weightUnit);
  if (Math.abs(diff) < 0.05) return { kind: 'reached' };
  return { kind: diff > 0 ? 'lose' : 'gain', amount: round2(Math.abs(diff)) };
}

// ---- Typed numbers ----

/** Allowed values (owner). Heights in ft/in are total inches: 1 ft 8 in to 8 ft 2 in. */
export const LIMITS = {
  weight: { min: 1, max: 999.99 },
  bodyFat: { min: 1, max: 75 },
  heightCm: { min: 50, max: 250 },
  heightIn: { min: 20, max: 98.43 },
} as const;

export type RangeError = 'weight' | 'bodyFat' | 'heightCm' | 'heightFtIn';

/** A typed number with up to 2 decimals (any decimal mark), or null. */
export function parseMeasure(text: string): number | null {
  const s = cleanNumberText(text.trim());
  if (!/^(\d{1,4}(\.\d{0,2})?|\.\d{1,2})$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Feet (whole) and inches (0 to 11.99) as total inches, or null. Empty feet or inches count as 0. */
export function parseFeetInches(feet: string, inches: string): number | null {
  const f = feet.trim() === '' ? 0 : parseMeasure(feet);
  const i = inches.trim() === '' ? 0 : parseMeasure(inches);
  if (f === null || i === null || !Number.isInteger(f) || i >= 12) return null;
  return f * 12 + i;
}

/** Total inches as feet and inches text for the two boxes: 70 → "5", "10". */
export function feetInchesFields(totalInches: number): { feet: string; inches: string } {
  let feet = Math.floor(totalInches / 12);
  let inches = round2(totalInches - feet * 12);
  if (inches >= 12) {
    feet += 1;
    inches = 0;
  }
  return { feet: String(feet), inches: formatConverted(inches) };
}

/** What one metric's field holds: one box, or feet and inches for a height in ft/in. */
export type FieldText = { text: string; feet: string; inches: string };
export const EMPTY_FIELD: FieldText = { text: '', feet: '', inches: '' };

export function fieldEmpty(type: MetricType, field: FieldText, units: Units): boolean {
  if (type === 'height' && units.heightUnit === 'ft_in') return field.feet.trim() === '' && field.inches.trim() === '';
  return field.text.trim() === '';
}

function rangeErrorFor(type: MetricType, units: Units): RangeError {
  if (type === 'body_fat') return 'bodyFat';
  if (type === 'height') return units.heightUnit === 'ft_in' ? 'heightFtIn' : 'heightCm';
  return 'weight';
}

function limitFor(type: MetricType, units: Units): { min: number; max: number } {
  if (type === 'body_fat') return LIMITS.bodyFat;
  if (type === 'height') return units.heightUnit === 'ft_in' ? LIMITS.heightIn : LIMITS.heightCm;
  return LIMITS.weight;
}

/**
 * A filled field as a value to save, in the unit chosen now, or the range error to show.
 * An empty field is { value: null, error: null }.
 */
export function readField(
  type: MetricType,
  field: FieldText,
  units: Units,
): { value: number | null; error: RangeError | null } {
  if (fieldEmpty(type, field, units)) return { value: null, error: null };
  const n =
    type === 'height' && units.heightUnit === 'ft_in'
      ? parseFeetInches(field.feet, field.inches)
      : parseMeasure(field.text);
  const limit = limitFor(type, units);
  if (n === null || n < limit.min || n > limit.max + 1e-9) return { value: null, error: rangeErrorFor(type, units) };
  return { value: n, error: null };
}

export type NewEntry = { type: MetricType; value: number; unit: MetricUnit };

/**
 * The Log form: every filled field becomes an entry in the unit chosen now. `empty` when nothing
 * is filled in (one is needed); `errors` for fields outside the allowed range.
 */
export function readLogForm(
  fields: Record<MetricType, FieldText>,
  units: Units,
): { entries: NewEntry[]; errors: Partial<Record<MetricType, RangeError>>; empty: boolean } {
  const entries: NewEntry[] = [];
  const errors: Partial<Record<MetricType, RangeError>> = {};
  for (const type of METRIC_TYPES) {
    const { value, error } = readField(type, fields[type], units);
    if (error) errors[type] = error;
    else if (value !== null) entries.push({ type, value, unit: unitFor(type, units) });
  }
  const empty = METRIC_TYPES.every((type) => fieldEmpty(type, fields[type], units));
  return { entries, errors, empty };
}

/** The Edit sheet's field, opened as the entry is shown now. */
export function fieldFromEntry(entry: BodyEntry, units: Units): FieldText {
  if (entry.type === 'height' && units.heightUnit === 'ft_in') {
    return { ...EMPTY_FIELD, ...feetInchesFields(shownNumber(entry, units)) };
  }
  return { ...EMPTY_FIELD, text: shownNumberText(entry, units) };
}

/** Whether the Edit sheet's field still holds what it opened with. */
export function sameField(a: FieldText, b: FieldText): boolean {
  return a.text.trim() === b.text.trim() && a.feet.trim() === b.feet.trim() && a.inches.trim() === b.inches.trim();
}

/**
 * The value to save after Edit: an untouched field keeps the saved value and unit (storage rule);
 * a changed one is saved as typed, in the unit chosen now.
 */
export function editedValue(
  entry: BodyEntry,
  field: FieldText,
  units: Units,
): { value: number; unit: MetricUnit } | { error: RangeError | 'empty' } {
  if (sameField(field, fieldFromEntry(entry, units))) return { value: entry.value, unit: entry.unit };
  if (fieldEmpty(entry.type, field, units)) return { error: 'empty' };
  const { value, error } = readField(entry.type, field, units);
  if (error || value === null) return { error: error ?? 'empty' };
  return { value, unit: unitFor(entry.type, units) };
}

/** A goal weight as typed (1 to 999.99), or null. */
export function readGoal(text: string): number | null {
  const n = parseMeasure(text);
  return n !== null && n >= LIMITS.weight.min && n <= LIMITS.weight.max ? n : null;
}

/** A measurement can't be in the future. */
export function isFuture(date: Date, now: Date): boolean {
  return date.getTime() > now.getTime();
}
