// Workout logging logic with no React or database in it, so it can be tested directly:
// typed numbers, steppers, the "Last" line, rounds, which exercise is current, and times.
// Spec and design: features/workout-logging/01_spec.md and 02_design.md.
import { formatConverted, weightNumber, type Weight, type WeightUnit } from './units';
import { fromRows, type RoutineItem } from './routines';

// ---- What a workout holds ----

/** A workout_exercise row: one exercise in today's workout. */
export type Entry = { id: number; exerciseId: number; position: number; supersetGroup: number | null };

/** A workout_set row. weight is null for reps-only exercises. */
export type SetRecord = {
  id: number;
  entryId: number;
  /** The set number (1, 2, 3…), or the round number in a superset. */
  position: number;
  weight: Weight | null;
  reps: number;
  completedAt: string;
};

export type WorkoutDetail = {
  id: number;
  title: string;
  startedAt: string;
  /** null while the workout is in progress. */
  endedAt: string | null;
  /** Entered afterwards for an earlier date: no timer. */
  loggedLater: boolean;
  entries: Entry[];
  sets: SetRecord[];
};

/** A card on the Workout screen: one exercise, or a superset of 2 or more. */
export type Block =
  | { kind: 'single'; key: string; entry: Entry }
  | { kind: 'superset'; key: string; entries: Entry[] };

/** One round of a superset: the sets with the same number, one per exercise (in block order). */
export type Round = { position: number; sets: (SetRecord | undefined)[] };

/** Cards in workout order. A block's key stays the same while its first exercise does. */
export function buildBlocks(entries: Entry[]): Block[] {
  const byExercise = new Map(entries.map((e) => [e.exerciseId, e]));
  return layoutOf(entries).flatMap((item): Block[] => {
    if (item.kind === 'single') {
      const entry = byExercise.get(item.exerciseId);
      return entry ? [{ kind: 'single', key: `e${entry.id}`, entry }] : [];
    }
    const members = item.exerciseIds.flatMap((id) => byExercise.get(id) ?? []);
    return members.length ? [{ kind: 'superset', key: `e${members[0].id}`, entries: members }] : [];
  });
}

/** The workout's layout in the routine editor's terms, so the same superset rules apply. */
export function layoutOf(entries: Entry[]): RoutineItem[] {
  return fromRows(
    entries.map((e) => ({ exerciseId: e.exerciseId, position: e.position, supersetGroup: e.supersetGroup })),
  );
}

export function blockEntries(block: Block): Entry[] {
  return block.kind === 'single' ? [block.entry] : block.entries;
}

export function setsOf(sets: SetRecord[], entryId: number): SetRecord[] {
  return sets.filter((s) => s.entryId === entryId).sort((a, b) => a.position - b.position);
}

export function roundsOf(block: Extract<Block, { kind: 'superset' }>, sets: SetRecord[]): Round[] {
  const ids = block.entries.map((e) => e.id);
  const mine = sets.filter((s) => ids.includes(s.entryId));
  const positions = [...new Set(mine.map((s) => s.position))].sort((a, b) => a - b);
  return positions.map((position) => ({
    position,
    sets: ids.map((id) => mine.find((s) => s.entryId === id && s.position === position)),
  }));
}

export function blockHasSets(block: Block, sets: SetRecord[]): boolean {
  const ids = new Set(blockEntries(block).map((e) => e.id));
  return sets.some((s) => ids.has(s.entryId));
}

/** The number the next set (or round) will get. */
export function nextNumber(block: Block, sets: SetRecord[]): number {
  const ids = new Set(blockEntries(block).map((e) => e.id));
  return sets.reduce((max, s) => (ids.has(s.entryId) ? Math.max(max, s.position) : max), 0) + 1;
}

/**
 * The card being logged when the screen opens: the one with the most recently logged set, or
 * the first card when nothing is logged yet. Also used after a force-close.
 */
