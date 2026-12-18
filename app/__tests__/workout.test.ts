// Workout logging's rules without a database: typed numbers and steppers, pre-fill, rounds, the
// current card, Make superset, times, and the text in both languages.
// Spec: features/workout-logging/01_spec.md. Database behaviour: workoutDb.test.ts.
import i18n, { initI18n } from '@/i18n';
import { addSingles, addSuperset, groupInPlace, ungroupContaining, type RoutineItem } from '@/lib/routines';
import {
  buildBlocks,
  cleanNumberText,
  clockText,
  dateLabel,
  defaultEarlierStart,
  defaultEnd,
  initialCurrent,
  inputComplete,
  minutesBetween,
  nextNumber,
  parseReps,
  parseWeight,
  prefill,
  roundsOf,
  stepReps,
  stepWeight,
  timerText,
  toLocalIso,
  validateEnd,
  validateStart,
  weightToSave,
  type Entry,
  type SetRecord,
} from '@/lib/workout';
import { dateRowText, lastText, setText, timeText, whenText } from '@/lib/workoutText';

const shape = (items: RoutineItem[]) => items.map((it) => (it.kind === 'single' ? it.exerciseId : it.exerciseIds));

// A workout: Bench press (entry 11), then a superset of Lateral raise (12) and Face pull (13).
const entries: Entry[] = [
  { id: 11, exerciseId: 1, position: 0, supersetGroup: null },
  { id: 12, exerciseId: 4, position: 1, supersetGroup: 1 },
  { id: 13, exerciseId: 5, position: 2, supersetGroup: 1 },
];
let nextId = 100;
const set = (entryId: number, position: number, value: number | null, reps: number, at = '2026-12-18T10:00:00.000+03:00'): SetRecord => ({
  id: nextId++,
  entryId,
  position,
  weight: value === null ? null : { value, unit: 'kg' },
  reps,
  completedAt: at,
});

describe('typed numbers (spec: reps whole and 1 or more, weight 0 or more)', () => {
  it('weights take decimals, with up to 2 places, in any decimal mark', () => {
    expect(parseWeight('102.5')).toBe(102.5);
    expect(parseWeight('1.25')).toBe(1.25);
    expect(parseWeight('0')).toBe(0);
    expect(parseWeight('60,5')).toBe(60.5);
    expect(parseWeight('٦٠٫٥')).toBe(60.5); // Arabic digits and decimal mark
    expect(parseWeight('1.255')).toBeNull();
    expect(parseWeight('-5')).toBeNull();
    expect(parseWeight('')).toBeNull();
    expect(parseWeight('12345')).toBeNull();
  });

  it('reps are whole numbers from 1 to 999', () => {
    expect(parseReps('8')).toBe(8);
    expect(parseReps('0')).toBeNull();
    expect(parseReps('7.5')).toBeNull();
    expect(parseReps('')).toBeNull();
    expect(parseReps('1000')).toBeNull();
  });

  it('invalid input can\'t be added', () => {
    expect(inputComplete({ weight: '60', reps: '8' }, true)).toBe(true);
    expect(inputComplete({ weight: '', reps: '8' }, true)).toBe(false);
    expect(inputComplete({ weight: '60', reps: '0' }, true)).toBe(false);
    expect(inputComplete({ weight: '', reps: '12' }, false)).toBe(true); // reps only
  });

  it('the typed text keeps only digits and one kind of decimal mark', () => {
    expect(cleanNumberText('٨')).toBe('8');
    expect(cleanNumberText('6 0kg')).toBe('60');
  });

  it('a weight is saved exactly as typed, with the unit chosen now', () => {
    expect(weightToSave({ weight: '102.5', reps: '5' }, true, 'kg')).toEqual({ value: 102.5, unit: 'kg' });
    expect(weightToSave({ weight: '225.97', reps: '5' }, true, 'lb')).toEqual({ value: 225.97, unit: 'lb' });
    expect(weightToSave({ weight: '', reps: '12' }, false, 'kg')).toBeNull();
  });
});

describe('steppers (design: 2.5 kg, 5 lb, 1 rep)', () => {
  it('step by the unit\'s amount and never go below 0 or 1', () => {
    expect(stepWeight('60', 'kg', 1)).toBe('62.5');
    expect(stepWeight('60', 'lb', -1)).toBe('55');
    expect(stepWeight('1', 'kg', -1)).toBe('0');
    expect(stepReps('8', 1)).toBe('9');
    expect(stepReps('1', -1)).toBe('1');
  });

  it('on an empty stepper + starts at one step and − does nothing', () => {
    expect(stepWeight('', 'kg', 1)).toBe('2.5');
    expect(stepWeight('', 'lb', 1)).toBe('5');
    expect(stepWeight('', 'kg', -1)).toBe('');
    expect(stepReps('', 1)).toBe('1');
    expect(stepReps('', -1)).toBe('');
  });
});

