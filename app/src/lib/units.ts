// Weights and heights are saved exactly as typed, with their unit, and never rounded.
// They are converted only for display, to the unit chosen in Settings,
// with at most 2 decimals (trailing zeros dropped). See features/settings/01_spec.md.

export type WeightUnit = 'kg' | 'lb';
export type HeightUnit = 'cm' | 'ft_in';

/** A weight as the user typed it. */
export type Weight = { value: number; unit: WeightUnit };

/** A height as the user typed it. For ft_in, value is the total in inches (5 ft 10 in = 70). */
export type Height = { value: number; unit: HeightUnit };

export const KG_PER_LB = 0.45359237; // exact, by definition
export const CM_PER_INCH = 2.54; // exact, by definition

export function convertWeight(value: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return value;
  return from === 'kg' ? value / KG_PER_LB : value * KG_PER_LB;
}

/** Height in total inches when unit is ft_in, in cm when unit is cm. */
export function convertHeight(value: number, from: HeightUnit, to: HeightUnit): number {
  if (from === to) return value;
  return from === 'cm' ? value / CM_PER_INCH : value * CM_PER_INCH;
}

/**
 * Formats a number with at most 2 decimals and no trailing zeros, always in Western digits
 * (0-9), whatever the app language. Used only for converted values.
 */
export function formatConverted(n: number): string {
  const fixed = (Math.round(n * 100) / 100).toFixed(2);
  return fixed.replace(/\.?0+$/, '');
}

/** Formats a number exactly as stored, in Western digits. */
export function formatExact(n: number): string {
  return String(n);
}

/** The number to show for a weight in the chosen unit, without the unit label. */
export function weightNumber(weight: Weight, shownIn: WeightUnit): string {
  if (weight.unit === shownIn) return formatExact(weight.value);
  return formatConverted(convertWeight(weight.value, weight.unit, shownIn));
}

/** Feet and inches to show for a height in ft_in. Inches are never shown as 12. */
export function feetAndInches(height: Height): { feet: number; inches: string } {
  const exact = height.unit === 'ft_in';
  const totalInches = exact ? height.value : convertHeight(height.value, 'cm', 'ft_in');
  let feet = Math.floor(totalInches / 12);
  let inches = totalInches - feet * 12;
  if (!exact && Math.round(inches * 100) / 100 >= 12) {
    feet += 1;
    inches = 0;
  }
  return { feet, inches: exact ? formatExact(inches) : formatConverted(inches) };
}

/** The number to show for a height in cm. */
export function heightCm(height: Height): string {
  if (height.unit === 'cm') return formatExact(height.value);
  return formatConverted(convertHeight(height.value, 'ft_in', 'cm'));
}
