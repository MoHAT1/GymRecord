// A screen opened on top of a tab (e.g. Exercises over Workout): a header with a back or close
// button, the content, and an optional footer fixed at the bottom that stays above the keyboard.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { I18nManager, KeyboardAvoidingView, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { useSettings } from '@/settings/SettingsProvider';
import { spacing, touch } from '@/theme/tokens';

import { AppText } from './AppText';

export function StackScreen({
  title,
  onBack,
  backIcon = 'back',
  headerAction,
  footer,
  children,
}: {
  title?: string;
  onBack: () => void;
  backIcon?: 'back' | 'close';
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backIcon === 'close' ? t('common.close') : t('common.back')}
          onPress={onBack}
          hitSlop={8}
          style={styles.iconButton}>
          <MaterialCommunityIcons
            name={backIcon === 'close' ? 'close' : 'arrow-left'}
            size={26}
            color={colors.text}
            // The back arrow points the way you came: right in Arabic.
            style={backIcon === 'back' && I18nManager.isRTL ? styles.flip : undefined}
          />
        </Pressable>
        {title ? (
          <AppText variant="screenTitle" accessibilityRole="header" numberOfLines={1} style={styles.title}>
            {title}
          </AppText>
        ) : (
          <View style={styles.title} />
        )}
        {headerAction}
      </View>
      <View style={styles.body}>{children}</View>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    minHeight: touch.main,
  },
  iconButton: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  flip: { transform: [{ scaleX: -1 }] },
  title: { flex: 1 },
  body: { flex: 1 },
  footer: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm },
});
