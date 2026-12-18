// Workout history logic: months and the calendar, durations and text, and the editing draft.
// Spec: features/workout-history/01_spec.md ("Automated in 03_build").
import i18n, { initI18n } from '@/i18n';
import {
  addDraftSets,
  addMonths,
  calendarWeeks,
  deleteDraftSets,
  draftRounds,
  draftSetsOf,
  editDraftSets,
  finalDraft,
  isFutureMonth,
  markedDays,
  monthsWithWorkouts,
  moveStart,
  oldestYear,
  sameWorkoutDraft,
  validateTimes,
  withItems,
  workoutsInMonth,
  workoutsOnDay,
  type DraftSet,
  type WorkoutDraft,
  type WorkoutSummary,
} from '@/lib/history';
import {
  addSingles,
  addSuperset,
  groupInPlace,
  moveItem,
  removeExercise,
  takeOutOfSuperset,
  ungroup,
  type RoutineItem,
} from '@/lib/routines';
import { toLocalIso } from '@/lib/workout';
import { countsText, durationText, monthText, timeRangeText } from '@/lib/workoutText';

const at = (y: number, m: number, d: number, h = 18, min = 0) => new Date(y, m, d, h, min);

function summary(id: number, start: Date, minutes = 60): WorkoutSummary {
  return {
    id,
    title: `W${id}`,
    startedAt: toLocalIso(start),
    endedAt: toLocalIso(new Date(start.getTime() + minutes * 60000)),
    exerciseCount: 3,
    setCount: 7,
  };
}

