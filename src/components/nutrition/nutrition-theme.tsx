import React, { useEffect, useMemo, useRef } from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import Reanimated, {
  Easing as ReanimatedEasing,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export const colors = {
  background: '#080B14',
  surface: '#101524',
  surfaceAlt: '#0F1528',
  inputCardBg: '#101524',
  inputBackground: '#161E33',
  border: 'rgba(255, 255, 255, 0.08)',
  borderSoft: 'rgba(255, 255, 255, 0.06)',
  text: '#F8FAFC',
  muted: '#94A3B8',
  textDim: '#64748B',
  violet: '#C084FC',
  purpleBg: 'rgba(192, 132, 252, 0.12)',
  purpleBorder: 'rgba(192, 132, 252, 0.3)',
  mint: '#34D399',
  orange: '#FBBF24',
  cyan: '#38BDF8',
  rose: '#FB7185',
  danger: '#EF4444',
  dangerBg: 'rgba(239, 68, 68, 0.12)',
  dangerBorder: 'rgba(239, 68, 68, 0.28)',
  blue: '#38BDF8',
} as const;

export type MetricKey = 'calories' | 'protein' | 'carbs' | 'fat';

export const METRICS: Record<
  MetricKey,
  {
    label: string;
    unit: string;
    color: string;
    key: MetricKey;
  }
> = {
  calories: {
    label: 'Ort. Kalori 🔥',
    unit: 'Kcal',
    color: '#C084FC',
    key: 'calories',
  },
  protein: {
    label: 'Ort. Protein 🥩',
    unit: 'g',
    color: '#FB7185',
    key: 'protein',
  },
  carbs: {
    label: 'Ort. Karbonhidrat 🍞',
    unit: 'g',
    color: '#FFAD21',
    key: 'carbs',
  },
  fat: {
    label: 'Ort. Yağ 🥑',
    unit: 'g',
    color: '#38BDF8',
    key: 'fat',
  },
};

export const CHART_HEIGHT = 160;

// ─── SVG İkonları ───

export function ChevronDownIcon({
  size = 16,
  color = colors.text,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
    </Svg>
  );
}

export function LightningIcon({
  size = 14,
  color = '#F59E0B',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </Svg>
  );
}

export function CalendarIcon({
  size = 18,
  color = colors.violet,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </Svg>
  );
}

export function FlameIcon({
  size = 20,
  color = colors.violet,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M12 23c6.075 0 8-4.925 8-9.5 0-3.1-2-5.5-4-7.5-1.5-1.5-2.5-3.5-2.5-5 0 0-1 1-2 3-1.5 3-4.5 4.5-4.5 9 0 4.575 1.925 10 5 10z" />
    </Svg>
  );
}

export function MuscleIcon({
  size = 16,
  color = '#FB7185',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L10.5 4.5 9.25 3.25a4.5 4.5 0 0 0-6.36 6.36l1.25 1.25L3 12a6 6 0 0 0 8.49 8.49l1.25-1.25 1.25 1.25a4.5 4.5 0 0 0 6.36-6.36l-1.25-1.25 1.14-.64zM12 13.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z" />
    </Svg>
  );
}

export function WheatIcon({
  size = 16,
  color = '#FBBF24',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M7.41 18.59L6 20l-1.41-1.41L6 17.17l1.41 1.42zm4.24-4.24l-1.41 1.41-1.42-1.41 1.42-1.42 1.41 1.42zm4.25-4.25l-1.42 1.42-1.41-1.42 1.41-1.41 1.42 1.41zm3.53-7.77c-.39-.39-1.02-.39-1.41 0l-2.12 2.12 3.53 3.54 2.12-2.12c.39-.39.39-1.02 0-1.41l-2.12-2.13zm-5.65 5.66l-2.12 2.12 3.53 3.54 2.12-2.12-3.53-3.54zm-4.25 4.24l-2.12 2.12 3.54 3.54 2.12-2.12-3.54-3.54zM2.81 21.19a.996.996 0 0 0 1.41 0l4.95-4.95-1.41-1.41-4.95 4.95c-.39.39-.39 1.02 0 1.41z" />
    </Svg>
  );
}

export function DropletIcon({
  size = 16,
  color = '#38BDF8',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
    </Svg>
  );
}

export function PencilIcon({
  size = 16,
  color = '#94A3B8',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
    </Svg>
  );
}

export function TrashIcon({
  size = 18,
  color = '#FB7185',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <Line x1="10" y1="11" x2="10" y2="17" />
      <Line x1="14" y1="11" x2="14" y2="17" />
    </Svg>
  );
}

export function SaveIcon({
  size = 18,
  color = '#FFFFFF',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <Path d="M17 21v-8H7v8" />
      <Path d="M7 3v5h8V3" />
    </Svg>
  );
}

// ─── Hafif Mikro Geçişli Rakam Metni (GPU Opacity + TranslateY) ───

const SMOOTH_VALUE_TIMING = {
  duration: 160,
  easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
};

export const SmoothValueText = React.memo(function SmoothValueText({
  value,
  style,
  numberOfLines,
}: {
  value: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(1);
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (prevValueRef.current === value) return;
    prevValueRef.current = value;

    if (reducedMotion) {
      progress.set(1);
      return;
    }

    progress.set(
      withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(1, SMOOTH_VALUE_TIMING)
      )
    );
  }, [value, progress, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0, 1], [0.35, 1]),
      transform: [{ translateY: interpolate(p, [0, 1], [4, 0]) }],
    };
  });

  return (
    <Reanimated.Text
      numberOfLines={numberOfLines}
      style={[style, { fontVariant: ['tabular-nums'] }, animatedStyle]}
    >
      {value}
    </Reanimated.Text>
  );
});

