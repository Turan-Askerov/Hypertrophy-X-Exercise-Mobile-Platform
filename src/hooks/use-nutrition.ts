import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { nutritionApi } from '@/api/nutrition';
import type {
  NutritionHistoryItem,
  NutritionLog,
  NutritionLogPayload,
} from '@/types/nutrition';

export const NUTRITION_TODAY_KEY = ['nutrition', 'today'];
export const NUTRITION_HISTORY_KEY = ['nutrition', 'history'];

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
  });

  const historyQuery = useQuery<{ success: boolean; history: NutritionHistoryItem[] }>({
    queryKey: NUTRITION_HISTORY_KEY,
    queryFn: () => nutritionApi.getNutritionHistory(),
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

  return {
    todayLog: todayQuery.data?.log ?? { calories: 0, protein: 0, carbs: 0, fat: 0 },
    history: historyQuery.data?.history ?? [],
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
