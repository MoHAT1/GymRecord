// The built-in exercise list. Names and targets live in the translation files under
// exercises.<key>.name / exercises.<key>.target. Added to the database on every launch if missing
// (see syncBuiltins in database.ts), so adding one here is enough to ship it.
import type { MuscleGroup } from '@/lib/muscles';

export type BuiltinExercise = {
  key: string;
  /** Main group: where it is listed. */
  group: MuscleGroup;
  compound: boolean;
  /** false = reps only (plain bodyweight). */
  logsWeight: boolean;
  /** Other muscles it works, only for the lighter highlight on its figure. */
  secondary: MuscleGroup[];
};

const b = (
  key: string,
  group: MuscleGroup,
  secondary: MuscleGroup[] = [],
  opts: { compound?: boolean; repsOnly?: boolean } = {},
): BuiltinExercise => ({
  key,
  group,
  secondary,
  compound: opts.compound ?? false,
  logsWeight: !opts.repsOnly,
});

const C = { compound: true };
const BW = { compound: true, repsOnly: true };

export const BUILTIN_EXERCISES: readonly BuiltinExercise[] = [
  // Chest
  b('bench_press', 'chest', ['shoulders', 'triceps'], C),
  b('incline_bench_press', 'chest', ['shoulders', 'triceps'], C),
  b('dumbbell_bench_press', 'chest', ['shoulders', 'triceps'], C),
  b('incline_dumbbell_press', 'chest', ['shoulders', 'triceps'], C),
  b('dumbbell_fly', 'chest', ['shoulders']),
  b('pec_deck', 'chest'),
  b('push_up', 'chest', ['shoulders', 'triceps', 'core'], BW),
  b('weighted_push_up', 'chest', ['shoulders', 'triceps', 'core'], C),
  b('dip', 'chest', ['triceps', 'shoulders'], BW),
  b('weighted_dip', 'chest', ['triceps', 'shoulders'], C),
  // Shoulders
  b('overhead_press', 'shoulders', ['triceps', 'upper_back', 'core'], C),
  b('dumbbell_shoulder_press', 'shoulders', ['triceps'], C),
  b('lateral_raise', 'shoulders'),
  b('face_pull', 'shoulders', ['upper_back']),
  b('reverse_fly', 'shoulders', ['upper_back']),
  // Lats
  b('pull_up', 'lats', ['biceps', 'upper_back'], BW),
  b('weighted_pull_up', 'lats', ['biceps', 'upper_back'], C),
  b('lat_pulldown', 'lats', ['biceps', 'upper_back'], C),
  b('straight_arm_pulldown', 'lats'),
  // Upper back
  b('barbell_row', 'upper_back', ['lats', 'biceps', 'lower_back'], C),
  b('dumbbell_row', 'upper_back', ['lats', 'biceps'], C),
  b('seated_cable_row', 'upper_back', ['lats', 'biceps'], C),
  b('shrug', 'upper_back'),
  // Lower back
  b('back_extension', 'lower_back', ['glutes', 'hamstrings']),
  // Biceps
  b('barbell_curl', 'biceps'),
  b('dumbbell_curl', 'biceps'),
  b('hammer_curl', 'biceps'),
  // Triceps
  b('triceps_pushdown', 'triceps'),
  b('skull_crusher', 'triceps'),
  b('overhead_triceps_extension', 'triceps'),
  b('close_grip_bench_press', 'triceps', ['chest', 'shoulders'], C),
  // Quads
  b('squat', 'quads', ['glutes', 'hamstrings', 'lower_back', 'core'], C),
  b('leg_press', 'quads', ['glutes', 'hamstrings'], C),
  b('leg_extension', 'quads'),
  b('lunge', 'quads', ['glutes', 'hamstrings'], C),
  // Hamstrings
  b('deadlift', 'hamstrings', ['glutes', 'lower_back', 'upper_back', 'quads'], C),
  b('romanian_deadlift', 'hamstrings', ['glutes', 'lower_back'], C),
  b('leg_curl', 'hamstrings'),
  // Glutes
  b('hip_thrust', 'glutes', ['hamstrings']),
  b('bulgarian_split_squat', 'glutes', ['quads', 'hamstrings'], C),
  b('cable_kickback', 'glutes'),
  // Calves
  b('standing_calf_raise', 'calves'),
  b('seated_calf_raise', 'calves'),
  // Core
  b('crunch', 'core', [], { repsOnly: true }),
  b('hanging_leg_raise', 'core', [], { repsOnly: true }),
  b('cable_crunch', 'core'),
];

export function findBuiltin(key: string | null): BuiltinExercise | undefined {
  return key ? BUILTIN_EXERCISES.find((e) => e.key === key) : undefined;
}
