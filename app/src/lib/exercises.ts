// Exercise library logic with no React or database in it, so it can be tested directly.
// Spec: features/exercise-library/01_spec.md
import { findBuiltin } from '@/db/builtinExercises';

import { MUSCLE_GROUPS, type MuscleFilter, type MuscleGroup } from './muscles';

export type Exercise = {
  id: number;
  /** Set for built-in exercises; their name and target come from the translations. */
  builtinKey: string | null;
  /** Custom exercises only, exactly as typed (trimmed). */
  name: string | null;
  muscleGroup: MuscleGroup;
  isCompound: boolean;
  /** Custom exercises only. */
  target: string | null;
  logsWeight: boolean;
  /** Relative to the app's document folder, e.g. "photos/ex-3-171.jpg". */
  photoPath: string | null;
  isCustom: boolean;
};

type Translate = (key: string) => string;

export function exerciseName(ex: Exercise, t: Translate): string {
  return ex.builtinKey ? t(`exercises.${ex.builtinKey}.name`) : (ex.name ?? '');
}

export function exerciseTarget(ex: Exercise, t: Translate): string {
  return ex.builtinKey ? t(`exercises.${ex.builtinKey}.target`) : (ex.target ?? '');
}

/** The muscles to light up on its figure: main group strong, the rest lighter. */
export function figureMuscles(ex: Pick<Exercise, 'builtinKey' | 'muscleGroup'>): {
  main: MuscleGroup;
  secondary: MuscleGroup[];
} {
  const builtin = findBuiltin(ex.builtinKey);
  return { main: ex.muscleGroup, secondary: builtin ? builtin.secondary : [] };
}

// ---- Search ----

const ARABIC_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g; // harakat, tatweel
const LATIN_MARKS = /[̀-ͯ]/g;

/** Lower case, no vowel marks, and the Arabic letters people type interchangeably made the same. */
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(LATIN_MARKS, '')
    .replace(ARABIC_MARKS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[-‐–]/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();
}

export function matchesQuery(name: string, query: string): boolean {
  const q = normalizeForSearch(query);
  return q === '' || normalizeForSearch(name).includes(q);
}

// ---- Filtering and sections ----

export type Section = { key: MuscleFilter; data: Exercise[] };

/**
 * The list as the Exercises screen shows it: one section per muscle group in the filter row's
 * order, A–Z inside each, empty sections dropped. The Compound filter gives one section.
 */
export function buildSections(
  exercises: Exercise[],
  options: { filter: MuscleFilter | null; query: string; nameOf: (ex: Exercise) => string; locale: string },
): Section[] {
  const { filter, query, nameOf, locale } = options;
  const visible = exercises.filter(
    (ex) =>
      (filter === null ||
        (filter === 'compound' ? ex.isCompound : ex.muscleGroup === filter)) &&
      matchesQuery(nameOf(ex), query),
  );
  const byName = (a: Exercise, b: Exercise) => nameOf(a).localeCompare(nameOf(b), locale);

  if (filter === 'compound') {
    return visible.length ? [{ key: 'compound', data: [...visible].sort(byName) }] : [];
  }
  return MUSCLE_GROUPS.map((group) => ({
    key: group as MuscleFilter,
    data: visible.filter((ex) => ex.muscleGroup === group).sort(byName),
  })).filter((s) => s.data.length > 0);
}

// ---- Custom exercise form ----

export const NAME_MAX = 60;

export type CustomExerciseInput = {
  name: string;
  muscleGroup: MuscleGroup | null;
  target: string;
  logsWeight: boolean;
  isCompound: boolean;
};

export type CustomExerciseErrors = { name?: 'required'; muscleGroup?: 'required' };

export function validateCustom(input: CustomExerciseInput): CustomExerciseErrors {
  const errors: CustomExerciseErrors = {};
  if (input.name.trim() === '') errors.name = 'required';
  if (!input.muscleGroup) errors.muscleGroup = 'required';
  return errors;
}

/** What gets saved: the name as typed without spaces at either end, an empty target as none. */
export function cleanCustom(input: CustomExerciseInput & { muscleGroup: MuscleGroup }) {
  const target = input.target.trim();
  return {
    name: input.name.trim().slice(0, NAME_MAX),
    muscleGroup: input.muscleGroup,
    target: target === '' ? null : target,
    logsWeight: input.logsWeight,
    isCompound: input.isCompound,
  };
}
