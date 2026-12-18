// Reads and writes body measurements and the goal weight. Every value is saved exactly as typed,
// with its unit. Screens never touch SQL; they go through here.
// Spec and design: features/body-metrics/01_spec.md and 02_design.md.
import { isMetricType, type BodyEntry, type MetricUnit, type NewEntry } from '@/lib/body';
import type { Weight, WeightUnit } from '@/lib/units';
import { toLocalIso } from '@/lib/workout';

import { getDb } from './database';

type Row = { id: number; measured_at: string; type: string; value: number; unit: string };

const UNITS: readonly string[] = ['kg', 'lb', 'cm', 'ft_in', '%'];

/** Every measurement. Rows with an unknown type or unit (never written by the app) are left out. */
export async function listBodyEntries(): Promise<BodyEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>('SELECT id, measured_at, type, value, unit FROM body_metric');
  return rows
    .filter((r) => isMetricType(r.type) && UNITS.includes(r.unit))
    .map((r) => ({
      id: r.id,
      measuredAt: r.measured_at,
      type: r.type as BodyEntry['type'],
      value: r.value,
      unit: r.unit as MetricUnit,
    }));
}

/** Logs several metrics at once: one row each, all at the same date and time, in one go. */
export async function addBodyEntries(entries: NewEntry[], measuredAt: Date): Promise<void> {
  if (entries.length === 0) return;
  const db = await getDb();
  const at = toLocalIso(measuredAt);
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (const e of entries) {
      await tx.runAsync(
        'INSERT INTO body_metric (measured_at, type, value, unit) VALUES (?, ?, ?, ?)',
        at,
        e.type,
        e.value,
        e.unit,
      );
    }
  });
}

export async function updateBodyEntry(
  id: number,
  change: { value: number; unit: MetricUnit; measuredAt: Date },
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE body_metric SET value = ?, unit = ?, measured_at = ? WHERE id = ?',
    change.value,
    change.unit,
    toLocalIso(change.measuredAt),
    id,
  );
}

export async function deleteBodyEntry(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM body_metric WHERE id = ?', id);
}

// ---- Goal weight (stored on the settings row) ----

export async function getGoalWeight(): Promise<Weight | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ goal_weight_value: number | null; goal_weight_unit: string | null }>(
    'SELECT goal_weight_value, goal_weight_unit FROM settings WHERE id = 1',
  );
  if (!row || row.goal_weight_value === null) return null;
  if (row.goal_weight_unit !== 'kg' && row.goal_weight_unit !== 'lb') return null;
  return { value: row.goal_weight_value, unit: row.goal_weight_unit as WeightUnit };
}

/** Saves the goal exactly as typed, with its unit; null removes it. */
export async function setGoalWeight(goal: Weight | null): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE settings SET goal_weight_value = ?, goal_weight_unit = ? WHERE id = 1',
    goal ? goal.value : null,
    goal ? goal.unit : null,
  );
}
