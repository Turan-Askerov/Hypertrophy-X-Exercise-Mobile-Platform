import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, { FadeInUp, FadeOutUp, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { safeEntering, safeExiting } from '@/lib/motion';
import { useAppTheme } from '@/providers/theme-provider';

export type TopNeonToastTone = 'success' | 'error' | 'warning' | 'info';

export interface TopNeonToastProps {
  visible: boolean;
  title?: string;
  message: string;
  tone?: TopNeonToastTone;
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

function ToastWarningIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#FBBF24">
      <Circle cx="12" cy="12" r="9.5" strokeWidth={2.1} stroke="#FBBF24" />
      <Line x1="12" y1="8" x2="12" y2="12.5" stroke="#FBBF24" strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx="12" cy="16" r="1.1" fill="#FBBF24" />
    </Svg>
  );
}

function ToastInfoIcon() {
  return (
    <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#C084FC">
      <Circle cx="12" cy="12" r="9.5" strokeWidth={2.1} stroke="#C084FC" />
      <Line x1="12" y1="11.2" x2="12" y2="16" stroke="#C084FC" strokeWidth={2.2} strokeLinecap="round" />
      <Circle cx="12" cy="8" r="1.1" fill="#C084FC" />
    </Svg>
  );
}

const TONE_CONFIG = {
  success: {
    banner: { backgroundColor: 'rgba(10, 22, 24, 0.96)', borderColor: '#10B981' },
    circle: { backgroundColor: 'rgba(16, 185, 129, 0.16)', borderColor: 'rgba(52, 211, 153, 0.45)' },
    titleColor: '#6EE7B7',
    textColor: '#D1FAE5',
  },
  error: {
    banner: { backgroundColor: 'rgba(30, 12, 18, 0.96)', borderColor: '#EF4444' },
    circle: { backgroundColor: 'rgba(239, 68, 68, 0.16)', borderColor: 'rgba(251, 113, 133, 0.45)' },
    titleColor: '#FDA4AF',
    textColor: '#FFE4E6',
  },
  warning: {
    banner: { backgroundColor: 'rgba(30, 22, 10, 0.96)', borderColor: '#F59E0B' },
    circle: { backgroundColor: 'rgba(245, 158, 11, 0.16)', borderColor: 'rgba(251, 191, 36, 0.45)' },
    titleColor: '#FCD34D',
    textColor: '#FEF3C7',
  },
  info: {
    banner: { backgroundColor: 'rgba(22, 14, 34, 0.96)', borderColor: '#A855F7' },
    circle: { backgroundColor: 'rgba(168, 85, 247, 0.16)', borderColor: 'rgba(192, 132, 252, 0.45)' },
    titleColor: '#D8B4FE',
    textColor: '#F3E8FF',
  },
} as const;

/** Ekranın üstünden kayarak beliren neon başarı/hata/uyarı/bilgi bildirimi. */
export function TopNeonToast({
  visible,
  title,
  message,
  tone = 'success',
  onDismiss,
}: TopNeonToastProps) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { isCyborg } = useAppTheme();

  if (!visible || !message) return null;

  const cfg = TONE_CONFIG[tone];

  return (
    <Reanimated.View
      entering={safeEntering(reducedMotion, FadeInUp.duration(220))}
      exiting={safeExiting(reducedMotion, FadeOutUp.duration(180))}
      style={[styles.wrap, { top: Math.max(12, insets.top + 8) }]}
      pointerEvents="box-none"
    >
      <Pressable
        style={[
          styles.banner,
          cfg.banner,
          !isCyborg && { backgroundColor: 'rgba(18, 19, 24, 0.97)' },
        ]}
        onPress={onDismiss}
      >
        <View style={[styles.iconCircle, cfg.circle]}>
          {tone === 'error' ? (
            <ToastErrorIcon />
          ) : tone === 'warning' ? (
            <ToastWarningIcon />
          ) : tone === 'info' ? (
            <ToastInfoIcon />
          ) : (
            <ToastCheckIcon />
          )}
        </View>
        <View style={styles.textCol}>
          {title ? (
            <Text style={[styles.title, { color: cfg.titleColor }]} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
          <Text style={[styles.text, { color: cfg.textColor }]} numberOfLines={3}>
            {message}
          </Text>
        </View>
      </Pressable>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 999,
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
    borderWidth: 1.5,
  },
  iconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  text: {
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 17,
  },
});
