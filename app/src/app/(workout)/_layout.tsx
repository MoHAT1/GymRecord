// The Workout tab is a stack: Exercises and its screens open on top of it, with the tab bar still
// showing, and Back goes one step back. Design: features/exercise-library/02_design.md
import { Stack } from 'expo-router';

import { useSettings } from '@/settings/SettingsProvider';

export default function WorkoutStack() {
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
