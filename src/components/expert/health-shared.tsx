import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Reanimated, {
  Easing as ReanimatedEasing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Path, Polygon, Polyline, Rect } from 'react-native-svg';

import {
  BOARD_SEVERITY_LEVELS,
  INPUT_SEVERITY_COLORS,
  clampSeverity,
  formatHealthDate,
  getBoardSeverityMeta,
  getInjuryTypeMeta,
} from '@/lib/expert-health';
import type { DomsHistoryEntry, InjuryRecord } from '@/types/expert';

export {
  BOARD_SEVERITY_LEVELS,
  INPUT_SEVERITY_COLORS,
  INJURY_TYPE_META,
  buildChangedDomsBatch,
  clampSeverity,
  computeHealthCounts,
  flattenDomsHistory,
  formatHealthDate,
  getBoardSeverityMeta,
  getInjuryTypeMeta,
  getLocalTodayIso,
} from '@/lib/expert-health';
export type { InjuryTypeVisualMeta, SeverityLevelMeta } from '@/lib/expert-health';

// ─── Cyber Dark Sağlık Modülü Renk Paleti (Web ile birebir uyumlu) ───
export const HEALTH_C = {
  bg: '#080B14',
  cardBg: '#101524',
  cardInner: '#0C101C',
  cardRow: '#0F1526',
  cardBorder: 'rgba(108, 99, 255, 0.20)',
  subtleBorder: 'rgba(255, 255, 255, 0.08)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textSecondary: '#CBD5E1',
  textDim: '#64748B',

  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(167, 139, 250, 0.38)',

  cyan: '#38BDF8',
  cyanBg: 'rgba(56, 189, 248, 0.09)',
  cyanBorder: 'rgba(56, 189, 248, 0.30)',

  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.12)',
  emeraldBorder: 'rgba(16, 185, 129, 0.35)',

  amber: '#F59E0B',
  amberLight: '#FBBF24',

  rose: '#F43F5E',
  roseLight: '#FB7185',
  roseBg: 'rgba(244, 63, 94, 0.12)',
  roseBorder: 'rgba(244, 63, 94, 0.36)',

  danger: '#EF4444',
  dangerLight: '#FCA5A5',
  dangerBg: 'rgba(239, 68, 68, 0.10)',
  dangerBorder: 'rgba(239, 68, 68, 0.32)',
};

// ─── Ortak SVG İkonlar ───
export function ShieldCheckIcon({ color = HEALTH_C.emeraldLight, size = 24 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
      />
      <Polyline points="9 12 11 14 15 10" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ShieldIcon({ color = HEALTH_C.roseLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.2}
        d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
      />
    </Svg>
  );
}

export function BoltIcon({ color = HEALTH_C.amber, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.2}
        d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"
      />
    </Svg>
  );
}

export function EditPencilIcon({ color = HEALTH_C.purpleLight, size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
      />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
      />
    </Svg>
  );
}

export function TrashIcon({ color = '#EF4444', size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Polyline points="3 6 5 6 21 6" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"
      />
    </Svg>
  );
}

export function PlusIcon({ color = '#FFFFFF', size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 5v14M5 12h14" />
    </Svg>
  );
}

export function CheckIcon({ color = HEALTH_C.emeraldLight, size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Polyline points="20 6 9 17 4 12" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ResetIcon({ color = HEALTH_C.dangerLight, size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M3 12a9 9 0 019-9 9.75 9.75 0 016.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 01-9 9 9.75 9.75 0 01-6.74-2.74L3 16M3 21v-5h5"
      />
    </Svg>
  );
}

export function CloseIcon({ color = HEALTH_C.purpleLight, size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M18 6L6 18M6 6l12 12" />
    </Svg>
  );
}

export function CalendarMiniIcon({ color = HEALTH_C.cyan, size = 13 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="3" y="4" width="18" height="18" rx="2" strokeWidth={2.1} />
      <Path strokeLinecap="round" strokeWidth={2.1} d="M16 2v4M8 2v4M3 10h18" />
    </Svg>
  );
}

export function MessageNoteIcon({ color = HEALTH_C.textMuted, size = 13 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.1}
        d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"
      />
    </Svg>
  );
}

export function InfoCircleIcon({ color = '#A78BFA', size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="10" strokeWidth={2.2} />
      <Path strokeLinecap="round" strokeWidth={2.2} d="M12 16v-4M12 8h.01" />
    </Svg>
  );
}

export function AlertTriangleIcon({ color = HEALTH_C.rose, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.2}
        d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
      />
      <Path strokeLinecap="round" strokeWidth={2.2} d="M12 9v4M12 17h.01" />
    </Svg>
  );
}

