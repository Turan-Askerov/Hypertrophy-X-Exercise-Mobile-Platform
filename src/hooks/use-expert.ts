import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { expertApi } from '@/api/expert';
import type {
  ExpertDataState,
  GenerateRecommendationRequest,
  ReorderRecommendationRequest,
  ReplaceRecommendationExerciseRequest,
  SaveDomsRequest,
  SaveEquipmentPreferencesRequest,
  SaveGoalsRequest,
  SaveGymRequest,
  SaveInjuryRequest,
  SaveMovementPreferencesRequest,
  UpdateDomsEntryRequest,
} from '@/types/expert';

export const EXPERT_DATA_QUERY_KEY = ['expert', 'data'];

export function useExpertData() {
  const queryClient = useQueryClient();

  const query = useQuery<ExpertDataState>({
    queryKey: EXPERT_DATA_QUERY_KEY,
    queryFn: () => expertApi.getExpertData(),
    staleTime: 1000 * 60 * 2, // 2 dk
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
      let latestState: ExpertDataState | null = null;
      for (const item of items) {
        latestState = await expertApi.upsertDoms(item);
      }
      return latestState ?? (await expertApi.getExpertData());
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
    reorderRecommendationMutation,
    replaceRecommendationExerciseMutation,
  };
}
