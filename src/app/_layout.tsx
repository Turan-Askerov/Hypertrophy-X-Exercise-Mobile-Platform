import { useEffect, useMemo } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { DarkTheme, Stack, ThemeProvider, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/auth-provider';
import { AppProviders } from '@/providers/app-providers';
import { AppThemeProvider, useAppTheme } from '@/providers/theme-provider';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { LoadingScreen } from '@/components/session/loading-screen';
import { UnreachableScreen } from '@/components/session/unreachable-screen';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { needsAthleteOnboarding } from '@/lib/onboarding';

if (Platform.OS !== 'web') {
  SplashScreen.preventAutoHideAsync().catch(() => {});
}

function RootNavigator() {
  const { state, retry } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const needsOnboarding = state.status === 'signedIn' && needsAthleteOnboarding(state.user);

  useEffect(() => {
    // Yükleme veya hata durumlarında yönlendirme yapmadan bekle
    if (state.status === 'loading' || state.status === 'unreachable') return;

    // Kullanıcının şu an nerede olduğunu kontrol et
    const inAuthGroup = segments[0] === '(auth)';
    const inAppGroup = segments[0] === '(app)';
    const inOnboarding = inAppGroup && segments[1] === 'onboarding';

    if (state.status === 'signedIn') {
      if (needsOnboarding && !inOnboarding) {
        router.replace('/(app)/onboarding');
      } else if (!needsOnboarding && (!inAppGroup || inOnboarding)) {
        router.replace('/(app)/(tabs)');
      }
    } else if (state.status === 'signedOut' && !inAuthGroup) {
      // Çıkış yapılmış ama kullanıcı uygulamanın içindeyse login'e at
      router.replace('/(auth)/login');
    }
  }, [state.status, needsOnboarding, segments, router]);

  if (state.status === 'loading') {
    return <LoadingScreen />;
  }
  if (state.status === 'unreachable') {
    return <UnreachableScreen message={state.message} onRetry={retry} />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Protected sarmalları yerine doğrudan ekranları tanımlıyoruz */}
      <Stack.Screen name="(app)" />
      <Stack.Screen name="(auth)" />
    </Stack>
  );
}

function ThemedAppShell() {
  const { theme } = useAppTheme();

  const navigationTheme = useMemo(
    () => ({
      ...DarkTheme,
      colors: {
        ...DarkTheme.colors,
        background: theme.background,
        card: theme.surface,
        border: theme.border,
        primary: theme.primaryLight,
        text: theme.text,
      },
    }),
    [theme]
  );

  return (
    <ThemeProvider value={navigationTheme}>
      <ErrorBoundary>
        <AppProviders>
          <StatusBar style={theme.statusBarStyle} />
          <AnimatedSplashOverlay />
          <RootNavigator />
        </AppProviders>
      </ErrorBoundary>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppThemeProvider>
          <ThemedAppShell />
        </AppThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});