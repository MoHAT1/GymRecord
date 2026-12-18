// Progress against a real SQLite database: only finished workouts count, sets keep their unit,
// and edits and deletes made in History change the charts and records straight away.
// Node's SQLite stands in for expo-sqlite.
// Spec: features/progress-charts/01_spec.md (AC 1, 6 and 7, and "Automated in 03_build").
import { getDb } from '@/db/database';
import { listExercises } from '@/db/exerciseRepo';
import { createRoutine } from '@/db/routineRepo';
import {
  addSets,
  deleteWorkout,
  finishWorkout,
  getWorkout,
  listFinishedWorkouts,
  listProgressSets,
  saveWorkoutEdit,
  startWorkout,
} from '@/db/workoutRepo';
import { draftFromWorkout, editDraftSets } from '@/lib/history';
import { exerciseSummaries, personalRecords, volumeOf, weekSummaries, workoutPoints } from '@/lib/progress';
import { addSingles } from '@/lib/routines';
import type { Weight } from '@/lib/units';

jest.mock('expo-sqlite', () => require('../testing/nodeSqliteMock').expoSqliteMock());

let ids: Record<string, number> = {};
const id = (key: string) => {
  const found = ids[key];
  if (found === undefined) throw new Error(`no built-in ${key}`);
  return found;
};

beforeAll(async () => {
  const all = await listExercises();
  ids = Object.fromEntries(all.filter((e) => e.builtinKey).map((e) => [e.builtinKey as string, e.id]));
});

beforeEach(async () => {
  const db = await getDb();
  await db.execAsync(`
    DELETE FROM workout_set; DELETE FROM workout_exercise; DELETE FROM workout;
    DELETE FROM routine_exercise; DELETE FROM routine;`);
});

const kg = (value: number): Weight => ({ value, unit: 'kg' });
const lb = (value: number): Weight => ({ value, unit: 'lb' });
const daysAgo = (n: number, hour = 18) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function routine() {
  return createRoutine({ title: 'Upper', items: addSingles([], [id('bench_press'), id('pull_up')]) });
}

/** A workout with these sets, finished unless `finish` is false. */
async function workout(
  routineId: number,
  startedAt: Date,
  sets: [string, Weight | null, number][],
  finish = true,
) {
  const workoutId = await startWorkout(routineId, { startedAt, loggedLater: true });
  const w = await getWorkout(workoutId);
  for (const [key, weight, reps] of sets) {
    await addSets([{ entryId: w!.entries.find((e) => e.exerciseId === id(key))!.id, weight, reps }]);
  }
  if (finish) await finishWorkout(workoutId, new Date(startedAt.getTime() + 60 * 60000));
  return workoutId;
}

describe('the sets Progress reads', () => {
  it('only finished workouts count; each set keeps its unit and its workout start', async () => {
    const r = await routine();
    const done = await workout(r, daysAgo(2), [
      ['bench_press', kg(100), 5],
      ['bench_press', lb(200), 3],
      ['pull_up', null, 12],
    ]);
    await workout(r, new Date(), [['bench_press', kg(150), 1]], false); // in progress: not counted
    const sets = await listProgressSets();
    expect(sets).toHaveLength(3);
    expect(sets.every((s) => s.workoutId === done)).toBe(true);
    expect(sets.map((s) => s.weight)).toEqual(expect.arrayContaining([kg(100), lb(200), null]));
    const bench = await listProgressSets(id('bench_press'));
    expect(bench.map((s) => s.reps).sort()).toEqual([3, 5]);
  });

  it('AC 1: the list holds every logged exercise; AC 2: the week counts the finished workout', async () => {
    const r = await routine();
    await workout(r, daysAgo(9), [['pull_up', null, 10]]);
    await workout(r, daysAgo(1), [['bench_press', kg(100), 5]]);
    const sets = await listProgressSets();
    const list = exerciseSummaries(
      sets,
      (x) => (x === id('pull_up') ? 'reps' : 'weight'),
      'kg',
      () => '',
    );
    expect(list.map((s) => s.exerciseId)).toEqual([id('bench_press'), id('pull_up')]);
    const workouts = await listFinishedWorkouts();
    const weeks = weekSummaries(workouts, sets, 'kg', new Date());
    expect(weeks.reduce((n, w) => n + w.workouts, 0)).toBe(2);
    expect(weeks.reduce((v, w) => v + w.volume, 0)).toBe(500);
  });
});

describe('AC 6 and 7: History changes show straight away', () => {
  it('a heavier set logged and finished becomes the record and the newest point', async () => {
    const r = await routine();
    await workout(r, daysAgo(7), [['bench_press', kg(100), 5]]);
    const before = personalRecords(await listProgressSets(id('bench_press')), 'weight', 'kg');
    const heavier = await workout(r, daysAgo(0, 8), [['bench_press', kg(105), 3]]);
    const sets = await listProgressSets(id('bench_press'));
    const after = personalRecords(sets, 'weight', 'kg');
    if (before.kind !== 'weight' || after.kind !== 'weight') throw new Error('weight records expected');
    expect(before.heaviest?.value).toBe(100);
    expect(after.heaviest).toMatchObject({ value: 105, workoutId: heavier });
    const points = workoutPoints(sets, 'heaviest', 'kg');
    expect(points[points.length - 1]).toMatchObject({ workoutId: heavier, value: 105 });
  });

  it('an edited set changes the chart; a deleted workout leaves it; the saved sets never change', async () => {
    const r = await routine();
    const first = await workout(r, daysAgo(14), [['bench_press', kg(90), 5]]);
    const second = await workout(r, daysAgo(7), [['bench_press', kg(100), 5]]);

    // Edit in History: 100 kg × 5 becomes 95 kg × 5.
    const w = await getWorkout(second);
    const draft = draftFromWorkout(w!);
    const benchSet = draft.sets[0];
    await saveWorkoutEdit(second, editDraftSets(draft, [{ ref: benchSet.ref, weight: kg(95), reps: 5 }]));
    let sets = await listProgressSets(id('bench_press'));
    expect(workoutPoints(sets, 'heaviest', 'kg').map((p) => p.value)).toEqual([90, 95]);

    // Delete in History: the point and the record go with it.
    await deleteWorkout(second);
    sets = await listProgressSets(id('bench_press'));
    expect(workoutPoints(sets, 'heaviest', 'kg').map((p) => p.workoutId)).toEqual([first]);
    const records = personalRecords(sets, 'weight', 'kg');
    if (records.kind !== 'weight') throw new Error('weight records expected');
    expect(records.heaviest).toMatchObject({ value: 90, workoutId: first });

    // Showing in lb converts for display only: the saved set is still 90 kg.
    expect(workoutPoints(sets, 'heaviest', 'lb')[0].value).toBeCloseTo(198.416, 3);
    expect((await getWorkout(first))!.sets[0].weight).toEqual(kg(90));
  });

  it('AC 8: a workout total volume, reps-only sets left out', async () => {
    const r = await routine();
    const wid = await workout(r, daysAgo(1), [
      ['bench_press', kg(100), 5],
      ['bench_press', kg(62.5), 60],
      ['pull_up', null, 12],
    ]);
    expect(volumeOf((await getWorkout(wid))!.sets, 'kg')).toBe(4250);
  });
});
