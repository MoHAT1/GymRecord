// A routine's exercise list and the rules for editing it: order, supersets, no repeats.
// Pure functions, so they are tested on their own; `workout-logging` reuses them for
// mid-workout changes (Add exercise, Make superset, Ungroup). Design: features/routines/02_design.md, "Notes for build".

/** One card in the editor: a regular exercise, or a superset of 2 or more. */
export type RoutineItem =
  | { kind: 'single'; key: string; exerciseId: number }
  | { kind: 'superset'; key: string; exerciseIds: number[] };

export type RoutineDraft = { title: string; items: RoutineItem[] };

/** A routine_exercise row, as saved. */
export type RoutineRow = { exerciseId: number; position: number; supersetGroup: number | null };

export const TITLE_MAX = 60;

let keyCounter = 0;
/** A key that identifies a card while it is dragged around; never saved. */
export function newKey(): string {
  keyCounter += 1;
  return `item-${keyCounter}`;
}

const single = (exerciseId: number): RoutineItem => ({ kind: 'single', key: newKey(), exerciseId });

export function exerciseIdsOf(items: RoutineItem[]): number[] {
  return items.flatMap((it) => (it.kind === 'single' ? [it.exerciseId] : it.exerciseIds));
}

export function countExercises(items: RoutineItem[]): number {
  return exerciseIdsOf(items).length;
}

export function countSupersets(items: RoutineItem[]): number {
  return items.filter((it) => it.kind === 'superset').length;
}

/** Regular exercises in the routine (the ones that can move into a superset). */
export function singleIdsOf(items: RoutineItem[]): number[] {
  return items.flatMap((it) => (it.kind === 'single' ? [it.exerciseId] : []));
}

/**
 * A superset needs at least 2 exercises: with 1 left it becomes a regular exercise in its
 * place, and with none it goes.
 */
export function normalize(items: RoutineItem[]): RoutineItem[] {
  return items.flatMap((it): RoutineItem[] => {
    if (it.kind === 'single') return [it];
    if (it.exerciseIds.length >= 2) return [it];
    if (it.exerciseIds.length === 1) return [{ kind: 'single', key: it.key, exerciseId: it.exerciseIds[0] }];
    return [];
  });
}

/** Unique ids not yet in the routine, in the order given. */
function newIds(items: RoutineItem[], ids: number[]): number[] {
  const present = new Set(exerciseIdsOf(items));
  const out: number[] = [];
  for (const id of ids) {
    if (!present.has(id)) {
      present.add(id);
      out.push(id);
    }
  }
  return out;
}

/** Add exercises at the end, as regular exercises. Ones already in the routine are skipped. */
export function addSingles(items: RoutineItem[], ids: number[]): RoutineItem[] {
  return [...items, ...newIds(items, ids).map(single)];
}

/** Add a new superset at the end. Does nothing unless at least 2 new exercises are given. */
export function addSuperset(items: RoutineItem[], ids: number[]): RoutineItem[] {
  const fresh = newIds(items, ids);
  if (fresh.length < 2) return items;
  return [...items, { kind: 'superset', key: newKey(), exerciseIds: fresh }];
}

/**
 * Add exercises to the end of an existing superset. A regular exercise already in the routine
 * moves into it; one already in a superset is skipped.
 */
export function addToSuperset(items: RoutineItem[], supersetKey: string, ids: number[]): RoutineItem[] {
  const target = items.find((it) => it.key === supersetKey);
  if (!target || target.kind !== 'superset') return items;
  const singles = new Set(singleIdsOf(items));
  const grouped = new Set(
    items.flatMap((it) => (it.kind === 'superset' ? it.exerciseIds : [])),
  );
  const adding: number[] = [];
  for (const id of ids) {
    if (grouped.has(id) || adding.includes(id)) continue;
    adding.push(id);
  }
  if (adding.length === 0) return items;
  const moving = new Set(adding.filter((id) => singles.has(id)));
  return items
    .filter((it) => !(it.kind === 'single' && moving.has(it.exerciseId)))
    .map((it) =>
      it.key === supersetKey && it.kind === 'superset'
        ? { ...it, exerciseIds: [...it.exerciseIds, ...adding] }
        : it,
    );
}

/** Take an exercise out of the routine, wherever it is. */
export function removeExercise(items: RoutineItem[], exerciseId: number): RoutineItem[] {
  return normalize(
    items.flatMap((it): RoutineItem[] => {
      if (it.kind === 'single') return it.exerciseId === exerciseId ? [] : [it];
      return [{ ...it, exerciseIds: it.exerciseIds.filter((id) => id !== exerciseId) }];
    }),
  );
}

/**
 * Take an exercise out of its superset: it becomes a regular exercise right after the block.
 * If the superset is left with one exercise, that one becomes regular too, in the block's place.
 */
