// Routines: the editing rules behind each acceptance criterion (features/routines/01_spec.md),
// the picker's rules, and the counted text in both languages.
import { initI18n } from '@/i18n';
import { ensurePluralRules, pluralCategory } from '@/i18n/pluralRules';
import { PICK_MINIMUM, pickSession, pickStatus, togglePick, type PickRequest } from '@/lib/pickSession';
import {
  addSingles,
  addSuperset,
  addToSuperset,
  countExercises,
  countSupersets,
  exerciseIdsOf,
  fromRows,
  moveItem,
  normalize,
  removeExercise,
  sameDraft,
  supersetPartners,
  takeOutOfSuperset,
  toRows,
  ungroup,
  validateRoutine,
  type RoutineItem,
} from '@/lib/routines';

// Exercise ids used below.
const BENCH = 1;
const OHP = 2;
const PUSHDOWN = 3;
const LATERAL = 4;
const FACE_PULL = 5;
const CABLE_FLY = 6;

/** The structure without card keys: [id] for a regular exercise, [[ids]] for a superset. */
const shape = (items: RoutineItem[]) =>
  items.map((it) => (it.kind === 'single' ? it.exerciseId : it.exerciseIds));

const pushDay = () => addSingles([], [BENCH, OHP, PUSHDOWN]);

describe('AC 2: creating Push day with three exercises', () => {
  it('adds them in the order picked, as regular exercises', () => {
    const items = pushDay();
    expect(shape(items)).toEqual([BENCH, OHP, PUSHDOWN]);
    expect(countExercises(items)).toBe(3);
  });

  it('the Workout tab card says "3 exercises" (and the Arabic plural forms)', () => {
    const i18n = initI18n('en');
    expect(i18n.t('routines.exerciseCount', { count: 3 })).toBe('3 exercises');
    expect(i18n.t('routines.exerciseCount', { count: 1 })).toBe('1 exercise');
    i18n.changeLanguage('ar');
    expect(i18n.t('routines.exerciseCount', { count: 1 })).toBe('تمرين واحد');
    expect(i18n.t('routines.exerciseCount', { count: 2 })).toBe('تمرينان');
    expect(i18n.t('routines.exerciseCount', { count: 3 })).toBe('3 تمارين');
    expect(i18n.t('routines.exerciseCount', { count: 11 })).toBe('11 تمرينًا');
    expect(i18n.t('routines.exerciseCount', { count: 100 })).toBe('100 تمرين');
    i18n.changeLanguage('en');
  });
});

describe('AC 3: Save needs a title and an exercise; no exercise twice', () => {
  it('blocks an empty or blank title, and no exercises', () => {
    expect(validateRoutine({ title: '', items: pushDay() })).toEqual({ title: true, exercises: false });
    expect(validateRoutine({ title: '   ', items: pushDay() }).title).toBe(true);
    expect(validateRoutine({ title: 'Push day', items: [] })).toEqual({ title: false, exercises: true });
    expect(validateRoutine({ title: 'Push day', items: pushDay() })).toEqual({ title: false, exercises: false });
  });

  it('skips an exercise that is already in the routine', () => {
    expect(shape(addSingles(pushDay(), [BENCH, CABLE_FLY, CABLE_FLY]))).toEqual([BENCH, OHP, PUSHDOWN, CABLE_FLY]);
  });

  it('the picker marks exercises already in the routine as Added, and they cannot be picked', () => {
    const request: PickRequest = { mode: 'exercises', singleIds: [BENCH], groupedIds: [LATERAL] };
    expect(pickStatus(request, BENCH)).toBe('added');
    expect(pickStatus(request, LATERAL)).toBe('added');
    expect(pickStatus(request, CABLE_FLY)).toBe('selectable');
  });
});

describe('AC 4: reorder and remove, kept after saving', () => {
  it('moves Overhead press above Bench press', () => {
    expect(shape(moveItem(pushDay(), 1, 0))).toEqual([OHP, BENCH, PUSHDOWN]);
  });

  it('removes Triceps pushdown', () => {
    expect(shape(removeExercise(pushDay(), PUSHDOWN))).toEqual([BENCH, OHP]);
  });

  it('saved rows come back in exactly the same order', () => {
    const edited = removeExercise(moveItem(pushDay(), 1, 0), PUSHDOWN);
    expect(shape(fromRows(toRows(edited)))).toEqual([OHP, BENCH]);
  });

  it('ignores a move outside the list', () => {
    const items = pushDay();
    expect(moveItem(items, 0, 5)).toBe(items);
    expect(moveItem(items, -1, 0)).toBe(items);
  });
});

