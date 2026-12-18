// Exercise picker on the History tab's stack (Edit workout), so adding an exercise to a past
// workout doesn't switch tabs. Design: features/workout-history/02_design.md, "Notes for build".
import { useRouter } from 'expo-router';

import { ExercisePickerScreen } from '@/components/ExercisePickerScreen';

export default function HistoryExercisePickerRoute() {
  const router = useRouter();
  return (
    <ExercisePickerScreen
      onNewExercise={(name) =>
        router.push({ pathname: '/history/new-exercise', params: name ? { name } : {} })
      }
    />
  );
}