export function initialCurrent(blocks: Block[], sets: SetRecord[]): string | null {
  if (blocks.length === 0) return null;
  const latest = [...sets].sort((a, b) =>
    a.completedAt === b.completedAt ? b.id - a.id : a.completedAt < b.completedAt ? 1 : -1,
  )[0];
  if (latest) {
    const block = blocks.find((b) => blockEntries(b).some((e) => e.id === latest.entryId));
    if (block) return block.key;
  }
  return blocks[0].key;
}

// ---- Typed numbers ----

export const WEIGHT_MAX = 9999.99;
export const REPS_MAX = 999;
export const WEIGHT_STEP: Record<WeightUnit, number> = { kg: 2.5, lb: 5 };

/** Arabic-Indic digits typed on an Arabic keyboard become Western ones; any decimal mark becomes ".". */
function westernDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[,٫]/g, '.');
}

/** What a number field keeps while typing: Western digits and the decimal point only. */
export function cleanNumberText(text: string): string {
  return westernDigits(text).replace(/[^0-9.]/g, '');
}

/** A weight as typed: 0 or more, at most 4 digits before the point and 2 after. null if invalid. */
export function parseWeight(text: string): number | null {
  const s = westernDigits(text.trim());
  if (!/^(\d{1,4}(\.\d{0,2})?|\.\d{1,2})$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n <= WEIGHT_MAX ? n : null;
}

/** Reps as typed: a whole number from 1 to 999. null if invalid. */
export function parseReps(text: string): number | null {
  const s = westernDigits(text.trim());
  if (!/^\d{1,3}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= REPS_MAX ? n : null;
}

/** − / + on the weight stepper. Empty: + starts at one step, − does nothing. Never below 0. */
export function stepWeight(text: string, unit: WeightUnit, direction: 1 | -1): string {
  const current = parseWeight(text);
  const step = WEIGHT_STEP[unit];
  if (current === null) return direction === 1 ? formatConverted(step) : text;
  const next = Math.min(WEIGHT_MAX, Math.max(0, current + direction * step));
  return formatConverted(next);
}

/** − / + on the reps stepper. Empty: + starts at 1, − does nothing. Never below 1. */
export function stepReps(text: string, direction: 1 | -1): string {
  const current = parseReps(text);
  if (current === null) return direction === 1 ? '1' : text;
  return String(Math.min(REPS_MAX, Math.max(1, current + direction)));
}

/** What the steppers hold for one exercise. weight is '' for reps-only exercises. */
export type SetInput = { weight: string; reps: string };

export const EMPTY_INPUT: SetInput = { weight: '', reps: '' };

export function inputComplete(input: SetInput, logsWeight: boolean): boolean {
  return parseReps(input.reps) !== null && (!logsWeight || parseWeight(input.weight) !== null);
}

/** A set's numbers as the steppers show them, in the current unit. */
export function inputFromSet(set: SetRecord | undefined, unit: WeightUnit): SetInput {
  if (!set) return EMPTY_INPUT;
  return { weight: set.weight ? weightNumber(set.weight, unit) : '', reps: String(set.reps) };
}

/**
 * Pre-fill for a card (spec): its last set, or its last round, one input per exercise.
 * Empty for an exercise with nothing logged yet (the first set isn't pre-filled).
 */
export function prefill(block: Block, sets: SetRecord[], unit: WeightUnit): SetInput[] {
  if (block.kind === 'single') {
    const mine = setsOf(sets, block.entry.id);
    return [inputFromSet(mine[mine.length - 1], unit)];
  }
  const rounds = roundsOf(block, sets);
  const last = rounds[rounds.length - 1];
  return block.entries.map((_, i) => inputFromSet(last?.sets[i], unit));
}

/** The weight to save: exactly as typed, with the unit chosen now (storage rule). */
export function weightToSave(input: SetInput, logsWeight: boolean, unit: WeightUnit): Weight | null {
  if (!logsWeight) return null;
  const value = parseWeight(input.weight);
  return value === null ? null : { value, unit };
}

// ---- Showing sets ----

/** "60" for a weight in the current unit, with at most 2 decimals. */
export function shownWeight(weight: Weight, unit: WeightUnit): string {
  return weightNumber(weight, unit);
}

/**
 * The "Last" line's groups: sets in a row with the same weight share it.
 * [{weight:'80', reps:[8,8,6]}] reads "80 kg × 8, 8, 6"; weight is null for reps only.
 */
export function lastGroups(sets: SetRecord[], unit: WeightUnit): { weight: string | null; reps: number[] }[] {
  const groups: { weight: string | null; reps: number[] }[] = [];
  for (const set of [...sets].sort((a, b) => a.position - b.position)) {
    const weight = set.weight ? shownWeight(set.weight, unit) : null;
    const prev = groups[groups.length - 1];
    if (prev && prev.weight === weight) prev.reps.push(set.reps);
    else groups.push({ weight, reps: [set.reps] });
  }
  return groups;
}

// ---- Time ----

const pad = (n: number) => String(n).padStart(2, '0');

/** A moment as ISO 8601 with the phone's time zone offset, e.g. 2026-12-17T18:00:00.000+03:00. */
export function toLocalIso(date: Date): string {
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}` +
    `.${String(date.getMilliseconds()).padStart(3, '0')}${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  );
}

/** The timer: 42:13 under an hour, 1:02:13 after. Never negative. */
export function timerText(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Whole minutes between two moments, at least 0. */
export function minutesBetween(start: Date, end: Date): number {
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
}

/** Earlier date's default: yesterday, at the current hour rounded down. */
export function defaultEarlierStart(now: Date): Date {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  d.setMinutes(0, 0, 0);
  return d;
}

/** A past-date workout's end: 1 hour after its start, or now if that's sooner. */
export function defaultEnd(start: Date, now: Date): Date {
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return end.getTime() > now.getTime() ? new Date(now) : end;
}

export type StartError = 'future' | null;
export type EndError = 'beforeStart' | 'future' | null;

/** A past-date workout can't start in the future. */
export function validateStart(start: Date, now: Date): StartError {
  return start.getTime() > now.getTime() ? 'future' : null;
}

/** Its end must be after its start, and not in the future. */
export function validateEnd(start: Date, end: Date, now: Date): EndError {
  if (end.getTime() <= start.getTime()) return 'beforeStart';
  if (end.getTime() > now.getTime()) return 'future';
  return null;
}

/** Same calendar day as `day`, at the time of `time`. */
export function withTime(day: Date, time: Date): Date {
  const d = new Date(day);
  d.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return d;
}

/** `time`'s hours and minutes on `day`'s date. */
export function withDate(time: Date, day: Date): Date {
  const d = new Date(time);
  d.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
  return d;
}

/** Whole calendar days from `date` back to `now` (0 = today, 1 = yesterday). */
export function daysAgo(date: Date, now: Date): number {
  const a = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

/** How a date is named (design): Today, Yesterday, a weekday within the week, else a date. */
export type DateLabel =
  | { kind: 'today' }
  | { kind: 'yesterday' }
  | { kind: 'weekday'; weekday: number }
  | { kind: 'date'; weekday: number; day: number; month: number; year: number | null };

export function dateLabel(date: Date, now: Date): DateLabel {
  const ago = daysAgo(date, now);
  if (ago === 0) return { kind: 'today' };
  if (ago === 1) return { kind: 'yesterday' };
  if (ago > 1 && ago < 7) return { kind: 'weekday', weekday: date.getDay() };
  return {
    kind: 'date',
    weekday: date.getDay(),
    day: date.getDate(),
    month: date.getMonth(),
    year: date.getFullYear() === now.getFullYear() ? null : date.getFullYear(),
  };
}

/** "18:00", or "6:00" plus AM/PM on a 12-hour phone. Western digits always. */
export function clockText(date: Date, use24Hour: boolean): { time: string; period: 'am' | 'pm' | null } {
  const h = date.getHours();
  const m = pad(date.getMinutes());
  if (use24Hour) return { time: `${pad(h)}:${m}`, period: null };
  return { time: `${h % 12 === 0 ? 12 : h % 12}:${m}`, period: h < 12 ? 'am' : 'pm' };
}
