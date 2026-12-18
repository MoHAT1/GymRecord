// Workout detail on the Progress tab's stack, opened from a chart point or a record.
// Design: features/progress-charts/02_design.md, "Workout detail (changed)".
import { useLocalSearchParams } from 'expo-router';

import { WorkoutDetail } from '@/components/WorkoutDetail';

export default function ProgressWorkoutDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WorkoutDetail id={Number(id)} stack="progress" />;
}