export function InjuryTypeIcon({
  type,
  color = '#93C5FD',
  size = 15,
}: {
  type: string;
  color?: string;
  size?: number;
}) {
  switch (type) {
    case 'tendon':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
          <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 3v12a4 4 0 008 0V3M10 7v10" />
        </Svg>
      );
    case 'joint':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
          <Circle cx="12" cy="12" r="3" strokeWidth={2.2} />
          <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 3v6m0 6v6M3 12h6m6 0h6" />
        </Svg>
      );
    case 'muscle_tissue':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
          <Path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2.2}
            d="M18 8a6 6 0 01-7.7 5.7M6 16a6 6 0 017.7-5.7M2 12h4m12 0h4"
          />
        </Svg>
      );
    case 'bone':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
          <Path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2.2}
            d="M17 10c.7-.7 1.6-1 2.5-.8a2.5 2.5 0 010 4.6c-.9.2-1.8-.1-2.5-.8l-10-10c-.7-.7-1-1.6-.8-2.5a2.5 2.5 0 014.6 0c.2.9-.1 1.8-.8 2.5z"
          />
        </Svg>
      );
    case 'nerve':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
          <Polygon
            points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      );
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
          <Circle cx="12" cy="12" r="10" strokeWidth={2.2} />
          <Path strokeLinecap="round" strokeWidth={2.2} d="M12 8v4M12 16h.01" />
        </Svg>
      );
  }
}

// ─── 5 Segmentli Şiddet Çubuğu (Pano Kartları & Önizleme) ───
export function SeveritySegments({ level, color }: { level: number; color: string }) {
  const safeLevel = clampSeverity(level);
  return (
    <View style={sharedStyles.segmentsRow}>
      {[1, 2, 3, 4, 5].map((idx) => {
        const isLit = idx <= safeLevel;
        return (
          <View
            key={idx}
            style={[
              sharedStyles.segment,
              isLit && { backgroundColor: color },
            ]}
          />
        );
      })}
    </View>
  );
}

// ─── 120 FPS İnce Kaydırılabilir 0–5 Şiddet Çubuğu (RNGH v3 + Reanimated) ───
const THUMB_SIZE = 14;
const THUMB_RADIUS = THUMB_SIZE / 2;

interface SeverityScalePickerProps {
  value: number;
  onChange: (level: number) => void;
  variant?: 'doms' | 'injury';
  compact?: boolean;
}

