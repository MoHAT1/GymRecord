// Loads exercises for a screen, again every time the screen comes back into view
// (so a new or edited exercise, or a new photo, shows straight away).
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { getExercise, listExercises } from './exerciseRepo';

export type Load<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T };

export function useFocusLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<Load<T>>({ status: 'loading' });

  /** Loads; the data on screen stays until the new data arrives. Returns a cancel function. */
  const run = useCallback(() => {
    let active = true;
    load()
      .then((data) => active && setState({ status: 'ready', data }))
      .catch(() => active && setState({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [load]);

  useFocusEffect(run);

  /** "Try again" after an error: shows loading, then loads again. */
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    run();
  }, [run]);

  /** After a change: loads again while the current data stays on screen. */
  const reload = useCallback(() => {
    run();
  }, [run]);

  return { state, retry, reload };
}

export function useExerciseList() {
  return useFocusLoad(listExercises);
}

export function useExercise(id: number) {
  const load = useCallback(() => getExercise(id), [id]);
  return useFocusLoad(load);
}
