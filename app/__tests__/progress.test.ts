// Progress logic with no database: weeks, best sets, chart points, ranges, scales and records.
// Spec: features/progress-charts/01_spec.md (acceptance criteria and "Automated in 03_build").
import i18n, { initI18n } from '@/i18n';
import { matchesQuery } from '@/lib/exercises';
import {
  DEFAULT_RANGE,
  METRICS,
  bestSet,
  change,
  estimatedOneRepMax,
  exerciseSummaries,
  fraction,
  groupedNumber,
  hasWeightedSet,
  nearestIndex,
  personalRecords,
  pointsInRange,
  rangeStart,
  startOfWeek,
  timeDomain,
  timeTicks,
  valueScale,
  volumeOf,
  weekSummaries,
  workoutPoints,
  type ExerciseKind,
  type ProgressSet,
} from '@/lib/progress';
import { toLocalIso } from '@/lib/workout';
import { dayMonthText, dayMonthYearText, setText, weekRangeText } from '@/lib/workoutText';

const at = (y: number, m: number, d: number, h = 18, min = 0) => new Date(y, m, d, h, min);
const NOW = at(2026, 11, 18, 20); // Friday 18 Dec 2026
const kg = (value: number) => ({ value, unit: 'kg' as const });
const lb = (value: number) => ({ value, unit: 'lb' as const });

const BENCH = 1;
const PULL_UP = 2;
const SQUAT = 3;

/** A set of workout `workoutId`, which started at `start`. */
function set(
  workoutId: number,
  start: Date,
  exerciseId: number,
  position: number,
  weight: ProgressSet['weight'],
  reps: number,
): ProgressSet {
  return { workoutId, startedAt: toLocalIso(start), exerciseId, position, weight, reps };
}

describe('AC 2: the weekly summary', () => {
  it('weeks start on Sunday, in the phone time zone', () => {
    expect(startOfWeek(NOW)).toEqual(at(2026, 11, 13, 0));
    expect(startOfWeek(at(2026, 11, 13, 0, 5))).toEqual(at(2026, 11, 13, 0)); // Sunday itself
    expect(startOfWeek(at(2026, 11, 12, 23, 59))).toEqual(at(2026, 11, 6, 0)); // Saturday: the week before
  });

  it('8 weeks, oldest first and this week last, with workouts and volume by start day', () => {
    const workouts = [
      { id: 1, startedAt: toLocalIso(at(2026, 11, 14)) }, // this week
      { id: 2, startedAt: toLocalIso(at(2026, 11, 16)) }, // this week
      { id: 3, startedAt: toLocalIso(at(2026, 11, 12, 23, 30)) }, // Saturday 23:30: last week
      { id: 4, startedAt: toLocalIso(at(2026, 8, 1)) }, // too old
    ];
    const sets = [
      set(1, at(2026, 11, 14), BENCH, 1, kg(100), 5), // 500
      set(2, at(2026, 11, 16), BENCH, 1, lb(100), 10), // 453.59 kg
      set(2, at(2026, 11, 16), PULL_UP, 1, null, 12), // reps only: no volume
      set(3, at(2026, 11, 12, 23, 30), SQUAT, 1, kg(140), 3), // 420
    ];
    const weeks = weekSummaries(workouts, sets, 'kg', NOW);
    expect(weeks).toHaveLength(8);
    expect(weeks[7].start).toEqual(at(2026, 11, 13, 0));
    expect(weeks[7].end).toEqual(at(2026, 11, 19, 0));
    expect(weeks[0].start).toEqual(at(2026, 9, 25, 0));
    expect(weeks[7].workouts).toBe(2);
    expect(weeks[7].volume).toBeCloseTo(500 + 1000 * 0.45359237, 6);
    expect(weeks[6].workouts).toBe(1);
    expect(weeks[6].volume).toBe(420);
    expect(weeks.slice(0, 6).every((w) => w.workouts === 0 && w.volume === 0)).toBe(true);
  });

  it('a week with only reps-only sets has workouts and 0 volume', () => {
    const weeks = weekSummaries(
      [{ id: 1, startedAt: toLocalIso(at(2026, 11, 15)) }],
      [set(1, at(2026, 11, 15), PULL_UP, 1, null, 12)],
      'kg',
      NOW,
    );
    expect(weeks[7]).toMatchObject({ workouts: 1, volume: 0 });
  });

  it('the change against the week before', () => {
    expect(change(3, 2)).toEqual({ direction: 'up', amount: 1 });
    expect(change(11500, 12400)).toEqual({ direction: 'down', amount: 900 });
    expect(change(5, 5)).toEqual({ direction: 'same', amount: 0 });
    expect(change(100.001, 100)).toEqual({ direction: 'same', amount: 0 });
  });
});

