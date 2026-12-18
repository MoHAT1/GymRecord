// New exercise, opened from the Exercise picker on the Progress tab's stack: the new exercise
// goes back to the picker, selected.
import { useLocalSearchParams } from 'expo-router';

import { ExerciseForm } from '@/components/ExerciseForm';
import { pickSession } from '@/lib/pickSession';

export default function ProgressNewExerciseScreen() {
  const { name } = useLocalSearchParams<{ name?: string }>();
  return <ExerciseForm initialName={typeof name === 'string' ? name : ''} onCreated={pickSession.setCreated} />;
}
