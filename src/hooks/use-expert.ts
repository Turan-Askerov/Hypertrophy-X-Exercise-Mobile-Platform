import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { expertApi } from '@/api/expert';
import { USER_QUERY_KEY } from '@/hooks/use-user';
import type {
  ExpertDataState,
  GenerateRecommendationRequest,
  ImportRecommendationRequest,
  ReorderRecommendationRequest,
  ReplaceRecommendationExerciseRequest,
  SaveDomsRequest,
  SaveEquipmentPreferencesRequest,
  SaveGoalsRequest,
  SaveGymRequest,
  SaveInjuryRequest,
  SaveMovementPreferencesRequest,
  TargetMuscles,
  UpdateDomsEntryRequest,
} from '@/types/expert';
import type { User } from '@/types/user';

export const EXPERT_DATA_QUERY_KEY = ['expert', 'data'];

export function useExpertData() {
  const queryClient = useQueryClient();

  const query = useQuery<ExpertDataState>({
    queryKey: EXPERT_DATA_QUERY_KEY,
    queryFn: () => expertApi.getExpertData(),
    staleTime: 1000 * 60 * 5, // 5 dk
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });

  const createGymMutation = useMutation({
    mutationFn: (data: SaveGymRequest) => expertApi.createGym(data),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const updateGymMutation = useMutation({
    mutationFn: ({ gymId, data }: { gymId: string; data: SaveGymRequest }) =>
      expertApi.updateGym(gymId, data),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const deleteGymMutation = useMutation({
    mutationFn: (gymId: string) => expertApi.deleteGym(gymId),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const saveEquipmentMutation = useMutation({
    mutationFn: (data: SaveEquipmentPreferencesRequest) =>
      expertApi.saveEquipmentPreferences(data),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const saveMovementMutation = useMutation({
    mutationFn: (data: SaveMovementPreferencesRequest) =>
      expertApi.saveMovementPreferences(data),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const saveGoalsMutation = useMutation({
    mutationFn: (data: SaveGoalsRequest) => expertApi.saveGoals(data),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const upsertDomsMutation = useMutation({
    mutationFn: (data: SaveDomsRequest) => expertApi.upsertDoms(data),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const saveDomsBatchMutation = useMutation({
    mutationFn: async (items: SaveDomsRequest[]) => {
      if (!items || items.length === 0) {
        return expertApi.getExpertData();
      }
      return expertApi.upsertDomsBatch(items);
    },
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: EXPERT_DATA_QUERY_KEY });
    },
  });

  const updateDomsEntryMutation = useMutation({
    mutationFn: ({
      reportDate,
      muscleGroup,
      data,
    }: {
      reportDate: string;
      muscleGroup: string;
      data: UpdateDomsEntryRequest;
    }) => expertApi.updateDomsEntry(reportDate, muscleGroup, data),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const deleteDomsEntryMutation = useMutation({
    mutationFn: ({
      reportDate,
      muscleGroup,
    }: {
      reportDate: string;
      muscleGroup: string;
    }) => expertApi.deleteDomsEntry(reportDate, muscleGroup),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const createInjuryMutation = useMutation({
    mutationFn: (data: SaveInjuryRequest) => expertApi.createInjury(data),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const updateInjuryMutation = useMutation({
    mutationFn: ({
      injuryId,
      data,
    }: {
      injuryId: string;
      data: SaveInjuryRequest;
    }) => expertApi.updateInjury(injuryId, data),
    onMutate: async ({ injuryId, data }) => {
      await queryClient.cancelQueries({ queryKey: EXPERT_DATA_QUERY_KEY });
      const previousState = queryClient.getQueryData<ExpertDataState>(EXPERT_DATA_QUERY_KEY);
      if (previousState && Array.isArray(previousState.injuries)) {
        queryClient.setQueryData<ExpertDataState>(EXPERT_DATA_QUERY_KEY, {
          ...previousState,
          injuries: previousState.injuries.map((inj) =>
            inj.id === injuryId ? { ...inj, ...data } : inj
          ),
        });
      }
      return { previousState };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousState) {
        queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, context.previousState);
      }
    },
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const deleteInjuryMutation = useMutation({
    mutationFn: (injuryId: string) => expertApi.deleteInjury(injuryId),
    onSuccess: (updatedState) => {
      queryClient.setQueryData(EXPERT_DATA_QUERY_KEY, updatedState);
    },
  });

  const generateRecommendationMutation = useMutation({
    mutationFn: (data: GenerateRecommendationRequest = {}) =>
      expertApi.generateRecommendation(data),
    onSuccess: (response) => {
      queryClient.setQueryData<ExpertDataState | undefined>(EXPERT_DATA_QUERY_KEY, (prev) =>
        prev ? { ...prev, recommendation: response.recommendation } : prev
      );
    },
  });

  const importRecommendationMutation = useMutation({
    mutationFn: (data: ImportRecommendationRequest) => expertApi.importRecommendation(data),
    onSuccess: (response) => {
      queryClient.setQueryData<ExpertDataState | undefined>(EXPERT_DATA_QUERY_KEY, (prev) => {
        if (!prev) return prev;
        const prefsTargetMuscles =
          response.dashboard_preferences &&
          typeof response.dashboard_preferences.target_muscles === 'object' &&
          response.dashboard_preferences.target_muscles !== null
            ? (response.dashboard_preferences.target_muscles as TargetMuscles)
            : undefined;
        return {
          ...prev,
          recommendation: response.recommendation,
          ...(prefsTargetMuscles ? { target_muscles: prefsTargetMuscles } : {}),
        };
      });
      if (response.dashboard_preferences) {
        queryClient.setQueryData<User | undefined>(USER_QUERY_KEY, (prev) =>
          prev
            ? {
                ...prev,
                dashboard_preferences: JSON.stringify(response.dashboard_preferences),
              }
            : prev
        );
      }
    },
  });

  const reorderRecommendationMutation = useMutation({
    mutationFn: (data: ReorderRecommendationRequest) => expertApi.reorderRecommendation(data),
    onSuccess: (response) => {
      queryClient.setQueryData<ExpertDataState | undefined>(EXPERT_DATA_QUERY_KEY, (prev) =>
        prev ? { ...prev, recommendation: response.recommendation } : prev
      );
    },
  });

  const replaceRecommendationExerciseMutation = useMutation({
    mutationFn: (data: ReplaceRecommendationExerciseRequest) =>
      expertApi.replaceRecommendationExercise(data),
    onSuccess: (response) => {
      queryClient.setQueryData<ExpertDataState | undefined>(EXPERT_DATA_QUERY_KEY, (prev) =>
        prev ? { ...prev, recommendation: response.recommendation } : prev
      );
    },
  });

  return {
    ...query,
    expertData: query.data,
    createGymMutation,
    updateGymMutation,
    deleteGymMutation,
    saveEquipmentMutation,
    saveMovementMutation,
    saveGoalsMutation,
    upsertDomsMutation,
    saveDomsBatchMutation,
    updateDomsEntryMutation,
    deleteDomsEntryMutation,
    createInjuryMutation,
    updateInjuryMutation,
    deleteInjuryMutation,
    generateRecommendationMutation,
    importRecommendationMutation,
    reorderRecommendationMutation,
    replaceRecommendationExerciseMutation,
  };
}
