// The 12 muscle groups (owner's reference picture) and how each is drawn.
// Design: features/exercise-library/02_design.md ("The GymR body figures").

export const MUSCLE_GROUPS = [
  'glutes',
  'quads',
  'hamstrings',
  'calves',
  'lats',
  'upper_back',
  'lower_back',
  'triceps',
  'biceps',
  'chest',
  'shoulders',
  'core',
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

/** A filter is one muscle group, or every compound exercise. */
export type MuscleFilter = MuscleGroup | 'compound';

export const FILTERS: readonly MuscleFilter[] = ['compound', ...MUSCLE_GROUPS];

export type BodyView = 'front' | 'back';

/** Which side of the body shows each group best. Shoulders are drawn on both. */
export const GROUP_VIEW: Record<MuscleGroup, BodyView> = {
  chest: 'front',
  shoulders: 'front',
  biceps: 'front',
  core: 'front',
  quads: 'front',
  lats: 'back',
  upper_back: 'back',
  lower_back: 'back',
  triceps: 'back',
  glutes: 'back',
  hamstrings: 'back',
  calves: 'back',
};

/** Crops of the 100 × 200 figure, as SVG viewBoxes (x y width height). */
export const CROPS = {
  full: '0 0 100 200',
  torso: '16 20 68 80',
  hips: '22 74 56 67',
  thighs: '22 84 56 67',
  lowerLegs: '24 128 52 62',
} as const;

export const GROUP_CROP: Record<MuscleGroup, keyof typeof CROPS> = {
  chest: 'torso',
  shoulders: 'torso',
  biceps: 'torso',
  core: 'torso',
  lats: 'torso',
  upper_back: 'torso',
  lower_back: 'torso',
  triceps: 'torso',
  glutes: 'hips',
  quads: 'thighs',
  hamstrings: 'thighs',
  calves: 'lowerLegs',
};

/** The groups lit up on the Compound filter's figure. */
export const COMPOUND_FIGURE_GROUPS: readonly MuscleGroup[] = ['chest', 'shoulders', 'quads', 'core'];

export function isMuscleGroup(value: unknown): value is MuscleGroup {
  return typeof value === 'string' && (MUSCLE_GROUPS as readonly string[]).includes(value);
}
