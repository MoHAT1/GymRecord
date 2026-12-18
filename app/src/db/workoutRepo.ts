// Reads and writes workouts, their exercises and their sets. Every change is written straight
// away: nothing waits for Finish. Screens never touch SQL; they go through here.
// Spec and design: features/workout-logging/01_spec.md and 02_design.md.
import { timesValid, validateTimes, type WorkoutDraft, type WorkoutSummary } from '@/lib/history';
import type { ProgressSet } from '@/lib/progress';
import { exerciseIdsOf, fromRows, toRows, type RoutineItem } from '@/lib/routines';
import type { Weight, WeightUnit } from '@/lib/units';
import { toLocalIso, type Entry, type SetRecord, type WorkoutDetail } from '@/lib/workout';

import { getDb } from './database';

type Db = Awaited<ReturnType<typeof getDb>>;

type WorkoutRow = {
  id: number;
  title: string;
  started_at: string;
  logged_later: number;
};

type EntryRow = { id: number; exercise_id: number; position: number; superset_group: number | null };

type SetRow = {
  id: number;
  workout_exercise_id: number;
  position: number;
  weight_value: number | null;
  weight_unit: string | null;
  reps: number;
  completed_at: string;
};

const toEntry = (r: EntryRow): Entry => ({
  id: r.id,
  exerciseId: r.exercise_id,
  position: r.position,
  supersetGroup: r.superset_group,
});

const toSet = (r: SetRow): SetRecord => ({
  id: r.id,
  entryId: r.workout_exercise_id,
  position: r.position,
  weight:
    r.weight_value === null || (r.weight_unit !== 'kg' && r.weight_unit !== 'lb')
      ? null
      : { value: r.weight_value, unit: r.weight_unit as WeightUnit },
  reps: r.reps,
  completedAt: r.completed_at,
});

const SET_COLUMNS = `s.id, s.workout_exercise_id, s.position, s.weight_value, s.weight_unit, s.reps,
  s.completed_at`;

/** Starting a second workout while one is in progress is refused (spec: one at a time). */
export class WorkoutInProgressError extends Error {
  constructor() {
    super('A workout is already in progress');
  }
}

export type ActiveWorkout = {
  id: number;
  title: string;
  startedAt: string;
  loggedLater: boolean;
  setCount: number;
};

/** The workout in progress, if there is one (for the Workout tab's card). */
export async function getActiveWorkout(): Promise<ActiveWorkout | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<WorkoutRow & { set_count: number }>(
    `SELECT w.id, w.title, w.started_at, w.logged_later,
       (SELECT COUNT(*) FROM workout_set s
          JOIN workout_exercise e ON e.id = s.workout_exercise_id
         WHERE e.workout_id = w.id) AS set_count
     FROM workout w WHERE w.ended_at IS NULL ORDER BY w.id LIMIT 1`,
  );
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    startedAt: row.started_at,
    loggedLater: row.logged_later === 1,
    setCount: row.set_count,
  };
}

async function writeLayout(db: Db, workoutId: number, items: RoutineItem[]) {
  for (const row of toRows(items)) {
    const existing = await db.getFirstAsync<{ id: number }>(
      'SELECT id FROM workout_exercise WHERE workout_id = ? AND exercise_id = ?',
      workoutId,
      row.exerciseId,
    );
    if (existing) {
      await db.runAsync(
        'UPDATE workout_exercise SET position = ?, superset_group = ? WHERE id = ?',
        row.position,
        row.supersetGroup,
        existing.id,
      );
    } else {
      await db.runAsync(
        `INSERT INTO workout_exercise (workout_id, exercise_id, position, superset_group)
         VALUES (?, ?, ?, ?)`,
        workoutId,
        row.exerciseId,
        row.position,
        row.supersetGroup,
      );
    }
  }
}

/**
 * Starts a workout from a routine: its title, exercises, order and supersets are copied, so
 * changing or deleting the routine later never changes the workout. Returns the workout's id.
 */
