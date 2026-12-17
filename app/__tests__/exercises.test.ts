// Exercise library: built-in list, figures, search, filters and the custom exercise form.
// Spec: features/exercise-library/01_spec.md (acceptance criteria noted on each test).
import * as fs from 'fs';
import * as path from 'path';

import { MUSCLE_PATHS } from '@/components/figures/bodyShapes';
import { BUILTIN_EXERCISES } from '@/db/builtinExercises';
import ar from '@/i18n/ar.json';
import en from '@/i18n/en.json';
import {
  buildSections,
  cleanCustom,
  exerciseName,
  matchesQuery,
  normalizeForSearch,
  validateCustom,
  type Exercise,
} from '@/lib/exercises';
import { FILTERS, GROUP_VIEW, MUSCLE_GROUPS } from '@/lib/muscles';

type Tree = { [key: string]: string | Tree };
const lookup = (tree: Tree) => (key: string) =>
  key.split('.').reduce<string | Tree | undefined>(
    (node, part) => (node && typeof node === 'object' ? node[part] : undefined),
    tree,
  ) as string;
const tEn = lookup(en as Tree);
const tAr = lookup(ar as Tree);

// The built-in list as the database holds it after syncBuiltins.
const builtins: Exercise[] = BUILTIN_EXERCISES.map((b, i) => ({
  id: i + 1,
  builtinKey: b.key,
  name: null,
  muscleGroup: b.group,
  isCompound: b.compound,
  target: null,
  logsWeight: b.logsWeight,
  photoPath: null,
  isCustom: false,
}));

const custom = (over: Partial<Exercise>): Exercise => ({
  id: 1000,
  builtinKey: null,
  name: 'Cable fly',
  muscleGroup: 'chest',
  isCompound: false,
  target: 'inner chest',
  logsWeight: true,
  photoPath: null,
  isCustom: true,
  ...over,
});

const sections = (list: Exercise[], filter: Parameters<typeof buildSections>[1]['filter'], query = '', t = tEn, locale = 'en') =>
  buildSections(list, { filter, query, nameOf: (ex) => exerciseName(ex, t), locale });

const names = (s: ReturnType<typeof sections>) => s.flatMap((x) => x.data.map((ex) => exerciseName(ex, tEn)));

describe('built-in list', () => {
  it('has about 40 exercises with unique keys', () => {
    expect(BUILTIN_EXERCISES.length).toBeGreaterThanOrEqual(38);
    expect(BUILTIN_EXERCISES.length).toBeLessThanOrEqual(50);
    expect(new Set(BUILTIN_EXERCISES.map((b) => b.key)).size).toBe(BUILTIN_EXERCISES.length);
  });

  it('every built-in has an English and an Arabic name and target', () => {
    for (const { key } of BUILTIN_EXERCISES) {
      for (const t of [tEn, tAr]) {
        expect([key, typeof t(`exercises.${key}.name`)]).toEqual([key, 'string']);
        expect([key, t(`exercises.${key}.name`).trim().length > 0]).toEqual([key, true]);
        expect([key, t(`exercises.${key}.target`).trim().length > 0]).toEqual([key, true]);
      }
    }
  });

  it('no translated exercise is left over without a built-in', () => {
    const keys = new Set(BUILTIN_EXERCISES.map((b) => b.key));
    expect(Object.keys(en.exercises).filter((k) => !keys.has(k))).toEqual([]);
  });

  it('each built-in has exactly one main group, one of the 12, and never lists it as secondary', () => {
    for (const b of BUILTIN_EXERCISES) {
      expect(MUSCLE_GROUPS).toContain(b.group);
      expect(b.secondary).not.toContain(b.group);
    }
  });

  it('every muscle group and Compound has at least one built-in exercise (AC 2)', () => {
    for (const f of FILTERS) {
      expect([f, sections(builtins, f).length]).toEqual([f, 1]);
    }
  });

  it('every muscle group has a figure shape on its side of the body (AC 2)', () => {
    for (const g of MUSCLE_GROUPS) {
      expect([g, (MUSCLE_PATHS[GROUP_VIEW[g]][g] ?? []).length]).toEqual([g, 2]);
    }
  });
});