// ─── Kalori & Makro Yarım Daire (240° At Nalı) Göstergeleri ───

const ReanimatedPath = Reanimated.createAnimatedComponent(Path);
const ReanimatedCircle = Reanimated.createAnimatedComponent(Circle);

const HORSESHOE_RADIUS = 35;
const HORSESHOE_ARC_LENGTH = (240 / 360) * 2 * Math.PI * HORSESHOE_RADIUS;
const HORSESHOE_DASHARRAY = [HORSESHOE_ARC_LENGTH, HORSESHOE_ARC_LENGTH];
const GAUGE_TIMING = {
  duration: 360,
  easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
};

function useHorseshoeArcProps(clampedPercent: number, saveTrigger?: number) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const lastSaveRef = useRef(saveTrigger);

  useEffect(() => {
    const replayFromZero =
      saveTrigger !== undefined && lastSaveRef.current !== saveTrigger;
    lastSaveRef.current = saveTrigger;

    if (reducedMotion) {
      progress.set(clampedPercent);
      return;
    }

    if (replayFromZero) {
      progress.set(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(clampedPercent, GAUGE_TIMING)
        )
      );
    } else {
      progress.set(withTiming(clampedPercent, GAUGE_TIMING));
    }
  }, [progress, clampedPercent, saveTrigger, reducedMotion]);

  return useAnimatedProps(() => ({
    strokeDashoffset: HORSESHOE_ARC_LENGTH * (1 - progress.get() / 100),
  }));
}

export const CalorieSemiCircleGauge = React.memo(function CalorieSemiCircleGauge({
  percent,
  saveTrigger,
}: {
  percent: number;
  saveTrigger?: number;
}) {
  const strokeWidth = 7;
  const clampedPercent = Math.min(100, Math.max(0, percent));
  const animatedArcProps = useHorseshoeArcProps(clampedPercent, saveTrigger);

  return (
    <View style={gaugeStyles.calGaugeContainer}>
      <Svg width={96} height={68}>
        <Path
          d="M 17.69 57.50 A 35 35 0 1 1 78.31 57.50"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
        />
        <ReanimatedPath
          d="M 17.69 57.50 A 35 35 0 1 1 78.31 57.50"
          stroke={colors.violet}
          strokeWidth={strokeWidth}
          strokeDasharray={HORSESHOE_DASHARRAY}
          animatedProps={animatedArcProps}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <View style={gaugeStyles.calGaugeCenterTextWrapper}>
        <FlameIcon size={22} color={colors.violet} />
        <SmoothValueText
          value={`%${Math.round(clampedPercent)}`}
          style={gaugeStyles.calGaugePercentText}
          numberOfLines={1}
        />
      </View>
    </View>
  );
});

export const SemiCircleGauge = React.memo(function SemiCircleGauge({
  percent,
  color,
  amountText,
  statusText,
  saveTrigger,
}: {
  percent: number;
  color: string;
  amountText: string;
  statusText: string;
  saveTrigger?: number;
}) {
  const strokeWidth = 7;
  const clampedPercent = Math.min(100, Math.max(0, percent));
  const animatedArcProps = useHorseshoeArcProps(clampedPercent, saveTrigger);

  return (
    <View style={gaugeStyles.gaugeContainer}>
      <Svg width={92} height={66}>
        <Path
          d="M 15.69 57.50 A 35 35 0 1 1 76.31 57.50"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
        />
        <ReanimatedPath
          d="M 15.69 57.50 A 35 35 0 1 1 76.31 57.50"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={HORSESHOE_DASHARRAY}
          animatedProps={animatedArcProps}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      <View style={gaugeStyles.gaugeCenterTextWrapper}>
        <SmoothValueText
          value={amountText}
          style={gaugeStyles.gaugeAmountText}
          numberOfLines={1}
        />
        <Text numberOfLines={1} style={gaugeStyles.gaugeStatusText}>
          {statusText}
        </Text>
      </View>
    </View>
  );
});

export const MiniMacroProgressRing = React.memo(function MiniMacroProgressRing({
  percent,
  color,
  size = 22,
}: {
  percent: number;
  color: string;
  size?: number;
}) {
  const strokeWidth = 2.2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPercent = Math.min(100, Math.max(0, percent));

  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(clampedPercent);

  useEffect(() => {
    progress.set(
      reducedMotion
        ? clampedPercent
        : withTiming(clampedPercent, {
            duration: 320,
            easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
          })
    );
  }, [clampedPercent, progress, reducedMotion]);

  const dashArray = useMemo(() => [circumference, circumference], [circumference]);

  const animatedCircleProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.get() / 100),
  }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255, 255, 255, 0.12)"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <ReanimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={dashArray}
          animatedProps={animatedCircleProps}
          strokeLinecap="round"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
          fill="none"
        />
      </Svg>
      <View style={gaugeStyles.miniRingCenter}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={gaugeStyles.miniRingText}
        >
          {Math.min(999, Math.round(percent))}%
        </Text>
      </View>
    </View>
  );
});

const gaugeStyles = StyleSheet.create({
  calGaugeContainer: {
    width: 96,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  calGaugeCenterTextWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 6,
  },
  calGaugePercentText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.violet,
    marginTop: 1,
  },
  gaugeContainer: {
    width: 92,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  gaugeCenterTextWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
  },
  gaugeAmountText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
    maxWidth: 72,
    textAlign: 'center',
    lineHeight: 20,
  },
  gaugeStatusText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.muted,
    marginTop: 0,
  },
  miniRingCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniRingText: {
    color: '#FFFFFF',
    fontSize: 7,
    fontWeight: '800',
    textAlign: 'center',
    paddingHorizontal: 1,
  },
});
