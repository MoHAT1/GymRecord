// The Workout screen opens full screen, above the tab bar (workout-logging design). The tab bar
// hides while it's open, including while the picker or the exercise form sits on top of it.
import { useEffect, useSyncExternalStore } from 'react';

let open = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Hides the tab bar for as long as the calling screen is mounted. */
export function useHideTabBar() {
  useEffect(() => {
    open += 1;
    emit();
    return () => {
      open -= 1;
      emit();
    };
  }, []);
}

export function useTabBarHidden(): boolean {
  return useSyncExternalStore(subscribe, () => open > 0);
}
