// A spinner that appears only if loading takes longer than half a second, so quick loads don't flash.
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';

export function DelayedSpinner({ delayMs = 500 }: { delayMs?: number }) {
  const { colors } = useSettings();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShow(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return (
    <View style={styles.center}>
      {show ? <ActivityIndicator size="large" color={colors.primary} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
