// The frame of every tab screen: theme background, safe area at the top, and a title.
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSettings } from '@/settings/SettingsProvider';
import { spacing } from '@/theme/tokens';

import { AppText } from './AppText';

export function Screen({
  title,
  scroll = false,
  headerAction,
  children,
}: {
  title: string;
  scroll?: boolean;
  /** Shown at the end of the title row (right in English, left in Arabic). */
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { colors } = useSettings();
  const insets = useSafeAreaInsets();
  const header = (
    <View style={styles.titleRow}>
      <AppText variant="screenTitle" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      {headerAction}
    </View>
  );
  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content}>
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill]}>
          {header}
          {children}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.sm },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  title: { flexShrink: 1 },
});
