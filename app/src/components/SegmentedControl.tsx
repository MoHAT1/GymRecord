// Two or more options side by side; the selected one is filled with primary.
// Mirrors on its own in right-to-left, because it lays out with flexDirection: 'row'.
import { Pressable, StyleSheet, View } from 'react-native';

import { useSettings } from '@/settings/SettingsProvider';
import { radius, touch, type } from '@/theme/tokens';

import { AppText } from './AppText';

export type SegmentOption<T extends string> = { value: T; label: string };

export function SegmentedControl<T extends string>({
  options,
  selected,
  onSelect,
  accessibilityLabel,
}: {
  options: SegmentOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
  accessibilityLabel: string;
}) {
  const { colors } = useSettings();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[styles.container, { backgroundColor: colors.surfaceRaised }]}>
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
            onPress={() => {
              if (!isSelected) onSelect(option.value);
            }}
            style={[styles.segment, isSelected && { backgroundColor: colors.primary }]}>
            <AppText
              variant="body"
              // A label too long for its segment (e.g. "قدم/إنش") shrinks a little, down to 80%.
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[styles.label, { color: isSelected ? colors.onPrimary : colors.text }]}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: radius.button,
    height: touch.min,
    padding: 3,
    minWidth: 160,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button - 3,
    paddingHorizontal: 12,
  },
  label: { ...type.body, fontWeight: '600', textAlign: 'center' },
});