describe('AC 1: the exercise list', () => {
  const sets = [
    set(1, at(2026, 11, 1), BENCH, 1, kg(90), 8),
    set(1, at(2026, 11, 1), BENCH, 2, kg(100), 3),
    set(2, at(2026, 11, 10), BENCH, 1, kg(100), 5), // same weight, more reps: the best
    set(2, at(2026, 11, 10), PULL_UP, 1, null, 12),
    set(3, at(2026, 11, 17), SQUAT, 1, kg(140), 3),
    set(3, at(2026, 11, 17), PULL_UP, 1, null, 15),
  ];
  const kindOf = (id: number): ExerciseKind => (id === PULL_UP ? 'reps' : 'weight');
  const names: Record<number, string> = { [BENCH]: 'Bench press', [PULL_UP]: 'Pull-up', [SQUAT]: 'Squat' };

  it('most recently trained first; ties go by name', () => {
    const list = exerciseSummaries(sets, kindOf, 'kg', (id) => names[id]);
    expect(list.map((s) => s.exerciseId)).toEqual([PULL_UP, SQUAT, BENCH]);
  });

  it('best is the heaviest set, with the most reps at that weight; reps-only is the most reps', () => {
    const list = exerciseSummaries(sets, kindOf, 'kg', (id) => names[id]);
    const best = Object.fromEntries(list.map((s) => [s.exerciseId, s.best]));
    expect(best[BENCH]).toMatchObject({ weight: kg(100), reps: 5 });
    expect(best[PULL_UP]).toMatchObject({ weight: null, reps: 15 });
  });

  it('kg and lb are compared in one unit', () => {
    const mixed = [set(1, at(2026, 11, 1), BENCH, 1, kg(100), 5), set(2, at(2026, 11, 2), BENCH, 1, lb(225), 3)];
    expect(bestSet(mixed, 'weight', 'kg')).toMatchObject({ weight: lb(225), reps: 3 }); // 102.06 kg
    expect(bestSet(mixed, 'weight', 'lb')).toMatchObject({ weight: lb(225), reps: 3 });
  });

  it('search matches by name, ignoring case', () => {
    expect(['Bench press', 'Incline bench press', 'Squat'].filter((n) => matchesQuery(n, 'BENCH'))).toEqual([
      'Bench press',
      'Incline bench press',
    ]);
  });
});

