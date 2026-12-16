// Reads and writes the settings row. Screens never touch SQL; they go through here.
import { sanitize, type Settings } from '@/settings/settings';

import { getDb } from './database';

const COLUMNS: { [K in keyof Settings]: string } = {
  weightUnit: 'weight_unit',
  heightUnit: 'height_unit',
  language: 'language',
  theme: 'theme',
};

type Row = { weight_unit: string; height_unit: string; language: string; theme: string };

export async function loadSettings(): Promise<Settings> {
  const db = await getDb();
  const row = await db.getFirstAsync<Row>(
    'SELECT weight_unit, height_unit, language, theme FROM settings WHERE id = 1',
  );
  return sanitize({
    weightUnit: row?.weight_unit,
    heightUnit: row?.height_unit,
    language: row?.language,
    theme: row?.theme,
  });
}

export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  const db = await getDb();
  await db.runAsync(`UPDATE settings SET ${COLUMNS[key]} = ? WHERE id = 1`, value);
}

// Small internal flags that are not user data (e.g. "open Settings after the restart").
export async function getFlag(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_state WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setFlag(key: string, value: string | null) {
  const db = await getDb();
  if (value === null) {
    await db.runAsync('DELETE FROM app_state WHERE key = ?', key);
  } else {
    await db.runAsync(
      'INSERT INTO app_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      key,
      value,
    );
  }
}
