// Edit workout on the Progress tab's stack, so fixing a workout from a chart doesn't switch tabs.
// Design: features/progress-charts/02_design.md, "Workout detail (changed)".
import { useLocalSearchParams } from 'expo-router';

import { WorkoutEditor } from '@/components/WorkoutEditor';

export default function ProgressEditWorkoutRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WorkoutEditor id={Number(id)} stack="progress" />;
}