describe('AC 3: one point per workout', () => {
  const bench = [
    set(1, at(2026, 10, 3), BENCH, 1, kg(80), 8),
    set(1, at(2026, 10, 3), BENCH, 2, kg(85), 6),
    set(2, at(2026, 11, 10), BENCH, 1, kg(100), 5),
    set(2, at(2026, 11, 10), BENCH, 2, kg(100), 4),
    set(2, at(2026, 11, 10), BENCH, 3, null, 10), // a reps-only set never counts for weight
  ];

  it('the switch: heaviest weight first, then volume; reps-only exercises get reps', () => {
    expect(METRICS.weight).toEqual(['heaviest', 'volume']);
    expect(METRICS.reps).toEqual(['mostReps', 'totalReps']);
  });

  it('heaviest weight: the heaviest set of each workout, oldest first, at its start', () => {
    const points = workoutPoints(bench, 'heaviest', 'kg');
    expect(points.map((p) => [p.workoutId, p.value])).toEqual([
      [1, 85],
      [2, 100],
    ]);
    expect(points[1].set).toMatchObject({ weight: kg(100), reps: 5, position: 1 });
    expect(points[0].startedAt).toBe(toLocalIso(at(2026, 10, 3)));
  });

  it('volume: weight × reps summed over the workout, in the current unit', () => {
    const points = workoutPoints(bench, 'volume', 'kg');
    expect(points.map((p) => [p.value, p.setCount])).toEqual([
      [80 * 8 + 85 * 6, 2],
      [100 * 5 + 100 * 4, 2],
    ]);
    expect(workoutPoints(bench, 'volume', 'lb')[1].value).toBeCloseTo(900 / 0.45359237, 6);
  });

  it('reps only: most reps in a set and total reps', () => {
    const pullUps = [
      set(1, at(2026, 11, 1), PULL_UP, 1, null, 12),
      set(1, at(2026, 11, 1), PULL_UP, 2, null, 10),
      set(2, at(2026, 11, 8), PULL_UP, 1, null, 15),
    ];
    expect(workoutPoints(pullUps, 'mostReps', 'kg').map((p) => [p.value, p.set?.position])).toEqual([
      [12, 1],
      [15, 1],
    ]);
    expect(workoutPoints(pullUps, 'totalReps', 'kg').map((p) => [p.value, p.setCount])).toEqual([
      [22, 2],
      [15, 1],
    ]);
  });

  it('two workouts on one day are two points, in start order', () => {
    const sameDay = [
      set(5, at(2026, 11, 10, 19), BENCH, 1, kg(70), 5),
      set(4, at(2026, 11, 10, 7), BENCH, 1, kg(60), 5),
    ];
    expect(workoutPoints(sameDay, 'heaviest', 'kg').map((p) => p.workoutId)).toEqual([4, 5]);
  });
});

describe('AC 4: time ranges', () => {
  it('opens on 3M; each range goes back that many calendar months from today', () => {
    expect(DEFAULT_RANGE).toBe('3M');
    expect(rangeStart('1M', NOW)).toEqual(at(2026, 10, 18, 0));
    expect(rangeStart('3M', NOW)).toEqual(at(2026, 8, 18, 0));
    expect(rangeStart('6M', NOW)).toEqual(at(2026, 5, 18, 0));
    expect(rangeStart('1Y', NOW)).toEqual(at(2025, 11, 18, 0));
    expect(rangeStart('All', NOW)).toBeNull();
  });

  it('only the points in the range, and an empty range is empty', () => {
    const points = workoutPoints(
      [
        set(1, at(2026, 0, 5), BENCH, 1, kg(80), 5),
        set(2, at(2026, 9, 1), BENCH, 1, kg(90), 5),
        set(3, at(2026, 11, 10), BENCH, 1, kg(100), 5),
      ],
      'heaviest',
      'kg',
    );
    expect(pointsInRange(points, '1M', NOW).map((p) => p.workoutId)).toEqual([3]);
    expect(pointsInRange(points, '3M', NOW).map((p) => p.workoutId)).toEqual([2, 3]);
    expect(pointsInRange(points, 'All', NOW).map((p) => p.workoutId)).toEqual([1, 2, 3]);
    expect(pointsInRange(points.slice(0, 1), '6M', NOW)).toEqual([]);
  });

  it('time labels: Sundays for 1M, month starts otherwise, at most 6', () => {
    const month = timeDomain(null, '1M', NOW);
    expect(timeTicks(month.from, month.to, '1M').map((d) => d.getDate())).toEqual([22, 29, 6, 13]);
    const three = timeDomain(null, '3M', NOW);
    expect(timeTicks(three.from, three.to, '3M').map((d) => d.getMonth())).toEqual([9, 10, 11]);
    const year = timeDomain(null, '1Y', NOW);
    expect(timeTicks(year.from, year.to, '1Y').length).toBeLessThanOrEqual(6);
  });

  it('the value axis: 3 to 5 round numbers; volume from 0, weight near the lowest value', () => {
    const weight = valueScale([80, 85, 100], false);
    expect(weight.min).toBeGreaterThan(0);
    expect(weight.min).toBeLessThanOrEqual(80);
    expect(weight.max).toBeGreaterThanOrEqual(100);
    expect(weight.ticks.length).toBeGreaterThanOrEqual(3);
    expect(weight.ticks.length).toBeLessThanOrEqual(5);
    const volume = valueScale([1280, 2400], true);
    expect(volume.min).toBe(0);
    expect(volume.max).toBeGreaterThanOrEqual(2400);
    expect(volume.ticks.length).toBeGreaterThanOrEqual(3);
    expect(volume.ticks.length).toBeLessThanOrEqual(5);
    // One value, or all the same: still a usable axis.
    expect(valueScale([100], false).ticks.length).toBeGreaterThanOrEqual(3);
    expect(valueScale([0], true).max).toBeGreaterThan(0);
  });
});