describe('months and the calendar', () => {
  const all = [
    summary(1, at(2026, 11, 17, 18)),
    summary(2, at(2026, 11, 18, 18, 5)),
    summary(3, at(2026, 11, 17, 7)),
    summary(4, at(2026, 10, 30, 23, 30), 70), // ends on 1 Dec: belongs to November
    summary(5, at(2025, 4, 2)),
  ];
  const dec = { year: 2026, month: 11 };

  it('a month lists only workouts that started in it, newest start first', () => {
    expect(workoutsInMonth(all, dec).map((w) => w.id)).toEqual([2, 1, 3]);
    expect(workoutsInMonth(all, { year: 2026, month: 10 }).map((w) => w.id)).toEqual([4]);
    expect(workoutsInMonth(all, { year: 2026, month: 9 })).toEqual([]);
  });

  it('the calendar marks exactly the days with a finished workout', () => {
    expect([...markedDays(all, dec)].sort((a, b) => a - b)).toEqual([17, 18]);
    expect([...markedDays(all, { year: 2026, month: 10 })]).toEqual([30]);
  });

  it('tapping a day shows only that day', () => {
    expect(workoutsOnDay(workoutsInMonth(all, dec), 17).map((w) => w.id)).toEqual([1, 3]);
  });

  it('the Month picker: dots on months with workouts; back to the oldest year', () => {
    expect([...monthsWithWorkouts(all, 2026)].sort((a, b) => a - b)).toEqual([10, 11]);
    expect([...monthsWithWorkouts(all, 2025)]).toEqual([4]);
    expect(oldestYear(all, at(2026, 11, 18))).toBe(2025);
    expect(oldestYear([], at(2026, 11, 18))).toBe(2026);
  });

  it('weeks start on Sunday: December 2026 starts on a Tuesday', () => {
    const weeks = calendarWeeks(dec);
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([null, null, 1, 2, 3, 4, 5]);
    expect(weeks[4]).toEqual([27, 28, 29, 30, 31, null, null]);
    // February 2026 starts on a Sunday and fills exactly 4 weeks.
    const feb = calendarWeeks({ year: 2026, month: 1 });
    expect(feb).toHaveLength(4);
    expect(feb[0][0]).toBe(1);
  });

  it('stepping months crosses years; months after this one are in the future', () => {
    expect(addMonths({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
    expect(addMonths(dec, 1)).toEqual({ year: 2027, month: 0 });
    const now = at(2026, 11, 18);
    expect(isFutureMonth(dec, now)).toBe(false);
    expect(isFutureMonth({ year: 2027, month: 0 }, now)).toBe(true);
    expect(isFutureMonth({ year: 2026, month: 10 }, now)).toBe(false);
  });
});

describe('text in English and Arabic', () => {
  const t = () => i18n.t.bind(i18n);
  const now = at(2026, 11, 18, 20);
  afterAll(() => initI18n('en'));

  it('English: month, duration, times and counts', () => {
    initI18n('en');
    expect(monthText(t(), { year: 2026, month: 10 })).toBe('November 2026');
    expect(t()('history.emptyMonth', { month: monthText(t(), { year: 2026, month: 10 }) })).toBe(
      'No workouts in November 2026',
    );
    expect(durationText(t(), at(2026, 11, 18, 18), at(2026, 11, 18, 18, 58))).toBe('58 min');
    expect(durationText(t(), at(2026, 11, 18, 18, 5), at(2026, 11, 18, 19, 17))).toBe('1 h 12 min');
    expect(durationText(t(), at(2026, 11, 18, 17), at(2026, 11, 18, 19))).toBe('2 h');
    expect(timeRangeText(t(), at(2026, 11, 18, 18, 5), at(2026, 11, 18, 19, 17), true, now)).toBe('18:05 – 19:17');
    expect(timeRangeText(t(), at(2026, 11, 17, 23, 30), at(2026, 11, 18, 0, 40), true, now)).toBe(
      '23:30 – Fri 18 Dec 00:40',
    );
    expect(countsText(t(), 3, 7)).toBe('3 exercises · 7 sets');
  });

  it('Arabic: plural forms and Western digits', () => {
    initI18n('ar');
    expect(monthText(t(), { year: 2026, month: 11 })).toBe('ديسمبر 2026');
    expect(durationText(t(), at(2026, 11, 18, 18, 5), at(2026, 11, 18, 19, 17))).toBe('ساعة واحدة و12 دقيقة');
    expect(durationText(t(), at(2026, 11, 18, 17), at(2026, 11, 18, 19))).toBe('ساعتان');
    expect(countsText(t(), 3, 7)).toBe('3 تمارين · 7 مجموعات');
  });
});

// ---- The draft ----

const kg = (value: number) => ({ value, unit: 'kg' as const });
let ref = 0;
const s = (exerciseId: number, position: number, reps: number, weight = 60): DraftSet => {
  ref += 1;
  return { ref, exerciseId, position, weight: kg(weight), reps };
};
const BENCH = 1;
const OHP = 2;
const LATERAL = 3;
const FACE = 4;

function draft(items: RoutineItem[], sets: DraftSet[]): WorkoutDraft {
  return { startedAt: at(2026, 11, 17, 18), endedAt: at(2026, 11, 17, 19), items, sets };
}
const shape = (items: RoutineItem[]) => items.map((it) => (it.kind === 'single' ? it.exerciseId : it.exerciseIds));
const positions = (d: WorkoutDraft, exerciseId: number) => draftSetsOf(d.sets, exerciseId).map((x) => [x.position, x.reps]);

describe('editing sets', () => {
  it('deleting Set 1 renumbers the sets after it', () => {
    const d = draft(addSingles([], [BENCH]), [s(BENCH, 1, 8), s(BENCH, 2, 8), s(BENCH, 3, 6)]);
    expect(positions(deleteDraftSets(d, [BENCH], 1), BENCH)).toEqual([
      [1, 8],
      [2, 6],
    ]);
  });

  it('deleting a round deletes one set from each exercise in it', () => {
    const items = addSuperset([], [LATERAL, FACE]);
    const d = draft(items, [s(LATERAL, 1, 12), s(FACE, 1, 15), s(LATERAL, 2, 10), s(FACE, 2, 12)]);
    const after = deleteDraftSets(d, [LATERAL, FACE], 1);
    expect(after.sets).toHaveLength(2);
    expect(draftRounds([LATERAL, FACE], after.sets).map((r) => [r.position, r.sets.map((x) => x?.reps)])).toEqual([
      [1, [10, 12]],
    ]);
  });

  it('an added set is numbered after the last one; a round gets the next number for all', () => {
    let d = draft(addSingles([], [BENCH]), [s(BENCH, 1, 8), s(BENCH, 2, 8)]);
    d = addDraftSets(d, [{ exerciseId: BENCH, weight: kg(62.5), reps: 6 }]);
    expect(positions(d, BENCH)).toEqual([
      [1, 8],
      [2, 8],
      [3, 6],
    ]);
    expect(draftSetsOf(d.sets, BENCH)[2].ref).toBeLessThan(0); // new: inserted on Save

    let ss = draft(addSuperset([], [LATERAL, FACE]), [s(LATERAL, 1, 12), s(LATERAL, 2, 10), s(FACE, 1, 15)]);
    ss = addDraftSets(ss, [
      { exerciseId: LATERAL, weight: kg(10), reps: 8 },
      { exerciseId: FACE, weight: kg(20), reps: 8 },
    ]);
    expect(draftRounds([LATERAL, FACE], ss.sets).map((r) => [r.position, r.sets.map((x) => x?.reps)])).toEqual([
      [1, [12, 15]],
      [2, [10, undefined]], // "–" for Face pull
      [3, [8, 8]],
    ]);
  });

  it("an edited set changes; the others don't", () => {
    const one = s(BENCH, 1, 8, 60);
    const two = s(BENCH, 2, 8, 60);
    const d = editDraftSets(draft(addSingles([], [BENCH]), [one, two]), [{ ref: two.ref, weight: two.weight, reps: 6 }]);
    expect(positions(d, BENCH)).toEqual([
      [1, 8],
      [2, 6],
    ]);
    expect(draftSetsOf(d.sets, BENCH)[1].weight).toBe(two.weight); // untouched weight: same value and unit
  });
});

describe('exercises and supersets (owner: sets pair up by number)', () => {
  it('making a superset pairs Set 1 + Set 1 into Round 1; extra sets show "–" for the others', () => {
    const d = draft(addSingles([], [BENCH, LATERAL, FACE]), [
      s(LATERAL, 1, 12),
      s(LATERAL, 2, 10),
      s(LATERAL, 3, 8),
      s(FACE, 1, 15),
      s(FACE, 2, 12),
    ]);
    const after = withItems(d, groupInPlace(d.items, [LATERAL, FACE]));
    expect(shape(after.items)).toEqual([BENCH, [LATERAL, FACE]]);
    expect(draftRounds([LATERAL, FACE], after.sets).map((r) => r.sets.map((x) => x?.reps))).toEqual([
      [12, 15],
      [10, 12],
      [8, undefined],
    ]);
  });

  it('ungrouping keeps each exercise its sets, numbered as they were', () => {
    const items = addSuperset([], [LATERAL, FACE]);
    const d = draft(items, [s(LATERAL, 1, 12), s(FACE, 1, 15), s(LATERAL, 2, 10)]);
    const after = withItems(d, ungroup(d.items, d.items[0].key));
    expect(shape(after.items)).toEqual([LATERAL, FACE]);
    expect(positions(after, LATERAL)).toEqual([
      [1, 12],
      [2, 10],
    ]);
    expect(positions(after, FACE)).toEqual([[1, 15]]);
  });

  it('taken out of a superset, an exercise with a gap (no set in Round 2) is numbered 1, 2', () => {
    const items = addSuperset([], [LATERAL, FACE, OHP]);
    const d = draft(items, [s(FACE, 1, 15), s(FACE, 3, 12), s(LATERAL, 1, 1), s(LATERAL, 2, 2), s(LATERAL, 3, 3)]);
    const after = withItems(d, takeOutOfSuperset(d.items, FACE));
    expect(positions(after, FACE)).toEqual([
      [1, 15],
      [2, 12],
    ]);
  });

  it('removing an exercise removes its sets', () => {
    const d = draft(addSingles([], [BENCH, OHP]), [s(BENCH, 1, 8), s(OHP, 1, 6)]);
    const after = withItems(d, removeExercise(d.items, OHP));
    expect(after.sets.map((x) => x.exerciseId)).toEqual([BENCH]);
  });

  it('on Save, exercises with no sets are dropped; with nothing left the list is empty', () => {
    const items = addSuperset(addSingles([], [BENCH, OHP]), [LATERAL, FACE]);
    const d = draft(items, [s(BENCH, 1, 8), s(LATERAL, 1, 12), s(LATERAL, 2, 10)]);
    const final = finalDraft(d);
    expect(shape(final.items)).toEqual([BENCH, LATERAL]); // the superset left with one becomes regular
    expect(finalDraft(draft(items, [])).items).toEqual([]);
  });

  it('a change is noticed; dragging a card back where it was is no change', () => {
    const d = draft(addSingles([], [BENCH, OHP]), [s(BENCH, 1, 8)]);
    expect(sameWorkoutDraft(d, editDraftSets(d, [{ ref: d.sets[0].ref, weight: kg(60), reps: 6 }]))).toBe(false);
    const moved = withItems(d, moveItem(d.items, 0, 1));
    expect(sameWorkoutDraft(d, moved)).toBe(false);
    expect(sameWorkoutDraft(d, withItems(moved, moveItem(moved.items, 0, 1)))).toBe(true);
  });
});

describe('times', () => {
  const now = at(2026, 11, 18, 20);

  it('moving the start date to the day before moves the end with it', () => {
    const d = draft([], []);
    const moved = moveStart(d, at(2026, 11, 16, 18));
    expect(moved.startedAt).toEqual(at(2026, 11, 16, 18));
    expect(moved.endedAt).toEqual(at(2026, 11, 16, 19));
  });

  it("the end must be after the start, and neither can be in the future", () => {
    expect(validateTimes(at(2026, 11, 17, 18), at(2026, 11, 17, 19), now)).toEqual({ start: null, end: null });
    expect(validateTimes(at(2026, 11, 17, 18), at(2026, 11, 17, 17), now).end).toBe('beforeStart');
    expect(validateTimes(at(2026, 11, 17, 18), at(2026, 11, 17, 18), now).end).toBe('beforeStart');
    expect(validateTimes(at(2026, 11, 18, 19), at(2026, 11, 18, 21), now).end).toBe('future');
    expect(validateTimes(at(2026, 11, 18, 21), at(2026, 11, 18, 22), now).start).toBe('future');
  });
});
