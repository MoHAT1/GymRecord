// Selection circle (design system): an empty ring, or filled with the pick number (1, 2, 3…).
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useSettings } from '@/settings/SettingsProvider';

import { AppText } from './AppText';

export function SelectionCircle({ number }: { number: number }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const picked = number > 0;
  return (
    <View
      accessibilityLabel={picked ? t('picker.pickNumber', { number }) : t('picker.notSelected')}
      style={styles.circleArea}>
      <View
        style={[
          styles.circle,
          picked
            ? { backgroundColor: colors.primary, borderColor: colors.primary }
            : { borderColor: colors.border },
        ]}>
        {picked ? (
          <AppText variant="label" style={[styles.circleNumber, { color: colors.onPrimary }]}>
            {String(number)}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const CIRCLE = 28;

const styles = StyleSheet.create({
  circleArea: { width: 32, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleNumber: { fontWeight: '700' },
});
