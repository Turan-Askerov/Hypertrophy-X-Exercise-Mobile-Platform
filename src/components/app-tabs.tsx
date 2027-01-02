import { useEffect, useRef, useState } from 'react';
import {
  Easing as RnEasing,
  Keyboard,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  type PressableProps,
  View,
} from 'react-native';
import { Tabs } from 'expo-router';
import Animated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DashboardIcon,
  ExpertSystemIcon,
  NutritionIcon,
  ProfileIcon,
  ProgressIcon,
  WorkoutIcon,
} from '@/components/tab-icons';
import { useAppTheme } from '@/providers/theme-provider';

const TAB_SHIFT_DURATION_MS = 450; // 0.40x yavaş çekim (180ms / 0.40)
const TAB_REDUCED_DURATION_MS = 220;
const TAB_SHIFT_DISTANCE_PX = 14;
const SHIFT_EASING_RN = RnEasing.bezier(0.23, 1, 0.32, 1);
const PRESS_EASING_REANIMATED = ReanimatedEasing.bezier(0.23, 1, 0.32, 1);

type TabBarButtonProps = Omit<PressableProps, 'ref'> & {
  href?: string;
  ref?: unknown;
};

function ScaleTabBarButton({ onPressIn, onPressOut, style, children, ref: _ref, ...rest }: TabBarButtonProps) {
  const reducedMotion = useReducedMotion();
  const pressScale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }));

  return (
    <Pressable
      {...rest}
      pressRetentionOffset={10}
      style={style}
      onPressIn={(e) => {
        if (!reducedMotion) {
          pressScale.set(withTiming(0.92, { duration: 100, easing: PRESS_EASING_REANIMATED }));
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressScale.set(withTiming(1, { duration: 140, easing: PRESS_EASING_REANIMATED }));
        onPressOut?.(e);
      }}
    >
      {(state) => (
        <Animated.View style={[{ alignItems: 'center', justifyContent: 'center', flex: 1 }, animatedStyle]}>
          {typeof children === 'function' ? children(state) : children}
        </Animated.View>
      )}
    </Pressable>
  );
}

export default function AppTabs() {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const bottomInset = insets.bottom;
  // Mobil tasarım kılavuzu: 56px sekme çubuğu içeriği + 34px alt safe area (home indicator) = 90px
  const tabHeight = 56 + (bottomInset > 0 ? bottomInset : 8);
  const paddingBottom = bottomInset > 0 ? bottomInset : 8;

  const [restSize, setRestSize] = useState<{ width: number; height: number } | null>(null);
  const [currentHeight, setCurrentHeight] = useState<number | null>(null);
  const latestLayoutRef = useRef<{ width: number; height: number } | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = Keyboard.addListener('keyboardDidHide', () => {
      const latest = latestLayoutRef.current;
      if (latest && latest.height > 200) {
        setRestSize({ width: latest.width, height: latest.height });
        setCurrentHeight(latest.height);
      }
    });
    return () => sub.remove();
  }, []);

  const handleContainerLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width <= 0 || height <= 0) return;
    latestLayoutRef.current = { width, height };
    setCurrentHeight(height);
    setRestSize((prev) => {
      if (!prev || Math.abs(prev.width - width) > 2 || height > prev.height) {
        return { width, height };
      }
      return prev;
    });
  };

  const shrinkDelta =
    Platform.OS === 'android' &&
    restSize !== null &&
    currentHeight !== null &&
    restSize.height > currentHeight
      ? restSize.height - currentHeight
      : 0;
  const isKeyboardViewportShrunk = shrinkDelta > 80;
  const isPinnedFromTop = Platform.OS === 'android' && restSize !== null;

  const baseTabBarStyle = {
    backgroundColor: theme.tabBarBg,
    borderTopColor: theme.border,
    borderTopWidth: 1,
    height: tabHeight,
    paddingBottom: paddingBottom,
    paddingTop: 6,
  };

  return (
    <View
      style={{ flex: 1, backgroundColor: theme.background, overflow: 'hidden' }}
      onLayout={handleContainerLayout}
    >
      <Tabs
        screenOptions={{
          headerShown: false,
          animation: reducedMotion ? 'fade' : 'shift',
          ...(reducedMotion
            ? {
                transitionSpec: {
                  animation: 'timing' as const,
                  config: {
                    duration: TAB_REDUCED_DURATION_MS,
                    easing: SHIFT_EASING_RN,
                  },
                },
              }
            : {
                sceneStyleInterpolator: ({ current }) => ({
                  sceneStyle: {
                    opacity: current.progress.interpolate({
                      inputRange: [-1, -0.5, 0, 0.5, 1],
                      outputRange: [0, 0, 1, 0, 0],
                      extrapolate: 'clamp',
                    }),
                    transform: [
                      {
                        translateX: current.progress.interpolate({
                          inputRange: [-1, -0.5, 0, 0.5, 1],
                          outputRange: [
                            -TAB_SHIFT_DISTANCE_PX,
                            -TAB_SHIFT_DISTANCE_PX,
                            0,
                            TAB_SHIFT_DISTANCE_PX,
                            TAB_SHIFT_DISTANCE_PX,
                          ],
                          extrapolate: 'clamp',
                        }),
                      },
                    ],
                  },
                }),
                transitionSpec: {
                  animation: 'timing' as const,
                  config: {
                    duration: TAB_SHIFT_DURATION_MS,
                    easing: SHIFT_EASING_RN,
                  },
                },
              }),
          tabBarButton: (props) => <ScaleTabBarButton {...props} />,
          sceneStyle: {
            backgroundColor: theme.background,
            ...(isPinnedFromTop
              ? { paddingBottom: isKeyboardViewportShrunk ? 0 : tabHeight }
              : {}),
          },
          tabBarActiveTintColor: theme.tabActive,
          tabBarInactiveTintColor: theme.tabInactive,
          tabBarStyle: isPinnedFromTop
            ? {
                ...baseTabBarStyle,
                position: 'absolute',
                left: 0,
                right: 0,
                top: restSize.height - tabHeight,
                bottom: 'auto',
                ...(isKeyboardViewportShrunk ? { pointerEvents: 'none' as const } : {}),
              }
            : baseTabBarStyle,
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '600',
          },
        }}
      >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Genel Bakış',
          tabBarIcon: ({ color }) => <DashboardIcon color={color} size={20} />,
        }}
      />

      <Tabs.Screen
        name="workout"
        options={{
          title: 'Antrenman',
          tabBarIcon: ({ color }) => <WorkoutIcon color={color} size={20} />,
        }}
      />

      <Tabs.Screen
        name="expert"
        options={{
          title: 'Uzman Sistem',
          tabBarIcon: ({ color }) => <ExpertSystemIcon color={color} size={20} />,
        }}
      />

      <Tabs.Screen
        name="progress"
        options={{
          title: 'İlerleme',
          tabBarIcon: ({ color }) => <ProgressIcon color={color} size={20} />,
        }}
      />

      <Tabs.Screen
        name="nutrition"
        options={{
          title: 'Beslenme',
          tabBarIcon: ({ color }) => <NutritionIcon color={color} size={20} />,
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color }) => <ProfileIcon color={color} size={20} />,
        }}
      />
      </Tabs>
    </View>
  );
}
