import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { exercisesApi } from '@/api/exercises';
import { expertApi } from '@/api/expert';
import { workoutsApi } from '@/api/workouts';
import { ExerciseDemoProvider } from '@/components/workout/exercise-demo-context';
import { AI_CHAT_SESSIONS_QUERY_KEY } from '@/hooks/use-ai-chats';
import { prefetchAIMemory } from '@/hooks/use-ai-memory';
import { EXERCISES_QUERY_KEY } from '@/hooks/use-exercises';
import { EXPERT_DATA_QUERY_KEY } from '@/hooks/use-expert';
import { prefetchNutritionRecentWeeks } from '@/hooks/use-nutrition';
import { prefetchProgress } from '@/hooks/use-progress';
import { WORKOUTS_QUERY_KEY } from '@/hooks/use-workouts';

export default function AppLayout() {
  const queryClient = useQueryClient();

  // İki kademeli ön-yükleme: önce ana sayfa/profil antrenman verisi, ardından arka plan katalogları
  useEffect(() => {
    void queryClient.prefetchQuery({
      queryKey: WORKOUTS_QUERY_KEY,
      queryFn: () => workoutsApi.listWorkouts(),
      staleTime: 1000 * 60 * 5,
    });

    const timer = setTimeout(() => {
      void queryClient.prefetchQuery({
        queryKey: EXERCISES_QUERY_KEY,
        queryFn: () => exercisesApi.listExercises(),
        staleTime: 1000 * 60 * 60,
      });
      void queryClient.prefetchQuery({
        queryKey: EXPERT_DATA_QUERY_KEY,
        queryFn: () => expertApi.getExpertData(),
        staleTime: 1000 * 60 * 5,
      });
      void queryClient.prefetchQuery({
        queryKey: AI_CHAT_SESSIONS_QUERY_KEY,
        queryFn: () => expertApi.listAIChatSessions(),
        staleTime: 1000 * 60 * 5,
      });
      void prefetchAIMemory(queryClient);
      void prefetchNutritionRecentWeeks(queryClient);
      void prefetchProgress(queryClient);
    }, 250);

    return () => clearTimeout(timer);
  }, [queryClient]);

  return (
    <ExerciseDemoProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="workout/add-exercise"
          options={{
            animation: 'slide_from_right',
            animationDuration: 260,
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="onboarding"
          options={{ gestureEnabled: false, animation: 'fade' }}
        />
      </Stack>
    </ExerciseDemoProvider>
  );
}
