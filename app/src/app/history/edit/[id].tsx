// Edit workout. Design: features/workout-history/02_design.md, "Edit workout".
import { useLocalSearchParams } from 'expo-router';

import { WorkoutEditor } from '@/components/WorkoutEditor';

export default function EditWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WorkoutEditor id={Number(id)} stack="history" />;
}
