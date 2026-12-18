// Body metrics against a real SQLite database: migration 5, entries saved exactly as typed with
// their unit, edits and deletes, and the goal weight. Node's SQLite stands in for expo-sqlite.
// Spec: features/body-metrics/01_spec.md (AC 1, 2, 3 and 8, and "Automated in 03_build").
import {
  addBodyEntries,
  deleteBodyEntry,
  getGoalWeight,
  listBodyEntries,
  setGoalWeight,
  updateBodyEntry,
} from '@/db/bodyRepo';
import { getDb } from '@/db/database';
import { entriesOf, latestOf } from '@/lib/body';

jest.mock('expo-sqlite', () => require('../testing/nodeSqliteMock').expoSqliteMock());

beforeEach(async () => {
  const db = await getDb();
  await db.execAsync('DELETE FROM body_metric; UPDATE settings SET goal_weight_value = NULL, goal_weight_unit = NULL;');
});

it('migration 5 adds the body_metric table and the goal columns', async () => {
  const db = await getDb();
  const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(body_metric)');
  expect(columns.map((c) => c.name)).toEqual(['id', 'measured_at', 'type', 'value', 'unit']);
  const settings = await db.getAllAsync<{ name: string }>('PRAGMA table_info(settings)');
  expect(settings.map((c) => c.name)).toEqual(expect.arrayContaining(['goal_weight_value', 'goal_weight_unit']));
});

it('logs several measurements at the same date and time, exactly as typed (AC 1, 8)', async () => {
  const at = new Date(2026, 11, 18, 8, 30);
  await addBodyEntries(
    [
      { type: 'weight', value: 181.66, unit: 'lb' },
      { type: 'body_fat', value: 18.5, unit: '%' },
      { type: 'height', value: 70.87, unit: 'ft_in' },
    ],
    at,
  );
  const all = await listBodyEntries();
  expect(all).toHaveLength(3);
  expect(new Set(all.map((e) => e.measuredAt)).size).toBe(1);
  expect(Date.parse(all[0].measuredAt)).toBe(at.getTime());
  expect(latestOf(all, 'weight')).toMatchObject({ value: 181.66, unit: 'lb' });
  expect(latestOf(all, 'height')).toMatchObject({ value: 70.87, unit: 'ft_in' });
});

it('any number of entries a day; edit and delete any of them (AC 2, 3)', async () => {
  await addBodyEntries([{ type: 'weight', value: 82.4, unit: 'kg' }], new Date(2026, 11, 18, 8, 0));
  await addBodyEntries([{ type: 'weight', value: 83.1, unit: 'kg' }], new Date(2026, 11, 18, 20, 0));
  await addBodyEntries([{ type: 'weight', value: 84, unit: 'kg' }], new Date(2025, 0, 2, 7, 0));
  let weights = entriesOf(await listBodyEntries(), 'weight');
  expect(weights.map((e) => e.value)).toEqual([83.1, 82.4, 84]);

  // Edit the year-old entry: new value, unit and date.
  const old = weights[2];
  await updateBodyEntry(old.id, { value: 180, unit: 'lb', measuredAt: new Date(2026, 11, 19, 7, 0) });
  weights = entriesOf(await listBodyEntries(), 'weight');
  expect(weights[0]).toMatchObject({ id: old.id, value: 180, unit: 'lb' });

  await deleteBodyEntry(weights[1].id);
  weights = entriesOf(await listBodyEntries(), 'weight');
  expect(weights.map((e) => e.value)).toEqual([180, 82.4]);
});

it('keeps one goal weight with its unit, and removes it', async () => {
  expect(await getGoalWeight()).toBeNull();
  await setGoalWeight({ value: 78, unit: 'kg' });
  expect(await getGoalWeight()).toEqual({ value: 78, unit: 'kg' });
  await setGoalWeight({ value: 172.5, unit: 'lb' });
  expect(await getGoalWeight()).toEqual({ value: 172.5, unit: 'lb' });
  await setGoalWeight(null);
  expect(await getGoalWeight()).toBeNull();
});
