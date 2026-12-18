// The Body tab is a stack: Log measurement and the metric screens open on top of it, with the
// tab bar still showing. Design: features/body-metrics/02_design.md, "Navigation".
import { Stack } from 'expo-router';

import { useSettings } from '@/settings/SettingsProvider';

export default function BodyStack() {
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
