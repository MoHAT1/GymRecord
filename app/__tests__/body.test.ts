// Body metrics logic: the latest entry and its change, BMI, body composition, the goal weight,
// the Log and Edit forms' numbers, and the text in English and Arabic.
// Spec: features/body-metrics/01_spec.md (AC 2 to 8, and "Automated in 03_build").
import i18n, { initI18n } from '@/i18n';
import {
  EMPTY_FIELD,
  bmiOf,
  bmiText,
  changeSince,
  compositionOf,
  editedValue,
  entriesOf,
  fieldFromEntry,
  goalStatus,
  isFuture,
  isMetricType,
  latestOf,
  parseFeetInches,
  readGoal,
  readLogForm,
  shownNumberText,
  type BodyEntry,
  type FieldText,
  type MetricType,
  type MetricUnit,
  type Units,
} from '@/lib/body';
import { amountText, entryValueText, missingText, weightAmountText } from '@/lib/bodyText';

const KG: Units = { weightUnit: 'kg', heightUnit: 'cm' };
const LB: Units = { weightUnit: 'lb', heightUnit: 'ft_in' };

let nextId = 1;
function entry(type: MetricType, value: number, unit: MetricUnit, measuredAt: string, id = nextId++): BodyEntry {
  return { id, type, value, unit, measuredAt };
}

const field = (text: string): FieldText => ({ ...EMPTY_FIELD, text });
const emptyForm = (): Record<MetricType, FieldText> => ({
  weight: EMPTY_FIELD,
  body_fat: EMPTY_FIELD,
  lean_muscle_mass: EMPTY_FIELD,
  height: EMPTY_FIELD,
});

describe('latest entry and change', () => {
  it('goes by the measured date and time, not the order saved', () => {
    const older = entry('weight', 81.6, 'kg', '2026-12-10T08:00:00+03:00', 2);
    const newer = entry('weight', 80.8, 'kg', '2026-12-18T08:00:00+03:00', 1);
    const all = [newer, older, entry('body_fat', 18.5, '%', '2026-12-19T08:00:00+03:00')];
    expect(latestOf(all, 'weight')).toBe(newer);
    expect(entriesOf(all, 'weight')).toEqual([newer, older]);
    const change = changeSince(all, 'weight', KG);
    expect(change).toEqual({ direction: 'down', amount: 0.8, since: older });
  });

  it('with the same date and time, the one saved last is the latest', () => {
    const a = entry('weight', 80, 'kg', '2026-12-18T08:00:00+03:00', 5);
    const b = entry('weight', 81, 'kg', '2026-12-18T08:00:00+03:00', 6);
    expect(latestOf([a, b], 'weight')).toBe(b);
  });

  it('is in the unit shown now, and "same" when equal to 2 decimals', () => {
    const all = [
      entry('weight', 80, 'kg', '2026-12-10T08:00:00Z'),
      entry('weight', 180, 'lb', '2026-12-18T08:00:00Z'),
    ];
    // 80 kg is 176.37 lb.
    expect(changeSince(all, 'weight', LB)).toMatchObject({ direction: 'up', amount: 3.63 });
    const same = [entry('body_fat', 18.5, '%', '2026-12-10T08:00:00Z'), entry('body_fat', 18.5, '%', '2026-12-11T08:00:00Z')];
    expect(changeSince(same, 'body_fat', KG)).toMatchObject({ direction: 'same', amount: 0 });
    expect(changeSince([same[0]], 'body_fat', KG)).toBeNull();
  });
});

describe('BMI (AC 6)', () => {
  it('is 25.4 for 82.4 kg and 180 cm', () => {
    const result = bmiOf([entry('weight', 82.4, 'kg', '2026-12-18T08:00:00Z'), entry('height', 180, 'cm', '2026-01-01T08:00:00Z')]);
    expect(result.kind).toBe('ok');
    if (result.kind === 'ok') expect(bmiText(result.bmi)).toBe('25.4');
  });

  it('is the same from lb and ft/in entries', () => {
    // 181.66 lb and 5 ft 10.87 in (70.87 in) are 82.4 kg and 180 cm.
    const result = bmiOf([entry('weight', 181.66, 'lb', '2026-12-18T08:00:00Z'), entry('height', 70.87, 'ft_in', '2026-01-01T08:00:00Z')]);
    if (result.kind !== 'ok') throw new Error('expected a BMI');
    expect(bmiText(result.bmi)).toBe('25.4');
  });

  it('says what is missing', () => {
    expect(bmiOf([])).toEqual({ kind: 'missing', missing: ['weight', 'height'] });
    expect(bmiOf([entry('weight', 80, 'kg', '2026-12-18T08:00:00Z')])).toEqual({ kind: 'missing', missing: ['height'] });
  });
});

