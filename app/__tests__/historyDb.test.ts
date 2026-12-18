// Workout history against a real SQLite database: the list, Save of an edited workout (all or
// nothing), Delete, and how "Last" follows. Node's SQLite stands in for expo-sqlite.
// Spec: features/workout-history/01_spec.md (acceptance criteria and "Automated in 03_build").
import { getDb } from '@/db/database';
import { listExercises } from '@/db/exerciseRepo';
import { createRoutine, getRoutine } from '@/db/routineRepo';
import {
  addSets,
  deleteWorkout,
  finishWorkout,
  getWorkout,
  InvalidTimesError,
  lastSets,
  listFinishedWorkouts,
  NoSetsError,
  saveWorkoutEdit,
  startWorkout,
} from '@/db/workoutRepo';
import {
  addDraftSets,
  deleteDraftSets,
  draftFromWorkout,
  draftRounds,
  draftSetsOf,
  editDraftSets,
  finalDraft,
  moveStart,
  withItems,
  workoutsInMonth,
  type WorkoutDraft,
} from '@/lib/history';
import {
  addSingles,
  addSuperset,
  groupInPlace,
  moveItem,
  removeExercise,
  type RoutineItem,
} from '@/lib/routines';
import { layoutOf, toLocalIso } from '@/lib/workout';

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

const kg = (value: number) => ({ value, unit: 'kg' as const });
const lb = (value: number) => ({ value, unit: 'lb' as const });
const shape = (items: RoutineItem[]) => items.map((it) => (it.kind === 'single' ? it.exerciseId : it.exerciseIds));
const daysAgo = (n: number, hour = 18) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 0, 0, 0);
  return d;
};

/** Push day: Bench press, Overhead press, then a superset of Lateral raise and Face pull. */
async function pushDay() {
  const items = addSuperset(addSingles([], [id('bench_press'), id('overhead_press')]), [
    id('lateral_raise'),
    id('face_pull'),
  ]);
  return createRoutine({ title: 'Push day', items });
}

/** A finished workout: each [exercise, kg, reps] logs a set (one per call; rounds for pairs). */
async function finished(routineId: number, startedAt: Date, sets: [string, number, number][][]) {
  const workoutId = await startWorkout(routineId, { startedAt, loggedLater: true });
  const w = await getWorkout(workoutId);
  for (const group of sets) {
    await addSets(
      group.map(([key, weight, reps]) => ({
        entryId: w!.entries.find((e) => e.exerciseId === id(key))!.id,
        weight: kg(weight),
        reps,
      })),
    );
  }
  await finishWorkout(workoutId, new Date(startedAt.getTime() + 72 * 60000));
  return workoutId;
}

async function draftOf(workoutId: number): Promise<WorkoutDraft> {
  const w = await getWorkout(workoutId);
  if (!w) throw new Error('no workout');
  return draftFromWorkout(w);
}

const benchSets = [['bench_press', 60, 8]] as [string, number, number][];

describe('AC 1 and 2: the list', () => {
  it('only finished workouts, newest start first, with their counts', async () => {
    const push = await pushDay();
    const older = await finished(push, daysAgo(3), [benchSets, benchSets]);
    const newer = await finished(push, daysAgo(1), [
      benchSets,
      [
        ['lateral_raise', 10, 12],
        ['face_pull', 20, 15],
      ],
    ]);
    await startWorkout(push, { startedAt: new Date(), loggedLater: false }); // in progress: not listed
    const list = await listFinishedWorkouts();
    expect(list.map((w) => w.id)).toEqual([newer, older]);
    expect(list[0]).toMatchObject({ title: 'Push day', exerciseCount: 3, setCount: 3 });
    expect(list[1]).toMatchObject({ exerciseCount: 1, setCount: 2 });
    const thisMonth = { year: daysAgo(1).getFullYear(), month: daysAgo(1).getMonth() };
    expect(workoutsInMonth(list, thisMonth).map((w) => w.id)).toContain(newer);
  });
});