export async function startWorkout(
  routineId: number,
  options: { startedAt: Date; loggedLater: boolean },
): Promise<number> {
  const db = await getDb();
  let id = 0;
  await db.withExclusiveTransactionAsync(async (tx) => {
    const active = await tx.getFirstAsync<{ id: number }>(
      'SELECT id FROM workout WHERE ended_at IS NULL',
    );
    if (active) throw new WorkoutInProgressError();
    const routine = await tx.getFirstAsync<{ title: string }>(
      'SELECT title FROM routine WHERE id = ?',
      routineId,
    );
    if (!routine) throw new Error('Routine not found');
    const rows = await tx.getAllAsync<{ exercise_id: number; position: number; superset_group: number | null }>(
      'SELECT exercise_id, position, superset_group FROM routine_exercise WHERE routine_id = ?',
      routineId,
    );
    const result = await tx.runAsync(
      `INSERT INTO workout (routine_id, title, started_at, ended_at, logged_later)
       VALUES (?, ?, ?, NULL, ?)`,
      routineId,
      routine.title,
      toLocalIso(options.startedAt),
      options.loggedLater ? 1 : 0,
    );
    id = result.lastInsertRowId;
    const items = fromRows(
      rows.map((r) => ({ exerciseId: r.exercise_id, position: r.position, supersetGroup: r.superset_group })),
    );
    await writeLayout(tx, id, items);
  });
  return id;
}

export async function getWorkout(id: number): Promise<WorkoutDetail | null> {
  const db = await getDb();
  const workout = await db.getFirstAsync<WorkoutRow & { ended_at: string | null }>(
    'SELECT id, title, started_at, ended_at, logged_later FROM workout WHERE id = ?',
    id,
  );
  if (!workout) return null;
  const entries = await db.getAllAsync<EntryRow>(
    `SELECT id, exercise_id, position, superset_group FROM workout_exercise
     WHERE workout_id = ? ORDER BY position`,
    id,
  );
  const sets = await db.getAllAsync<SetRow>(
    `SELECT ${SET_COLUMNS} FROM workout_set s
       JOIN workout_exercise e ON e.id = s.workout_exercise_id
     WHERE e.workout_id = ? ORDER BY s.workout_exercise_id, s.position`,
    id,
  );
  return {
    id: workout.id,
    title: workout.title,
    startedAt: workout.started_at,
    endedAt: workout.ended_at,
    loggedLater: workout.logged_later === 1,
    entries: entries.map(toEntry),
    sets: sets.map(toSet),
  };
}

export type NewSet = { entryId: number; weight: Weight | null; reps: number };

/**
 * Logs a set, or a superset round (one set per exercise, all with the same number). The number
 * is the next one after the highest already logged across those exercises.
 */
