// A photo full screen on black: pinch to zoom, double-tap to reset, ✕ or Back to close.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Modal, Pressable, StyleSheet } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { touch } from '@/theme/tokens';

const MIN_SCALE = 1;
const MAX_SCALE = 4;

export function PhotoViewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);

  const pinch = Gesture.Pinch()
    .onStart(() => {
      startScale.value = scale.value;
    })
    .onUpdate((e) => {
      scale.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, startScale.value * e.scale));
    });
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      scale.value = withTiming(1);
    });

  const zoomStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const close = () => {
    scale.set(1);
    onClose();
  };

  return (
    <Modal
      visible={uri !== null}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}>
      <GestureHandlerRootView style={styles.root}>
        <GestureDetector gesture={Gesture.Simultaneous(pinch, doubleTap)}>
          <Animated.View style={[styles.root, zoomStyle]}>
            {uri ? <Image source={{ uri }} style={styles.root} contentFit="contain" /> : null}
          </Animated.View>
        </GestureDetector>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={close}
          hitSlop={8}
          style={[styles.close, { top: insets.top + 8 }]}>
          <MaterialCommunityIcons name="close" size={28} color="#FFFFFF" />
        </Pressable>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  close: {
    position: 'absolute',
    end: 12,
    width: touch.min,
    height: touch.min,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: touch.min / 2,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
});
