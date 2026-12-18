// Workout screen route: /workout/<id>. Design: features/workout-logging/02_design.md, "Workout screen".
import { useLocalSearchParams } from 'expo-router';

import { WorkoutSession } from '@/components/WorkoutSession';

export default function WorkoutRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WorkoutSession id={Number(id)} />;
}