export async function addSets(sets: NewSet[], now = new Date()): Promise<void> {
  if (sets.length === 0) return;
  const db = await getDb();
  const ids = sets.map((s) => s.entryId);
  const marks = ids.map(() => '?').join(', ');
  await db.withExclusiveTransactionAsync(async (tx) => {
    const row = await tx.getFirstAsync<{ n: number | null }>(
      `SELECT MAX(position) AS n FROM workout_set WHERE workout_exercise_id IN (${marks})`,
      ...ids,
    );
    const position = (row?.n ?? 0) + 1;
    const completedAt = toLocalIso(now);
    for (const set of sets) {
      await tx.runAsync(
        `INSERT INTO workout_set
           (workout_exercise_id, position, weight_value, weight_unit, reps, completed_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        set.entryId,
        position,
        set.weight?.value ?? null,
        set.weight?.unit ?? null,
        set.reps,
        completedAt,
      );
    }
  });
}

export type SetChange = { setId: number; weight: Weight | null; reps: number };

/** Edits sets in place (a set, or each set of a round). */
export async function updateSets(changes: SetChange[]): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (const c of changes) {
      await tx.runAsync(
        'UPDATE workout_set SET weight_value = ?, weight_unit = ?, reps = ? WHERE id = ?',
        c.weight?.value ?? null,
        c.weight?.unit ?? null,
        c.reps,
        c.setId,
      );
    }
  });
}

/**
 * Deletes set number `position` of these exercises (one exercise for a set, all of a superset's
 * for a round). The sets after it move up a number.
 */
export async function deleteSets(entryIds: number[], position: number): Promise<void> {
  if (entryIds.length === 0) return;
  const db = await getDb();
  const marks = entryIds.map(() => '?').join(', ');
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      `DELETE FROM workout_set WHERE workout_exercise_id IN (${marks}) AND position = ?`,
      ...entryIds,
      position,
    );
    await tx.runAsync(
      `UPDATE workout_set SET position = position - 1
       WHERE workout_exercise_id IN (${marks}) AND position > ?`,
      ...entryIds,
      position,
    );
  });
}

/**
 * Today's exercises after Add exercise, Make superset or Ungroup. Only the workout's own copy
 * changes; the routine is never touched. Existing exercises keep their sets.
 */
export async function saveWorkoutLayout(workoutId: number, items: RoutineItem[]): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    await writeLayout(tx, workoutId, items);
  });
}

/** Finish isn't possible without a set (spec). */
export class NoSetsError extends Error {
  constructor() {
    super('A workout needs at least one set to finish');
  }
}

/**
 * Saves the end time. Exercises with no sets are left out of the saved workout (owner,
 * 2026-12-18), and a superset left with one exercise becomes a regular one.
 */
export async function finishWorkout(id: number, endedAt: Date): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    const count = await tx.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM workout_set s
         JOIN workout_exercise e ON e.id = s.workout_exercise_id
       WHERE e.workout_id = ?`,
      id,
    );
    if (!count || count.n === 0) throw new NoSetsError();
    await tx.runAsync(
      `DELETE FROM workout_exercise WHERE workout_id = ?
         AND NOT EXISTS (SELECT 1 FROM workout_set s WHERE s.workout_exercise_id = workout_exercise.id)`,
      id,
    );
    const rows = await tx.getAllAsync<EntryRow>(
      'SELECT id, exercise_id, position, superset_group FROM workout_exercise WHERE workout_id = ?',
      id,
    );
    const items = fromRows(
      rows.map((r) => ({ exerciseId: r.exercise_id, position: r.position, supersetGroup: r.superset_group })),
    );
    await writeLayout(tx, id, items);
    await tx.runAsync(
      'UPDATE workout SET ended_at = ? WHERE id = ? AND ended_at IS NULL',
      toLocalIso(endedAt),
      id,
    );
  });
}

/** Deletes the workout in progress and everything logged in it. */
export async function discardWorkout(id: number): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    const open = await tx.getFirstAsync<{ id: number }>(
      'SELECT id FROM workout WHERE id = ? AND ended_at IS NULL',
      id,
    );
    if (!open) return;
    await tx.runAsync(
      `DELETE FROM workout_set WHERE workout_exercise_id IN
         (SELECT id FROM workout_exercise WHERE workout_id = ?)`,
      id,
    );
    await tx.runAsync('DELETE FROM workout_exercise WHERE workout_id = ?', id);
    await tx.runAsync('DELETE FROM workout WHERE id = ?', id);
  });
}

/**
 * "Last time" for each exercise: its sets in the most recent finished workout that included it,
 * from any routine, that started before `before` (so a past-date workout shows what came before
 * it). Exercises never done are left out.
 */