export function SeverityScalePicker({
  value,
  onChange,
  variant = 'doms',
  compact = false,
}: SeverityScalePickerProps) {
  const safeValue = clampSeverity(value);
  const activeColor = INPUT_SEVERITY_COLORS[safeValue] ?? '#10B981';

  const [containerWidth, setContainerWidth] = useState(260);
  const containerWidthSv = useSharedValue(260);
  const sliderValue = useSharedValue(safeValue);
  const lastNotifiedInt = useSharedValue(safeValue);
  const isDraggingSv = useSharedValue(0);
  const thumbScaleSv = useSharedValue(1);

  const onChangeRef = useRef(onChange);
  const commitStep = useCallback((nextVal: number) => {
    onChangeRef.current(nextVal);
  }, []);

  const applyTouchX = (rawX: number, snap: boolean) => {
    'worklet';
    const usable = Math.max(40, containerWidthSv.value - THUMB_RADIUS * 2);
    const clampedX = Math.max(0, Math.min(usable, rawX - THUMB_RADIUS));
    const rawVal = (clampedX / usable) * 5;
    const rounded = Math.max(0, Math.min(5, Math.round(rawVal)));
    sliderValue.value = snap
      ? withTiming(rounded, {
          duration: 120,
          easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
        })
      : rawVal;
    if (rounded !== lastNotifiedInt.value) {
      lastNotifiedInt.value = rounded;
      scheduleOnRN(commitStep, rounded);
    }
  };

  const panGesture = usePanGesture({
    activeOffsetX: [-4, 4],
    failOffsetY: [-8, 8],
    onActivate: (e) => {
      'worklet';
      isDraggingSv.value = 1;
      thumbScaleSv.value = withTiming(1.2, { duration: 90 });
      applyTouchX(e.x, false);
    },
    onUpdate: (e) => {
      'worklet';
      applyTouchX(e.x, false);
    },
    onDeactivate: (e) => {
      'worklet';
      isDraggingSv.value = 0;
      thumbScaleSv.value = withTiming(1, { duration: 110 });
      applyTouchX(e.x, true);
    },
    onFinalize: () => {
      'worklet';
      isDraggingSv.value = 0;
      thumbScaleSv.value = withTiming(1, { duration: 110 });
    },
  });

  const tapGesture = useTapGesture({
    maxDeltaX: 8,
    maxDeltaY: 8,
    onDeactivate: (e) => {
      'worklet';
      applyTouchX(e.x, true);
    },
  });

  const composedGesture = useCompetingGestures(panGesture, tapGesture);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (containerWidth > 0) {
      containerWidthSv.value = containerWidth;
    }
  }, [containerWidth, containerWidthSv]);

  useEffect(() => {
    if (isDraggingSv.value === 0) {
      sliderValue.value = withTiming(safeValue, {
        duration: 150,
        easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
      });
      lastNotifiedInt.value = safeValue;
    }
  }, [safeValue, isDraggingSv, lastNotifiedInt, sliderValue]);

  const fillAnimStyle = useAnimatedStyle(() => {
    const clamped = Math.max(0, Math.min(5, sliderValue.value));
    const roundedIdx = Math.round(clamped);
    const barColor = INPUT_SEVERITY_COLORS[roundedIdx] ?? '#10B981';
    const usable = Math.max(1, containerWidthSv.value - THUMB_RADIUS * 2);
    return {
      width: (usable * clamped) / 5,
      backgroundColor: barColor,
    };
  });

  const thumbAnimStyle = useAnimatedStyle(() => {
    const clamped = Math.max(0, Math.min(5, sliderValue.value));
    const roundedIdx = Math.round(clamped);
    const barColor = INPUT_SEVERITY_COLORS[roundedIdx] ?? '#10B981';
    const usable = Math.max(1, containerWidthSv.value - THUMB_RADIUS * 2);
    return {
      borderColor: barColor,
      transform: [{ translateX: (usable * clamped) / 5 }, { scale: thumbScaleSv.value }],
    };
  });

  return (
    <View style={sharedStyles.scaleWrap}>
      <GestureDetector gesture={composedGesture}>
        <View
          style={sharedStyles.sliderHitArea}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - containerWidth) > 1) {
              setContainerWidth(w);
            }
          }}
          accessibilityRole="adjustable"
          accessibilityValue={{ min: 0, max: 5, now: safeValue }}
        >
          <View style={sharedStyles.trackOuter}>
            <Reanimated.View style={[sharedStyles.trackFill, fillAnimStyle]} />
          </View>
          <Reanimated.View pointerEvents="none" style={[sharedStyles.sliderThumb, thumbAnimStyle]} />
        </View>
      </GestureDetector>

      {/* Salt okunur cetvel etiketleri (butonsuz, kompakt ve karttan taşmaz) */}
      {compact ? (
        <View style={sharedStyles.scaleLabelsRow}>
          {BOARD_SEVERITY_LEVELS.map((meta) => {
            const isCurrent = meta.level === safeValue;
            return (
              <Text
                key={meta.level}
                style={[
                  sharedStyles.rulerTickText,
                  isCurrent && { color: activeColor, fontWeight: '800' },
                ]}
                numberOfLines={1}
              >
                {meta.level}
              </Text>
            );
          })}
        </View>
      ) : (
        <View style={sharedStyles.scaleFullRow}>
          {BOARD_SEVERITY_LEVELS.map((meta) => {
            const isCurrent = meta.level === safeValue;
            const stepColor = INPUT_SEVERITY_COLORS[meta.level] ?? '#10B981';
            const shortText = variant === 'injury' ? meta.injuryShort : meta.short;
            return (
              <View key={meta.level} style={sharedStyles.scaleFullCol}>
                <Text
                  style={[
                    sharedStyles.rulerFullNumText,
                    { color: isCurrent ? activeColor : stepColor, opacity: isCurrent ? 1 : 0.85 },
                  ]}
                  numberOfLines={1}
                >
                  {meta.level}
                </Text>
                <Text
                  style={[
                    sharedStyles.rulerFullWordText,
                    { color: isCurrent ? activeColor : stepColor, opacity: isCurrent ? 1 : 0.72 },
                    isCurrent && { fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                >
                  {shortText}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

// ─── Yumuşak Geçişli Etkin/Devre Dışı Kaydet Düğmesi ───
interface AnimatedSaveButtonProps {
  label: string;
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export function AnimatedSaveButton({
  label,
  disabled = false,
  loading = false,
  onPress,
  style,
}: AnimatedSaveButtonProps) {
  const isDisabled = disabled || loading;
  const enabledProgress = useSharedValue(disabled ? 0 : 1);

  useEffect(() => {
    enabledProgress.value = withTiming(disabled ? 0 : 1, {
      duration: 240,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });
  }, [disabled, enabledProgress]);

  const animatedBtnStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      enabledProgress.value,
      [0, 1],
      ['rgba(148, 163, 184, 0.08)', 'rgba(16, 185, 129, 0.14)']
    ),
    borderColor: interpolateColor(
      enabledProgress.value,
      [0, 1],
      ['rgba(148, 163, 184, 0.22)', 'rgba(16, 185, 129, 0.55)']
    ),
    opacity: 0.58 + enabledProgress.value * 0.42,
  }));

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        sharedStyles.animatedSavePressable,
        style,
        pressed && !isDisabled && { opacity: 0.82 },
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
    >
      <Reanimated.View style={[sharedStyles.animatedSaveBtn, animatedBtnStyle]}>
        {loading ? (
          <ActivityIndicator size="small" color={HEALTH_C.emeraldLight} />
        ) : (
          <CheckIcon color={disabled ? '#94A3B8' : HEALTH_C.emeraldLight} size={15} />
        )}
        <Text
          style={[sharedStyles.animatedSaveText, disabled && sharedStyles.animatedSaveTextDisabled]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          {label}
        </Text>
      </Reanimated.View>
    </Pressable>
  );
}

// ─── Pano <-> Form Yumuşak 120Hz Geçiş Kancası ───
export function useSmoothPaneTransition(onScrollTop?: () => void) {
  const opacity = useSharedValue(1);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const onScrollTopRef = useRef(onScrollTop);

  useEffect(() => {
    onScrollTopRef.current = onScrollTop;
  }, [onScrollTop]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const runTransition = useCallback(
    (direction: 'forward' | 'backward', commitState: () => void) => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      const exitEasing = ReanimatedEasing.in(ReanimatedEasing.quad);
      const enterEasing = ReanimatedEasing.out(ReanimatedEasing.cubic);

      opacity.set(withTiming(0, { duration: 125, easing: exitEasing }));
      translateY.set(
        withTiming(direction === 'forward' ? -10 : 10, { duration: 125, easing: exitEasing })
      );
      scale.set(withTiming(0.985, { duration: 125, easing: exitEasing }));

      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        commitState();
        onScrollTopRef.current?.();

        translateY.set(direction === 'forward' ? 18 : -14);
        scale.set(0.985);
        opacity.set(0);

        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          opacity.set(withTiming(1, { duration: 240, easing: enterEasing }));
          translateY.set(withTiming(0, { duration: 260, easing: enterEasing }));
          scale.set(withTiming(1, { duration: 240, easing: enterEasing }));
        });
      }, 130);
    },
    [opacity, translateY, scale]
  );

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: translateY.get() }, { scale: scale.get() }],
  }));

  return { runTransition, animatedStyle };
}

