import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import type { AIAnalysisRangeOption } from '@/lib/ai-chat-state';
import {
  buildThinkingStages,
  type ThinkingSourceIcon,
} from '@/lib/ai-stream-parser';
import { safeEntering, safeExiting } from '@/lib/motion';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

const C = {
  card: '#101524',
  cardInner: '#0B0F1A',
  border: 'rgba(255, 255, 255, 0.08)',
  text: '#F8FAFC',
  textSoft: '#E2E8F0',
  muted: '#94A3B8',
  dim: '#64748B',
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleLine: 'rgba(192, 132, 252, 0.38)',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(139, 92, 246, 0.34)',
  emeraldLight: '#34D399',
  info: '#38BDF8',
  amberLight: '#FBBF24',
} as const;

function ThinkingDot({
  delayMs,
  size,
  color,
  offsetX,
  offsetY,
  reducedMotion,
}: {
  delayMs: number;
  size: number;
  color: string;
  offsetX: number;
  offsetY: number;
  reducedMotion: boolean;
}) {
  const pulse = useSharedValue(0.35);

  useEffect(() => {
    if (reducedMotion) {
      pulse.set(0.85);
      return;
    }
    pulse.set(
      withDelay(
        delayMs,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 480, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.28, { duration: 540, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          false
        )
      )
    );
  }, [delayMs, pulse, reducedMotion]);

  const animStyle = useAnimatedStyle(() => {
    const p = pulse.get();
    return {
      opacity: p,
      transform: [{ translateY: reducedMotion ? 0 : (1 - p) * -1.5 }, { scale: 0.8 + p * 0.25 }],
    };
  });

  return (
    <Reanimated.View
      style={[
        {
          position: 'absolute',
          left: offsetX,
          top: offsetY,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        animStyle,
      ]}
    />
  );
}

function ThinkingDotsGlyph({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <View style={styles.dotsGlyphBox}>
      <ThinkingDot
        delayMs={0}
        size={4}
        color={C.purpleLight}
        offsetX={2}
        offsetY={10}
        reducedMotion={reducedMotion}
      />
      <ThinkingDot
        delayMs={180}
        size={4.5}
        color={C.info}
        offsetX={7.5}
        offsetY={3.5}
        reducedMotion={reducedMotion}
      />
      <ThinkingDot
        delayMs={360}
        size={3.5}
        color={C.emeraldLight}
        offsetX={13.5}
        offsetY={9}
        reducedMotion={reducedMotion}
      />
    </View>
  );
}

function SourceBadgeIcon({ kind }: { kind: ThinkingSourceIcon }) {
  switch (kind) {
    case 'volume':
      return (
        <View style={[styles.sourceIconBadge, { backgroundColor: 'rgba(52, 211, 153, 0.14)' }]}>
          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={C.emeraldLight}>
            <Path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.2}
              d="M18 20V10M12 20V4M6 20v-6"
            />
          </Svg>
        </View>
      );
    case 'trend':
      return (
        <View style={[styles.sourceIconBadge, { backgroundColor: 'rgba(56, 189, 248, 0.14)' }]}>
          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={C.info}>
            <Path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.2}
              d="M22 7l-8.5 8.5-5-5L2 17"
            />
            <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M16 7h6v6" />
          </Svg>
        </View>
      );
    case 'nutrition':
      return (
        <View style={[styles.sourceIconBadge, { backgroundColor: 'rgba(251, 191, 36, 0.14)' }]}>
          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={C.amberLight}>
            <Path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.1}
              d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"
            />
          </Svg>
        </View>
      );
    case 'health':
      return (
        <View style={[styles.sourceIconBadge, { backgroundColor: 'rgba(52, 211, 153, 0.14)' }]}>
          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={C.emeraldLight}>
            <Path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.1}
              d="M12 21s-7-4.5-9-9a5 5 0 019-3 5 5 0 019 3c-2 4.5-9 9-9 9z"
            />
          </Svg>
        </View>
      );
    case 'visual':
      return (
        <View style={[styles.sourceIconBadge, { backgroundColor: 'rgba(192, 132, 252, 0.16)' }]}>
          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={C.purpleLight}>
            <Path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 2L14.5 8.5L21 11L14.5 13.5L12 20L9.5 13.5L3 11L9.5 8.5L12 2Z"
            />
          </Svg>
        </View>
      );
    case 'engine':
    default:
      return (
        <View style={[styles.sourceIconBadge, { backgroundColor: 'rgba(139, 92, 246, 0.18)' }]}>
          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={C.purpleLight}>
            <Circle cx="12" cy="12" r="8" strokeWidth={2} />
            <Circle cx="12" cy="12" r="3" fill={C.purpleLight} stroke="none" />
          </Svg>
        </View>
      );
  }
}

