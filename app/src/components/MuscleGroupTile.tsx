// A muscle group's figure above its name, 80 × 96. Selected: primary border, raised background.
import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { MuscleFilter } from '@/lib/muscles';
import { useSettings } from '@/settings/SettingsProvider';

import { AppText } from './AppText';
import { MuscleGroupFigure } from './figures/BodyFigure';

export const TILE_WIDTH = 80;

export function MuscleGroupTile({
  filter,
  selected,
  onPress,
}: {
  filter: MuscleFilter;
  selected: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={t(`muscles.${filter}`)}
      onPress={onPress}
      style={[
        styles.tile,
        {
          backgroundColor: selected ? colors.surfaceRaised : colors.surface,
          borderColor: selected ? colors.primary : 'transparent',
        },
      ]}>
      <MuscleGroupFigure filter={filter} size={58} />
      <AppText
        variant="label"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[styles.label, { color: selected ? colors.primary : colors.text }]}>
        {t(`muscles.${filter}`)}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: TILE_WIDTH,
    height: 96,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  label: { textAlign: 'center' },
});
