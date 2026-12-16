// The one SQLite database on the phone. Schema: _shared/data-model.md.
// Migrations run in order; PRAGMA user_version records which ones have run.
import * as SQLite from 'expo-sqlite';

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
];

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
