// New exercise. Opened from New exercise, or from Create "xyz" with the name filled in.
import { useLocalSearchParams } from 'expo-router';

import { ExerciseForm } from '@/components/ExerciseForm';

export default function NewExerciseScreen() {
  const { name } = useLocalSearchParams<{ name?: string }>();
  return <ExerciseForm initialName={typeof name === 'string' ? name : ''} />;
}
