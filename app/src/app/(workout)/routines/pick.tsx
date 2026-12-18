// Exercise picker on the Workout tab's stack (routine editor, workout in progress).
// Design: features/routines/02_design.md, "Exercise picker".
import { useRouter } from 'expo-router';

import { ExercisePickerScreen } from '@/components/ExercisePickerScreen';

export default function ExercisePickerRoute() {
  const router = useRouter();
  return (
    <ExercisePickerScreen
      onNewExercise={(name) =>
        router.push({ pathname: '/exercises/new', params: name ? { name, pick: '1' } : { pick: '1' } })
      }
    />
  );
}
