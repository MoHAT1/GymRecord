import { Pressable, StyleSheet } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import { radius, touch } from '@/theme/tokens';

import { AppText } from './AppText';

type Kind = 'primary' | 'secondary' | 'danger';

export function Button({
  label,
  onPress,
  kind = 'primary',
}: {
  label: string;
  onPress: () => void;
  kind?: Kind;
}) {
  const { colors } = useSettings();
  const filled = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        filled && { backgroundColor: colors.primary },
        kind === 'secondary' && { borderWidth: 1.5, borderColor: colors.border },
        pressed && { opacity: 0.8 },
      ]}>
      <AppText
        style={[
          styles.label,
          {
            color: filled ? colors.onPrimary : kind === 'danger' ? colors.danger : colors.text,
          },
        ]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touch.main,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    alignSelf: 'stretch',
  },
  label: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
});
