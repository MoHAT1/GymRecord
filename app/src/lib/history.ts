// Workout history logic with no React or database in it, so it can be tested directly: months
// and the calendar, durations, and the draft a past workout is edited in until Save.
// Spec and design: features/workout-history/01_spec.md and 02_design.md.
import {
  exerciseIdsOf,
  fromRows,
  normalize,
  removeExercise,
  toRows,
  type RoutineItem,
} from './routines';
import type { Weight } from './units';
import type { SetRecord, WorkoutDetail } from './workout';

// ---- Months and the calendar ----

/** A finished workout, as the History list shows it. */
export type WorkoutSummary = {
  id: number;
  title: string;
  startedAt: string;
  endedAt: string;
  exerciseCount: number;
  setCount: number;
};

/** A calendar month: month is 0–11, as in Date. */
export type Month = { year: number; month: number };

export function monthOf(date: Date): Month {
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function addMonths(m: Month, n: number): Month {
  const d = new Date(m.year, m.month + n, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

export function sameMonth(a: Month, b: Month): boolean {
  return a.year === b.year && a.month === b.month;
}

/** Later than `now`'s month: can't be shown (nothing can have happened there yet). */
export function isFutureMonth(m: Month, now: Date): boolean {
  const current = monthOf(now);
  return m.year > current.year || (m.year === current.year && m.month > current.month);
}

/**
 * A month's workouts, newest start first. A workout belongs to the month and day it started in,
 * in the phone's time zone (one from 23:30 to 00:40 counts on the first day).
 */
export function workoutsInMonth(all: WorkoutSummary[], m: Month): WorkoutSummary[] {
  return all
    .filter((w) => sameMonth(monthOf(new Date(w.startedAt)), m))
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt) || b.id - a.id);
}

/** Days of the month (1–31) with at least one finished workout. */
export function markedDays(all: WorkoutSummary[], m: Month): Set<number> {
  return new Set(workoutsInMonth(all, m).map((w) => new Date(w.startedAt).getDate()));
}

/** Only the workouts that started on this day of the list's month. */
export function workoutsOnDay(monthList: WorkoutSummary[], day: number): WorkoutSummary[] {
  return monthList.filter((w) => new Date(w.startedAt).getDate() === day);
}

/** Months (0–11) of this year with at least one finished workout (the Month picker's dots). */
export function monthsWithWorkouts(all: WorkoutSummary[], year: number): Set<number> {
  const out = new Set<number>();
  for (const w of all) {
    const d = new Date(w.startedAt);
    if (d.getFullYear() === year) out.add(d.getMonth());
  }
  return out;
}

/** The Month picker goes back to the year of the oldest workout (this year with none). */
export function oldestYear(all: WorkoutSummary[], now: Date): number {
  return all.reduce((year, w) => Math.min(year, new Date(w.startedAt).getFullYear()), now.getFullYear());
}

/**
 * The month as weeks of 7 days, Sunday first in every language (owner). Days outside the
 * month are null.
 */
export function calendarWeeks(m: Month): (number | null)[][] {
  const first = new Date(m.year, m.month, 1).getDay(); // 0 = Sunday
  const days = new Date(m.year, m.month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array<null>(first).fill(null)];
  for (let d = 1; d <= days; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** "58 min" or "1 h 12 min": whole hours and the minutes left over. Never negative. */
export function durationParts(start: Date, end: Date): { hours: number; minutes: number } {
  const total = Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
  return { hours: Math.floor(total / 60), minutes: total % 60 };
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// ---- The editing draft ----

/**
 * A set while a past workout is edited. `ref` is the saved set's id, or a negative number for a
 * set added in this edit. Sets belong to an exercise (it's in a workout once at most).
 */
export type DraftSet = {
  ref: number;
  exerciseId: number;
  /** The set number, or the round number in a superset. */
  position: number;
  weight: Weight | null;
  reps: number;
};

export type WorkoutDraft = {
  startedAt: Date;
  endedAt: Date;
  items: RoutineItem[];
  sets: DraftSet[];
};

let newRef = 0;
function nextRef(): number {
  newRef -= 1;
  return newRef;
}

/** A finished workout, as the draft Edit starts from. */
export function draftFromWorkout(w: WorkoutDetail): WorkoutDraft {
  const exerciseOfEntry = new Map(w.entries.map((e) => [e.id, e.exerciseId]));
  return {
    startedAt: new Date(w.startedAt),
    endedAt: new Date(w.endedAt ?? w.startedAt),
    items: fromRows(
      w.entries.map((e) => ({ exerciseId: e.exerciseId, position: e.position, supersetGroup: e.supersetGroup })),
    ),
    sets: w.sets.flatMap((s) => {
      const exerciseId = exerciseOfEntry.get(s.entryId);
      return exerciseId === undefined
        ? []
        : [{ ref: s.id, exerciseId, position: s.position, weight: s.weight, reps: s.reps }];
    }),
  };
}

/** One exercise's sets, by number. */
export function draftSetsOf(sets: DraftSet[], exerciseId: number): DraftSet[] {
  return sets.filter((s) => s.exerciseId === exerciseId).sort((a, b) => a.position - b.position);
}

/** A superset's rounds: the sets with the same number, one per exercise ("–" where missing). */
export function draftRounds(
  exerciseIds: number[],
  sets: DraftSet[],
): { position: number; sets: (DraftSet | undefined)[] }[] {
  const mine = sets.filter((s) => exerciseIds.includes(s.exerciseId));
  const positions = [...new Set(mine.map((s) => s.position))].sort((a, b) => a - b);
  return positions.map((position) => ({
    position,
    sets: exerciseIds.map((id) => mine.find((s) => s.exerciseId === id && s.position === position)),
  }));
}

/** The number the next set (or round) of these exercises gets. */
export function nextDraftNumber(sets: DraftSet[], exerciseIds: number[]): number {
  return sets.reduce((max, s) => (exerciseIds.includes(s.exerciseId) ? Math.max(max, s.position) : max), 0) + 1;
}

export function itemExerciseIds(item: RoutineItem): number[] {
  return item.kind === 'single' ? [item.exerciseId] : item.exerciseIds;
}

/** A draft set in the shape the Edit set sheet takes. */
export function asSetRecord(s: DraftSet): SetRecord {
  return { id: s.ref, entryId: s.exerciseId, position: s.position, weight: s.weight, reps: s.reps, completedAt: '' };
}

/**
 * A regular exercise's sets are numbered 1, 2, 3… with no gaps. Sets keep their numbers while
 * they're in a superset (that's how they pair into rounds), so taking an exercise out of one
 * can leave a gap, which closes here.
 */
function compactSingles(items: RoutineItem[], sets: DraftSet[]): DraftSet[] {
  const singles = new Set(items.flatMap((it) => (it.kind === 'single' ? [it.exerciseId] : [])));
  const renumbered = new Map<number, number>();
  for (const id of singles) {
    draftSetsOf(sets, id).forEach((s, i) => renumbered.set(s.ref, i + 1));
  }
  return sets.map((s) => {
    const position = renumbered.get(s.ref);
    return position === undefined || position === s.position ? s : { ...s, position };
  });
}

/**
 * The exercises after Add exercise, Remove, Make superset, Ungroup, Take out, Add to superset or
 * a drag. Sets keep their numbers (so Set 1s become Round 1, and so on: owner); a removed
 * exercise's sets go with it.
 */
export function withItems(draft: WorkoutDraft, items: RoutineItem[]): WorkoutDraft {
  const present = new Set(exerciseIdsOf(items));
  const sets = draft.sets.filter((s) => present.has(s.exerciseId));
  return { ...draft, items, sets: compactSingles(items, sets) };
}

export function editDraftSets(
  draft: WorkoutDraft,
  changes: { ref: number; weight: Weight | null; reps: number }[],
): WorkoutDraft {
  const byRef = new Map(changes.map((c) => [c.ref, c]));
  return {
    ...draft,
    sets: draft.sets.map((s) => {
      const c = byRef.get(s.ref);
      return c ? { ...s, weight: c.weight, reps: c.reps } : s;
    }),
  };
}

/**
 * Deletes set (or round) number `position` of these exercises: one exercise for a set, all of a
 * superset's for a round. The sets after it move up a number.
 */
export function deleteDraftSets(draft: WorkoutDraft, exerciseIds: number[], position: number): WorkoutDraft {
  return {
    ...draft,
    sets: draft.sets.flatMap((s) => {
      if (!exerciseIds.includes(s.exerciseId)) return [s];
      if (s.position === position) return [];
      return [s.position > position ? { ...s, position: s.position - 1 } : s];
    }),
  };
}

/** Adds a set, or a round (one set per exercise, all with the same number, after the last). */
export function addDraftSets(
  draft: WorkoutDraft,
  sets: { exerciseId: number; weight: Weight | null; reps: number }[],
): WorkoutDraft {
  if (sets.length === 0) return draft;
  const position = nextDraftNumber(
    draft.sets,
    sets.map((s) => s.exerciseId),
  );
  return {
    ...draft,
    sets: [...draft.sets, ...sets.map((s) => ({ ref: nextRef(), position, ...s }))],
  };
}

/** Exercises (and supersets) with no sets: they're left out when the draft is saved. */
export function hasNoSets(sets: DraftSet[], exerciseIds: number[]): boolean {
  return !sets.some((s) => exerciseIds.includes(s.exerciseId));
}

/**
 * What Save writes: exercises with no sets are dropped (as at Finish), a superset left with one
 * exercise becomes a regular one, and regular exercises' sets are numbered with no gaps.
 * An empty list means nothing is left: Save asks to delete the workout instead.
 */
export function finalDraft(draft: WorkoutDraft): WorkoutDraft {
  let items = normalize(draft.items);
  for (const id of exerciseIdsOf(items)) {
    if (hasNoSets(draft.sets, [id])) items = removeExercise(items, id);
  }
  return withItems(draft, items);
}

/** Same times, exercises, order, supersets and sets (card keys don't count). */
export function sameWorkoutDraft(a: WorkoutDraft, b: WorkoutDraft): boolean {
  const key = (d: WorkoutDraft) =>
    JSON.stringify({
      start: d.startedAt.getTime(),
      end: d.endedAt.getTime(),
      rows: toRows(d.items),
      sets: [...d.sets]
        .sort((x, y) => x.exerciseId - y.exerciseId || x.position - y.position || x.ref - y.ref)
        .map((s) => [s.ref, s.exerciseId, s.position, s.weight?.value ?? null, s.weight?.unit ?? null, s.reps]),
    });
  return key(a) === key(b);
}

/**
 * The start date changed: the end moves by the same amount, so the workout keeps its length
 * (design). The end can then be changed on its own.
 */
export function moveStart(draft: WorkoutDraft, start: Date): WorkoutDraft {
  const shift = start.getTime() - draft.startedAt.getTime();
  return { ...draft, startedAt: start, endedAt: new Date(draft.endedAt.getTime() + shift) };
}

export type TimesError = { start: 'future' | null; end: 'beforeStart' | 'future' | null };

/** A past workout's start and end can't be in the future, and the end must be after the start. */
export function validateTimes(start: Date, end: Date, now: Date): TimesError {
  return {
    start: start.getTime() > now.getTime() ? 'future' : null,
    end:
      end.getTime() <= start.getTime() ? 'beforeStart' : end.getTime() > now.getTime() ? 'future' : null,
  };
}

export function timesValid(e: TimesError): boolean {
  return e.start === null && e.end === null;
}