describe('body composition (AC 5)', () => {
  const full = () => [
    entry('weight', 82.4, 'kg', '2026-12-18T08:00:00Z'),
    entry('body_fat', 18.5, '%', '2026-12-17T08:00:00Z'),
    entry('lean_muscle_mass', 38, 'kg', '2026-12-16T08:00:00Z'),
  ];

  it('splits 82.4 kg into fat, lean muscle and the rest', () => {
    const c = compositionOf(full(), KG);
    if (c.kind !== 'ok') throw new Error('expected a composition');
    expect(c.fat).toBeCloseTo(15.24, 2);
    expect(c.lean).toBe(38);
    expect(c.other).toBeCloseTo(29.16, 2);
    expect(c.fatPercent).toBe(18.5);
    expect(c.leanPercent).toBeCloseTo(46.12, 2);
    expect(c.otherPercent).toBeCloseTo(35.38, 2);
    expect(c.fatPercent + c.leanPercent + c.otherPercent).toBeCloseTo(100, 9);
  });

  it('is the same share in lb', () => {
    const c = compositionOf(full(), LB);
    if (c.kind !== 'ok') throw new Error('expected a composition');
    expect(c.leanPercent).toBeCloseTo(46.12, 2);
    expect(c.weight).toBeCloseTo(181.66, 2);
  });

  it('says what is missing, and when the numbers do not fit', () => {
    expect(compositionOf(full().slice(0, 1), KG)).toEqual({ kind: 'missing', missing: ['body_fat', 'lean_muscle_mass'] });
    const tooMuch = [...full(), entry('lean_muscle_mass', 70, 'kg', '2026-12-18T09:00:00Z')];
    expect(compositionOf(tooMuch, KG)).toEqual({ kind: 'doesNotFit' });
  });
});

describe('goal weight (AC 7)', () => {
  const weights = [entry('weight', 82.4, 'kg', '2026-12-18T08:00:00Z')];

  it('has 4.4 kg to lose from 82.4 kg to 78 kg', () => {
    expect(goalStatus({ value: 78, unit: 'kg' }, weights, KG)).toEqual({ kind: 'lose', amount: 4.4 });
  });

  it('to gain, reached, and with no weight yet', () => {
    expect(goalStatus({ value: 85, unit: 'kg' }, weights, KG)).toEqual({ kind: 'gain', amount: 2.6 });
    expect(goalStatus({ value: 82.43, unit: 'kg' }, weights, KG)).toEqual({ kind: 'reached' });
    expect(goalStatus({ value: 78, unit: 'kg' }, [], KG)).toEqual({ kind: 'noWeight' });
  });

  it('is in the unit shown now', () => {
    const status = goalStatus({ value: 78, unit: 'kg' }, weights, LB);
    expect(status).toMatchObject({ kind: 'lose' });
    if (status.kind === 'lose') expect(status.amount).toBeCloseTo(9.7, 1);
  });

  it('takes 1 to 999.99', () => {
    expect(readGoal('78')).toBe(78);
    expect(readGoal('999.99')).toBe(999.99);
    expect(readGoal('0.5')).toBeNull();
    expect(readGoal('1000')).toBeNull();
    expect(readGoal('abc')).toBeNull();
  });
});

describe('Log form', () => {
  it('needs at least one measurement', () => {
    expect(readLogForm(emptyForm(), KG)).toEqual({ entries: [], errors: {}, empty: true });
  });

  it('saves each filled field in the unit chosen now', () => {
    const form = { ...emptyForm(), weight: field('82.4'), body_fat: field('18.5') };
    expect(readLogForm(form, KG)).toEqual({
      entries: [
        { type: 'weight', value: 82.4, unit: 'kg' },
        { type: 'body_fat', value: 18.5, unit: '%' },
      ],
      errors: {},
      empty: false,
    });
  });

  it('shows the allowed range when a number is outside it', () => {
    const form = { ...emptyForm(), weight: field('0'), body_fat: field('120'), height: field('300') };
    expect(readLogForm(form, KG).errors).toEqual({ weight: 'weight', body_fat: 'bodyFat', height: 'heightCm' });
    expect(readLogForm({ ...emptyForm(), body_fat: field('75') }, KG).errors).toEqual({});
  });

  it('reads feet and inches as total inches', () => {
    const form = { ...emptyForm(), height: { ...EMPTY_FIELD, feet: '5', inches: '10' } };
    expect(readLogForm(form, LB).entries).toEqual([{ type: 'height', value: 70, unit: 'ft_in' }]);
    expect(parseFeetInches('5', '12')).toBeNull();
    expect(parseFeetInches('5.5', '')).toBeNull();
    const tooTall = { ...emptyForm(), height: { ...EMPTY_FIELD, feet: '9', inches: '' } };
    expect(readLogForm(tooTall, LB).errors).toEqual({ height: 'heightFtIn' });
  });

  it('no measurement in the future', () => {
    const now = new Date(2026, 11, 18, 9, 0);
    expect(isFuture(new Date(2026, 11, 18, 9, 1), now)).toBe(true);
    expect(isFuture(new Date(2026, 11, 18, 9, 0), now)).toBe(false);
  });
});

