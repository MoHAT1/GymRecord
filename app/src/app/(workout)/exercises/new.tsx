// New exercise. Opened from New exercise, or from Create "xyz" with the name filled in.
// With `pick=1` it was opened from the Exercise picker: the new exercise goes back to it, selected.
import { useLocalSearchParams } from 'expo-router';

import { ExerciseForm } from '@/components/ExerciseForm';
import { pickSession } from '@/lib/pickSession';

export default function NewExerciseScreen() {
  const { name, pick } = useLocalSearchParams<{ name?: string; pick?: string }>();
  return (
    <ExerciseForm
      initialName={typeof name === 'string' ? name : ''}
      onCreated={pick === '1' ? pickSession.setCreated : undefined}
    />
  );
}
