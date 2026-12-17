// A bottom sheet that asks before something can't be undone: a title, a message, and two buttons.
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme/tokens';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';

export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <BottomSheet visible={visible} onClose={onCancel}>
      <AppText variant="sectionTitle">{title}</AppText>
      {message ? <AppText muted>{message}</AppText> : null}
      <View style={styles.buttons}>
        <Button kind="danger" label={confirmLabel} onPress={onConfirm} />
        <Button kind="secondary" label={cancelLabel} onPress={onCancel} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  buttons: { gap: spacing.sm, marginTop: spacing.sm },
});