export interface CoachThinkingPanelProps {
  prompt: string;
  analysisRange: AIAnalysisRangeOption;
  includeHealth: boolean;
  includeNutrition?: boolean;
  hasLiveThought?: boolean;
}

export function CoachThinkingPanel({
  prompt,
  analysisRange,
  includeHealth,
  includeNutrition = true,
  hasLiveThought = false,
}: CoachThinkingPanelProps) {
  const reducedMotion = useReducedMotion();
  const stages = useMemo(
    () => buildThinkingStages({ prompt, analysisRange, includeHealth, includeNutrition }),
    [prompt, analysisRange, includeHealth, includeNutrition]
  );

  const stageSignature = `${prompt}::${analysisRange}::${String(includeHealth)}::${String(includeNutrition)}`;
  const [state, setState] = useState<{ signature: string; index: number }>({
    signature: stageSignature,
    index: 0,
  });

  if (state.signature !== stageSignature) {
    setState({ signature: stageSignature, index: 0 });
  }

  useEffect(() => {
    if (stages.length <= 1) return;
    const timer = setInterval(() => {
      setState((prev) => {
        if (prev.index >= stages.length - 1) return prev;
        return { signature: stageSignature, index: prev.index + 1 };
      });
    }, 1850);
    return () => clearInterval(timer);
  }, [stageSignature, stages.length]);

  const activeStage = stages[Math.min(state.index, stages.length - 1)] ?? stages[0];
  const liveOpacity = useSharedValue(0.45);

  useEffect(() => {
    if (reducedMotion) {
      liveOpacity.set(0.85);
      return;
    }
    liveOpacity.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.35, { duration: 700, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );
  }, [liveOpacity, reducedMotion]);

  const liveDotStyle = useAnimatedStyle(() => ({
    opacity: liveOpacity.get(),
  }));

  return (
    <Reanimated.View
      entering={safeEntering(
        reducedMotion,
        FadeInDown.duration(220).easing(EASE_OUT)
      )}
      style={styles.container}
    >
      {/* ─── Üst Başlık: Orbiting ikon + Düşünme başlığı ─── */}
      <View style={styles.headerRow}>
        <ThinkingDotsGlyph reducedMotion={reducedMotion} />
        <Reanimated.Text
          key={`h-${state.index}-${activeStage.headline}`}
          entering={safeEntering(reducedMotion, FadeIn.duration(200))}
          exiting={safeExiting(reducedMotion, FadeOut.duration(130))}
          style={styles.headlineText}
          numberOfLines={1}
        >
          {activeStage.headline}
        </Reanimated.Text>

        {hasLiveThought ? (
          <View style={styles.liveThoughtChip}>
            <Reanimated.View style={[styles.liveDot, liveDotStyle]} />
            <Text style={styles.liveThoughtText}>Canlı</Text>
          </View>
        ) : null}
      </View>

      {/* ─── Orta Alan: Sol dikey çizgi + Alt yazı detayı ─── */}
      <View style={styles.detailRow}>
        <View style={styles.verticalRule} />
        <Reanimated.Text
          key={`d-${state.index}-${activeStage.detail}`}
          entering={safeEntering(
            reducedMotion,
            FadeInDown.duration(210).easing(EASE_OUT)
          )}
          style={styles.detailText}
        >
          {activeStage.detail}
        </Reanimated.Text>
      </View>

      {/* ─── Alt Satır: Taranan veri kaynağı rozeti (Gemini Google Search satırı gibi) ─── */}
      <Reanimated.View
        key={`s-${state.index}-${activeStage.sourceLabel}`}
        entering={safeEntering(reducedMotion, FadeIn.duration(200))}
        style={styles.sourceRow}
      >
        <SourceBadgeIcon kind={activeStage.sourceIcon} />
        <Text style={styles.sourceText}>{activeStage.sourceLabel}</Text>
        <Reanimated.View style={[styles.sourceActiveDot, liveDotStyle]} />
      </Reanimated.View>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 16,
    borderTopLeftRadius: 5,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dotsGlyphBox: {
    width: 20,
    height: 18,
    position: 'relative',
    flexShrink: 0,
  },
  headlineText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '700',
    color: C.text,
    letterSpacing: -0.1,
  },
  liveThoughtChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
  },
  liveDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
    backgroundColor: C.purpleLight,
  },
  liveThoughtText: {
    fontSize: 10,
    fontWeight: '700',
    color: C.purpleLight,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 11,
    paddingLeft: 8,
  },
  verticalRule: {
    width: 2,
    borderRadius: 2,
    backgroundColor: C.purpleLine,
  },
  detailText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18.5,
    color: C.muted,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 2,
    paddingTop: 1,
  },
  sourceIconBadge: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: C.textSoft,
  },
  sourceActiveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: C.emeraldLight,
    marginLeft: 2,
  },
});
