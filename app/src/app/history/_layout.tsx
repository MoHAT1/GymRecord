// The History tab is a stack: Workout detail, Edit workout, the Exercise picker and New exercise
// open on top of it, with the tab bar still showing, and Back goes one step back.
// Design: features/workout-history/02_design.md, "Navigation".
import { Stack } from 'expo-router';

import { useSettings } from '@/settings/SettingsProvider';

export default function HistoryStack() {
  const { colors } = useSettings();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
