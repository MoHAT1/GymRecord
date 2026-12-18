// The time for screens: a clock that ticks for the workout timer, and the phone's 12/24-hour setting.
import { useCalendars } from 'expo-localization';
import { useEffect, useState } from 'react';

/** The time now, updated every second while `ticking` (for the workout timer). */
export function useNow(ticking: boolean): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [ticking]);
  return now;
}

/** Whether the phone shows times as 18:00 (true) or 6:00 PM (false). */
export function use24Hour(): boolean {
  const calendars = useCalendars();
  return calendars[0]?.uses24hourClock ?? true;
}
