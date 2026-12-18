// Stands in for expo-sqlite in tests: Node's own SQLite (node:sqlite, Node 22.5 or later), in
// memory, so the app's real migrations and queries run. Each test file gets its own database.
// Use: jest.mock('expo-sqlite', () => require('../testing/nodeSqliteMock').expoSqliteMock());
type Statement = {
  run: (...p: unknown[]) => { lastInsertRowid: number | bigint; changes: number | bigint };
  all: (...p: unknown[]) => unknown[];
  get: (...p: unknown[]) => unknown;
};
type SyncDb = { exec: (sql: string) => void; prepare: (sql: string) => Statement };

export function expoSqliteMock() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (path: string) => SyncDb };
  const db = new DatabaseSync(':memory:');
  const inTransaction = async (begin: string, fn: () => Promise<void>) => {
    db.exec(begin);
    try {
      await fn();
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };
  const api = {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, ...params: unknown[]) => {
      const r = db.prepare(sql).run(...params);
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    getAllAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).all(...params),
    getFirstAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).get(...params) ?? null,
    withTransactionAsync: (fn: () => Promise<void>) => inTransaction('BEGIN', fn),
    withExclusiveTransactionAsync: (fn: (tx: unknown) => Promise<void>) =>
      inTransaction('BEGIN EXCLUSIVE', () => fn(api)),
  };
  return { openDatabaseAsync: async () => api };
}