describe('AC 5: Add superset needs two or more exercises', () => {
  it('adds Lateral raise and Face pull as one superset at the end', () => {
    const items = addSuperset(pushDay(), [LATERAL, FACE_PULL]);
    expect(shape(items)).toEqual([BENCH, OHP, PUSHDOWN, [LATERAL, FACE_PULL]]);
    expect(countSupersets(items)).toBe(1);
    expect(countExercises(items)).toBe(5);
  });

  it('does nothing with fewer than two new exercises', () => {
    const items = pushDay();
    expect(addSuperset(items, [LATERAL])).toBe(items);
    expect(addSuperset(items, [BENCH, LATERAL])).toBe(items); // Bench press is already in it
    expect(PICK_MINIMUM.superset).toBe(2);
  });
});

describe('AC 6: supersets move as one block, ungroup, and are edited in place', () => {
  const withSuperset = () => addSuperset(pushDay(), [LATERAL, FACE_PULL]);

  it('moving the superset moves both exercises together', () => {
    expect(shape(moveItem(withSuperset(), 3, 0))).toEqual([[LATERAL, FACE_PULL], BENCH, OHP, PUSHDOWN]);
  });

  it('ungrouping turns it back into separate exercises in the same place', () => {
    const items = withSuperset();
    expect(shape(ungroup(items, items[3].key))).toEqual([BENCH, OHP, PUSHDOWN, LATERAL, FACE_PULL]);
  });

  it('Add to superset adds new exercises at its end', () => {
    const items = withSuperset();
    expect(shape(addToSuperset(items, items[3].key, [CABLE_FLY]))).toEqual([
      BENCH, OHP, PUSHDOWN, [LATERAL, FACE_PULL, CABLE_FLY],
    ]);
  });

  it('Add to superset moves a regular exercise already in the routine, never copies it', () => {
    const items = withSuperset();
    const next = addToSuperset(items, items[3].key, [OHP]);
    expect(shape(next)).toEqual([BENCH, PUSHDOWN, [LATERAL, FACE_PULL, OHP]]);
    expect(new Set(exerciseIdsOf(next)).size).toBe(exerciseIdsOf(next).length);
  });

  it('in the picker, Add to superset lets regular exercises be picked (In routine), not grouped ones', () => {
    const request: PickRequest = {
      mode: 'addToSuperset',
      supersetKey: 'x',
      singleIds: [BENCH],
      groupedIds: [LATERAL],
    };
    expect(pickStatus(request, BENCH)).toBe('inRoutine');
    expect(pickStatus(request, LATERAL)).toBe('added');
  });

  it('taking an exercise out puts it right after the block', () => {
    const items = addSuperset(pushDay(), [LATERAL, FACE_PULL, CABLE_FLY]);
    expect(shape(takeOutOfSuperset(items, FACE_PULL))).toEqual([
      BENCH, OHP, PUSHDOWN, [LATERAL, CABLE_FLY], FACE_PULL,
    ]);
  });

  it('a superset left with one exercise is cancelled: it becomes a regular exercise in its place', () => {
    const items = withSuperset();
    expect(shape(takeOutOfSuperset(items, LATERAL))).toEqual([BENCH, OHP, PUSHDOWN, FACE_PULL, LATERAL]);
    expect(shape(removeExercise(items, LATERAL))).toEqual([BENCH, OHP, PUSHDOWN, FACE_PULL]);
  });

  it('the options sheet names the other exercises in the superset', () => {
    const items = addSuperset([], [LATERAL, FACE_PULL, CABLE_FLY]);
    expect(supersetPartners(items, FACE_PULL)).toEqual([LATERAL, CABLE_FLY]);
    expect(supersetPartners(pushDay(), BENCH)).toEqual([]);
  });
});