describe('AC 5: sets', () => {
  it('Set 2 changed to 6 reps, Set 1 deleted, a set added: renumbered and kept; "Last" follows', async () => {
    const push = await pushDay();
    const workoutId = await finished(push, daysAgo(2), [benchSets, benchSets]);
    let d = await draftOf(workoutId);
    const [one, two] = draftSetsOf(d.sets, id('bench_press'));
    d = editDraftSets(d, [{ ref: two.ref, weight: two.weight, reps: 6 }]);
    d = deleteDraftSets(d, [id('bench_press')], one.position);
    d = addDraftSets(d, [{ exerciseId: id('bench_press'), weight: kg(62.5), reps: 5 }]);
    await saveWorkoutEdit(workoutId, finalDraft(d));

    // Read back as after a force-close: straight from the database.
    const after = draftFromWorkout((await getWorkout(workoutId))!);
    expect(draftSetsOf(after.sets, id('bench_press')).map((s) => [s.position, s.weight?.value, s.reps])).toEqual([
      [1, 60, 6],
      [2, 62.5, 5],
    ]);
    const last = await lastSets([id('bench_press')], toLocalIso(new Date()), -1);
    expect(last.get(id('bench_press'))?.map((s) => s.reps)).toEqual([6, 5]);
  });

  it('an edited weight is saved as typed with its unit; an untouched one keeps its value and unit', async () => {
    const workoutId = await finished(await pushDay(), daysAgo(2), [benchSets, benchSets]);
    let d = await draftOf(workoutId);
    const [one, two] = draftSetsOf(d.sets, id('bench_press'));
    d = editDraftSets(d, [
      { ref: one.ref, weight: lb(135), reps: 8 }, // typed in lb
      { ref: two.ref, weight: two.weight, reps: 7 }, // weight untouched
    ]);
    await saveWorkoutEdit(workoutId, finalDraft(d));
    const db = await getDb();
    const rows = await db.getAllAsync('SELECT weight_value, weight_unit, reps FROM workout_set ORDER BY position');
    expect(rows).toEqual([
      { weight_value: 135, weight_unit: 'lb', reps: 8 },
      { weight_value: 60, weight_unit: 'kg', reps: 7 },
    ]);
  });

  it('deleting a round deletes one set from each exercise in it', async () => {
    const workoutId = await finished(await pushDay(), daysAgo(2), [
      benchSets,
      [
        ['lateral_raise', 10, 12],
        ['face_pull', 20, 15],
      ],
      [
        ['lateral_raise', 10, 10],
        ['face_pull', 20, 12],
      ],
    ]);
    let d = await draftOf(workoutId);
    d = deleteDraftSets(d, [id('lateral_raise'), id('face_pull')], 1);
    await saveWorkoutEdit(workoutId, finalDraft(d));
    const after = await draftOf(workoutId);
    expect(
      draftRounds([id('lateral_raise'), id('face_pull')], after.sets).map((r) => [r.position, r.sets.map((s) => s?.reps)]),
    ).toEqual([[1, [10, 12]]]);
  });
});

describe('AC 6: times', () => {
  it('moving the start to the day before lists the workout under that day', async () => {
    const workoutId = await finished(await pushDay(), daysAgo(1), [benchSets]);
    const d = await draftOf(workoutId);
    const moved = moveStart(d, daysAgo(2));
    await saveWorkoutEdit(workoutId, finalDraft(moved));
    const [listed] = await listFinishedWorkouts();
    expect(new Date(listed.startedAt).getDate()).toBe(daysAgo(2).getDate());
    expect(Date.parse(listed.endedAt) - Date.parse(listed.startedAt)).toBe(72 * 60000); // same length
  });

  it("an end before the start, or a time in the future, can't be saved", async () => {
    const workoutId = await finished(await pushDay(), daysAgo(1), [benchSets]);
    const d = await draftOf(workoutId);
    await expect(
      saveWorkoutEdit(workoutId, { ...d, endedAt: new Date(d.startedAt.getTime() - 60000) }),
    ).rejects.toBeInstanceOf(InvalidTimesError);
    await expect(
      saveWorkoutEdit(workoutId, { ...d, endedAt: new Date(Date.now() + 3600000) }),
    ).rejects.toBeInstanceOf(InvalidTimesError);
    const w = await getWorkout(workoutId);
    expect(w?.startedAt).toBe(toLocalIso(d.startedAt)); // unchanged
  });
});