// ─── Bilgi ve Uyarı Banner Kartı ───
export function HealthTipCard({
  tone,
  title,
  text,
}: {
  tone: 'cyan' | 'purple' | 'danger';
  title: string;
  text: string;
}) {
  const palette =
    tone === 'danger'
      ? {
          bg: '#231926',
          border: 'rgba(239, 68, 68, 0.35)',
          accent: '#FB7185',
        }
      : tone === 'cyan'
        ? {
            bg: '#132336',
            border: HEALTH_C.cyanBorder,
            accent: HEALTH_C.cyan,
          }
        : {
            bg: '#191D37',
            border: 'rgba(139, 92, 246, 0.32)',
            accent: '#A78BFA',
          };

  return (
    <View
      collapsable={false}
      style={[sharedStyles.tipCard, { backgroundColor: palette.bg, borderColor: palette.border }]}
    >
      <View style={sharedStyles.tipIconWrap}>
        {tone === 'danger' ? (
          <AlertTriangleIcon color={HEALTH_C.rose} size={16} />
        ) : tone === 'cyan' ? (
          <EditPencilIcon color={HEALTH_C.cyan} size={15} />
        ) : (
          <InfoCircleIcon color="#A78BFA" size={16} />
        )}
      </View>
      <Text style={sharedStyles.tipBody}>
        <Text style={[sharedStyles.tipTitle, { color: palette.accent }]}>{title}: </Text>
        {text}
      </Text>
    </View>
  );
}