describe('AC 5: picking a point', () => {
  it('the nearest point by position', () => {
    expect(nearestIndex([10, 50, 90], 62)).toBe(1);
    expect(nearestIndex([10, 50, 90], 85)).toBe(2);
    expect(nearestIndex([], 5)).toBe(-1);
    expect(fraction(15, 10, 20)).toBe(0.5);
    expect(fraction(5, 10, 20)).toBe(0);
  });
});

describe('AC 6: personal records', () => {
  const bench = [
    set(1, at(2026, 10, 3), BENCH, 1, kg(60), 12),
    set(2, at(2026, 11, 10), BENCH, 1, kg(100), 5),
    set(2, at(2026, 11, 10), BENCH, 2, kg(80), 10),
    set(3, at(2026, 11, 17), BENCH, 1, kg(100), 5), // a tie: the earlier one keeps it
    set(3, at(2026, 11, 17), BENCH, 2, null, 20), // reps-only: never a weight record
  ];

  it('estimated 1RM is Epley: 100 kg × 5 = 116.67 kg; one rep is the weight itself', () => {
    expect(estimatedOneRepMax(100, 5)).toBeCloseTo(116.6667, 3);
    expect(groupedNumber(estimatedOneRepMax(100, 5))).toBe('116.67');
    expect(estimatedOneRepMax(140, 1)).toBe(140);
  });

  it('weight exercises: heaviest, 1RM, most reps and most volume, each with its date', () => {
    const r = personalRecords(bench, 'weight', 'kg');
    if (r.kind !== 'weight') throw new Error('weight records expected');
    // 100 kg × 5 on 10 Dec and again on 17 Dec: the earlier workout keeps the record.
    expect(r.heaviest).toMatchObject({ value: 100, workoutId: 2, startedAt: toLocalIso(at(2026, 11, 10)) });
    // 100 × 5 (116.67) beats 80 × 10 (106.67) and 60 × 12 (84).
    expect(r.oneRepMax?.value).toBeCloseTo(116.6667, 3);
    expect(r.oneRepMax).toMatchObject({ workoutId: 2, set: { weight: kg(100), reps: 5 } });
    // Most reps counts weighted sets only (the 20 reps-only reps don't), and shows the weight.
    expect(r.mostReps).toMatchObject({ value: 12, workoutId: 1, set: { weight: kg(60) } });
    // Most volume in one workout: 100 × 5 + 80 × 10 = 1,300.
    expect(r.mostVolume).toMatchObject({ value: 1300, workoutId: 2 });
  });

  it('a heavier set later becomes the record (AC 6)', () => {
    const later = [...bench, set(4, at(2026, 11, 18), BENCH, 1, kg(105), 3)];
    const r = personalRecords(later, 'weight', 'kg');
    if (r.kind !== 'weight') throw new Error('weight records expected');
    expect(r.heaviest).toMatchObject({ value: 105, workoutId: 4 });
  });

  it('reps-only exercises: most reps in a set and most total reps in a workout', () => {
    const pullUps = [
      set(1, at(2026, 11, 1), PULL_UP, 1, null, 12),
      set(1, at(2026, 11, 1), PULL_UP, 2, null, 12),
      set(2, at(2026, 11, 8), PULL_UP, 1, null, 15),
    ];
    const r = personalRecords(pullUps, 'reps', 'kg');
    if (r.kind !== 'reps') throw new Error('reps records expected');
    expect(r.mostReps).toMatchObject({ value: 15, workoutId: 2 });
    expect(r.mostTotalReps).toMatchObject({ value: 24, workoutId: 1 });
  });
});

