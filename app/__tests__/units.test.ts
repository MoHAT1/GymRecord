// features/settings/01_spec.md: values saved as typed; shown converted with at most 2 decimals.
import {
  convertWeight,
  feetAndInches,
  formatConverted,
  heightCm,
  weightNumber,
} from '@/lib/units';

describe('weights', () => {
  it('shows a value in the unit it was typed in exactly as typed', () => {
    expect(weightNumber({ value: 45, unit: 'lb' }, 'lb')).toBe('45');
    expect(weightNumber({ value: 102.375, unit: 'kg' }, 'kg')).toBe('102.375');
  });

  it('converts kg to lb with at most 2 decimals', () => {
    expect(weightNumber({ value: 100, unit: 'kg' }, 'lb')).toBe('220.46');
    expect(weightNumber({ value: 20, unit: 'kg' }, 'lb')).toBe('44.09');
  });

  it('converts lb to kg with at most 2 decimals', () => {
    expect(weightNumber({ value: 45, unit: 'lb' }, 'kg')).toBe('20.41');
  });

  it('never drifts: the saved value is never changed by converting', () => {
    const saved = { value: 100, unit: 'kg' as const };
    weightNumber(saved, 'lb');
    expect(weightNumber(saved, 'kg')).toBe('100');
    expect(convertWeight(convertWeight(100, 'kg', 'lb'), 'lb', 'kg')).toBeCloseTo(100, 10);
  });
});

describe('heights', () => {
  it('converts cm to feet and inches', () => {
    expect(feetAndInches({ value: 180, unit: 'cm' })).toEqual({ feet: 5, inches: '10.87' });
  });

  it('shows ft/in exactly as typed (stored as total inches)', () => {
    expect(feetAndInches({ value: 70, unit: 'ft_in' })).toEqual({ feet: 5, inches: '10' });
    expect(feetAndInches({ value: 70.5, unit: 'ft_in' })).toEqual({ feet: 5, inches: '10.5' });
  });

  it('never shows 12 inches after rounding', () => {
    // 182.87 cm = 71.996 in, which would round to 5 ft 12 in
    expect(feetAndInches({ value: 182.87, unit: 'cm' })).toEqual({ feet: 6, inches: '0' });
  });

  it('shows cm exactly as typed, and converts ft/in to cm', () => {
    expect(heightCm({ value: 180, unit: 'cm' })).toBe('180');
    expect(heightCm({ value: 70, unit: 'ft_in' })).toBe('177.8');
  });
});

describe('number format', () => {
  it('drops trailing zeros', () => {
    expect(formatConverted(44.1)).toBe('44.1');
    expect(formatConverted(44)).toBe('44');
  });

  it('always uses Western digits', () => {
    expect(formatConverted(220.46226)).toMatch(/^[0-9.]+$/);
  });
});
