import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { resolveStackAnimation } from '@/lib/motion';

export const unstable_settings = { anchor: 'login' };

export default function AuthLayout() {
  const reducedMotion = useReducedMotion();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#080B14' },
        animation: resolveStackAnimation(reducedMotion, 'fade_from_bottom'),
        animationDuration: reducedMotion ? undefined : 380,
      }}
    />
  );
}