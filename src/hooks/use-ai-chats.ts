import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { expertApi } from '@/api/expert';
import type {
  AIChatAppendMessagesRequest,
  AIChatDetailResponse,
  AIChatListResponse,
  AIChatSessionDetail,
  AIChatSessionSummary,
  AIChatUpdateSessionRequest,
} from '@/types/expert';

export const AI_CHAT_SESSIONS_QUERY_KEY = ['expert', 'ai-chats'] as const;

export function aiChatDetailQueryKey(sessionId: string) {
  return ['expert', 'ai-chats', 'detail', sessionId] as const;
}

function sortSessions(items: AIChatSessionSummary[]): AIChatSessionSummary[] {
  return [...items].sort((a, b) => {
    const pinDiff = Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned));
    if (pinDiff !== 0) return pinDiff;
    return (b.updated_at || '').localeCompare(a.updated_at || '');
  });
}

export function useAIChatSessions() {
  const queryClient = useQueryClient();

  const listQuery = useQuery<AIChatListResponse>({
    queryKey: AI_CHAT_SESSIONS_QUERY_KEY,
    queryFn: () => expertApi.listAIChatSessions(),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });

  const appendMessagesMutation = useMutation({
    mutationFn: ({
      sessionId,
      data,
    }: {
      sessionId: string;
      data: AIChatAppendMessagesRequest;
    }) => expertApi.appendAIChatMessages(sessionId, data),
    onSuccess: (res) => {
      const updatedSummary: AIChatSessionSummary = res.session;

      queryClient.setQueryData<AIChatListResponse>(AI_CHAT_SESSIONS_QUERY_KEY, (prev) => {
        const current = prev?.sessions ?? [];
        const without = current.filter((item) => item.id !== updatedSummary.id);
        return {
          success: true,
          sessions: sortSessions([updatedSummary, ...without]),
        };
      });

      queryClient.setQueryData<AIChatDetailResponse>(
        aiChatDetailQueryKey(updatedSummary.id),
        (prev) => {
          const prevMessages = prev?.session?.messages ?? [];
          const existingIds = new Set(prevMessages.map((m) => m.id));
          const mergedMessages = [
            ...prevMessages,
            ...res.inserted_messages.filter((m) => !existingIds.has(m.id)),
          ];
          const nextSession: AIChatSessionDetail = {
            ...updatedSummary,
            messages: mergedMessages,
          };
          return {
            success: true,
            session: nextSession,
          };
        }
      );
    },
  });

  const deleteSessionMutation = useMutation({
    mutationFn: (sessionId: string) => expertApi.deleteAIChatSession(sessionId),
    onMutate: async (sessionId) => {
      await queryClient.cancelQueries({ queryKey: AI_CHAT_SESSIONS_QUERY_KEY });
      const previous = queryClient.getQueryData<AIChatListResponse>(AI_CHAT_SESSIONS_QUERY_KEY);
      queryClient.setQueryData<AIChatListResponse>(AI_CHAT_SESSIONS_QUERY_KEY, (prev) => ({
        success: true,
        sessions: (prev?.sessions ?? []).filter((item) => item.id !== sessionId),
      }));
      return { previous };
    },
    onError: (_err, _sessionId, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(AI_CHAT_SESSIONS_QUERY_KEY, ctx.previous);
      }
    },
    onSuccess: (_res, sessionId) => {
      queryClient.removeQueries({ queryKey: aiChatDetailQueryKey(sessionId) });
    },
  });

  const updateSessionMutation = useMutation({
    mutationFn: ({
      sessionId,
      data,
    }: {
      sessionId: string;
      data: AIChatUpdateSessionRequest;
    }) => expertApi.updateAIChatSession(sessionId, data),
    onMutate: async ({ sessionId, data }) => {
      await queryClient.cancelQueries({ queryKey: AI_CHAT_SESSIONS_QUERY_KEY });
      const previous = queryClient.getQueryData<AIChatListResponse>(AI_CHAT_SESSIONS_QUERY_KEY);
      queryClient.setQueryData<AIChatListResponse>(AI_CHAT_SESSIONS_QUERY_KEY, (prev) => {
        const current = prev?.sessions ?? [];
        const nextList = current.map((item) => {
          if (item.id !== sessionId) return item;
          return {
            ...item,
            title: data.title !== undefined && data.title.trim() ? data.title.trim() : item.title,
            is_pinned: data.is_pinned !== undefined ? data.is_pinned : item.is_pinned,
          };
        });
        return {
          success: true,
          sessions: sortSessions(nextList),
        };
      });
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(AI_CHAT_SESSIONS_QUERY_KEY, ctx.previous);
      }
    },
    onSuccess: (res) => {
      const updated = res.session;
      queryClient.setQueryData<AIChatListResponse>(AI_CHAT_SESSIONS_QUERY_KEY, (prev) => {
        const current = prev?.sessions ?? [];
        return {
          success: true,
          sessions: sortSessions(current.map((item) => (item.id === updated.id ? updated : item))),
        };
      });
      queryClient.setQueryData<AIChatDetailResponse>(aiChatDetailQueryKey(updated.id), (prev) => {
        if (!prev?.session) return prev;
        return {
          success: true,
          session: {
            ...prev.session,
            title: updated.title,
            is_pinned: updated.is_pinned,
          },
        };
      });
    },
  });

  return {
    sessions: listQuery.data?.sessions ?? [],
    isLoadingSessions: listQuery.isLoading,
    refetchSessions: listQuery.refetch,
    appendMessagesMutation,
    deleteSessionMutation,
    updateSessionMutation,
  };
}

export function useAIChatSessionDetail(sessionId: string | null, enabled: boolean) {
  return useQuery<AIChatDetailResponse>({
    queryKey: aiChatDetailQueryKey(sessionId ?? ''),
    queryFn: () => expertApi.getAIChatSession(sessionId!),
    enabled: Boolean(sessionId) && enabled,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });
}
