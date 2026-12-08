import { type QueryClient, useQuery } from '@tanstack/react-query';

import { progressApi } from '@/api/progress';
import type {
  PersonalRecordItem,
  ProgressChartResponse,
  ProgressResponse,
} from '@/types/progress';
import type { Workout } from '@/types/workout';

export const PROGRESS_KEY = ['progress'];
export const PROGRESS_CHART_KEY = (exercise: string, exerciseId?: string) => [
  'progress',
  'chart',
  exerciseId || exercise,
];

export const PROGRESS_STALE_TIME_MS = 1000 * 60 * 5;
export const PROGRESS_GC_TIME_MS = 1000 * 60 * 30;

export function prefetchProgress(queryClient: QueryClient): Promise<void> {
  return queryClient.prefetchQuery({
    queryKey: PROGRESS_KEY,
    queryFn: () => progressApi.getProgress(),
    staleTime: PROGRESS_STALE_TIME_MS,
    gcTime: PROGRESS_GC_TIME_MS,
  });
}

export type LatestExerciseResult = {
  id: string;
  name: string;
};

const MODIFIER_SUFFIX_RE =
  /\s*\((?:vücut ağırlığı|vucut agirligi|ağırlıklı|agirlikli|bodyweight|weighted)\)/gi;

/**
 * Kullanıcının girmiş olduğu son antrenmanın ilk hareketini O(N) taramayla belirler.
 */
export function getLatestWorkoutFirstExercise(
  workouts?: Workout[],
  personalRecords?: PersonalRecordItem[],
  selectableExercises?: { id: string; name: string }[]
): LatestExerciseResult | null {
  if (workouts && workouts.length > 0) {
    let latestWorkout: Workout | null = null;
    let latestTime = -Infinity;

    for (const w of workouts) {
      if (!w.exercises || w.exercises.length === 0) continue;
      const t = new Date(w.date).getTime() || 0;
      if (t > latestTime) {
        latestTime = t;
        latestWorkout = w;
      }
    }

    if (latestWorkout?.exercises) {
      for (const ex of latestWorkout.exercises) {
        const rawName = (
          ex.exercise_name ||
          ex.canonical_exercise_id ||
          ex.exercise_id ||
          ''
        ).trim();
        if (!rawName) continue;
        const cleanName = rawName.replace(MODIFIER_SUFFIX_RE, '').trim();
        const rawId =
          ex.canonical_exercise_id ||
          ex.exercise_id ||
          cleanName.toLowerCase().replace(/\s+/g, '-');

        const rawIdLower = rawId.toLowerCase();
        const cleanNameLower = cleanName.toLowerCase();
        const matched = selectableExercises?.find(
          (item) =>
            item.id.toLowerCase() === rawIdLower ||
            item.name.toLowerCase() === cleanNameLower
        );

        return {
          id: matched?.id || rawId,
          name: matched?.name || cleanName,
        };
      }
    }
  }

  if (personalRecords && personalRecords.length > 0) {
    const firstPr = personalRecords[0];
    const rawName = (firstPr.exercise || '').trim();
    if (rawName) {
      const cleanName = rawName.replace(MODIFIER_SUFFIX_RE, '').trim();
      const rawId =
        firstPr.exercise_id || cleanName.toLowerCase().replace(/\s+/g, '-');
      const rawIdLower = rawId.toLowerCase();
      const cleanNameLower = cleanName.toLowerCase();
      const matched = selectableExercises?.find(
        (item) =>
          item.id.toLowerCase() === rawIdLower ||
          item.name.toLowerCase() === cleanNameLower
      );
      return {
        id: matched?.id || rawId,
        name: matched?.name || cleanName,
      };
    }
  }

  if (selectableExercises && selectableExercises.length > 0) {
    return {
      id: selectableExercises[0].id,
      name: selectableExercises[0].name,
    };
  }

  return {
    id: 'bench-press',
    name: 'Bench Press',
  };
}

export function useProgress(selectedExercise?: string, exerciseId?: string) {
  const progressQuery = useQuery<ProgressResponse>({
    queryKey: PROGRESS_KEY,
    queryFn: () => progressApi.getProgress(),
    staleTime: PROGRESS_STALE_TIME_MS,
    gcTime: PROGRESS_GC_TIME_MS,
    refetchOnWindowFocus: false,
  });

  const chartQuery = useQuery<ProgressChartResponse>({
    queryKey: PROGRESS_CHART_KEY(selectedExercise || '', exerciseId),
    queryFn: () =>
      progressApi.getExerciseChart({
        exercise_id: exerciseId || undefined,
        exercise: selectedExercise || '',
      }),
    enabled: Boolean(selectedExercise || exerciseId),
    staleTime: PROGRESS_STALE_TIME_MS,
    gcTime: PROGRESS_GC_TIME_MS,
    refetchOnWindowFocus: false,
  });

  return {
    progress: progressQuery.data,
    topProgress: progressQuery.data?.top_progress ?? [],
    personalRecords: progressQuery.data?.personal_records ?? [],
    chartData: chartQuery.data,
    isLoading: progressQuery.isLoading,
    isFetching: progressQuery.isFetching,
    isChartLoading: chartQuery.isLoading,
    isChartFetching: chartQuery.isFetching,
    isError: progressQuery.isError || chartQuery.isError,
    isProgressError: progressQuery.isError,
    isChartError: chartQuery.isError,
    progressError: progressQuery.error,
    chartError: chartQuery.error,
    refetch: () => {
      progressQuery.refetch();
      chartQuery.refetch();
    },
  };
}
