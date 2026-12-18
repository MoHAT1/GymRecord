// Reads and writes exercises. Screens never touch SQL; they go through here.
import type { Exercise } from '@/lib/exercises';
import { isMuscleGroup, type MuscleGroup } from '@/lib/muscles';

import { getDb } from './database';

type Row = {
  id: number;
  builtin_key: string | null;
  name: string | null;
  muscle_group: string;
  is_compound: number;
  target: string | null;
  logs_weight: number;
  photo_path: string | null;
  is_custom: number;
};

const SELECT = `SELECT id, builtin_key, name, muscle_group, is_compound, target, logs_weight,
  photo_path, is_custom FROM exercise`;

export function rowToExercise(row: Row): Exercise {
  return {
    id: row.id,
    builtinKey: row.builtin_key,
    name: row.name,
    // An unknown group can only come from a damaged row; show it under Core rather than lose it.
    muscleGroup: isMuscleGroup(row.muscle_group) ? row.muscle_group : 'core',
    isCompound: row.is_compound === 1,
    target: row.target,
    logsWeight: row.logs_weight === 1,
    photoPath: row.photo_path,
    isCustom: row.is_custom === 1,
  };
}

/** The library and the pickers: hidden exercises (deleted after being logged) are left out. */
export async function listExercises(): Promise<Exercise[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>(`${SELECT} WHERE is_hidden = 0`);
  return rows.map(rowToExercise);
}

/** Every exercise, hidden ones too: workouts keep showing what was logged. */
export async function listAllExercises(): Promise<Exercise[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>(SELECT);
  return rows.map(rowToExercise);
}

export async function getExercise(id: number): Promise<Exercise | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Row>(`${SELECT} WHERE id = ?`, id);
  return row ? rowToExercise(row) : null;
}

export type CustomExerciseData = {
  name: string;
  muscleGroup: MuscleGroup;
  target: string | null;
  logsWeight: boolean;
  isCompound: boolean;
};

export async function createCustomExercise(data: CustomExerciseData): Promise<number> {
  const db = await getDb();
  const result = await db.runAsync(
    `INSERT INTO exercise (name, muscle_group, target, logs_weight, is_compound, is_custom)
     VALUES (?, ?, ?, ?, ?, 1)`,
    data.name,
    data.muscleGroup,
    data.target,
    data.logsWeight ? 1 : 0,
    data.isCompound ? 1 : 0,
  );
  return result.lastInsertRowId;
}

/** Only custom exercises can be edited; built-in ones stay as they are (owner's decision). */
export async function updateCustomExercise(id: number, data: CustomExerciseData): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE exercise SET name = ?, muscle_group = ?, target = ?, logs_weight = ?, is_compound = ?
     WHERE id = ? AND is_custom = 1`,
    data.name,
    data.muscleGroup,
    data.target,
    data.logsWeight ? 1 : 0,
    data.isCompound ? 1 : 0,
    id,
  );
}

/**
 * Deletes a custom exercise; built-in ones can't be deleted (owner's decision).
 * It is taken out of every routine; a superset left with one exercise stops being one
 * (routines design). One that has been logged in a workout is hidden instead: it leaves the
 * library and the pickers, but workouts keep its name, photo and sets (workout-logging, owner
 * 2026-12-18). Returns 'deleted' (the caller then deletes its photo file), 'hidden' (the photo
 * stays), or null when nothing changed.
 */
export async function deleteCustomExercise(id: number): Promise<'deleted' | 'hidden' | null> {
  const db = await getDb();
  let outcome: 'deleted' | 'hidden' | null = null;
  await db.withExclusiveTransactionAsync(async (tx) => {
    const custom = await tx.getFirstAsync<{ id: number }>(
      'SELECT id FROM exercise WHERE id = ? AND is_custom = 1',
      id,
    );
    if (!custom) return;
    await tx.runAsync('DELETE FROM routine_exercise WHERE exercise_id = ?', id);
    await tx.runAsync(
      `UPDATE routine_exercise SET superset_group = NULL
       WHERE superset_group IS NOT NULL
         AND (SELECT COUNT(*) FROM routine_exercise AS other
              WHERE other.routine_id = routine_exercise.routine_id
                AND other.superset_group = routine_exercise.superset_group) < 2`,
    );
    const logged = await tx.getFirstAsync<{ id: number }>(
      'SELECT id FROM workout_exercise WHERE exercise_id = ? LIMIT 1',
      id,
    );
    if (logged) {
      await tx.runAsync('UPDATE exercise SET is_hidden = 1 WHERE id = ?', id);
      outcome = 'hidden';
    } else {
      await tx.runAsync('DELETE FROM exercise WHERE id = ? AND is_custom = 1', id);
      outcome = 'deleted';
    }
  });
  return outcome;
}

/** Any exercise, built-in or custom, can have its own photo. null brings the figure back. */
export async function setExercisePhoto(id: number, photoPath: string | null): Promise<void> {
  const db = await getDb();
  await db.runAsync('UPDATE exercise SET photo_path = ? WHERE id = ?', photoPath, id);
}
