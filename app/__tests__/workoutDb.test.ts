// Workout logging against a real SQLite database: the migrations, starting, logging, finishing
// and discarding, "Last" time, and what deleting a routine or a custom exercise does.
// The phone's expo-sqlite is stood in for by Node's own SQLite (node:sqlite), in memory.
// Spec: features/workout-logging/01_spec.md ("Automated in 03_build").
import { createCustomExercise, deleteCustomExercise, listAllExercises, listExercises } from '@/db/exerciseRepo';
import { getDb } from '@/db/database';
import { createRoutine, deleteRoutine, getRoutine, updateRoutine } from '@/db/routineRepo';
import {
  addSets,
  countWorkoutsUsing,
  deleteSets,
  discardWorkout,
  finishWorkout,
  getActiveWorkout,
  getWorkout,
  lastSets,
  NoSetsError,
  saveWorkoutLayout,
  startWorkout,
  updateSets,
  WorkoutInProgressError,
} from '@/db/workoutRepo';
import { addSingles, addSuperset, groupInPlace, type RoutineItem } from '@/lib/routines';
import { buildBlocks, layoutOf, prefill, roundsOf, setsOf, shownWeight, toLocalIso } from '@/lib/workout';

jest.mock('expo-sqlite', () => {
  type MockStatement = {
    run: (...p: unknown[]) => { lastInsertRowid: number | bigint; changes: number | bigint };
    all: (...p: unknown[]) => unknown[];
    get: (...p: unknown[]) => unknown;
  };
  type MockSync = { exec: (sql: string) => void; prepare: (sql: string) => MockStatement };
  const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (path: string) => MockSync };
  const db = new DatabaseSync(':memory:');
  const api = {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, ...params: unknown[]) => {
      const r = db.prepare(sql).run(...params);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    getAllAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).all(...params),
    getFirstAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).get(...params) ?? null,
    withTransactionAsync: async (fn: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await fn();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    withExclusiveTransactionAsync: async (fn: (tx: unknown) => Promise<void>) => {
      db.exec('BEGIN EXCLUSIVE');
      try {
        await fn(api);
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return { openDatabaseAsync: async () => api };
});

// Built-in exercises, by key.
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
    DELETE FROM routine_exercise; DELETE FROM routine; DELETE FROM exercise WHERE is_custom = 1;`);
});

const shape = (items: RoutineItem[]) => items.map((it) => (it.kind === 'single' ? it.exerciseId : it.exerciseIds));

/** Push day: Bench press, Overhead press, then a superset of Lateral raise and Face pull. */
async function pushDay() {
  const items = addSuperset(addSingles([], [id('bench_press'), id('overhead_press')]), [
    id('lateral_raise'),
    id('face_pull'),
  ]);
  return createRoutine({ title: 'Push day', items });
}

const kg = (value: number) => ({ value, unit: 'kg' as const });
const now = () => new Date();

async function entryFor(workoutId: number, exerciseId: number) {
  const w = await getWorkout(workoutId);
  const entry = w?.entries.find((e) => e.exerciseId === exerciseId);
  if (!entry) throw new Error('no entry');
  return entry;
}

describe('database', () => {
  it('migrates to version 4 with the workout tables', async () => {
    const db = await getDb();
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(v?.user_version).toBe(4);
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'workout%' ORDER BY name",
    );
    expect(tables.map((t) => t.name)).toEqual(['workout', 'workout_exercise', 'workout_set']);
  });
});

describe('AC 1 and spec: starting copies the routine', () => {
  it('opens "Push day" with its exercises in order and its superset', async () => {
    const routineId = await pushDay();
    const workoutId = await startWorkout(routineId, { startedAt: now(), loggedLater: false });
    const w = await getWorkout(workoutId);
    expect(w?.title).toBe('Push day');
    expect(w?.loggedLater).toBe(false);
    expect(shape(layoutOf(w?.entries ?? []))).toEqual([
      id('bench_press'),
      id('overhead_press'),
      [id('lateral_raise'), id('face_pull')],
    ]);
  });

  it('editing or deleting the routine afterwards leaves the workout as it was', async () => {
    const routineId = await pushDay();
    const workoutId = await startWorkout(routineId, { startedAt: now(), loggedLater: false });
    await updateRoutine(routineId, { title: 'Chest', items: addSingles([], [id('squat')]) });
    let w = await getWorkout(workoutId);
    expect(w?.title).toBe('Push day');
    expect(w?.entries.map((e) => e.exerciseId)).not.toContain(id('squat'));
    await deleteRoutine(routineId);
    w = await getWorkout(workoutId);
    expect(w?.title).toBe('Push day');
    expect(w?.entries).toHaveLength(4);
    expect(await getActiveWorkout()).not.toBeNull(); // still in progress
    const db = await getDb();
    const row = await db.getFirstAsync<{ routine_id: number | null }>('SELECT routine_id FROM workout');
    expect(row?.routine_id).toBeNull(); // only the link is cleared
  });

  it('only one workout can be in progress', async () => {
    const routineId = await pushDay();
    await startWorkout(routineId, { startedAt: now(), loggedLater: false });
    await expect(startWorkout(routineId, { startedAt: now(), loggedLater: false })).rejects.toBeInstanceOf(
      WorkoutInProgressError,
    );
    // The database refuses it too, even if the app missed it.
    const db = await getDb();
    await expect(
      db.runAsync("INSERT INTO workout (title, started_at) VALUES ('x', '2026-12-18T10:00:00.000+03:00')"),
    ).rejects.toThrow();
  });
});

describe('AC 1: Finish and Discard', () => {
  it('Finish is refused with no sets', async () => {
    const workoutId = await startWorkout(await pushDay(), { startedAt: now(), loggedLater: false });
    await expect(finishWorkout(workoutId, now())).rejects.toBeInstanceOf(NoSetsError);
    expect(await getActiveWorkout()).not.toBeNull();
  });

  it('Finish saves the end; exercises with no sets are left out; nothing is in progress after', async () => {
    const workoutId = await startWorkout(await pushDay(), { startedAt: now(), loggedLater: false });
    const bench = await entryFor(workoutId, id('bench_press'));
    const lateral = await entryFor(workoutId, id('lateral_raise'));
    const face = await entryFor(workoutId, id('face_pull'));
    await addSets([{ entryId: bench.id, weight: kg(60), reps: 8 }]);
    await addSets([
      { entryId: lateral.id, weight: kg(10), reps: 12 },
      { entryId: face.id, weight: kg(20), reps: 15 },
    ]);
    await finishWorkout(workoutId, now());
    expect(await getActiveWorkout()).toBeNull();
    const w = await getWorkout(workoutId);
    expect(shape(layoutOf(w?.entries ?? []))).toEqual([id('bench_press'), [id('lateral_raise'), id('face_pull')]]);
    expect(w?.entries.map((e) => e.position)).toEqual([0, 1, 2]);
  });

  it('Discard deletes the workout and its sets', async () => {
    const workoutId = await startWorkout(await pushDay(), { startedAt: now(), loggedLater: false });
    const bench = await entryFor(workoutId, id('bench_press'));
    await addSets([{ entryId: bench.id, weight: kg(60), reps: 8 }]);
    await discardWorkout(workoutId);
    expect(await getWorkout(workoutId)).toBeNull();
    expect(await getActiveWorkout()).toBeNull();
    const db = await getDb();
    expect(await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM workout_set')).toEqual({ n: 0 });
  });
});

describe('AC 3: log, edit and delete sets', () => {
  it('Set 1, Set 2 pre-filled, Set 2 changed to 6, Set 1 deleted: one set "60 kg × 6"', async () => {
    const workoutId = await startWorkout(await pushDay(), { startedAt: now(), loggedLater: false });
    const bench = await entryFor(workoutId, id('bench_press'));
    let w = await getWorkout(workoutId);
    const block = buildBlocks(w?.entries ?? [])[0];
    expect(prefill(block, w?.sets ?? [], 'kg')).toEqual([{ weight: '', reps: '' }]); // first set empty

    await addSets([{ entryId: bench.id, weight: kg(60), reps: 8 }]);
    w = await getWorkout(workoutId);
    expect(prefill(block, w?.sets ?? [], 'kg')).toEqual([{ weight: '60', reps: '8' }]);
    await addSets([{ entryId: bench.id, weight: kg(60), reps: 8 }]);

    w = await getWorkout(workoutId);
    let sets = setsOf(w?.sets ?? [], bench.id);
    expect(sets.map((s) => s.position)).toEqual([1, 2]);
    await updateSets([{ setId: sets[1].id, weight: kg(60), reps: 6 }]);
    await deleteSets([bench.id], 1);

    w = await getWorkout(workoutId);
    sets = setsOf(w?.sets ?? [], bench.id);
    expect(sets).toHaveLength(1);
    expect(sets[0]).toMatchObject({ position: 1, weight: kg(60), reps: 6 });
  });

  it('a set is saved exactly as typed, with its unit: 102.5 kg shows 225.97 lb, then 102.5 kg again', async () => {
    const workoutId = await startWorkout(await pushDay(), { startedAt: now(), loggedLater: false });
    const bench = await entryFor(workoutId, id('bench_press'));
    await addSets([{ entryId: bench.id, weight: kg(102.5), reps: 5 }]);
    const db = await getDb();
    expect(await db.getFirstAsync('SELECT weight_value, weight_unit FROM workout_set')).toEqual({
      weight_value: 102.5,
      weight_unit: 'kg',
    });
    const set = (await getWorkout(workoutId))?.sets[0];
    expect(set && shownWeight(set.weight!, 'lb')).toBe('225.97');
    expect(set && shownWeight(set.weight!, 'kg')).toBe('102.5');
  });
});

describe('AC 4: reps only', () => {
  it('Pull-up is saved with reps and no weight', async () => {
    const routineId = await createRoutine({ title: 'Back', items: addSingles([], [id('pull_up')]) });
    const workoutId = await startWorkout(routineId, { startedAt: now(), loggedLater: false });
    const pull = await entryFor(workoutId, id('pull_up'));
    await addSets([{ entryId: pull.id, weight: null, reps: 12 }]);
    const set = (await getWorkout(workoutId))?.sets[0];
    expect(set).toMatchObject({ weight: null, reps: 12, position: 1 });
  });
});

describe('AC 5: superset rounds', () => {
  it('Add round logs one set per exercise as Round 1; Round 2 is pre-filled from it', async () => {
    const workoutId = await startWorkout(await pushDay(), { startedAt: now(), loggedLater: false });
    const lateral = await entryFor(workoutId, id('lateral_raise'));
    const face = await entryFor(workoutId, id('face_pull'));
    await addSets([
      { entryId: lateral.id, weight: kg(10), reps: 12 },
      { entryId: face.id, weight: kg(20), reps: 15 },
    ]);
    const w = await getWorkout(workoutId);
    const block = buildBlocks(w?.entries ?? []).find((b) => b.kind === 'superset');
    if (!block || block.kind !== 'superset') throw new Error('no superset');
    const rounds = roundsOf(block, w?.sets ?? []);
    expect(rounds).toHaveLength(1);
    expect(rounds[0].position).toBe(1);
    expect(rounds[0].sets.map((s) => [s?.weight?.value, s?.reps])).toEqual([
      [10, 12],
      [20, 15],
    ]);
    expect(prefill(block, w?.sets ?? [], 'kg')).toEqual([
      { weight: '10', reps: '12' },
      { weight: '20', reps: '15' },
    ]);

    await addSets([
      { entryId: lateral.id, weight: kg(10), reps: 10 },
      { entryId: face.id, weight: kg(20), reps: 12 },
    ]);
    await deleteSets([lateral.id, face.id], 1); // delete Round 1: Round 2 becomes Round 1
    const after = await getWorkout(workoutId);
    expect(roundsOf(block, after?.sets ?? []).map((r) => [r.position, r.sets.map((s) => s?.reps)])).toEqual([
      [1, [10, 12]],
    ]);
  });
});

describe('AC 6: changes during the workout are for today only', () => {
  it('adding Pec deck and making a superset change the workout, never the routine', async () => {
    const routineId = await createRoutine({
      title: 'Push day',
      items: addSingles([], [id('bench_press'), id('overhead_press'), id('triceps_pushdown')]),
    });
    const before = await getRoutine(routineId);
    const workoutId = await startWorkout(routineId, { startedAt: now(), loggedLater: false });
    const bench = await entryFor(workoutId, id('bench_press'));
    await addSets([{ entryId: bench.id, weight: kg(60), reps: 8 }]);

    let w = await getWorkout(workoutId);
    let items = addSingles(layoutOf(w?.entries ?? []), [id('pec_deck')]);
    await saveWorkoutLayout(workoutId, items);
    w = await getWorkout(workoutId);
    items = groupInPlace(layoutOf(w?.entries ?? []), [id('triceps_pushdown'), id('overhead_press')]);
    await saveWorkoutLayout(workoutId, items);

    w = await getWorkout(workoutId);
    expect(shape(layoutOf(w?.entries ?? []))).toEqual([
      id('bench_press'),
      [id('triceps_pushdown'), id('overhead_press')],
      id('pec_deck'),
    ]);
    expect(w?.sets).toHaveLength(1); // Bench press keeps its set
    expect(setsOf(w?.sets ?? [], bench.id)).toHaveLength(1);

    const after = await getRoutine(routineId);
    expect(shape(after?.items ?? [])).toEqual(shape(before?.items ?? []));
    expect(after?.title).toBe('Push day');
  });
});

describe('AC 7: nothing is lost when the app is closed', () => {
  it('the workout in progress, its sets and its start time are read back from the phone', async () => {
    const startedAt = new Date(Date.now() - 25 * 60 * 1000);
    const workoutId = await startWorkout(await pushDay(), { startedAt, loggedLater: false });
    const bench = await entryFor(workoutId, id('bench_press'));
    await addSets([{ entryId: bench.id, weight: kg(60), reps: 8 }]);
    await addSets([{ entryId: bench.id, weight: kg(60), reps: 8 }]);
    const active = await getActiveWorkout();
    expect(active).toMatchObject({ id: workoutId, title: 'Push day', setCount: 2, loggedLater: false });
    expect(Date.parse(active?.startedAt ?? '')).toBe(Math.floor(startedAt.getTime()));
  });
});

describe('AC 8: a workout for an earlier date', () => {
  it('is saved with yesterday 18:00 to 19:30, and no timer', async () => {
    const start = new Date();
    start.setDate(start.getDate() - 1);
    start.setHours(18, 0, 0, 0);
    const end = new Date(start);
    end.setHours(19, 30);
    const workoutId = await startWorkout(await pushDay(), { startedAt: start, loggedLater: true });
    const bench = await entryFor(workoutId, id('bench_press'));
    await addSets([{ entryId: bench.id, weight: kg(60), reps: 8 }]);
    await finishWorkout(workoutId, end);
    const db = await getDb();
    const row = await db.getFirstAsync<{ started_at: string; ended_at: string; logged_later: number }>(
      'SELECT started_at, ended_at, logged_later FROM workout',
    );
    expect(row?.started_at).toBe(toLocalIso(start));
    expect(row?.ended_at).toBe(toLocalIso(end));
    expect(row?.logged_later).toBe(1);
  });
});

describe('AC 2: "Last" time', () => {
  async function doWorkout(routineId: number, startedAt: Date, sets: [string, number, number][]) {
    const workoutId = await startWorkout(routineId, { startedAt, loggedLater: true });
    for (const [key, weight, reps] of sets) {
      const entry = await entryFor(workoutId, id(key));
      await addSets([{ entryId: entry.id, weight: kg(weight), reps }]);
    }
    await finishWorkout(workoutId, new Date(startedAt.getTime() + 3600000));
    return workoutId;
  }

  it('comes from the most recent finished workout before this one, from any routine', async () => {
    const push = await pushDay();
    const other = await createRoutine({ title: 'Upper', items: addSingles([], [id('bench_press')]) });
    const day = (n: number) => new Date(Date.now() - n * 86400000);
    await doWorkout(push, day(6), [['bench_press', 70, 8]]);
    await doWorkout(other, day(4), [
      ['bench_press', 80, 8],
      ['bench_press', 80, 8],
      ['bench_press', 80, 6],
    ]);
    const current = await startWorkout(push, { startedAt: now(), loggedLater: false });
    const w = await getWorkout(current);

    const last = await lastSets([id('bench_press'), id('overhead_press')], w!.startedAt, current);
    expect(last.get(id('bench_press'))?.map((s) => [s.weight?.value, s.reps])).toEqual([
      [80, 8],
      [80, 8],
      [80, 6],
    ]);
    expect(last.has(id('overhead_press'))).toBe(false); // never done: no "Last" line

    // A workout logged for 5 days ago sees only what came before it.
    const earlier = await lastSets([id('bench_press')], toLocalIso(day(5)), current);
    expect(earlier.get(id('bench_press'))?.map((s) => s.weight?.value)).toEqual([70]);
  });
});

describe('deleting a custom exercise', () => {
  const cableRow = { muscleGroup: 'chest' as const, target: null, logsWeight: true, isCompound: false };

  it('one never logged is deleted for good', async () => {
    const custom = await createCustomExercise({ name: 'Sled push', ...cableRow });
    expect(await deleteCustomExercise(custom)).toBe('deleted');
    expect((await listAllExercises()).some((e) => e.id === custom)).toBe(false);
  });

  it('one that was logged is hidden: gone from the list and routines, kept in workouts', async () => {
    const custom = await createCustomExercise({ name: 'Landmine press', ...cableRow });
    const routineId = await createRoutine({ title: 'Push', items: addSingles([], [custom, id('bench_press')]) });
    const workoutId = await startWorkout(routineId, { startedAt: now(), loggedLater: false });
    const entry = await entryFor(workoutId, custom);
    await addSets([{ entryId: entry.id, weight: kg(30), reps: 10 }]);
    expect(await countWorkoutsUsing(custom)).toBe(1);

    expect(await deleteCustomExercise(custom)).toBe('hidden');
    expect((await listExercises()).some((e) => e.id === custom)).toBe(false);
    expect((await listAllExercises()).some((e) => e.id === custom)).toBe(true);
    expect((await getRoutine(routineId))?.items.map((it) => it.kind === 'single' && it.exerciseId)).toEqual([
      id('bench_press'),
    ]);
    const w = await getWorkout(workoutId);
    expect(setsOf(w?.sets ?? [], entry.id)).toHaveLength(1);
  });

  it("built-in exercises still can't be deleted", async () => {
    expect(await deleteCustomExercise(id('bench_press'))).toBeNull();
  });
});
