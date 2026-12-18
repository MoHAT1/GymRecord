// An exercise's picture: its own photo if it has one, otherwise its GymRecord figure.
// A photo file that has gone missing falls back to the figure.
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { figureMuscles, type Exercise } from '@/lib/exercises';
import { photoUri } from '@/lib/photos';
import { useSettings } from '@/settings/SettingsProvider';

import { ExerciseFigure } from './figures/BodyFigure';

export function ExerciseImage({
  exercise,
  size,
  thumbnail = false,
}: {
  exercise: Pick<Exercise, 'builtinKey' | 'muscleGroup' | 'photoPath'>;
  size: number;
  thumbnail?: boolean;
}) {
  const { colors } = useSettings();
  const [failedPath, setFailedPath] = useState<string | null>(null);
  const photo = exercise.photoPath && exercise.photoPath !== failedPath ? exercise.photoPath : null;
  const { main, secondary } = figureMuscles(exercise);
  const corner = thumbnail ? 10 : 16;
  return (
    <View
      style={[
        styles.frame,
        { width: size, height: size, borderRadius: corner, backgroundColor: colors.surface },
      ]}>
      {photo ? (
        <Image
          source={{ uri: photoUri(photo) }}
          style={{ width: size, height: size }}
          contentFit="cover"
          accessible={false}
          onError={() => setFailedPath(photo)}
        />
      ) : (
        <ExerciseFigure main={main} secondary={secondary} size={thumbnail ? size - 6 : size * 0.92} thumbnail={thumbnail} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