export function takeOutOfSuperset(items: RoutineItem[], exerciseId: number): RoutineItem[] {
  return normalize(
    items.flatMap((it): RoutineItem[] => {
      if (it.kind === 'single' || !it.exerciseIds.includes(exerciseId)) return [it];
      return [
        { ...it, exerciseIds: it.exerciseIds.filter((id) => id !== exerciseId) },
        single(exerciseId),
      ];
    }),
  );
}

/**
 * Group regular exercises already in the list into a new superset (Make superset, during a
 * workout). It goes where the topmost of them was, with the exercises in the order given.
 * Exercises that aren't regular ones in the list are skipped; with fewer than 2 left, nothing
 * changes.
 */
export function groupInPlace(items: RoutineItem[], ids: number[]): RoutineItem[] {
  const singles = new Set(singleIdsOf(items));
  const picked = ids.filter((id, i) => singles.has(id) && ids.indexOf(id) === i);
  if (picked.length < 2) return items;
  const at = items.findIndex((it) => it.kind === 'single' && picked.includes(it.exerciseId));
  const block: RoutineItem = { kind: 'superset', key: newKey(), exerciseIds: picked };
  return items.flatMap((it, i): RoutineItem[] => {
    if (i === at) return [block];
    return it.kind === 'single' && picked.includes(it.exerciseId) ? [] : [it];
  });
}

/** Ungroup the superset that holds this exercise (the key-free form, for the workout). */
export function ungroupContaining(items: RoutineItem[], exerciseId: number): RoutineItem[] {
  const block = items.find((it) => it.kind === 'superset' && it.exerciseIds.includes(exerciseId));
  return block ? ungroup(items, block.key) : items;
}

/** Split a superset into regular exercises, in the same place and order. */
export function ungroup(items: RoutineItem[], supersetKey: string): RoutineItem[] {
  return items.flatMap((it): RoutineItem[] =>
    it.key === supersetKey && it.kind === 'superset' ? it.exerciseIds.map(single) : [it],
  );
}

/** Move one card (a regular exercise or a whole superset) from one place to another. */
export function moveItem(items: RoutineItem[], from: number, to: number): RoutineItem[] {
  if (from === to || from < 0 || from >= items.length || to < 0 || to >= items.length) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/** The other exercises in the superset that holds this one (empty if it's a regular one). */
export function supersetPartners(items: RoutineItem[], exerciseId: number): number[] {
  const block = items.find((it) => it.kind === 'superset' && it.exerciseIds.includes(exerciseId));
  return block && block.kind === 'superset' ? block.exerciseIds.filter((id) => id !== exerciseId) : [];
}

export function validateRoutine(draft: RoutineDraft): { title: boolean; exercises: boolean } {
  return { title: draft.title.trim() === '', exercises: draft.items.length === 0 };
}

/** Rows in saved order. Superset groups are numbered 1, 2, 3… within the routine. */
export function toRows(items: RoutineItem[]): RoutineRow[] {
  const rows: RoutineRow[] = [];
  let group = 0;
  for (const it of items) {
    if (it.kind === 'single') {
      rows.push({ exerciseId: it.exerciseId, position: rows.length, supersetGroup: null });
    } else {
      group += 1;
      for (const id of it.exerciseIds) {
        rows.push({ exerciseId: id, position: rows.length, supersetGroup: group });
      }
    }
  }
  return rows;
}

/**
 * Cards from saved rows. A superset shows where its first exercise is. A superset with a single
 * exercise left (from older or damaged data) shows as a regular exercise.
 */
export function fromRows(rows: RoutineRow[]): RoutineItem[] {
  const sorted = [...rows].sort((a, b) => a.position - b.position);
  const items: RoutineItem[] = [];
  const blocks = new Map<number, Extract<RoutineItem, { kind: 'superset' }>>();
  const seen = new Set<number>();
  for (const row of sorted) {
    if (seen.has(row.exerciseId)) continue; // never twice in one routine
    seen.add(row.exerciseId);
    if (row.supersetGroup === null) {
      items.push(single(row.exerciseId));
      continue;
    }
    const block = blocks.get(row.supersetGroup);
    if (block) {
      block.exerciseIds.push(row.exerciseId);
    } else {
      const created = { kind: 'superset' as const, key: newKey(), exerciseIds: [row.exerciseId] };
      blocks.set(row.supersetGroup, created);
      items.push(created);
    }
  }
  return normalize(items);
}

/** Same title and same exercises, order and supersets (card keys don't count). */
export function sameDraft(a: RoutineDraft, b: RoutineDraft): boolean {
  if (a.title !== b.title) return false;
  return JSON.stringify(toRows(a.items)) === JSON.stringify(toRows(b.items));
}
