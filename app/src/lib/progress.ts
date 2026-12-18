// Progress logic with no React or database in it, so it can be tested directly: weekly totals,
// each exercise's best set, the chart's points, personal records, ranges and chart scales.
// Every number is worked out from the saved sets of finished workouts; nothing is stored.
// Spec and design: features/progress-charts/01_spec.md and 02_design.md.
import { convertWeight, formatConverted, type Weight, type WeightUnit } from './units';

/** One saved set of a finished workout, with what the charts need to know about its workout. */
export type ProgressSet = {
  workoutId: number;
  /** The workout's start (ISO text with its offset): a point's date and a workout's week. */
  startedAt: string;
  exerciseId: number;
  /** The set number, or the round number in a superset. */
  position: number;
  /** null for reps-only sets. */
  weight: Weight | null;
  reps: number;
};

/** Weight exercises chart weight and volume; reps-only exercises chart reps. */
export type ExerciseKind = 'weight' | 'reps';

export type Metric = 'heaviest' | 'volume' | 'mostReps' | 'totalReps';

/** The switch above the chart: the first one is picked when the screen opens (owner). */
export const METRICS: Record<ExerciseKind, readonly [Metric, Metric]> = {
  weight: ['heaviest', 'volume'],
  reps: ['mostReps', 'totalReps'],
};

export type Range = '1M' | '3M' | '6M' | '1Y' | 'All';
export const RANGES: readonly Range[] = ['1M', '3M', '6M', '1Y', 'All'];
/** The chart opens on 3 months (owner). */
export const DEFAULT_RANGE: Range = '3M';

const time = (iso: string) => Date.parse(iso);

/** Earlier workout first; within a workout, the lower set number first. */
function earlier(a: ProgressSet, b: ProgressSet): number {
  return time(a.startedAt) - time(b.startedAt) || a.workoutId - b.workoutId || a.position - b.position;
}

/** A weight in the unit chosen in Settings, unrounded (rounding is only for display). */
export function weightIn(weight: Weight, unit: WeightUnit): number {
  return convertWeight(weight.value, weight.unit, unit);
}

/** Weight × reps summed over the weighted sets; reps-only sets never count. */
export function volumeOf(sets: readonly Pick<ProgressSet, 'weight' | 'reps'>[], unit: WeightUnit): number {
  let total = 0;
  for (const s of sets) if (s.weight) total += weightIn(s.weight, unit) * s.reps;
  return total;
}

/** Whether any set has a weight: a workout with only reps-only sets shows no volume line. */
export function hasWeightedSet(sets: readonly Pick<ProgressSet, 'weight'>[]): boolean {
  return sets.some((s) => s.weight !== null);
}

/** Estimated one-rep max (Epley): weight × (1 + reps ÷ 30). One rep is the weight itself. */
export function estimatedOneRepMax(weight: number, reps: number): number {
  return reps <= 1 ? weight : weight * (1 + reps / 30);
}

/** A number with at most 2 decimals and "," between thousands, in Western digits: "12,400". */
export function groupedNumber(n: number): string {
  const text = formatConverted(n);
  const [whole, decimals] = text.split('.');
  const sign = whole.startsWith('-') ? '-' : '';
  const digits = sign ? whole.slice(1) : whole;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimals ? `${sign}${grouped}.${decimals}` : `${sign}${grouped}`;
}

// ---- Weeks ----

/** Sunday 00:00 of the week `date` falls in, in the phone's time zone (owner: weeks start Sunday). */
export function startOfWeek(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());
}

