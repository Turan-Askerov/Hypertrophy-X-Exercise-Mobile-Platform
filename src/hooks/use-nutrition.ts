import { useMemo } from 'react';
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { nutritionApi } from '@/api/nutrition';
import { USER_QUERY_KEY } from '@/hooks/use-user';
import {
  EMPTY_NUTRITION_LOG,
  buildLogsByDateMap,
  getTodayIsoString,
  parseDailyNutritionToHistory,
} from '@/lib/nutrition';
import type {
  NutritionHistoryItem,
  NutritionLogPayload,
} from '@/types/nutrition';
import type { User } from '@/types/user';

export const NUTRITION_HISTORY_KEY = ['nutrition', 'history'];
export const NUTRITION_STALE_TIME_MS = 1000 * 60 * 5;
export const NUTRITION_GC_TIME_MS = 1000 * 60 * 30;

type NutritionHistoryCache = {
  success: boolean;
  history: NutritionHistoryItem[];
};

export function prefetchNutritionRecentWeeks(queryClient: QueryClient): Promise<void> {
  const userState = queryClient.getQueryState<User>(USER_QUERY_KEY);
  const existingNutrition = queryClient.getQueryState<NutritionHistoryCache>(
    NUTRITION_HISTORY_KEY
  );

  // /api/user zaten daily_nutrition içeriyor; önbellek tazeyse ek HTTP isteği atma
  if (
    !existingNutrition?.data &&
    userState?.data?.daily_nutrition !== undefined &&
    userState.dataUpdatedAt > 0 &&
    Date.now() - userState.dataUpdatedAt < NUTRITION_STALE_TIME_MS
  ) {
    queryClient.setQueryData<NutritionHistoryCache>(
      NUTRITION_HISTORY_KEY,
      {
        success: true,
        history: parseDailyNutritionToHistory(userState.data.daily_nutrition),
      },
      { updatedAt: userState.dataUpdatedAt }
    );
    return Promise.resolve();
  }

  return queryClient.prefetchQuery({
    queryKey: NUTRITION_HISTORY_KEY,
    queryFn: () => nutritionApi.getNutritionHistory(),
    staleTime: NUTRITION_STALE_TIME_MS,
    gcTime: NUTRITION_GC_TIME_MS,
  });
}

export function useNutrition() {
  const queryClient = useQueryClient();

  const historyQuery = useQuery<NutritionHistoryCache>({
    queryKey: NUTRITION_HISTORY_KEY,
    queryFn: () => nutritionApi.getNutritionHistory(),
    staleTime: NUTRITION_STALE_TIME_MS,
    gcTime: NUTRITION_GC_TIME_MS,
    refetchOnWindowFocus: false,
    initialData: () => {
      const userData = queryClient.getQueryData<User>(USER_QUERY_KEY);
      if (userData?.daily_nutrition === undefined) return undefined;
      return {
        success: true,
        history: parseDailyNutritionToHistory(userData.daily_nutrition),
      };
    },
    initialDataUpdatedAt: () => queryClient.getQueryState(USER_QUERY_KEY)?.dataUpdatedAt,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: NutritionLogPayload) => nutritionApi.saveNutritionLog(payload),
    onSuccess: (res, payload) => {
      const targetDate = res.date ?? payload.log_date;
      const saved = res.log;
      const computedCalories =
        saved?.calories ??
        (payload.calories > 0
          ? payload.calories
          : payload.protein * 4 + payload.carbs * 4 + payload.fat * 9);

      const nextItem: NutritionHistoryItem = {
        date: targetDate,
        calories: Number(computedCalories || 0),
        protein: Number(saved?.protein ?? payload.protein ?? 0),
        carbs: Number(saved?.carbs ?? payload.carbs ?? 0),
        fat: Number(saved?.fat ?? payload.fat ?? 0),
        notes: saved?.notes ?? payload.notes ?? '',
        updated_at: saved?.updated_at,
      };

      queryClient.setQueryData<NutritionHistoryCache>(NUTRITION_HISTORY_KEY, (prev) => {
        const existing = prev?.history ?? [];
        const foundIdx = existing.findIndex((item) => item.date === targetDate);
        const nextHistory =
          foundIdx >= 0
            ? existing.map((item, idx) => (idx === foundIdx ? { ...item, ...nextItem } : item))
            : [nextItem, ...existing].sort((a, b) => b.date.localeCompare(a.date));

        return {
          success: prev?.success ?? true,
          history: nextHistory,
        };
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (dateStr: string) => nutritionApi.deleteNutritionLog(dateStr),
    onSuccess: (res, dateStr) => {
      if (res?.success === false) return;
      queryClient.setQueryData<NutritionHistoryCache>(NUTRITION_HISTORY_KEY, (prev) => ({
        success: prev?.success ?? true,
        history: (prev?.history ?? []).filter((item) => item.date !== dateStr),
      }));
    },
  });

  const history = useMemo(
    () => historyQuery.data?.history ?? [],
    [historyQuery.data?.history]
  );

  // Tüm geçmiş ve bugün kayıtları için bellekte O(1) tarih indeksi
  const logsByDate = useMemo(() => buildLogsByDateMap(history), [history]);

  const todayIso = getTodayIsoString();
  const todayLog = useMemo(
    () => logsByDate.get(todayIso) ?? EMPTY_NUTRITION_LOG,
    [logsByDate, todayIso]
  );

  return {
    todayLog,
    history,
    logsByDate,
    loading: historyQuery.isLoading,
    isSaving: saveMutation.isPending,
    isDeleting: deleteMutation.isPending,
    saveLog: saveMutation.mutateAsync,
    deleteLog: deleteMutation.mutateAsync,
    refetch: () => historyQuery.refetch(),
  };
}