export async function lastSets(
  exerciseIds: number[],
  before: string,
  excludeWorkoutId: number,
): Promise<Map<number, SetRecord[]>> {
  const out = new Map<number, SetRecord[]>();
  if (exerciseIds.length === 0) return out;
  const db = await getDb();
  const marks = exerciseIds.map(() => '?').join(', ');
  const rows = await db.getAllAsync<SetRow & { exercise_id: number; workout_id: number; started_at: string }>(
    `SELECT ${SET_COLUMNS}, e.exercise_id, w.id AS workout_id, w.started_at
       FROM workout_set s
       JOIN workout_exercise e ON e.id = s.workout_exercise_id
       JOIN workout w ON w.id = e.workout_id
     WHERE w.ended_at IS NOT NULL AND w.id != ? AND e.exercise_id IN (${marks})`,
    excludeWorkoutId,
    ...exerciseIds,
  );
  const limit = Date.parse(before);
  // Times carry their own offsets, so they're compared as moments, not as text.
  const latest = new Map<number, { workoutId: number; time: number }>();
  for (const r of rows) {
    const time = Date.parse(r.started_at);
    if (!(time < limit)) continue;
    const best = latest.get(r.exercise_id);
    if (!best || time > best.time || (time === best.time && r.workout_id > best.workoutId)) {
      latest.set(r.exercise_id, { workoutId: r.workout_id, time });
    }
  }
  for (const r of rows) {
    if (latest.get(r.exercise_id)?.workoutId !== r.workout_id) continue;
    const list = out.get(r.exercise_id) ?? [];
    list.push(toSet(r));
    out.set(r.exercise_id, list);
  }
  for (const list of out.values()) list.sort((a, b) => a.position - b.position);
  return out;
}

// ---- History (features/workout-history) ----

/**
 * Every finished workout with its counts, newest start first. The History tab groups them by
 * month in the phone's time zone (`src/lib/history.ts`). A workout in progress isn't listed.
 */
export async function listFinishedWorkouts(): Promise<WorkoutSummary[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: number;
    title: string;
    started_at: string;
    ended_at: string;
    exercise_count: number;
    set_count: number;
  }>(
    `SELECT w.id, w.title, w.started_at, w.ended_at,
       (SELECT COUNT(*) FROM workout_exercise e WHERE e.workout_id = w.id) AS exercise_count,
       (SELECT COUNT(*) FROM workout_set s
          JOIN workout_exercise e ON e.id = s.workout_exercise_id
         WHERE e.workout_id = w.id) AS set_count
     FROM workout w WHERE w.ended_at IS NOT NULL`,
  );
  return rows
    .map((r) => ({
      id: r.id,
      title: r.title,
      startedAt: r.started_at,
      endedAt: r.ended_at,
      exerciseCount: r.exercise_count,
      setCount: r.set_count,
    }))
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt) || b.id - a.id);
}

// ---- Progress (features/progress-charts) ----

/**
 * Every set of every finished workout (or only one exercise's), with its workout's id and start.
 * Progress works out its weeks, charts and records from these (`src/lib/progress.ts`); nothing
 * is stored, so edits and deletes in History show straight away.
 */
export async function listProgressSets(exerciseId?: number): Promise<ProgressSet[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    workout_id: number;
    started_at: string;
    exercise_id: number;
    position: number;
    weight_value: number | null;
    weight_unit: string | null;
    reps: number;
  }>(
    `SELECT w.id AS workout_id, w.started_at, e.exercise_id, s.position, s.weight_value, s.weight_unit, s.reps
       FROM workout_set s
       JOIN workout_exercise e ON e.id = s.workout_exercise_id
       JOIN workout w ON w.id = e.workout_id
     WHERE w.ended_at IS NOT NULL${exerciseId === undefined ? '' : ' AND e.exercise_id = ?'}`,
    ...(exerciseId === undefined ? [] : [exerciseId]),
  );
  return rows.map((r) => ({
    workoutId: r.workout_id,
    startedAt: r.started_at,
    exerciseId: r.exercise_id,
    position: r.position,
    weight:
      r.weight_value === null || (r.weight_unit !== 'kg' && r.weight_unit !== 'lb')
        ? null
        : { value: r.weight_value, unit: r.weight_unit as WeightUnit },
    reps: r.reps,
  }));
}

/** A past workout's start or end in the future, or an end not after its start (spec). */
export class InvalidTimesError extends Error {
  constructor() {
    super('A past workout must end after it starts, and neither can be in the future');
  }
}

/**
 * Saves an edited past workout in one go, or nothing if any of it fails (spec): its times, its
 * exercises (added, removed, order, supersets) and its sets (added, edited, deleted, numbers).
 * The title and the routine are never touched. Pass `finalDraft(...)`: exercises with no sets
 * have already been dropped; with none left, delete the workout instead (NoSetsError).
 */