// ─── Silme Onay Modalı İçin Web Paritesinde Önizleme Kartı ───
export function HealthDeletePreviewCard({
  domsEntry,
  muscleLabel,
  injuryEntry,
  injuryTypeLabel,
}: {
  domsEntry?: DomsHistoryEntry | null;
  muscleLabel?: string;
  injuryEntry?: InjuryRecord | null;
  injuryTypeLabel?: string;
}) {
  if (domsEntry) {
    const pain = clampSeverity(domsEntry.severity);
    const sevMeta = getBoardSeverityMeta(pain);
    const isActive = pain > 0;
    const borderLeftColor = isActive ? sevMeta.color : HEALTH_C.emerald;

    return (
      <View style={sharedStyles.deletePreviewCard}>
        <View
          pointerEvents="none"
          style={[sharedStyles.deleteAccentBar, { backgroundColor: borderLeftColor }]}
        />
        <View style={sharedStyles.deletePreviewHead}>
          <View style={sharedStyles.deleteTagRow}>
            <View style={[sharedStyles.deleteDot, { backgroundColor: sevMeta.color }]} />
            <Text style={sharedStyles.deleteTitle} numberOfLines={1}>
              {muscleLabel || domsEntry.muscle_group}
            </Text>
          </View>
          <View
            style={[
              sharedStyles.stateBadge,
              isActive
                ? { backgroundColor: `${sevMeta.color}22`, borderColor: `${sevMeta.color}66` }
                : sharedStyles.stateBadgePassive,
            ]}
          >
            <View
              style={[
                sharedStyles.stateDot,
                { backgroundColor: isActive ? sevMeta.color : HEALTH_C.emerald },
              ]}
            />
            <Text
              style={[
                sharedStyles.stateText,
                { color: isActive ? sevMeta.color : HEALTH_C.emeraldLight },
              ]}
              numberOfLines={1}
            >
              {isActive ? 'Aktif DOMS' : 'Toparlandı'}
            </Text>
          </View>
        </View>

        <View style={sharedStyles.deleteMetaRow}>
          <View style={sharedStyles.datePill}>
            <CalendarMiniIcon color={HEALTH_C.cyan} size={12} />
            <Text style={sharedStyles.datePillText} numberOfLines={1}>
              Kayıt: <Text style={sharedStyles.dateBold}>{formatHealthDate(domsEntry.report_date)}</Text>
            </Text>
          </View>
          <View
            style={[
              sharedStyles.sevPill,
              { backgroundColor: `${sevMeta.color}1C`, borderColor: `${sevMeta.color}55` },
            ]}
          >
            <Text style={[sharedStyles.sevPillText, { color: sevMeta.color }]} numberOfLines={1}>
              {pain}/5 · {sevMeta.short}
            </Text>
            <SeveritySegments level={pain} color={sevMeta.color} />
          </View>
        </View>
      </View>
    );
  }

  if (injuryEntry) {
    const severity = clampSeverity(injuryEntry.severity);
    const sevMeta = getBoardSeverityMeta(severity);
    const isActive = injuryEntry.is_active !== false;
    const borderLeftColor = isActive ? sevMeta.color : HEALTH_C.emerald;
    const typeMeta = getInjuryTypeMeta(
      injuryEntry.injury_type,
      injuryTypeLabel ? { [injuryEntry.injury_type]: injuryTypeLabel } : undefined
    );

    return (
      <View style={sharedStyles.deletePreviewCard}>
        <View
          pointerEvents="none"
          style={[sharedStyles.deleteAccentBar, { backgroundColor: borderLeftColor }]}
        />
        <View style={sharedStyles.deletePreviewHead}>
          <View style={sharedStyles.deleteTagRow}>
            <View style={[sharedStyles.deleteDot, { backgroundColor: borderLeftColor }]} />
            <Text style={sharedStyles.deleteTitle} numberOfLines={1}>
              {injuryEntry.area}
            </Text>
          </View>
          <View
            style={[
              sharedStyles.typePill,
              { backgroundColor: typeMeta.bg, borderColor: typeMeta.border },
            ]}
          >
            <Text style={[sharedStyles.typePillText, { color: typeMeta.color }]}>
              {typeMeta.label}
            </Text>
          </View>
        </View>

        <View style={[sharedStyles.sevPill, { alignSelf: 'flex-start', marginBottom: 8, backgroundColor: `${sevMeta.color}1C`, borderColor: `${sevMeta.color}55` }]}>
          <Text style={[sharedStyles.sevPillText, { color: sevMeta.color }]}>
            {severity}/5 · {sevMeta.injuryShort}
          </Text>
          <SeveritySegments level={severity} color={sevMeta.color} />
        </View>

        {injuryEntry.notes ? (
          <View style={sharedStyles.deleteNotesRow}>
            <MessageNoteIcon color={HEALTH_C.textMuted} size={12} />
            <Text style={sharedStyles.deleteNotesText} numberOfLines={3}>
              {injuryEntry.notes}
            </Text>
          </View>
        ) : null}

        <View style={sharedStyles.deleteMetaRow}>
          <View style={sharedStyles.datePill}>
            <CalendarMiniIcon color={HEALTH_C.cyan} size={12} />
            <Text style={sharedStyles.datePillText}>
              Kayıt Tarihi:{' '}
              <Text style={sharedStyles.dateBold}>
                {injuryEntry.started_on ? formatHealthDate(injuryEntry.started_on) : 'Kayıtlı'}
              </Text>
            </Text>
          </View>
          <View
            style={[
              sharedStyles.stateBadge,
              isActive ? sharedStyles.stateBadgeActiveDanger : sharedStyles.stateBadgePassive,
            ]}
          >
            <View
              style={[
                sharedStyles.stateDot,
                { backgroundColor: isActive ? '#EF4444' : HEALTH_C.emerald },
              ]}
            />
            <Text
              style={[
                sharedStyles.stateText,
                { color: isActive ? '#FB7185' : HEALTH_C.emeraldLight },
              ]}
            >
              {isActive ? 'Aktif Kısıt' : 'İyileşti (Pasif)'}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return null;
}

const sharedStyles = StyleSheet.create({
  segmentsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  segment: {
    width: 5,
    height: 8,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  scaleWrap: {
    gap: 2,
  },
  sliderHitArea: {
    position: 'relative',
    height: 24,
    paddingHorizontal: THUMB_RADIUS,
    justifyContent: 'center',
  },
  trackOuter: {
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(148, 163, 184, 0.20)',
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 999,
  },
  sliderThumb: {
    position: 'absolute',
    left: 0,
    top: (24 - THUMB_SIZE) / 2,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_RADIUS,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.45,
    shadowRadius: 3,
    elevation: 3,
  },
  scaleLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 3,
    gap: 4,
  },
  rulerTickText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: HEALTH_C.textDim,
  },
  scaleFullRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
    marginTop: 2,
  },
  scaleFullCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 1,
  },
  rulerFullNumText: {
    fontSize: 9.5,
    fontWeight: '800',
    lineHeight: 12,
  },
  rulerFullWordText: {
    fontSize: 8.5,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 11,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  tipIconWrap: {
    paddingTop: 1,
  },
  tipBody: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17.5,
    color: HEALTH_C.text,
  },
  tipTitle: {
    fontWeight: '800',
  },
  deletePreviewCard: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#121B2E',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    padding: 12,
    paddingLeft: 15,
  },
  deleteAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  deletePreviewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  deleteTagRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minWidth: 0,
  },
  deleteDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  deleteTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sevPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    flexShrink: 0,
  },
  sevPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  typePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  typePillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  deleteNotesRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 7,
    marginBottom: 8,
  },
  deleteNotesText: {
    flex: 1,
    fontSize: 11.5,
    color: '#E2E8F0',
    lineHeight: 16,
  },
  deleteMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'nowrap',
    gap: 6,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
    minWidth: 0,
  },
  datePillText: {
    fontSize: 11,
    color: HEALTH_C.textMuted,
  },
  dateBold: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  stateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  stateBadgePassive: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderColor: 'rgba(16, 185, 129, 0.40)',
  },
  stateBadgeActiveDanger: {
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  stateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stateText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  animatedSavePressable: {
    flex: 1.2,
  },
  animatedSaveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11.5,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1.3,
  },
  animatedSaveText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#6EE7B7',
  },
  animatedSaveTextDisabled: {
    color: '#94A3B8',
  },
});
