// Exercise picker on the Progress tab's stack (Edit workout opened from a chart).
// Design: features/progress-charts/02_design.md, "Notes for build".
import { useRouter } from 'expo-router';

import { ExercisePickerScreen } from '@/components/ExercisePickerScreen';

export default function ProgressExercisePickerRoute() {
  const router = useRouter();
  return (
    <ExercisePickerScreen
      onNewExercise={(name) =>
        router.push({ pathname: '/progress/new-exercise', params: name ? { name } : {} })
      }
    />
  );
}
