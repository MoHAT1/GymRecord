// Hands exercises from the Exercise picker back to the screen that opened it: the Routine editor,
// the Workout screen, or the Edit workout screen in History. That screen stays mounted under the picker (it's a stack), so its state
// survives; only the request and the result travel through here. One picker is open at a time.
// Design: features/routines/02_design.md, "Exercise picker" and "Notes for build".

export type PickMode = 'exercises' | 'superset' | 'addToSuperset';

export type PickRequest = {
  mode: PickMode;
  /**
   * Who asked: the routine editor (default), the workout in progress, or a past workout being
   * edited in History. Each takes only results meant for it.
   */
  purpose?: 'routine' | 'workout' | 'history';
  /** For addToSuperset: the superset's card key. */
  supersetKey?: string;
  /** Regular exercises already in the routine. */
  singleIds: number[];
  /** Exercises already in a superset in the routine. */
  groupedIds: number[];
};

export type PickResult = { request: PickRequest; ids: number[] };

/** Fewest exercises each mode needs before its button works. */
export const PICK_MINIMUM: Record<PickMode, number> = {
  exercises: 1,
  superset: 2,
  addToSuperset: 1,
};

export type PickStatus = 'selectable' | 'added' | 'inRoutine';

/** Whether an exercise can be picked in this request, and how its row is marked. */
export function pickStatus(request: PickRequest, exerciseId: number): PickStatus {
  if (request.groupedIds.includes(exerciseId)) return 'added';
  if (request.singleIds.includes(exerciseId)) {
    // Only adding to a superset can take a regular exercise already in the routine (it moves).
    return request.mode === 'addToSuperset' ? 'inRoutine' : 'added';
  }
  return 'selectable';
}

/** Toggles an exercise in the picked list; picking order is kept. */
export function togglePick(picked: number[], exerciseId: number): number[] {
  return picked.includes(exerciseId)
    ? picked.filter((id) => id !== exerciseId)
    : [...picked, exerciseId];
}

let current: PickRequest | null = null;
let result: PickResult | null = null;
let created: number | null = null;

export const pickSession = {
  open(request: PickRequest) {
    current = request;
    result = null;
    created = null;
  },
  request(): PickRequest | null {
    return current;
  },
  finish(ids: number[]) {
    if (current) result = { request: current, ids };
    current = null;
  },
  cancel() {
    current = null;
  },
  /** The editor takes the result once, when it comes back into view. */
  takeResult(): PickResult | null {
    const r = result;
    result = null;
    return r;
  },
  /** Takes the result only if it was asked for by `purpose` (another tab's screen leaves it). */
  takeResultFor(purpose: NonNullable<PickRequest['purpose']>): PickResult | null {
    if (!result || (result.request.purpose ?? 'routine') !== purpose) return null;
    const r = result;
    result = null;
    return r;
  },
  /** An exercise created from the picker, to be selected when the picker comes back into view. */
  setCreated(id: number) {
    created = id;
  },
  takeCreated(): number | null {
    const c = created;
    created = null;
    return c;
  },
};
