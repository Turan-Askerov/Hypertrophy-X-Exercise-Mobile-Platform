import type {
  ExpertDataState,
  SaveDomsRequest,
  SaveEquipmentPreferencesRequest,
  SaveGoalsRequest,
  SaveGymRequest,
  SaveInjuryRequest,
  SaveMovementPreferencesRequest,
  UpdateDomsEntryRequest,
} from '../types/expert';
import type { ApiCaller } from './create-auth-api';

export function createExpertApi(client: ApiCaller) {
  function getExpertData(): Promise<ExpertDataState> {
    return client.call<ExpertDataState>('/api/expert-data', {
      method: 'GET',
      auth: true,
    });
  }

  function createGym(data: SaveGymRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>('/api/expert-data/gyms', {
      method: 'POST',
      body: data,
      auth: true,
    });
  }

  function updateGym(gymId: string, data: SaveGymRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/gyms/${gymId}`, {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function deleteGym(gymId: string): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/gyms/${gymId}`, {
      method: 'DELETE',
      auth: true,
    });
  }

  function saveEquipmentPreferences(
    data: SaveEquipmentPreferencesRequest
  ): Promise<ExpertDataState> {
    return client.call<ExpertDataState>('/api/expert-data/equipment-preferences', {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function saveMovementPreferences(
    data: SaveMovementPreferencesRequest
  ): Promise<ExpertDataState> {
    return client.call<ExpertDataState>('/api/expert-data/movement-preferences', {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function saveGoals(data: SaveGoalsRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>('/api/expert-data/goals', {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function upsertDoms(data: SaveDomsRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>('/api/expert-data/doms', {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function updateDomsEntry(
    reportDate: string,
    muscleGroup: string,
    data: UpdateDomsEntryRequest
  ): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(
      `/api/expert-data/doms/${encodeURIComponent(reportDate)}/${encodeURIComponent(muscleGroup)}`,
      {
        method: 'PUT',
        body: data,
        auth: true,
      }
    );
  }

  function deleteDomsEntry(reportDate: string, muscleGroup: string): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(
      `/api/expert-data/doms/${encodeURIComponent(reportDate)}/${encodeURIComponent(muscleGroup)}`,
      {
        method: 'DELETE',
        auth: true,
      }
    );
  }

  function createInjury(data: SaveInjuryRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>('/api/expert-data/injuries', {
      method: 'POST',
      body: data,
      auth: true,
    });
  }

  function updateInjury(injuryId: string, data: SaveInjuryRequest): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/injuries/${encodeURIComponent(injuryId)}`, {
      method: 'PUT',
      body: data,
      auth: true,
    });
  }

  function deleteInjury(injuryId: string): Promise<ExpertDataState> {
    return client.call<ExpertDataState>(`/api/expert-data/injuries/${encodeURIComponent(injuryId)}`, {
      method: 'DELETE',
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
    updateDomsEntry,
    deleteDomsEntry,
    createInjury,
    updateInjury,
    deleteInjury,
  };
}