describe('AC 7: exercises and supersets', () => {
  it('add, remove, make a superset and drag; the routine "Push day" is unchanged', async () => {
    const routineId = await pushDay();
    const before = await getRoutine(routineId);
    const workoutId = await finished(routineId, daysAgo(1), [
      benchSets,
      [['overhead_press', 40, 8]],
      [
        ['lateral_raise', 10, 12],
        ['face_pull', 20, 15],
      ],
    ]);
    let d = await draftOf(workoutId);
    d = withItems(d, addSingles(d.items, [id('pec_deck'), id('triceps_pushdown')]));
    d = addDraftSets(d, [{ exerciseId: id('pec_deck'), weight: kg(50), reps: 12 }]);
    d = addDraftSets(d, [{ exerciseId: id('triceps_pushdown'), weight: kg(25), reps: 12 }]);
    d = withItems(d, removeExercise(d.items, id('overhead_press')));
    d = withItems(d, groupInPlace(d.items, [id('pec_deck'), id('triceps_pushdown')]));
    d = withItems(d, moveItem(d.items, 0, d.items.length - 1)); // Bench press to the end
    await saveWorkoutEdit(workoutId, finalDraft(d));

    const w = await getWorkout(workoutId);
    expect(shape(layoutOf(w!.entries))).toEqual([
      [id('lateral_raise'), id('face_pull')],
      [id('pec_deck'), id('triceps_pushdown')],
      id('bench_press'),
    ]);
    const after = draftFromWorkout(w!);
    // Their Set 1s became Round 1.
    expect(
      draftRounds([id('pec_deck'), id('triceps_pushdown')], after.sets).map((r) => r.sets.map((s) => s?.reps)),
    ).toEqual([[12, 12]]);
    const routine = await getRoutine(routineId);
    expect(shape(routine!.items)).toEqual(shape(before!.items));
    expect(routine!.title).toBe('Push day');
  });

  it('an exercise left with no sets is dropped on Save; with nothing left, Save is refused', async () => {
    const workoutId = await finished(await pushDay(), daysAgo(1), [benchSets]);
    let d = await draftOf(workoutId);
    d = withItems(d, addSingles(d.items, [id('pec_deck')])); // added, never logged
    await saveWorkoutEdit(workoutId, finalDraft(d));
    expect((await getWorkout(workoutId))!.entries.map((e) => e.exerciseId)).toEqual([id('bench_press')]);

    const empty = finalDraft(withItems(d, removeExercise(d.items, id('bench_press'))));
    expect(empty.items).toEqual([]); // the screen asks to delete the workout instead
    await expect(saveWorkoutEdit(workoutId, empty)).rejects.toBeInstanceOf(NoSetsError);
  });
});

describe('Save is all or nothing', () => {
  it('a save that fails halfway changes nothing', async () => {
    const workoutId = await finished(await pushDay(), daysAgo(1), [benchSets, benchSets]);
    const d = await draftOf(workoutId);
    const broken: WorkoutDraft = {
      ...moveStart(d, daysAgo(3)),
      // A set for an exercise that isn't in the workout fails after the first writes.
      sets: [...d.sets.slice(1), { ref: -999, exerciseId: id('squat'), position: 1, weight: kg(100), reps: 5 }],
    };
    await expect(saveWorkoutEdit(workoutId, broken)).rejects.toThrow();
    const w = await getWorkout(workoutId);
    expect(w?.startedAt).toBe(toLocalIso(d.startedAt));
    expect(w?.sets).toHaveLength(2);
  });
});

describe('AC 8: delete', () => {
  it('removes the workout with its exercises and sets, and nothing else; "Last" falls back', async () => {
    const push = await pushDay();
    const older = await finished(push, daysAgo(3), [[['bench_press', 70, 8]]]);
    const newer = await finished(push, daysAgo(1), [[['bench_press', 80, 8]]]);
    await deleteWorkout(newer);
    expect(await getWorkout(newer)).toBeNull();
    expect((await listFinishedWorkouts()).map((w) => w.id)).toEqual([older]);
    const db = await getDb();
    const counts = await db.getFirstAsync(
      `SELECT (SELECT COUNT(*) FROM workout_exercise) AS entries, (SELECT COUNT(*) FROM workout_set) AS sets,
         (SELECT COUNT(*) FROM routine) AS routines`,
    );
    expect(counts).toEqual({ entries: 1, sets: 1, routines: 1 });
    const last = await lastSets([id('bench_press')], toLocalIso(new Date()), -1);
    expect(last.get(id('bench_press'))?.map((s) => s.weight?.value)).toEqual([70]);
  });

  it("doesn't delete the workout in progress", async () => {
    const workoutId = await startWorkout(await pushDay(), { startedAt: new Date(), loggedLater: false });
    await deleteWorkout(workoutId);
    expect(await getWorkout(workoutId)).not.toBeNull();
  });
});