describe('AC 3 and 5: pre-fill and numbering', () => {
  const blocks = buildBlocks(entries);
  const [bench, superset] = blocks;

  it('the first set starts empty; the next one has the last set\'s numbers', () => {
    expect(prefill(bench, [], 'kg')).toEqual([{ weight: '', reps: '' }]);
    const sets = [set(11, 1, 60, 8), set(11, 2, 62.5, 6)];
    expect(prefill(bench, sets, 'kg')).toEqual([{ weight: '62.5', reps: '6' }]);
    expect(nextNumber(bench, sets)).toBe(3);
  });

  it('pre-fill shows the current unit', () => {
    expect(prefill(bench, [set(11, 1, 100, 5)], 'lb')).toEqual([{ weight: '220.46', reps: '5' }]);
  });

  it('a superset round is one set per exercise; the next round has the last round\'s numbers', () => {
    if (superset.kind !== 'superset') throw new Error('expected a superset');
    const sets = [set(12, 1, 10, 12), set(13, 1, 20, 15), set(12, 2, 10, 10), set(13, 2, 22.5, 12)];
    const rounds = roundsOf(superset, sets);
    expect(rounds.map((r) => r.position)).toEqual([1, 2]);
    expect(rounds[1].sets.map((s) => s?.reps)).toEqual([10, 12]);
    expect(prefill(superset, sets, 'kg')).toEqual([
      { weight: '10', reps: '10' },
      { weight: '22.5', reps: '12' },
    ]);
    expect(nextNumber(superset, sets)).toBe(3);
  });

  it('a reps-only exercise is pre-filled with reps only', () => {
    expect(prefill(bench, [set(11, 1, null, 12)], 'kg')).toEqual([{ weight: '', reps: '12' }]);
  });
});

describe('AC 7: the current card after reopening', () => {
  const blocks = buildBlocks(entries);
  it('is the one with the most recently logged set, or the first', () => {
    expect(initialCurrent(blocks, [])).toBe(blocks[0].key);
    const sets = [
      set(11, 1, 60, 8, '2026-12-18T10:00:00.000+03:00'),
      set(12, 1, 10, 12, '2026-12-18T10:05:00.000+03:00'),
      set(13, 1, 20, 15, '2026-12-18T10:05:00.000+03:00'),
    ];
    expect(initialCurrent(blocks, sets)).toBe(blocks[1].key);
    expect(initialCurrent([], sets)).toBeNull();
  });

  it('the timer counts from the start: 42:13, then 1:02:13', () => {
    expect(timerText(0)).toBe('00:00');
    expect(timerText((42 * 60 + 13) * 1000)).toBe('42:13');
    expect(timerText((62 * 60 + 13) * 1000)).toBe('1:02:13');
    expect(timerText(-5000)).toBe('00:00');
  });
});

describe('AC 6: Make superset and Ungroup during a workout', () => {
  const today = addSingles([], [1, 2, 3, 6]); // Bench, OHP, Pushdown, Cable fly

  it('groups exercises where the topmost one was, in pick order', () => {
    expect(shape(groupInPlace(today, [6, 2]))).toEqual([1, [6, 2], 3]);
  });

  it('needs 2 regular exercises; ones already in a superset are skipped', () => {
    expect(groupInPlace(today, [2])).toBe(today);
    const withSuperset = addSuperset(addSingles([], [1]), [4, 5]);
    expect(groupInPlace(withSuperset, [1, 4])).toBe(withSuperset);
  });

  it('Ungroup splits the superset in place', () => {
    const grouped = groupInPlace(today, [2, 3]);
    expect(shape(ungroupContaining(grouped, 3))).toEqual([1, 2, 3, 6]);
  });

  it('buildBlocks keeps a block\'s key while its first exercise stays', () => {
    const blocks = buildBlocks(entries);
    expect(blocks.map((b) => b.key)).toEqual(['e11', 'e12']);
  });
});

