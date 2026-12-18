// Reads and writes routines and their exercise lists. Screens never touch SQL; they go through here.
import { fromRows, toRows, type RoutineDraft, type RoutineItem, type RoutineRow } from '@/lib/routines';

import { getDb } from './database';

export type RoutineSummary = {
  id: number;
  title: string;
  /** In routine order, supersets included. */
  exerciseIds: number[];
  supersetCount: number;
};

export type Routine = { id: number; title: string; items: RoutineItem[] };

type ExerciseRow = {
  routine_id: number;
  exercise_id: number;
  position: number;
  superset_group: number | null;
};

const toRow = (r: ExerciseRow): RoutineRow => ({
  exerciseId: r.exercise_id,
  position: r.position,
  supersetGroup: r.superset_group,
});

/** Every routine, oldest first, with what the Workout tab's cards need. */
export async function listRoutines(): Promise<RoutineSummary[]> {
  const db = await getDb();
  const routines = await db.getAllAsync<{ id: number; title: string }>(
    'SELECT id, title FROM routine ORDER BY id',
  );
  const rows = await db.getAllAsync<ExerciseRow>(
    `SELECT routine_id, exercise_id, position, superset_group FROM routine_exercise
     ORDER BY routine_id, position`,
  );
  const byRoutine = new Map<number, RoutineRow[]>();
  for (const r of rows) {
    const list = byRoutine.get(r.routine_id) ?? [];
    list.push(toRow(r));
    byRoutine.set(r.routine_id, list);
  }
  return routines.map((r) => {
    const items = fromRows(byRoutine.get(r.id) ?? []);
    return {
      id: r.id,
      title: r.title,
      exerciseIds: items.flatMap((it) => (it.kind === 'single' ? [it.exerciseId] : it.exerciseIds)),
      supersetCount: items.filter((it) => it.kind === 'superset').length,
    };
  });
}

export async function getRoutine(id: number): Promise<Routine | null> {
  const db = await getDb();
  const routine = await db.getFirstAsync<{ id: number; title: string }>(
    'SELECT id, title FROM routine WHERE id = ?',
    id,
  );
  if (!routine) return null;
  const rows = await db.getAllAsync<ExerciseRow>(
    `SELECT routine_id, exercise_id, position, superset_group FROM routine_exercise
     WHERE routine_id = ? ORDER BY position`,
    id,
  );
  return { id: routine.id, title: routine.title, items: fromRows(rows.map(toRow)) };
}

async function writeExercises(
  db: Awaited<ReturnType<typeof getDb>>,
  routineId: number,
  items: RoutineItem[],
) {
  await db.runAsync('DELETE FROM routine_exercise WHERE routine_id = ?', routineId);
  for (const row of toRows(items)) {
    await db.runAsync(
      `INSERT INTO routine_exercise (routine_id, exercise_id, position, superset_group)
       VALUES (?, ?, ?, ?)`,
      routineId,
      row.exerciseId,
      row.position,
      row.supersetGroup,
    );
  }
}

/** Saves a new routine; the title is saved trimmed. Returns its id. */
export async function createRoutine(draft: RoutineDraft): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  let id = 0;
  await db.withExclusiveTransactionAsync(async (tx) => {
    const result = await tx.runAsync(
      'INSERT INTO routine (title, created_at, updated_at) VALUES (?, ?, ?)',
      draft.title.trim(),
      now,
      now,
    );
    id = result.lastInsertRowId;
    await writeExercises(tx, id, draft.items);
  });
  return id;
}

/** Replaces a routine's title and exercise list in one go. */
export async function updateRoutine(id: number, draft: RoutineDraft): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      'UPDATE routine SET title = ?, updated_at = ? WHERE id = ?',
      draft.title.trim(),
      new Date().toISOString(),
      id,
    );
    await writeExercises(tx, id, draft.items);
  });
}

/**
 * Deletes a routine and its exercise list. Workouts keep their own copy of its title and
 * exercises; only their link to it is cleared (workout-logging), so a workout in progress
 * carries on.
 */
export async function deleteRoutine(id: number): Promise<void> {
  const db = await getDb();
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync('UPDATE workout SET routine_id = NULL WHERE routine_id = ?', id);
    await tx.runAsync('DELETE FROM routine_exercise WHERE routine_id = ?', id);
    await tx.runAsync('DELETE FROM routine WHERE id = ?', id);
  });
}

/** How many routines use an exercise (for the exercise's delete warning). */
export async function countRoutinesUsing(exerciseId: number): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(DISTINCT routine_id) AS n FROM routine_exercise WHERE exercise_id = ?',
    exerciseId,
  );
  return row?.n ?? 0;
}
