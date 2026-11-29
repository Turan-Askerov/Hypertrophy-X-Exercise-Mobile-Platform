import { useMutation, useQueryClient } from '@tanstack/react-query';

import { programApi } from '@/api/program';
import { USER_QUERY_KEY } from '@/hooks/use-user';
import type { CustomProgramRequest, CustomProgramResponse } from '@/types/program';
import type { User } from '@/types/user';

export function useProgram() {
  const queryClient = useQueryClient();

  const saveProgramMutation = useMutation<
    CustomProgramResponse,
    Error,
    CustomProgramRequest
  >({
    mutationFn: (data: CustomProgramRequest) =>
      programApi.saveCustomProgram(data),
    onSuccess: (response) => {
      if (Array.isArray(response.program)) {
        queryClient.setQueryData<User | undefined>(USER_QUERY_KEY, (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            custom_split: JSON.stringify(response.program),
            ...(response.dashboard_preferences
              ? { dashboard_preferences: JSON.stringify(response.dashboard_preferences) }
              : {}),
          };
        });
      }
      queryClient.invalidateQueries({ queryKey: USER_QUERY_KEY });
    },
  });

  return {
    saveCustomProgram: saveProgramMutation.mutateAsync,
    isSaving: saveProgramMutation.isPending,
  };
}