describe('AC 8 and spec: past dates', () => {
  const now = new Date(2026, 11, 18, 18, 40);

  it('Earlier date starts at yesterday, at the current hour', () => {
    const start = defaultEarlierStart(now);
    expect([start.getDate(), start.getHours(), start.getMinutes()]).toEqual([17, 18, 0]);
  });

  it('the end starts 1 hour after the start, or now if sooner', () => {
    const start = new Date(2026, 11, 17, 18, 0);
    expect(defaultEnd(start, now).getHours()).toBe(19);
    const recent = new Date(2026, 11, 18, 18, 10);
    expect(defaultEnd(recent, now).getTime()).toBe(now.getTime());
  });

  it('can\'t start in the future; the end must be after the start and not in the future', () => {
    expect(validateStart(new Date(2026, 11, 18, 19, 0), now)).toBe('future');
    expect(validateStart(new Date(2026, 11, 17, 18, 0), now)).toBeNull();
    const start = new Date(2026, 11, 17, 18, 0);
    expect(validateEnd(start, new Date(2026, 11, 17, 19, 30), now)).toBeNull();
    expect(validateEnd(start, new Date(2026, 11, 17, 17, 30), now)).toBe('beforeStart');
    expect(validateEnd(start, start, now)).toBe('beforeStart');
    expect(validateEnd(start, new Date(2026, 11, 18, 19, 0), now)).toBe('future');
    expect(minutesBetween(start, new Date(2026, 11, 17, 18, 42))).toBe(42);
  });

  it('times are stored with the phone\'s offset and read back as the same moment', () => {
    const d = new Date(2026, 11, 17, 18, 0);
    const iso = toLocalIso(d);
    expect(iso).toMatch(/^2026-12-17T18:00:00\.000[+-]\d\d:\d\d$/);
    expect(Date.parse(iso)).toBe(d.getTime());
  });

  it('dates read Today, Yesterday, a weekday, or a date', () => {
    expect(dateLabel(new Date(2026, 11, 18, 9), now)).toEqual({ kind: 'today' });
    expect(dateLabel(new Date(2026, 11, 17, 9), now)).toEqual({ kind: 'yesterday' });
    expect(dateLabel(new Date(2026, 11, 15, 9), now)).toEqual({ kind: 'weekday', weekday: 2 });
    expect(dateLabel(new Date(2026, 11, 10, 9), now)).toMatchObject({ kind: 'date', day: 10, year: null });
    expect(dateLabel(new Date(2025, 11, 10, 9), now)).toMatchObject({ kind: 'date', year: 2025 });
  });

  it('clock times follow the phone\'s 12- or 24-hour setting', () => {
    expect(clockText(new Date(2026, 11, 17, 18, 5), true)).toEqual({ time: '18:05', period: null });
    expect(clockText(new Date(2026, 11, 17, 18, 5), false)).toEqual({ time: '6:05', period: 'pm' });
    expect(clockText(new Date(2026, 11, 17, 0, 30), false)).toEqual({ time: '12:30', period: 'am' });
  });
});

describe('text in English and Arabic', () => {
  const now = new Date(2026, 11, 18, 18, 40);
  const t = () => i18n.t.bind(i18n);

  afterAll(() => initI18n('en'));

  it('English: sets, "Last", dates and times', () => {
    initI18n('en');
    expect(setText(t(), set(11, 1, 60, 8), 'kg')).toBe('60 kg × 8');
    expect(setText(t(), set(11, 1, null, 12), 'kg')).toBe('12 reps');
    expect(setText(t(), set(11, 1, null, 1), 'kg')).toBe('1 rep');
    expect(setText(t(), set(11, 1, 102.5, 5), 'lb')).toBe('225.97 lb × 5');
    expect(lastText(t(), [set(11, 1, 80, 8), set(11, 2, 80, 8), set(11, 3, 80, 6)], 'kg')).toBe(
      'Last: 80 kg × 8, 8, 6',
    );
    expect(lastText(t(), [set(11, 1, 40, 10), set(11, 2, 40, 10), set(11, 3, 35, 8)], 'kg')).toBe(
      'Last: 40 kg × 10, 10 · 35 kg × 8',
    );
    expect(lastText(t(), [set(11, 1, null, 12), set(11, 2, null, 10)], 'kg')).toBe('Last: 12, 10 reps');
    expect(dateRowText(t(), new Date(2026, 11, 17, 18), now)).toBe('Yesterday, Thu 17 Dec');
    expect(dateRowText(t(), new Date(2025, 0, 2, 18), now)).toBe('Thu 2 Jan 2025');
    expect(whenText(t(), new Date(2026, 11, 17, 18), now, true)).toBe('Yesterday, 18:00');
    expect(timeText(t(), new Date(2026, 11, 17, 18), false)).toBe('6:00 PM');
    expect(t()('workout.setCount', { count: 5 })).toBe('5 sets');
  });

  it('Arabic: plural forms and Western digits', () => {
    initI18n('ar');
    expect(setText(t(), set(11, 1, 60, 8), 'kg')).toBe('60 كغ × 8');
    expect(setText(t(), set(11, 1, null, 12), 'kg')).toBe('12 تكرارًا');
    expect(t()('workout.setCount', { count: 2 })).toBe('مجموعتان');
    expect(t()('workout.setCount', { count: 5 })).toBe('5 مجموعات');
    expect(lastText(t(), [set(11, 1, 80, 8), set(11, 2, 80, 6)], 'kg')).toBe('السابق: 80 كغ × 8، 6');
    expect(whenText(t(), new Date(2026, 11, 17, 18), now, true)).toBe('أمس، 18:00');
    expect(dateRowText(t(), new Date(2026, 11, 17, 18), now)).toBe('أمس، الخميس 17 ديسمبر');
  });
});