describe('AC 8 and spec: kept exactly as saved', () => {
  it('rows number supersets and keep every position', () => {
    const items = addSuperset(addSingles([], [BENCH]), [LATERAL, FACE_PULL]);
    expect(toRows(items)).toEqual([
      { exerciseId: BENCH, position: 0, supersetGroup: null },
      { exerciseId: LATERAL, position: 1, supersetGroup: 1 },
      { exerciseId: FACE_PULL, position: 2, supersetGroup: 1 },
    ]);
  });

  it('a routine with two supersets comes back exactly the same after saving', () => {
    let items = addSuperset(pushDay(), [LATERAL, FACE_PULL]);
    items = addSuperset(items, [CABLE_FLY, 7, 8]);
    items = moveItem(items, 4, 1);
    const reloaded = fromRows(toRows(items));
    expect(shape(reloaded)).toEqual(shape(items));
    expect(sameDraft({ title: 'Push', items }, { title: 'Push', items: reloaded })).toBe(true);
  });

  it('rows read back in position order, whatever order they arrive in', () => {
    const rows = toRows(addSuperset(pushDay(), [LATERAL, FACE_PULL])).reverse();
    expect(shape(fromRows(rows))).toEqual([BENCH, OHP, PUSHDOWN, [LATERAL, FACE_PULL]]);
  });

  it('a saved superset with one exercise left reads back as a regular exercise', () => {
    expect(shape(fromRows([{ exerciseId: BENCH, position: 0, supersetGroup: 1 }]))).toEqual([BENCH]);
  });

  it('a superset never has fewer than two exercises', () => {
    const items: RoutineItem[] = [
      { kind: 'superset', key: 'a', exerciseIds: [BENCH] },
      { kind: 'superset', key: 'b', exerciseIds: [] },
      { kind: 'superset', key: 'c', exerciseIds: [LATERAL, FACE_PULL] },
    ];
    expect(shape(normalize(items))).toEqual([BENCH, [LATERAL, FACE_PULL]]);
  });

  it('unsaved changes are noticed; card keys alone are not a change', () => {
    const items = pushDay();
    expect(sameDraft({ title: 'A', items }, { title: 'A', items: fromRows(toRows(items)) })).toBe(true);
    expect(sameDraft({ title: 'A', items }, { title: 'B', items })).toBe(false);
    expect(sameDraft({ title: 'A', items }, { title: 'A', items: moveItem(items, 0, 1) })).toBe(false);
  });
});

describe('Exercise picker', () => {
  it('keeps picking order and renumbers when one is unpicked', () => {
    let picked = togglePick([], FACE_PULL);
    picked = togglePick(picked, LATERAL);
    picked = togglePick(picked, CABLE_FLY);
    expect(picked).toEqual([FACE_PULL, LATERAL, CABLE_FLY]);
    expect(togglePick(picked, LATERAL)).toEqual([FACE_PULL, CABLE_FLY]);
  });

  it('hands the picked exercises back once, with the request they answer', () => {
    const request: PickRequest = { mode: 'superset', singleIds: [], groupedIds: [] };
    pickSession.open(request);
    pickSession.finish([LATERAL, FACE_PULL]);
    expect(pickSession.takeResult()).toEqual({ request, ids: [LATERAL, FACE_PULL] });
    expect(pickSession.takeResult()).toBeNull();
  });

  it('a closed picker hands nothing back', () => {
    pickSession.open({ mode: 'exercises', singleIds: [], groupedIds: [] });
    pickSession.cancel();
    expect(pickSession.takeResult()).toBeNull();
  });

  it('an exercise created from the picker comes back once', () => {
    pickSession.setCreated(CABLE_FLY);
    expect(pickSession.takeCreated()).toBe(CABLE_FLY);
    expect(pickSession.takeCreated()).toBeNull();
  });
});

describe('plural forms without Intl.PluralRules', () => {
  it('Arabic gets its six forms', () => {
    expect([0, 1, 2, 3, 10, 11, 99, 100, 103, 111].map((n) => pluralCategory('ar', n))).toEqual([
      'zero', 'one', 'two', 'few', 'few', 'many', 'many', 'other', 'few', 'many',
    ]);
  });

  it('English gets one and other', () => {
    expect([0, 1, 2].map((n) => pluralCategory('en', n))).toEqual(['other', 'one', 'other']);
  });

  it('the stand-in is used only when the phone has no Intl.PluralRules of its own', () => {
    const own = Intl.PluralRules;
    ensurePluralRules();
    expect(Intl.PluralRules).toBe(own);
    const g = globalThis as unknown as { Intl: Record<string, unknown> };
    try {
      g.Intl.PluralRules = undefined;
      ensurePluralRules();
      const Rules = g.Intl.PluralRules as new (l: string) => Intl.PluralRules;
      expect(new Rules('ar').select(11)).toBe('many');
      expect(new Rules('ar').resolvedOptions().pluralCategories).toHaveLength(6);
    } finally {
      g.Intl.PluralRules = own;
    }
  });
});
