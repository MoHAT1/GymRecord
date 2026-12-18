// Workout detail on the History tab's stack. Design: features/workout-history/02_design.md.
import { useLocalSearchParams } from 'expo-router';

import { WorkoutDetail } from '@/components/WorkoutDetail';

export default function HistoryWorkoutDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WorkoutDetail id={Number(id)} stack="history" />;
}
