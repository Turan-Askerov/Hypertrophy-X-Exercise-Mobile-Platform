import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { workoutsApi } from '@/api/workouts';
import { PROGRESS_KEY } from '@/hooks/use-progress';
import type { Workout, WorkoutCreate, WorkoutUpdate } from '@/types/workout';

export const WORKOUTS_QUERY_KEY = ['workouts', 'list'];

function sortWorkoutsDesc(list: Workout[]): Workout[] {
  return [...list].sort((a, b) => {
    const da = a.date || '';
    const db = b.date || '';
    if (db < da) return -1;
    if (db > da) return 1;
    return (b.id ?? 0) - (a.id ?? 0);
  });
}

export function useWorkouts() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, error, refetch } = useQuery<Workout[]>({
    queryKey: WORKOUTS_QUERY_KEY,
    queryFn: () => workoutsApi.listWorkouts(),
    staleTime: 1000 * 60 * 5, // 5 dakika boyunca taze kabul et (anında bellekten 0ms yüklenir)
    gcTime: 1000 * 60 * 30, // 30 dakika önbellekte tut
    refetchOnWindowFocus: false, // Odaklanmalarda gereksiz ağ isteklerini engelle
  });

  const saveMutation = useMutation({
    mutationFn: (newWorkout: WorkoutCreate) => workoutsApi.saveWorkout(newWorkout),
    onSuccess: (res) => {
      if (res?.workout) {
        const saved = res.workout;
        queryClient.setQueryData<Workout[]>(WORKOUTS_QUERY_KEY, (prev) => {
          const base = prev ? prev.filter((w) => w.id !== saved.id) : [];
          return sortWorkoutsDesc([saved, ...base]);
        });
      } else {
        queryClient.invalidateQueries({ queryKey: WORKOUTS_QUERY_KEY });
      }
      queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: WorkoutUpdate }) =>
      workoutsApi.updateWorkout(id, data),
    onSuccess: (res) => {
      if (res?.workout) {
        const updated = res.workout;
        queryClient.setQueryData<Workout[]>(WORKOUTS_QUERY_KEY, (prev) => {
          if (!prev) return [updated];
          const found = prev.some((w) => w.id === updated.id);
          const next = found
            ? prev.map((w) => (w.id === updated.id ? updated : w))
            : [updated, ...prev];
          return sortWorkoutsDesc(next);
        });
      } else {
        queryClient.invalidateQueries({ queryKey: WORKOUTS_QUERY_KEY });
      }
      queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => workoutsApi.deleteWorkout(id),
    onSuccess: (_res, deletedId) => {
      queryClient.setQueryData<Workout[]>(WORKOUTS_QUERY_KEY, (prev) =>
        prev ? prev.filter((w) => w.id !== deletedId) : prev
      );
      queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
    },
  });

  return {
    workouts: data ?? [],
    loading: isLoading,
    error: isError ? (error as Error) : null,
    refetch,
    saveWorkout: saveMutation.mutateAsync,
    isSaving: saveMutation.isPending,
    updateWorkout: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteWorkout: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}
