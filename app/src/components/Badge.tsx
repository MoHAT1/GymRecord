// A small rounded label on a row: "Custom" (primary outline) or "Reps only" / "Compound" (muted).
import { StyleSheet, View } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';

import { AppText } from './AppText';

export function Badge({ label, tone = 'muted' }: { label: string; tone?: 'primary' | 'muted' }) {
  const { colors } = useSettings();
  const primary = tone === 'primary';
  return (
    <View
      style={[
        styles.badge,
        primary
          ? { borderColor: colors.primary, borderWidth: 1 }
          : { backgroundColor: colors.surfaceRaised },
      ]}>
      <AppText
        variant="label"
        numberOfLines={1}
        style={{ color: primary ? colors.primary : colors.textMuted }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
});
