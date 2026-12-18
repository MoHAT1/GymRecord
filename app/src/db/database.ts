// The one SQLite database on the phone. Schema: _shared/data-model.md.
// Migrations run in order; PRAGMA user_version records which ones have run.
import * as SQLite from 'expo-sqlite';

import { BUILTIN_EXERCISES } from './builtinExercises';

const MIGRATIONS: string[] = [
  // 1: settings (feature: settings)
  `CREATE TABLE IF NOT EXISTS settings (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     weight_unit TEXT NOT NULL DEFAULT 'kg',
     height_unit TEXT NOT NULL DEFAULT 'cm',
     language TEXT NOT NULL DEFAULT 'en',
     theme TEXT NOT NULL DEFAULT 'dark'
   );
   INSERT OR IGNORE INTO settings (id) VALUES (1);
   CREATE TABLE IF NOT EXISTS app_state (
     key TEXT PRIMARY KEY NOT NULL,
     value TEXT NOT NULL
   );`,
  // 2: exercise (feature: exercise-library). Built-in rows are added by syncBuiltins below.
  `CREATE TABLE IF NOT EXISTS exercise (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     builtin_key TEXT UNIQUE,
     name TEXT,
     muscle_group TEXT NOT NULL,
     is_compound INTEGER NOT NULL DEFAULT 0,
     target TEXT,
     logs_weight INTEGER NOT NULL DEFAULT 1,
     photo_path TEXT,
     is_custom INTEGER NOT NULL DEFAULT 0
   );`,
  // 3: routine, routine_exercise (feature: routines)
  `CREATE TABLE IF NOT EXISTS routine (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     title TEXT NOT NULL,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );
   CREATE TABLE IF NOT EXISTS routine_exercise (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     routine_id INTEGER NOT NULL REFERENCES routine(id),
     exercise_id INTEGER NOT NULL REFERENCES exercise(id),
     position INTEGER NOT NULL,
     superset_group INTEGER
   );
   CREATE INDEX IF NOT EXISTS routine_exercise_by_routine
     ON routine_exercise (routine_id, position);
   CREATE INDEX IF NOT EXISTS routine_exercise_by_exercise
     ON routine_exercise (exercise_id);`,
  // 4: workout, workout_exercise, workout_set; exercise.is_hidden (feature: workout-logging)
  `ALTER TABLE exercise ADD COLUMN is_hidden INTEGER NOT NULL DEFAULT 0;
   CREATE TABLE IF NOT EXISTS workout (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     routine_id INTEGER REFERENCES routine(id),
     title TEXT NOT NULL,
     started_at TEXT NOT NULL,
     ended_at TEXT,
     logged_later INTEGER NOT NULL DEFAULT 0
   );
   CREATE UNIQUE INDEX IF NOT EXISTS workout_one_in_progress
     ON workout ((ended_at IS NULL)) WHERE ended_at IS NULL;
   CREATE TABLE IF NOT EXISTS workout_exercise (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     workout_id INTEGER NOT NULL REFERENCES workout(id),
     exercise_id INTEGER NOT NULL REFERENCES exercise(id),
     position INTEGER NOT NULL,
     superset_group INTEGER
   );
   CREATE INDEX IF NOT EXISTS workout_exercise_by_workout
     ON workout_exercise (workout_id, position);
   CREATE INDEX IF NOT EXISTS workout_exercise_by_exercise
     ON workout_exercise (exercise_id);
   CREATE TABLE IF NOT EXISTS workout_set (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     workout_exercise_id INTEGER NOT NULL REFERENCES workout_exercise(id),
     position INTEGER NOT NULL,
     weight_value REAL,
     weight_unit TEXT,
     reps INTEGER NOT NULL,
     completed_at TEXT NOT NULL
   );
   CREATE INDEX IF NOT EXISTS workout_set_by_exercise
     ON workout_set (workout_exercise_id, position);`,
  // 5: body_metric; settings.goal_weight_value / goal_weight_unit (feature: body-metrics)
  `CREATE TABLE IF NOT EXISTS body_metric (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     measured_at TEXT NOT NULL,
     type TEXT NOT NULL,
     value REAL NOT NULL,
     unit TEXT NOT NULL
   );
   CREATE INDEX IF NOT EXISTS body_metric_by_type ON body_metric (type, measured_at);
   ALTER TABLE settings ADD COLUMN goal_weight_value REAL;
   ALTER TABLE settings ADD COLUMN goal_weight_unit TEXT;`,
];

/**
 * Adds any built-in exercise that's missing and keeps the built-in ones' group and type in step
 * with BUILTIN_EXERCISES. Never touches custom exercises or photos.
 */
async function syncBuiltins(db: SQLite.SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    for (const ex of BUILTIN_EXERCISES) {
      await db.runAsync(
        `INSERT INTO exercise (builtin_key, muscle_group, is_compound, logs_weight, is_custom)
         VALUES (?, ?, ?, ?, 0)
         ON CONFLICT(builtin_key) DO UPDATE SET
           muscle_group = excluded.muscle_group,
           is_compound = excluded.is_compound,
           logs_weight = excluded.logs_weight`,
        ex.key,
        ex.group,
        ex.compound ? 1 : 0,
        ex.logsWeight ? 1 : 0,
      );
    }
  });
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function open(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('gymr.db');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (let i = current; i < MIGRATIONS.length; i++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[i]);
      await db.execAsync(`PRAGMA user_version = ${i + 1}`);
    });
  }
  await syncBuiltins(db);
  return db;
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = open().catch((e) => {
      dbPromise = null; // let "Try again" open it again
      throw e;
    });
  }
  return dbPromise;
}
