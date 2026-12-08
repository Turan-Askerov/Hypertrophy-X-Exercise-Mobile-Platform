import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { expertApi } from '@/api/expert';
import type {
  AIMemoryItem,
  AIMemoryItemCreateRequest,
  AIMemoryItemUpdateRequest,
  AIMemorySettings,
  AIMemorySettingsUpdateRequest,
  AIMemoryStateResponse,
  AIMemorySyncRequest,
} from '@/types/expert';

export const AI_MEMORY_QUERY_KEY = ['expert', 'ai-memory'] as const;

export function prefetchAIMemory(queryClient: QueryClient): Promise<void> {
  return queryClient.prefetchQuery({
    queryKey: AI_MEMORY_QUERY_KEY,
    queryFn: () => expertApi.getAIMemory(),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
  });
}

export const DEFAULT_AI_MEMORY_SETTINGS: AIMemorySettings = {
  memory_enabled: true,
  personal_profile_notes: '',
  coach_instructions: '',
  explanation_level: 'simple',
  coach_tone: 'supportive',
  athlete_profile: {
    training_time: '',
    session_duration: '',
    sleep_tempo: '',
    training_styles: [],
  },
  analysis_range: '3months',
  include_health: true,
  include_nutrition: true,
};

export function useAIMemory() {
  const queryClient = useQueryClient();

  const memoryQuery = useQuery<AIMemoryStateResponse>({
    queryKey: AI_MEMORY_QUERY_KEY,
    queryFn: () => expertApi.getAIMemory(),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (data: AIMemorySettingsUpdateRequest) => expertApi.updateAIMemorySettings(data),
    onSuccess: (res) => {
      queryClient.setQueryData<AIMemoryStateResponse>(AI_MEMORY_QUERY_KEY, (prev) => ({
        success: true,
        settings: res.settings,
        memories: prev?.memories ?? [],
      }));
    },
  });

  const createMemoryMutation = useMutation({
    mutationFn: (data: AIMemoryItemCreateRequest) => expertApi.createAIMemoryItem(data),
    onSuccess: (res) => {
      queryClient.setQueryData<AIMemoryStateResponse>(AI_MEMORY_QUERY_KEY, (prev) => {
        const current = prev?.memories ?? [];
        const without = current.filter((m) => m.id !== res.memory.id);
        return {
          success: true,
          settings: prev?.settings ?? DEFAULT_AI_MEMORY_SETTINGS,
          memories: [res.memory, ...without],
        };
      });
    },
  });

  const updateMemoryMutation = useMutation({
    mutationFn: ({
      memoryId,
      data,
    }: {
      memoryId: string;
      data: AIMemoryItemUpdateRequest;
    }) => expertApi.updateAIMemoryItem(memoryId, data),
    onSuccess: (res) => {
      queryClient.setQueryData<AIMemoryStateResponse>(AI_MEMORY_QUERY_KEY, (prev) => {
        const current = prev?.memories ?? [];
        const updated =
          res.memory.status === 'archived'
            ? current.filter((m) => m.id !== res.memory.id)
            : [res.memory, ...current.filter((m) => m.id !== res.memory.id)];
        return {
          success: true,
          settings: prev?.settings ?? DEFAULT_AI_MEMORY_SETTINGS,
          memories: updated,
        };
      });
    },
  });

  const deleteMemoryMutation = useMutation({
    mutationFn: (memoryId: string) => expertApi.deleteAIMemoryItem(memoryId),
    onMutate: async (memoryId) => {
      await queryClient.cancelQueries({ queryKey: AI_MEMORY_QUERY_KEY });
      const previous = queryClient.getQueryData<AIMemoryStateResponse>(AI_MEMORY_QUERY_KEY);
      queryClient.setQueryData<AIMemoryStateResponse>(AI_MEMORY_QUERY_KEY, (prev) => ({
        success: true,
        settings: prev?.settings ?? DEFAULT_AI_MEMORY_SETTINGS,
        memories: (prev?.memories ?? []).filter((m) => m.id !== memoryId),
      }));
      return { previous };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(AI_MEMORY_QUERY_KEY, ctx.previous);
      }
    },
  });

  const clearMemoriesMutation = useMutation({
    mutationFn: () => expertApi.clearAIMemoryItems(),
    onSuccess: () => {
      queryClient.setQueryData<AIMemoryStateResponse>(AI_MEMORY_QUERY_KEY, (prev) => ({
        success: true,
        settings: prev?.settings ?? DEFAULT_AI_MEMORY_SETTINGS,
        memories: [],
      }));
    },
  });

  const syncMemoryMutation = useMutation({
    mutationFn: (data: AIMemorySyncRequest) => expertApi.syncAIMemory(data),
    onSuccess: (res) => {
      queryClient.setQueryData<AIMemoryStateResponse>(AI_MEMORY_QUERY_KEY, (prev) => ({
        success: true,
        settings: prev?.settings ?? DEFAULT_AI_MEMORY_SETTINGS,
        memories: res.memories,
      }));
    },
  });

  const settings: AIMemorySettings = memoryQuery.data?.settings ?? DEFAULT_AI_MEMORY_SETTINGS;
  const memories: AIMemoryItem[] = memoryQuery.data?.memories ?? [];

  return {
    settings,
    memories,
    isLoadingMemory: memoryQuery.isLoading,
    refetchMemory: memoryQuery.refetch,
    updateSettingsMutation,
    createMemoryMutation,
    updateMemoryMutation,
    deleteMemoryMutation,
    clearMemoriesMutation,
    syncMemoryMutation,
  };
}