export async function saveWorkoutEdit(id: number, draft: WorkoutDraft, now = new Date()): Promise<void> {
  if (!timesValid(validateTimes(draft.startedAt, draft.endedAt, now))) throw new InvalidTimesError();
  if (draft.sets.length === 0) throw new NoSetsError();
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    const updated = await tx.runAsync(
      'UPDATE workout SET started_at = ?, ended_at = ? WHERE id = ? AND ended_at IS NOT NULL',
      toLocalIso(draft.startedAt),
      toLocalIso(draft.endedAt),
      id,
    );
    if (updated.changes === 0) throw new Error('Workout not found');

    // Sets deleted in the edit, and exercises taken out (with their sets).
    const keepExercises = new Set(exerciseIdsOf(draft.items));
    const keepSets = new Set(draft.sets.filter((s) => s.ref > 0).map((s) => s.ref));
    const savedSets = await tx.getAllAsync<{ id: number }>(
      `SELECT s.id FROM workout_set s JOIN workout_exercise e ON e.id = s.workout_exercise_id
       WHERE e.workout_id = ?`,
      id,
    );
    for (const s of savedSets) {
      if (!keepSets.has(s.id)) await tx.runAsync('DELETE FROM workout_set WHERE id = ?', s.id);
    }
    const savedEntries = await tx.getAllAsync<{ id: number; exercise_id: number }>(
      'SELECT id, exercise_id FROM workout_exercise WHERE workout_id = ?',
      id,
    );
    for (const e of savedEntries) {
      if (keepExercises.has(e.exercise_id)) continue;
      await tx.runAsync('DELETE FROM workout_set WHERE workout_exercise_id = ?', e.id);
      await tx.runAsync('DELETE FROM workout_exercise WHERE id = ?', e.id);
    }

    // Order and supersets, then every set where it now belongs.
    await writeLayout(tx, id, draft.items);
    const entries = await tx.getAllAsync<{ id: number; exercise_id: number }>(
      'SELECT id, exercise_id FROM workout_exercise WHERE workout_id = ?',
      id,
    );
    const entryOf = new Map(entries.map((e) => [e.exercise_id, e.id]));
    const completedAt = toLocalIso(draft.endedAt);
    for (const s of draft.sets) {
      const entryId = entryOf.get(s.exerciseId);
      if (entryId === undefined) throw new Error('Set for an exercise not in the workout');
      if (s.ref > 0) {
        await tx.runAsync(
          `UPDATE workout_set SET workout_exercise_id = ?, position = ?, weight_value = ?, weight_unit = ?,
             reps = ? WHERE id = ?`,
          entryId,
          s.position,
          s.weight?.value ?? null,
          s.weight?.unit ?? null,
          s.reps,
          s.ref,
        );
      } else {
        await tx.runAsync(
          `INSERT INTO workout_set
             (workout_exercise_id, position, weight_value, weight_unit, reps, completed_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          entryId,
          s.position,
          s.weight?.value ?? null,
          s.weight?.unit ?? null,
          s.reps,
          completedAt,
        );
      }
    }
  });
}

/** Deletes a finished workout with its exercises and sets, and nothing else. */
export async function deleteWorkout(id: number): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    const finished = await tx.getFirstAsync<{ id: number }>(
      'SELECT id FROM workout WHERE id = ? AND ended_at IS NOT NULL',
      id,
    );
    if (!finished) return;
    await tx.runAsync(
      `DELETE FROM workout_set WHERE workout_exercise_id IN
         (SELECT id FROM workout_exercise WHERE workout_id = ?)`,
      id,
    );
    await tx.runAsync('DELETE FROM workout_exercise WHERE workout_id = ?', id);
    await tx.runAsync('DELETE FROM workout WHERE id = ?', id);
  });
}

/** How many workouts have logged an exercise (its delete sheet says they keep it). */
export async function countWorkoutsUsing(exerciseId: number): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(DISTINCT workout_id) AS n FROM workout_exercise WHERE exercise_id = ?',
    exerciseId,
  );
  return row?.n ?? 0;
}
