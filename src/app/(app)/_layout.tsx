import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { expertApi } from '@/api/expert';
import { AI_CHAT_SESSIONS_QUERY_KEY } from '@/hooks/use-ai-chats';
import { EXPERT_DATA_QUERY_KEY } from '@/hooks/use-expert';

export default function AppLayout() {
  const queryClient = useQueryClient();

  // Uygulamaya girilince hafif özet verileri (sohbet başlıkları + uzman verisi) arka planda RAM'e çek
  useEffect(() => {
    void queryClient.prefetchQuery({
      queryKey: AI_CHAT_SESSIONS_QUERY_KEY,
      queryFn: () => expertApi.listAIChatSessions(),
      staleTime: 1000 * 60 * 5,
    });
    void queryClient.prefetchQuery({
      queryKey: EXPERT_DATA_QUERY_KEY,
      queryFn: () => expertApi.getExpertData(),
      staleTime: 1000 * 60 * 2,
    });
  }, [queryClient]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
