import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { exercisesApi } from '@/api/exercises';
import { expertApi } from '@/api/expert';
import { AI_CHAT_SESSIONS_QUERY_KEY } from '@/hooks/use-ai-chats';
import { EXERCISES_QUERY_KEY } from '@/hooks/use-exercises';
import { EXPERT_DATA_QUERY_KEY } from '@/hooks/use-expert';
import { prefetchNutritionRecentWeeks } from '@/hooks/use-nutrition';

export default function AppLayout() {
  const queryClient = useQueryClient();

  // Uygulamaya girilince özet verileri (sohbet başlıkları + uzman verisi + egzersiz kataloğu) arka planda RAM'e çek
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
    void queryClient.prefetchQuery({
      queryKey: EXERCISES_QUERY_KEY,
      queryFn: () => exercisesApi.listExercises(),
      staleTime: 1000 * 60 * 60,
    });
    void prefetchNutritionRecentWeeks(queryClient);
  }, [queryClient]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="onboarding"
        options={{ gestureEnabled: false, animation: 'fade' }}
      />
    </Stack>
  );
}