export function addDays(date: Date, n: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

export type WeekSummary = {
  /** Sunday 00:00. */
  start: Date;
  /** Saturday (the last day of the week). */
  end: Date;
  workouts: number;
  volume: number;
};

/**
 * The last `count` weeks, oldest first and this week last, empty weeks included. A workout
 * counts in the week its start day falls in; volume adds up every weighted set of those workouts.
 */
export function weekSummaries(
  workouts: readonly { id: number; startedAt: string }[],
  sets: readonly ProgressSet[],
  unit: WeightUnit,
  now: Date,
  count = 8,
): WeekSummary[] {
  const thisWeek = startOfWeek(now);
  const weeks: WeekSummary[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const start = addDays(thisWeek, -7 * i);
    weeks.push({ start, end: addDays(start, 6), workouts: 0, volume: 0 });
  }
  const indexOf = (startedAt: string) => {
    const start = startOfWeek(new Date(startedAt)).getTime();
    return weeks.findIndex((w) => w.start.getTime() === start);
  };
  for (const w of workouts) {
    const i = indexOf(w.startedAt);
    if (i >= 0) weeks[i].workouts += 1;
  }
  for (const s of sets) {
    if (!s.weight) continue;
    const i = indexOf(s.startedAt);
    if (i >= 0) weeks[i].volume += weightIn(s.weight, unit) * s.reps;
  }
  return weeks;
}

/** The change against the week before: up, down or the same, and by how much. */
export function change(current: number, previous: number): { direction: 'up' | 'down' | 'same'; amount: number } {
  const diff = current - previous;
  // Volumes come from converted weights: differences below a hundredth show as "the same".
  if (Math.abs(diff) < 0.005) return { direction: 'same', amount: 0 };
  return { direction: diff > 0 ? 'up' : 'down', amount: Math.abs(diff) };
}

// ---- Exercises ----

/** The set behind a value: what the point panel and the "Best:" line show. */
export type SetRef = { weight: Weight | null; reps: number; position: number };

const refOf = (s: ProgressSet): SetRef => ({ weight: s.weight, reps: s.reps, position: s.position });

/**
 * The heaviest set ever: the highest weight in the current unit, and with a tie, the most reps
 * at that weight (then the earlier set). Reps-only exercises: the most reps in one set.
 */
export function bestSet(sets: readonly ProgressSet[], kind: ExerciseKind, unit: WeightUnit): SetRef | null {
  const weighted = kind === 'weight' ? sets.filter((s) => s.weight !== null) : [];
  if (weighted.length > 0) {
    let best = weighted[0];
    for (const s of weighted) {
      const diff = weightIn(s.weight!, unit) - weightIn(best.weight!, unit);
      if (diff > 1e-9 || (Math.abs(diff) <= 1e-9 && (s.reps > best.reps || (s.reps === best.reps && earlier(s, best) < 0)))) {
        best = s;
      }
    }
    return refOf(best);
  }
  if (sets.length === 0) return null;
  let best = sets[0];
  for (const s of sets) if (s.reps > best.reps || (s.reps === best.reps && earlier(s, best) < 0)) best = s;
  return refOf(best);
}

export type ExerciseSummary = {
  exerciseId: number;
  /** The start of the latest finished workout that had it. */
  lastStartedAt: string;
  best: SetRef | null;
};

/**
 * Every exercise with at least one set in a finished workout, the most recently trained first;
 * ties go by name.
 */
export function exerciseSummaries(
  sets: readonly ProgressSet[],
  kindOf: (exerciseId: number) => ExerciseKind,
  unit: WeightUnit,
  nameOf: (exerciseId: number) => string,
): ExerciseSummary[] {
  const byExercise = new Map<number, ProgressSet[]>();
  for (const s of sets) {
    const list = byExercise.get(s.exerciseId) ?? [];
    list.push(s);
    byExercise.set(s.exerciseId, list);
  }
  const out: ExerciseSummary[] = [];
  for (const [exerciseId, list] of byExercise) {
    const last = list.reduce((a, b) => (time(b.startedAt) > time(a.startedAt) ? b : a));
    out.push({ exerciseId, lastStartedAt: last.startedAt, best: bestSet(list, kindOf(exerciseId), unit) });
  }
  return out.sort(
    (a, b) =>
      time(b.lastStartedAt) - time(a.lastStartedAt) || nameOf(a.exerciseId).localeCompare(nameOf(b.exerciseId)),
  );
}

// ---- The chart ----

/** One workout on the chart: its value and the set (or sets) behind it. */
export type Point = {
  workoutId: number;
  startedAt: string;
  value: number;
  /** Heaviest weight and Most reps: the set that made the value. */
  set: SetRef | null;
  /** Volume and Total reps: how many sets made it. */
  setCount: number;
};

/**
 * One point per finished workout that had the exercise, oldest first. `sets` are the exercise's
 * sets. Weight metrics leave out reps-only sets, and a workout with none of the metric's sets has
 * no point.
 */
export function workoutPoints(sets: readonly ProgressSet[], metric: Metric, unit: WeightUnit): Point[] {
  const byWorkout = new Map<number, ProgressSet[]>();
  for (const s of [...sets].sort(earlier)) {
    if ((metric === 'heaviest' || metric === 'volume') && !s.weight) continue;
    const list = byWorkout.get(s.workoutId) ?? [];
    list.push(s);
    byWorkout.set(s.workoutId, list);
  }
  const points: Point[] = [];
  for (const [workoutId, list] of byWorkout) {
    const startedAt = list[0].startedAt;
    switch (metric) {
      case 'heaviest': {
        const best = bestSet(list, 'weight', unit)!;
        points.push({ workoutId, startedAt, value: weightIn(best.weight!, unit), set: best, setCount: list.length });
        break;
      }
      case 'volume':
        points.push({ workoutId, startedAt, value: volumeOf(list, unit), set: null, setCount: list.length });
        break;
      case 'mostReps': {
        const best = bestSet(list, 'reps', unit)!;
        points.push({ workoutId, startedAt, value: best.reps, set: best, setCount: list.length });
        break;
      }
      case 'totalReps':
        points.push({
          workoutId,
          startedAt,
          value: list.reduce((sum, s) => sum + s.reps, 0),
          set: null,
          setCount: list.length,
        });
        break;
    }
  }
  return points;
}

/** Where a range starts: 1, 3, 6 or 12 calendar months before today's date; All has no start. */
export function rangeStart(range: Range, now: Date): Date | null {
  const months = { '1M': 1, '3M': 3, '6M': 6, '1Y': 12, All: 0 }[range];
  if (months === 0) return null;
  return new Date(now.getFullYear(), now.getMonth() - months, now.getDate());
}

export function pointsInRange(points: readonly Point[], range: Range, now: Date): Point[] {
  const start = rangeStart(range, now);
  if (!start) return [...points];
  return points.filter((p) => time(p.startedAt) >= start.getTime());
}

/** The value axis: 3 to 5 round numbers. */
export type Scale = { min: number; max: number; ticks: number[] };

function niceStep(rough: number): number {
  const exponent = Math.floor(Math.log10(rough));
  const base = 10 ** exponent;
  const f = rough / base;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * base;
}

/**
 * The value axis for these values. Volume and total reps start at 0; heaviest weight and most
 * reps start a little below the lowest value, so small gains show (owner).
 */
export function valueScale(values: readonly number[], fromZero: boolean): Scale {
  const hi = values.length ? Math.max(...values) : 0;
  const lo = fromZero ? 0 : values.length ? Math.min(...values) : 0;
  let span = hi - lo;
  if (span <= 0) span = hi > 0 ? hi * 0.2 : 1;
  let step = niceStep(span / 3);
  for (;;) {
    let min = fromZero ? 0 : Math.floor((lo - step / 2) / step) * step;
    if (min < 0) min = 0;
    let max = Math.ceil(hi / step) * step;
    if (max <= min) max = min + step;
    const count = Math.round((max - min) / step) + 1;
    if (count > 5) {
      step = niceStep(step * 1.5);
      continue;
    }
    if (count < 3) max = min + step * 2;
    const ticks: number[] = [];
    for (let v = min; v <= max + step / 1000; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
    return { min, max: ticks[ticks.length - 1], ticks };
  }
}

/**
 * The time axis: from the range's start (or, for All, the first point's time: `firstAt`) to today.
 * Shared by the exercise charts and the bodyweight chart.
 */
export function timeDomain(firstAt: number | null, range: Range, now: Date): { from: number; to: number } {
  const start = rangeStart(range, now);
  const to = now.getTime();
  if (start) return { from: start.getTime(), to };
  const first = firstAt ?? to;
  // At least a week wide, so a first workout today isn't squeezed against the edge.
  return { from: Math.min(first, to - 7 * 86400000), to };
}

/**
 * Time-axis labels: Sundays for 1M, month starts otherwise, at most 6 (every other one, and so
 * on, when there are more).
 */
export function timeTicks(from: number, to: number, range: Range): Date[] {
  const ticks: Date[] = [];
  if (range === '1M') {
    for (let d = startOfWeek(new Date(from)); d.getTime() <= to; d = addDays(d, 7)) {
      if (d.getTime() >= from) ticks.push(d);
    }
  } else {
    const first = new Date(from);
    for (let d = new Date(first.getFullYear(), first.getMonth(), 1); d.getTime() <= to; ) {
      if (d.getTime() >= from) ticks.push(d);
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
  }
  const every = Math.ceil(ticks.length / 6);
  return every <= 1 ? ticks : ticks.filter((_, i) => i % every === 0);
}

/** 0 at `from`, 1 at `to`. */
export function fraction(at: number, from: number, to: number): number {
  if (to <= from) return 0.5;
  return Math.min(1, Math.max(0, (at - from) / (to - from)));
}

/** The index of the point nearest to `x` (positions in the same units), or -1 with none. */
export function nearestIndex(xs: readonly number[], x: number): number {
  let best = -1;
  let bestDistance = Infinity;
  xs.forEach((p, i) => {
    const d = Math.abs(p - x);
    if (d < bestDistance) {
      best = i;
      bestDistance = d;
    }
  });
  return best;
}

// ---- Personal records ----

export type PersonalRecord = {
  value: number;
  workoutId: number;
  startedAt: string;
  /** The set that holds it (not for most volume or most total reps). */
  set: SetRef | null;
};

export type Records =
  | {
      kind: 'weight';
      heaviest: PersonalRecord | null;
      oneRepMax: PersonalRecord | null;
      mostReps: PersonalRecord | null;
      mostVolume: PersonalRecord | null;
    }
  | { kind: 'reps'; mostReps: PersonalRecord | null; mostTotalReps: PersonalRecord | null };

/** The highest value; with a tie, the earlier workout (then the earlier set) keeps it (spec). */
function topSet(sets: readonly ProgressSet[], valueOf: (s: ProgressSet) => number): PersonalRecord | null {
  let best: ProgressSet | null = null;
  let bestValue = -Infinity;
  for (const s of [...sets].sort(earlier)) {
    const v = valueOf(s);
    if (v > bestValue + 1e-9) {
      best = s;
      bestValue = v;
    }
  }
  return best ? { value: bestValue, workoutId: best.workoutId, startedAt: best.startedAt, set: refOf(best) } : null;
}

function topWorkout(points: readonly Point[]): PersonalRecord | null {
  let best: Point | null = null;
  for (const p of points) if (!best || p.value > best.value + 1e-9) best = p; // points are oldest first
  return best ? { value: best.value, workoutId: best.workoutId, startedAt: best.startedAt, set: null } : null;
}

/**
 * All-time records for one exercise. Weight exercises: heaviest weight, best estimated 1RM, most
 * reps in one set (weighted sets), most volume in one workout. Reps-only: most reps in one set and
 * most total reps in one workout.
 */
export function personalRecords(sets: readonly ProgressSet[], kind: ExerciseKind, unit: WeightUnit): Records {
  if (kind === 'reps') {
    return {
      kind,
      mostReps: topSet(sets, (s) => s.reps),
      mostTotalReps: topWorkout(workoutPoints(sets, 'totalReps', unit)),
    };
  }
  const weighted = sets.filter((s) => s.weight !== null);
  return {
    kind,
    heaviest: topSet(weighted, (s) => weightIn(s.weight!, unit)),
    oneRepMax: topSet(weighted, (s) => estimatedOneRepMax(weightIn(s.weight!, unit), s.reps)),
    mostReps: topSet(weighted, (s) => s.reps),
    mostVolume: topWorkout(workoutPoints(weighted, 'volume', unit)),
  };
}
