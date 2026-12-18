// The Progress tab is a stack: Exercise progress, and the Workout detail with its editor, the
// Exercise picker and New exercise, open on top of it with the tab bar still showing.
// Design: features/progress-charts/02_design.md, "Navigation".
import { Stack } from 'expo-router';

import { useSettings } from '@/settings/SettingsProvider';

export default function ProgressStack() {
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