describe('AC 7 and 8: units, volume and text', () => {
  it('values show in the current unit with at most 2 decimals', () => {
    const r = personalRecords([set(1, at(2026, 11, 1), BENCH, 1, kg(100), 5)], 'weight', 'lb');
    if (r.kind !== 'weight') throw new Error('weight records expected');
    expect(groupedNumber(r.heaviest!.value)).toBe('220.46');
  });

  it('a workout total volume, with "," between thousands', () => {
    const sets = [
      { weight: kg(100), reps: 5 },
      { weight: kg(62.5), reps: 60 },
      { weight: null, reps: 12 },
    ];
    expect(volumeOf(sets, 'kg')).toBe(4250);
    expect(groupedNumber(volumeOf(sets, 'kg'))).toBe('4,250');
    expect(groupedNumber(1234567.891)).toBe('1,234,567.89');
    expect(groupedNumber(950)).toBe('950');
    expect(hasWeightedSet(sets)).toBe(true);
    expect(hasWeightedSet([{ weight: null }])).toBe(false);
  });

  describe('dates in English and Arabic', () => {
    const t = () => i18n.t.bind(i18n);
    afterAll(() => initI18n('en'));

    it('English', () => {
      initI18n('en');
      expect(weekRangeText(t(), at(2026, 11, 13), at(2026, 11, 19))).toBe('13–19 Dec');
      expect(weekRangeText(t(), at(2026, 10, 29), at(2026, 11, 5))).toBe('29 Nov – 5 Dec');
      expect(t()('progress.thisWeek', { range: '13–19 Dec' })).toBe('THIS WEEK · 13–19 Dec');
      expect(dayMonthText(t(), at(2026, 11, 13))).toBe('13 Dec');
      expect(dayMonthYearText(t(), at(2026, 11, 17))).toBe('17 Dec 2026');
      expect(t()('progress.best', { set: setText(t(), { weight: kg(100), reps: 5 }, 'kg') })).toBe(
        'Best: 100 kg × 5',
      );
      expect(t()('progress.best', { set: setText(t(), { weight: null, reps: 15 }, 'kg') })).toBe('Best: 15 reps');
      expect(t()('progress.volumeLine', { value: '4,250', unit: t()('units.kg') })).toBe('Volume: 4,250 kg');
      expect(t()('progress.workoutCount', { count: 3 })).toBe('3 workouts');
    });

    it('Arabic, with Western digits', () => {
      initI18n('ar');
      expect(weekRangeText(t(), at(2026, 11, 13), at(2026, 11, 19))).toBe('13–19 ديسمبر');
      expect(t()('progress.workoutCount', { count: 2 })).toBe('جلستان');
      expect(t()('progress.workoutCount', { count: 3 })).toBe('3 جلسات');
    });
  });
});
