// "Add a photo": Take photo or Choose from gallery, then the phone's square crop screen.
// If the camera permission is refused, a second sheet explains it and offers the phone's settings.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { pickPhoto, type PhotoSource } from '@/lib/photos';
import { useSettings } from '@/settings/SettingsProvider';
import { spacing, touch } from '@/theme/tokens';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';

export function PhotoSourceSheet({
  visible,
  onClose,
  onPicked,
  onError,
}: {
  visible: boolean;
  onClose: () => void;
  /** A square, shrunk JPEG in temporary storage. */
  onPicked: (uri: string) => void;
  onError: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const [denied, setDenied] = useState(false);

  const choose = async (source: PhotoSource) => {
    onClose(); // the sheet goes away before the camera or gallery opens
    try {
      const result = await pickPhoto(source);
      if (result.status === 'picked') onPicked(result.uri);
      else if (result.status === 'denied') setDenied(true);
    } catch {
      onError();
    }
  };

  const option = (source: PhotoSource, icon: 'camera-outline' | 'image-outline', label: string) => (
    <Pressable
      accessibilityRole="button"
      onPress={() => choose(source)}
      style={({ pressed }) => [styles.option, pressed && { backgroundColor: colors.surfaceRaised }]}>
      <MaterialCommunityIcons name={icon} size={24} color={colors.text} />
      <AppText>{label}</AppText>
    </Pressable>
  );

  return (
    <>
      <BottomSheet visible={visible} onClose={onClose}>
        <AppText variant="sectionTitle">{t('photos.addTitle')}</AppText>
        <View>
          {option('camera', 'camera-outline', t('photos.takePhoto'))}
          {option('library', 'image-outline', t('photos.chooseFromGallery'))}
        </View>
        <Button kind="secondary" label={t('common.cancel')} onPress={onClose} />
      </BottomSheet>

      <BottomSheet visible={denied} onClose={() => setDenied(false)}>
        <AppText variant="sectionTitle">{t('photos.cameraDeniedTitle')}</AppText>
        <AppText muted>{t('photos.cameraDenied')}</AppText>
        <View style={styles.buttons}>
          <Button
            label={t('photos.openSettings')}
            onPress={() => {
              setDenied(false);
              Linking.openSettings().catch(() => {});
            }}
          />
          <Button kind="secondary" label={t('common.cancel')} onPress={() => setDenied(false)} />
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.main,
    paddingHorizontal: spacing.sm,
    borderRadius: 12,
  },
  buttons: { gap: spacing.sm, marginTop: spacing.sm },
});
