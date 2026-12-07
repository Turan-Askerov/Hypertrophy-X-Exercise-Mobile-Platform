import { useLocalSearchParams } from 'expo-router';

import { WorkoutEditorScreen } from '@/components/workout/workout-editor-screen';

export default function EditWorkoutScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = Array.isArray(id) ? id[0] : id;
  const parsed = rawId ? Number.parseInt(rawId, 10) : NaN;
  const numericId = Number.isInteger(parsed) && parsed > 0 ? parsed : null;

  return <WorkoutEditorScreen mode="edit" initialEditWorkoutId={numericId} />;
}
