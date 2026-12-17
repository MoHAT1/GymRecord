// A search box: icon at the start, ✕ at the end once there is text. 48 high, radius 12.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useSettings } from '@/settings/SettingsProvider';
import { radius, spacing, touch, type } from '@/theme/tokens';

export function SearchField({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  return (
    <View style={[styles.box, { backgroundColor: colors.surface }]}>
      <MaterialCommunityIcons name="magnify" size={22} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.input, { color: colors.text }]}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.clear')}
          onPress={() => onChangeText('')}
          hitSlop={12}>
          <MaterialCommunityIcons name="close-circle" size={20} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: touch.min,
    borderRadius: radius.button,
    paddingHorizontal: spacing.md,
  },
  // 'left' is mirrored to the right under forceRTL, so Arabic text starts on the right.
  input: { flex: 1, ...type.body, paddingVertical: 0, textAlign: 'left' },
});
