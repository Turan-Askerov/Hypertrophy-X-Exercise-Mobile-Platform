import { useMemo } from 'react';
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { nutritionApi } from '@/api/nutrition';
import type {
  NutritionHistoryItem,
  NutritionLog,
  NutritionLogPayload,
} from '@/types/nutrition';

export const NUTRITION_TODAY_KEY = ['nutrition', 'today'];
export const NUTRITION_HISTORY_KEY = ['nutrition', 'history'];
export const NUTRITION_PREFETCH_WEEKS = 4;
export const NUTRITION_STALE_TIME_MS = 1000 * 60 * 5;
export const NUTRITION_GC_TIME_MS = 1000 * 60 * 30;

export function prefetchNutritionRecentWeeks(queryClient: QueryClient): Promise<void> {
  return Promise.all([
    queryClient.prefetchQuery({
      queryKey: NUTRITION_TODAY_KEY,
      queryFn: () => nutritionApi.getTodayNutrition(),
      staleTime: NUTRITION_STALE_TIME_MS,
      gcTime: NUTRITION_GC_TIME_MS,
    }),
    queryClient.prefetchQuery({
      queryKey: NUTRITION_HISTORY_KEY,
      queryFn: () => nutritionApi.getNutritionHistory(),
      staleTime: NUTRITION_STALE_TIME_MS,
      gcTime: NUTRITION_GC_TIME_MS,
    }),
  ]).then(() => undefined);
}

function getTodayIsoString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function useNutrition() {
  const queryClient = useQueryClient();

  const todayQuery = useQuery<{ success: boolean; log: NutritionLog }>({
    queryKey: NUTRITION_TODAY_KEY,
    queryFn: () => nutritionApi.getTodayNutrition(),
    staleTime: NUTRITION_STALE_TIME_MS,
    gcTime: NUTRITION_GC_TIME_MS,
    refetchOnWindowFocus: false,
  });

  const historyQuery = useQuery<{ success: boolean; history: NutritionHistoryItem[] }>({
    queryKey: NUTRITION_HISTORY_KEY,
    queryFn: () => nutritionApi.getNutritionHistory(),
    staleTime: NUTRITION_STALE_TIME_MS,
    gcTime: NUTRITION_GC_TIME_MS,
    refetchOnWindowFocus: false,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: NutritionLogPayload) => nutritionApi.saveNutritionLog(payload),
    onSuccess: (_data, payload) => {
      const todayIso = getTodayIsoString();
      const notes = payload.notes ?? '';

      if (payload.log_date === todayIso) {
        queryClient.setQueryData<{ success: boolean; log: NutritionLog }>(
          NUTRITION_TODAY_KEY,
          (prev) => ({
            success: prev?.success ?? true,
            log: {
              calories: payload.calories,
              protein: payload.protein,
              carbs: payload.carbs,
              fat: payload.fat,
              notes,
            },
          })
        );
      }

      queryClient.setQueryData<{ success: boolean; history: NutritionHistoryItem[] }>(
        NUTRITION_HISTORY_KEY,
        (prev) => {
          const existing = prev?.history ?? [];
          const nextItem: NutritionHistoryItem = {
            date: payload.log_date,
            calories: payload.calories,
            protein: payload.protein,
            carbs: payload.carbs,
            fat: payload.fat,
            notes,
          };
          const foundIdx = existing.findIndex((item) => item.date === payload.log_date);
          const nextHistory =
            foundIdx >= 0
              ? existing.map((item, idx) => (idx === foundIdx ? { ...item, ...nextItem } : item))
              : [nextItem, ...existing].sort((a, b) => b.date.localeCompare(a.date));

          return {
            success: prev?.success ?? true,
            history: nextHistory,
          };
        }
      );

      queryClient.invalidateQueries({ queryKey: NUTRITION_TODAY_KEY });
      queryClient.invalidateQueries({ queryKey: NUTRITION_HISTORY_KEY });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (dateStr: string) => nutritionApi.deleteNutritionLog(dateStr),
    onSuccess: (_data, dateStr) => {
      const todayIso = getTodayIsoString();

      if (dateStr === todayIso) {
        queryClient.setQueryData<{ success: boolean; log: NutritionLog }>(
          NUTRITION_TODAY_KEY,
          (prev) => ({
            success: prev?.success ?? true,
            log: { calories: 0, protein: 0, carbs: 0, fat: 0, notes: '' },
          })
        );
      }

      queryClient.setQueryData<{ success: boolean; history: NutritionHistoryItem[] }>(
        NUTRITION_HISTORY_KEY,
        (prev) => ({
          success: prev?.success ?? true,
          history: (prev?.history ?? []).filter((item) => item.date !== dateStr),
        })
      );

      queryClient.invalidateQueries({ queryKey: NUTRITION_TODAY_KEY });
      queryClient.invalidateQueries({ queryKey: NUTRITION_HISTORY_KEY });
    },
  });

  const history = useMemo(
    () => historyQuery.data?.history ?? [],
    [historyQuery.data?.history]
  );

  const todayLog = useMemo(
    () => todayQuery.data?.log ?? { calories: 0, protein: 0, carbs: 0, fat: 0, notes: '' },
    [todayQuery.data?.log]
  );

  // Son 4 hafta ve tüm geçmiş kayıtları için bellekte (RAM) O(1) tarih indeksi
  const logsByDate = useMemo(() => {
    const map = new Map<string, NutritionLog>();
    for (const item of history) {
      if (!item?.date) continue;
      map.set(item.date, {
        calories: Number(item.calories || 0),
        protein: Number(item.protein || 0),
        carbs: Number(item.carbs || 0),
        fat: Number(item.fat || 0),
        notes: item.notes ?? '',
      });
    }

    const todayIso = getTodayIsoString();
    const hasTodayData =
      Number(todayLog.calories || 0) > 0 ||
      Number(todayLog.protein || 0) > 0 ||
      Number(todayLog.carbs || 0) > 0 ||
      Number(todayLog.fat || 0) > 0 ||
      Boolean(todayLog.notes && todayLog.notes.trim().length > 0);

    if (hasTodayData) {
      map.set(todayIso, {
        calories: Number(todayLog.calories || 0),
        protein: Number(todayLog.protein || 0),
        carbs: Number(todayLog.carbs || 0),
        fat: Number(todayLog.fat || 0),
        notes: todayLog.notes ?? '',
      });
    }

    return map;
  }, [history, todayLog]);

  return {
    todayLog,
    history,
    logsByDate,
    loading: todayQuery.isLoading || historyQuery.isLoading,
    isSaving: saveMutation.isPending,
    isDeleting: deleteMutation.isPending,
    saveLog: saveMutation.mutateAsync,
    deleteLog: deleteMutation.mutateAsync,
    refetch: () => {
      todayQuery.refetch();
      historyQuery.refetch();
    },
  };
}
