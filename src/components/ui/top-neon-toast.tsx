import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

interface TopNeonToastProps {
  visible: boolean;
  message: string;
  tone?: 'success' | 'error';
  onDismiss?: () => void;
}

function ToastCheckIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#34D399">
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M20 6L9 17l-5-5" />
    </Svg>
  );
}

function ToastErrorIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#FB7185">
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.2}
        d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"
      />
    </Svg>
  );
}

/** Ekranın üstünden kayarak beliren neon başarı/hata bildirimi. */
export function TopNeonToast({
  visible,
  message,
  tone = 'success',
  onDismiss,
}: TopNeonToastProps) {
  const insets = useSafeAreaInsets();

  if (!visible || !message) return null;

  const isError = tone === 'error';

  return (
    <Reanimated.View
      entering={FadeInUp.duration(220)}
      exiting={FadeOutUp.duration(180)}
      style={[styles.wrap, { top: Math.max(12, insets.top + 8) }]}
      pointerEvents="box-none"
    >
      <Pressable
        style={[styles.banner, isError && styles.bannerError]}
        onPress={onDismiss}
      >
        <View style={[styles.iconCircle, isError && styles.iconCircleError]}>
          {isError ? <ToastErrorIcon /> : <ToastCheckIcon />}
        </View>
        <Text style={[styles.text, isError && styles.textError]} numberOfLines={2}>
          {message}
        </Text>
      </Pressable>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 60,
    alignItems: 'center',
  },
  banner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(10, 22, 24, 0.96)',
    borderWidth: 1.5,
    borderColor: '#10B981',
  },
  bannerError: {
    backgroundColor: 'rgba(30, 12, 18, 0.96)',
    borderColor: '#EF4444',
  },
  iconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconCircleError: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderColor: 'rgba(251, 113, 133, 0.45)',
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#D1FAE5',
    lineHeight: 18,
  },
  textError: {
    color: '#FFE4E6',
  },
});
