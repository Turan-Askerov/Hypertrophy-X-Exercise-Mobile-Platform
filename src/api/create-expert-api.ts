import type {
  AIChatAppendMessagesRequest,
  AIChatAppendMessagesResponse,
  AIChatDeleteResponse,
  AIChatDetailResponse,
  AIChatListResponse,
  AIChatUpdateSessionRequest,
  AIChatUpdateSessionResponse,
  AIMemoryClearResponse,
  AIMemoryDeleteResponse,
  AIMemoryItemCreateRequest,
  AIMemoryItemResponse,
  AIMemoryItemUpdateRequest,
  AIMemorySettingsResponse,
  AIMemorySettingsUpdateRequest,
  AIMemoryStateResponse,
  AIMemorySyncRequest,
  AIMemorySyncResponse,
  ExerciseAlternativesResponse,
  ExpertDataState,
  GenerateRecommendationRequest,
  ImportRecommendationRequest,
  RecommendationMutationResponse,
  ReorderRecommendationRequest,
  ReplaceRecommendationExerciseRequest,
  SaveDomsRequest,
  SaveEquipmentPreferencesRequest,
  SaveGoalsRequest,
  SaveGymRequest,
  SaveInjuryRequest,
  SaveMovementPreferencesRequest,
  UpdateDomsEntryRequest,
} from '../types/expert';
import type { ApiCaller } from './create-auth-api';

const NO_SESSIONS_QUERY = '?include_sessions=false';