describe('list and filters', () => {
  it('groups exercises under the 12 muscle groups in the filter row order (AC 1)', () => {
    const keys = sections(builtins, null).map((s) => s.key);
    expect(keys).toEqual([...MUSCLE_GROUPS]);
  });

  it('sorts A–Z inside a group, custom exercises mixed in', () => {
    const list = [...builtins, custom({ name: 'Arnold press', muscleGroup: 'shoulders' })];
    const shoulders = names(sections(list, 'shoulders'));
    expect(shoulders[0]).toBe('Arnold press');
    expect([...shoulders].sort((a, b) => a.localeCompare(b, 'en'))).toEqual(shoulders);
  });

  it('Chest shows only chest exercises; no filter shows all (AC 2)', () => {
    const chest = sections(builtins, 'chest');
    expect(chest).toHaveLength(1);
    expect(chest[0].data.every((ex) => ex.muscleGroup === 'chest')).toBe(true);
    expect(sections(builtins, null).flatMap((s) => s.data)).toHaveLength(builtins.length);
  });

  it('Compound shows Deadlift, which is also listed under Hamstrings (AC 2)', () => {
    expect(names(sections(builtins, 'compound'))).toContain('Deadlift');
    expect(names(sections(builtins, 'hamstrings'))).toContain('Deadlift');
  });

  it('a custom exercise marked compound shows under Compound too', () => {
    const list = [...builtins, custom({ name: 'Landmine press', muscleGroup: 'shoulders', isCompound: true })];
    expect(names(sections(list, 'compound'))).toContain('Landmine press');
  });

  it('"bench" finds only the bench press exercises (AC 3)', () => {
    const found = names(sections(builtins, null, 'bench'));
    expect(found.length).toBeGreaterThanOrEqual(3);
    expect(found.every((n) => n.toLowerCase().includes('bench'))).toBe(true);
    expect(found).toContain('Bench press');
  });

  it('Shoulders + "press" finds only shoulder presses (AC 3)', () => {
    expect(names(sections(builtins, 'shoulders', 'press')).sort()).toEqual([
      'Dumbbell shoulder press',
      'Overhead press',
    ]);
  });

  it('a search with no matches gives no sections (empty state)', () => {
    expect(sections(builtins, null, 'zzzz')).toEqual([]);
  });

  it('Pull-up (reps only) and Weighted pull-up are both under Lats (AC 4)', () => {
    const lats = sections(builtins, 'lats')[0].data;
    const pullUp = lats.find((ex) => ex.builtinKey === 'pull_up');
    const weighted = lats.find((ex) => ex.builtinKey === 'weighted_pull_up');
    expect(pullUp?.logsWeight).toBe(false);
    expect(weighted?.logsWeight).toBe(true);
  });

  it('every plain bodyweight exercise has a weighted version (AC 4)', () => {
    for (const key of ['pull_up', 'dip', 'push_up']) {
      expect(BUILTIN_EXERCISES.find((b) => b.key === key)?.logsWeight).toBe(false);
      expect(BUILTIN_EXERCISES.find((b) => b.key === `weighted_${key}`)?.logsWeight).toBe(true);
    }
  });

  it('a custom exercise is listed under its group by its own name (AC 5)', () => {
    const list = [...builtins, custom({})];
    const chest = sections(list, 'chest')[0].data;
    expect(chest.find((ex) => ex.isCustom)?.name).toBe('Cable fly');
  });
});

describe('search in Arabic (AC 8)', () => {
  it('finds an exercise by its Arabic name', () => {
    const found = sections(builtins, null, 'الرفعة', tAr, 'ar').flatMap((s) => s.data);
    expect(found.map((ex) => ex.builtinKey).sort()).toEqual(['deadlift', 'romanian_deadlift']);
  });

  it('ignores vowel marks and treats أ/إ/آ/ا, ة/ه and ى/ي as the same', () => {
    expect(normalizeForSearch('أعلى')).toBe(normalizeForSearch('اعلي'));
    expect(normalizeForSearch('إطالة')).toBe(normalizeForSearch('اطاله'));
    expect(normalizeForSearch('ضَغْط')).toBe('ضغط');
    expect(matchesQuery('الرفعة الميتة', 'الرفعه')).toBe(true);
  });

  it('ignores capitals and hyphens in English', () => {
    expect(matchesQuery('Pull-up', 'PULL UP')).toBe(true);
  });
});

describe('custom exercise form (AC 5, 7)', () => {
  const input = { name: 'Cable fly', muscleGroup: 'chest' as const, target: 'inner chest', logsWeight: true, isCompound: false };

  it('blocks saving without a name or a muscle group', () => {
    expect(validateCustom({ ...input, name: '' })).toEqual({ name: 'required' });
    expect(validateCustom({ ...input, name: '   ' })).toEqual({ name: 'required' });
    expect(validateCustom({ ...input, muscleGroup: null })).toEqual({ muscleGroup: 'required' });
    expect(validateCustom(input)).toEqual({});
  });

  it('saves the name as typed, without spaces at either end', () => {
    expect(cleanCustom({ ...input, name: '  Cable  fly ' }).name).toBe('Cable  fly');
  });

  it('an empty target is saved as none', () => {
    expect(cleanCustom({ ...input, target: '  ' }).target).toBeNull();
  });
});

describe('offline', () => {
  it('no app code uses the network', () => {
    const root = path.join(__dirname, '..', 'src');
    const files = fs
      .readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.(ts|tsx)$/.test(f));
    for (const f of files) {
      const source = fs.readFileSync(path.join(root, f), 'utf8');
      expect([f, /\bfetch\(|XMLHttpRequest|https?:\/\//.test(source)]).toEqual([f, false]);
    }
  });
});
