// A labelled single-line text input, with an optional error under it.
import { StyleSheet, TextInput, View } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing, touch, type } from '@/theme/tokens';

import { AppText } from './AppText';

export function TextField({
  label,
  value,
  onChangeText,
  error,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  maxLength?: number;
}) {
  const { colors } = useSettings();
  return (
    <View style={styles.field}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={label}
        maxLength={maxLength}
        style={[
          styles.input,
          type.body,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.surface,
          },
        ]}
      />
      {error ? (
        <AppText variant="label" accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  // 'left' is mirrored to the right under forceRTL, so Arabic text starts on the right.
  input: {
    height: touch.min,
    borderRadius: radius.button,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    paddingVertical: 0,
    textAlign: 'left',
  },
});