export function createExpertApi(client: ApiCaller) {
  function getExpertData(): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data${NO_SESSIONS_QUERY}`, {
      method: 'GET',
      auth: true,
    });
  }

  function createGym(data: SaveGymRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/gyms${NO_SESSIONS_QUERY}`, {
      method: 'POST',
      body: data,
      auth: true,
    });
  }

  function updateGym(gymId: string, data: SaveGymRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/gyms/${gymId}${NO_SESSIONS_QUERY}`, {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function deleteGym(gymId: string): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/gyms/${gymId}${NO_SESSIONS_QUERY}`, {
      method: 'DELETE',
      auth: true,
    });
  }

  function saveEquipmentPreferences(
    data: SaveEquipmentPreferencesRequest
  ): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(
      `/api/expert-data/equipment-preferences${NO_SESSIONS_QUERY}`,
      {
        method: 'PUT',
        body: data,
        auth: true,
      }
    );
  }

  function saveMovementPreferences(
    data: SaveMovementPreferencesRequest
  ): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(
      `/api/expert-data/movement-preferences${NO_SESSIONS_QUERY}`,
      {
        method: 'PUT',
        body: data,
        auth: true,
      }
    );
  }

  function saveGoals(data: SaveGoalsRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/goals${NO_SESSIONS_QUERY}`, {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function upsertDoms(data: SaveDomsRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/doms${NO_SESSIONS_QUERY}`, {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function upsertDomsBatch(items: SaveDomsRequest[]): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/doms/batch${NO_SESSIONS_QUERY}`, {
      method: 'PUT',
      body: { items },
      auth: true,
    });
  }

  function updateDomsEntry(
    reportDate: string,
    muscleGroup: string,
    data: UpdateDomsEntryRequest
  ): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(
      `/api/expert-data/doms/${encodeURIComponent(reportDate)}/${encodeURIComponent(muscleGroup)}${NO_SESSIONS_QUERY}`,
      {
        method: 'PUT',
        body: data,
        auth: true,
      }
    );
  }

  function deleteDomsEntry(reportDate: string, muscleGroup: string): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(
      `/api/expert-data/doms/${encodeURIComponent(reportDate)}/${encodeURIComponent(muscleGroup)}${NO_SESSIONS_QUERY}`,
      {
        method: 'DELETE',
        auth: true,
      }
    );
  }

  function createInjury(data: SaveInjuryRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/injuries${NO_SESSIONS_QUERY}`, {
      method: 'POST',
      body: data,
      auth: true,
    });
  }

  function updateInjury(injuryId: string, data: SaveInjuryRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(
      `/api/expert-data/injuries/${encodeURIComponent(injuryId)}${NO_SESSIONS_QUERY}`,
      {
        method: 'PUT',
        body: data,
        auth: true,
      }
    );
  }

  function deleteInjury(injuryId: string): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(
      `/api/expert-data/injuries/${encodeURIComponent(injuryId)}${NO_SESSIONS_QUERY}`,
      {
        method: 'DELETE',
        auth: true,
      }
    );
  }

  function generateRecommendation(
    data: GenerateRecommendationRequest = {}
  ): Promise<RecommendationMutationResponse> {
    return client.call<RecommendationMutationResponse>('/api/expert-data/recommendation/generate', {
      method: 'POST',
      body: data,
      auth: true,
    });
  }

  function importRecommendation(
    data: ImportRecommendationRequest
  ): Promise<RecommendationMutationResponse> {
    return client.call<RecommendationMutationResponse>(
      `/api/expert-data/recommendation/import${NO_SESSIONS_QUERY}`,
      {
        method: 'POST',
        body: data,
        auth: true,
      }
    );
  }

  function reorderRecommendation(
    data: ReorderRecommendationRequest
  ): Promise<RecommendationMutationResponse> {
    return client.call<RecommendationMutationResponse>('/api/expert-data/recommendation/reorder', {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function getExerciseAlternatives(
    exerciseId: string,
    excludeIds: string[] = []
  ): Promise<ExerciseAlternativesResponse> {
    const excludeQuery =
      excludeIds.length > 0 ? `?exclude=${encodeURIComponent(excludeIds.join(','))}` : '';
    return client.call<ExerciseAlternativesResponse>(
      `/api/expert-data/exercise-alternatives/${encodeURIComponent(exerciseId)}${excludeQuery}`,
      {
        method: 'GET',
        auth: true,
      }
    );
  }

  function replaceRecommendationExercise(
    data: ReplaceRecommendationExerciseRequest
  ): Promise<RecommendationMutationResponse> {
    return client.call<RecommendationMutationResponse>(
      '/api/expert-data/recommendation/exercise-replace',
      {
        method: 'PUT',
        body: data,
        auth: true,
      }
    );
  }

  function listAIChatSessions(): Promise<AIChatListResponse> {
    return client.call<AIChatListResponse>('/api/expert-data/ai-chats', {
      method: 'GET',
      auth: true,
    });
  }

  function getAIChatSession(sessionId: string): Promise<AIChatDetailResponse> {
    return client.call<AIChatDetailResponse>(
      `/api/expert-data/ai-chats/${encodeURIComponent(sessionId)}`,
      {
        method: 'GET',
        auth: true,
      }
    );
  }

  function appendAIChatMessages(
    sessionId: string,
    data: AIChatAppendMessagesRequest
  ): Promise<AIChatAppendMessagesResponse> {
    return client.call<AIChatAppendMessagesResponse>(
      `/api/expert-data/ai-chats/${encodeURIComponent(sessionId)}/messages`,
      {
        method: 'POST',
        body: data,
        auth: true,
      }
    );
  }

  function deleteAIChatSession(sessionId: string): Promise<AIChatDeleteResponse> {
    return client.call<AIChatDeleteResponse>(
      `/api/expert-data/ai-chats/${encodeURIComponent(sessionId)}`,
      {
        method: 'DELETE',
        auth: true,
      }
    );
  }

  function updateAIChatSession(
    sessionId: string,
    data: AIChatUpdateSessionRequest
  ): Promise<AIChatUpdateSessionResponse> {
    return client.call<AIChatUpdateSessionResponse>(
      `/api/expert-data/ai-chats/${encodeURIComponent(sessionId)}`,
      {
        method: 'PATCH',
        body: data,
        auth: true,
      }
    );
  }

  function getAIMemory(): Promise<AIMemoryStateResponse> {
    return client.call<AIMemoryStateResponse>('/api/expert-data/ai-memory', {
      method: 'GET',
      auth: true,
    });
  }

  function updateAIMemorySettings(
    data: AIMemorySettingsUpdateRequest
  ): Promise<AIMemorySettingsResponse> {
    return client.call<AIMemorySettingsResponse>('/api/expert-data/ai-memory/settings', {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function createAIMemoryItem(
    data: AIMemoryItemCreateRequest
  ): Promise<AIMemoryItemResponse> {
    return client.call<AIMemoryItemResponse>('/api/expert-data/ai-memory/items', {
      method: 'POST',
      body: data,
      auth: true,
    });
  }

  function updateAIMemoryItem(
    memoryId: string,
    data: AIMemoryItemUpdateRequest
  ): Promise<AIMemoryItemResponse> {
    return client.call<AIMemoryItemResponse>(
      `/api/expert-data/ai-memory/items/${encodeURIComponent(memoryId)}`,
      {
        method: 'PATCH',
        body: data,
        auth: true,
      }
    );
  }

  function deleteAIMemoryItem(memoryId: string): Promise<AIMemoryDeleteResponse> {
    return client.call<AIMemoryDeleteResponse>(
      `/api/expert-data/ai-memory/items/${encodeURIComponent(memoryId)}`,
      {
        method: 'DELETE',
        auth: true,
      }
    );
  }

  function clearAIMemoryItems(): Promise<AIMemoryClearResponse> {
    return client.call<AIMemoryClearResponse>('/api/expert-data/ai-memory/items', {
      method: 'DELETE',
      auth: true,
    });
  }

  function syncAIMemory(data: AIMemorySyncRequest): Promise<AIMemorySyncResponse> {
    return client.call<AIMemorySyncResponse>('/api/expert-data/ai-memory/sync', {
      method: 'POST',
      body: data,
      auth: true,
    });
  }

  return {
    getExpertData,
    createGym,
    updateGym,
    deleteGym,
    saveEquipmentPreferences,
    saveMovementPreferences,
    saveGoals,
    upsertDoms,
    upsertDomsBatch,
    updateDomsEntry,
    deleteDomsEntry,
    createInjury,
    updateInjury,
    deleteInjury,
    generateRecommendation,
    importRecommendation,
    reorderRecommendation,
    getExerciseAlternatives,
    replaceRecommendationExercise,
    listAIChatSessions,
    getAIChatSession,
    appendAIChatMessages,
    deleteAIChatSession,
    updateAIChatSession,
    getAIMemory,
    updateAIMemorySettings,
    createAIMemoryItem,
    updateAIMemoryItem,
    deleteAIMemoryItem,
    clearAIMemoryItems,
    syncAIMemory,
  };
}