describe('Edit entry', () => {
  const saved = entry('weight', 82.4, 'kg', '2026-12-18T08:00:00Z');

  it('an untouched value keeps what was saved, with its unit', () => {
    const opened = fieldFromEntry(saved, LB);
    expect(opened.text).toBe('181.66');
    expect(editedValue(saved, opened, LB)).toEqual({ value: 82.4, unit: 'kg' });
  });

  it('a changed value is saved as typed, in the unit chosen now', () => {
    expect(editedValue(saved, field('180'), LB)).toEqual({ value: 180, unit: 'lb' });
    expect(editedValue(saved, field(''), LB)).toEqual({ error: 'empty' });
    expect(editedValue(saved, field('2000'), LB)).toEqual({ error: 'weight' });
  });

  it('opens a height in ft/in as feet and inches', () => {
    const height = entry('height', 180, 'cm', '2026-12-18T08:00:00Z');
    expect(fieldFromEntry(height, LB)).toEqual({ text: '', feet: '5', inches: '10.87' });
  });
});

describe('units (AC 8)', () => {
  it('shows values exactly as typed, or converted with at most 2 decimals', () => {
    expect(shownNumberText(entry('weight', 82.4, 'kg', '2026-12-18T08:00:00Z'), KG)).toBe('82.4');
    expect(shownNumberText(entry('weight', 82.4, 'kg', '2026-12-18T08:00:00Z'), LB)).toBe('181.66');
    expect(isMetricType('weight')).toBe(true);
    expect(isMetricType('waist')).toBe(false);
  });
});

describe('text in English and Arabic', () => {
  const t = () => i18n.t.bind(i18n);
  afterAll(() => initI18n('en'));

  it('English', () => {
    initI18n('en');
    const weight = entry('weight', 82.4, 'kg', '2026-12-18T08:00:00Z');
    const height = entry('height', 180, 'cm', '2026-12-18T08:00:00Z');
    expect(entryValueText(t(), weight, KG)).toBe('82.4 kg');
    expect(entryValueText(t(), weight, LB)).toBe('181.66 lb');
    expect(entryValueText(t(), height, KG)).toBe('180 cm');
    expect(entryValueText(t(), height, LB)).toBe('5 ft 10.87 in');
    expect(entryValueText(t(), entry('body_fat', 18.5, '%', '2026-12-18T08:00:00Z'), KG)).toBe('18.5 %');
    expect(amountText(t(), 'height', 0.5, LB)).toBe('0.5 in');
    expect(weightAmountText(t(), 4.4, KG)).toBe('4.4 kg');
    expect(t()('body.goalToLose', { goal: '78 kg', amount: weightAmountText(t(), 4.4, KG) })).toBe(
      'Goal 78 kg · 4.4 kg to lose',
    );
    expect(missingText(t(), ['height'])).toBe('height');
    expect(missingText(t(), ['weight', 'height'])).toBe('weight and height');
    expect(missingText(t(), ['weight', 'body_fat', 'height'])).toBe('weight, body fat and height');
  });

  it('Arabic, with Western digits', () => {
    initI18n('ar');
    expect(entryValueText(t(), entry('weight', 82.4, 'kg', '2026-12-18T08:00:00Z'), KG)).toBe('82.4 كغ');
    expect(entryValueText(t(), entry('height', 180, 'cm', '2026-12-18T08:00:00Z'), LB)).toBe('5 قدم 10.87 إنش');
    expect(missingText(t(), ['weight', 'height'])).toBe('وزنك وطولك');
  });
});
