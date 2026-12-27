import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import {
  type PerformanceSeriesResult,
  type SetDetailItem,
  buildIntegerAxisTicks,
  buildPerformanceSeries,
  generateAreaPath,
  generateSmoothPath,
  pickChartXAxisIndices,
  weightToChartY,
} from '@/lib/progress-chart';
import type { ProgressMetric } from '@/types/progress';

export type SingleScreenProgressChartPoint = {
  maxWeight: number;
  repsAtMaxWeight: number;
  label: string;
  dateStr: string;
  sets?: readonly SetDetailItem[];
};

export type SingleScreenProgressChartProps = {
  points: readonly SingleScreenProgressChartPoint[];
  metric: ProgressMetric;
  activeIndex: number;
  width: number;
  onSelectIndex: (index: number) => void;
  revealKey?: string;
  onTapSelect?: () => void;
};

const NATIVE_DRIVER = Platform.OS !== 'web';

const LEFT_AXIS_WIDTH = 44;
const RIGHT_PAD = 14;

/**
 * 3 grafik modunda da kart yüksekliğinin oynamaması için
 * "Ağırlık + Tekrar" çift bant boyutu ortak sabit olarak kullanılır.
 */
const CHART_HEIGHT = 232;
const REVEAL_BOTTOM = 208;
const HEADER_Y = 13;

const SINGLE_PLOT_TOP = 22;
const SINGLE_PLOT_BOTTOM = 204;
const SINGLE_PLOT_HEIGHT = SINGLE_PLOT_BOTTOM - SINGLE_PLOT_TOP;

const TOP_PLOT_TOP = 22;
const TOP_PLOT_HEIGHT = 86;
const TOP_PLOT_BOTTOM = TOP_PLOT_TOP + TOP_PLOT_HEIGHT;

const BOT_PLOT_TOP = 136;
const BOT_PLOT_HEIGHT = 68;
const BOT_PLOT_BOTTOM = BOT_PLOT_TOP + BOT_PLOT_HEIGHT;

const TAP_SPRING = { duration: 260, dampingRatio: 0.9 };
const HALO_SPRING = { duration: 240, dampingRatio: 0.78 };
const SCRUB_EASING = ReanimatedEasing.bezier(0.23, 1, 0.32, 1);

function getNodeRadius(count: number): number {
  if (count <= 8) return 4.2;
  if (count <= 18) return 3.2;
  return 2.4;
}

type ChartGeometry = {
  isDual: boolean;
  isPerformance: boolean;
  perfSeries: PerformanceSeriesResult | null;
  weightScale: ReturnType<typeof buildIntegerAxisTicks>;
  repsScale: ReturnType<typeof buildIntegerAxisTicks> | null;
  weightPts: { x: number; y: number; label: string }[];
  repsPts: { x: number; y: number }[];
  weightLine: string;
  weightArea: string;
  repsLine: string;
  repsArea: string;
  xTickIndices: number[];
  dotRadius: number;
};

const StaticChartDataLayer = React.memo(function StaticChartDataLayer({
  geometry,
  safeWidth,
  strokeWidth,
  dotStrokeWidth,
  primaryLineColor,
  primaryGradId,
}: {
  geometry: ChartGeometry;
  safeWidth: number;
  strokeWidth: number;
  dotStrokeWidth: number;
  primaryLineColor: string;
  primaryGradId: string;
}) {
  return (
    <Svg width={safeWidth} height={CHART_HEIGHT} style={styles.dataLayer}>
      <Defs>
        <LinearGradient id="singleScreenWeightGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#6C63FF" stopOpacity="0.38" />
          <Stop offset="100%" stopColor="#6C63FF" stopOpacity="0.02" />
        </LinearGradient>
        <LinearGradient id="singleScreenRepsGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#22C55E" stopOpacity="0.34" />
          <Stop offset="100%" stopColor="#22C55E" stopOpacity="0.02" />
        </LinearGradient>
        <LinearGradient id="singleScreenPerfGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.36" />
          <Stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.02" />
        </LinearGradient>
      </Defs>

      {geometry.weightArea ? (
        <Path d={geometry.weightArea} fill={`url(#${primaryGradId})`} />
      ) : null}

      {geometry.weightLine ? (
        <Path
          d={geometry.weightLine}
          fill="none"
          stroke={primaryLineColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      ) : null}

      {geometry.weightPts.map((pt, idx) => (
        <Circle
          key={`wnode-${idx}`}
          cx={pt.x}
          cy={pt.y}
          r={geometry.dotRadius}
          fill={primaryLineColor}
          stroke="#0F1528"
          strokeWidth={dotStrokeWidth}
        />
      ))}

      {geometry.isDual && geometry.repsScale ? (
        <>
          {geometry.repsArea ? (
            <Path d={geometry.repsArea} fill="url(#singleScreenRepsGrad)" />
          ) : null}

          {geometry.repsLine ? (
            <Path
              d={geometry.repsLine}
              fill="none"
              stroke="#34D399"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          ) : null}

          {geometry.repsPts.map((pt, idx) => (
            <Circle
              key={`rnode-${idx}`}
              cx={pt.x}
              cy={pt.y}
              r={geometry.dotRadius}
              fill="#22C55E"
              stroke="#0F1528"
              strokeWidth={dotStrokeWidth}
            />
          ))}
        </>
      ) : null}
    </Svg>
  );
});

const StaticChartAxisLayer = React.memo(function StaticChartAxisLayer({
  geometry,
  safeWidth,
  plotLeft,
  plotRight,
  count,
  primaryHeaderLabel,
  primaryHeaderColor,
}: {
  geometry: ChartGeometry;
  safeWidth: number;
  plotLeft: number;
  plotRight: number;
  count: number;
  primaryHeaderLabel: string;
  primaryHeaderColor: string;
}) {
  return (
    <Svg width={safeWidth} height={CHART_HEIGHT} style={styles.axisOverlay}>
      <SvgText
        x={plotLeft}
        y={HEADER_Y}
        fill={primaryHeaderColor}
        fontSize="9"
        fontWeight="800"
      >
        {primaryHeaderLabel}
      </SvgText>

      {geometry.weightScale.ticks.map((tick, idx) => (
        <React.Fragment key={`wtick-${idx}`}>
          <Line
            x1={plotLeft}
            y1={tick.y}
            x2={plotRight}
            y2={tick.y}
            stroke="rgba(255, 255, 255, 0.06)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
          <SvgText
            x={plotLeft - 6}
            y={tick.y + 3.5}
            fill="#94A3B8"
            fontSize="9.5"
            fontWeight="600"
            textAnchor="end"
          >
            {tick.label}
          </SvgText>
        </React.Fragment>
      ))}

      <Line
        x1={plotLeft}
        y1={geometry.isDual ? TOP_PLOT_BOTTOM : SINGLE_PLOT_BOTTOM}
        x2={plotRight}
        y2={geometry.isDual ? TOP_PLOT_BOTTOM : SINGLE_PLOT_BOTTOM}
        stroke="rgba(255, 255, 255, 0.14)"
        strokeWidth={1}
      />

      {geometry.isDual && geometry.repsScale ? (
        <>
          <SvgText
            x={plotLeft}
            y={BOT_PLOT_TOP - 8}
            fill="#34D399"
            fontSize="9"
            fontWeight="800"
          >
            TEKRAR
          </SvgText>

          {geometry.repsScale.ticks.map((tick, idx) => (
            <React.Fragment key={`rtick-${idx}`}>
              <Line
                x1={plotLeft}
                y1={tick.y}
                x2={plotRight}
                y2={tick.y}
                stroke="rgba(255, 255, 255, 0.05)"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <SvgText
                x={plotLeft - 6}
                y={tick.y + 3.5}
                fill="#94A3B8"
                fontSize="9.5"
                fontWeight="600"
                textAnchor="end"
              >
                {tick.label}
              </SvgText>
            </React.Fragment>
          ))}

          <Line
            x1={plotLeft}
            y1={BOT_PLOT_BOTTOM}
            x2={plotRight}
            y2={BOT_PLOT_BOTTOM}
            stroke="rgba(255, 255, 255, 0.14)"
            strokeWidth={1}
          />
        </>
      ) : null}

      {geometry.xTickIndices.map((idx) => {
        const pt = geometry.weightPts[idx];
        if (!pt) return null;
        const anchor =
          count === 1
            ? 'middle'
            : idx === 0
            ? 'start'
            : idx === count - 1
            ? 'end'
            : 'middle';
        return (
          <SvgText
            key={`xlabel-${idx}`}
            x={pt.x}
            y={CHART_HEIGHT - 6}
            fill="#94A3B8"
            fontSize="9.5"
            fontWeight="600"
            textAnchor={anchor}
          >
            {pt.label}
          </SvgText>
        );
      })}
    </Svg>
  );
});

/**
 * Tek ekrana (yatay scroll olmadan) tüm seans node'larını birebir çizen grafik bileşeni:
 * - Statik SVG veri ve eksen katmanları activeIndex'ten bağımsız memoized (node seçiminde 0 SVG re-render).
 * - Aktif imleç ve nokta haleleri Reanimated 4 UI thread'de spring/timing ile 60 FPS süzülür.
 * - Tüm modlarda sabit 232px yükseklik + yukarıdan aşağı ışın hüzmesi animasyonu (reducedMotion uyumlu).
 */
export const SingleScreenProgressChart = React.memo(function SingleScreenProgressChart({
  points,
  metric,
  activeIndex,
  width,
  onSelectIndex,
  revealKey,
  onTapSelect,
}: SingleScreenProgressChartProps) {
  const reducedMotion = useReducedMotion();
  const safeWidth = Math.max(240, Math.floor(width));
  const plotLeft = LEFT_AXIS_WIDTH;
  const plotRight = safeWidth - RIGHT_PAD;
  const plotWidth = Math.max(120, plotRight - plotLeft);
  const count = points.length;

  const safeActiveIndex = useMemo(() => {
    if (count === 0) return 0;
    return Math.max(0, Math.min(count - 1, activeIndex));
  }, [activeIndex, count]);

  const startLocalXRef = useRef(0);
  const interactionModeRef = useRef<'init' | 'tap' | 'scrub'>('init');
  const prevRevealKeyRef = useRef<string | undefined>(undefined);

  const cursorX = useSharedValue(0);
  const primaryY = useSharedValue(0);
  const secondaryY = useSharedValue(0);
  const haloScale = useSharedValue(1);

  const beamProgress = useRef(new Animated.Value(1)).current;
  const beamOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (count === 0) return;

    if (reducedMotion) {
      beamProgress.stopAnimation();
      beamOpacity.stopAnimation();
      beamProgress.setValue(1);
      beamOpacity.setValue(0);
      return;
    }

    beamProgress.stopAnimation();
    beamOpacity.stopAnimation();
    beamProgress.setValue(0);
    beamOpacity.setValue(1);

    const revealAnim = Animated.timing(beamProgress, {
      toValue: 1,
      duration: 760,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    });

    revealAnim.start(({ finished }) => {
      if (finished) {
        Animated.timing(beamOpacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.out(Easing.quad),
          useNativeDriver: NATIVE_DRIVER,
        }).start();
      }
    });

    return () => {
      beamProgress.stopAnimation();
      beamOpacity.stopAnimation();
    };
  }, [beamOpacity, beamProgress, count, reducedMotion, revealKey]);

  const scrubStateRef = useRef({
    count,
    plotLeft,
    plotWidth,
    lastIndex: safeActiveIndex,
    onSelectIndex,
    onTapSelect,
  });

  scrubStateRef.current = {
    count,
    plotLeft,
    plotWidth,
    lastIndex: safeActiveIndex,
    onSelectIndex,
    onTapSelect,
  };

  const panResponder = useMemo(() => {
    const pickFromX = (locationX: number, isTap: boolean) => {
      const s = scrubStateRef.current;
      if (s.count <= 0) return;
      if (s.count === 1) {
        if (s.lastIndex !== 0) {
          s.lastIndex = 0;
          s.onSelectIndex(0);
          if (isTap) s.onTapSelect?.();
        }
        return;
      }
      const rel = Math.max(0, Math.min(s.plotWidth, locationX - s.plotLeft));
      const idx = Math.max(
        0,
        Math.min(s.count - 1, Math.round((rel / s.plotWidth) * (s.count - 1)))
      );
      if (idx !== s.lastIndex) {
        s.lastIndex = idx;
        s.onSelectIndex(idx);
        if (isTap) s.onTapSelect?.();
      }
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 4 && Math.abs(gs.dx) > Math.abs(gs.dy) * 0.7,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        interactionModeRef.current = 'tap';
        startLocalXRef.current = e.nativeEvent.locationX;
        pickFromX(e.nativeEvent.locationX, true);
      },
      onPanResponderMove: (_, gs) => {
        interactionModeRef.current = 'scrub';
        pickFromX(startLocalXRef.current + gs.dx, false);
      },
    });
  }, []);

  const geometry = useMemo<ChartGeometry | null>(() => {
    if (count === 0) {
      return null;
    }

    const xOf = (idx: number) =>
      count === 1 ? plotLeft + plotWidth / 2 : plotLeft + (idx / (count - 1)) * plotWidth;

    const xTickIndices = pickChartXAxisIndices(count, 4);
    const dotRadius = getNodeRadius(count);

    if (metric === 'performance') {
      const perfSeries = buildPerformanceSeries(points);
      const perfScores = perfSeries.metrics.map((m) => m.score);
      const perfScale = buildIntegerAxisTicks(perfScores, SINGLE_PLOT_TOP, SINGLE_PLOT_HEIGHT, {
        maxTicks: 5,
        minGapPx: 24,
        minFloor: 0,
      });
      const perfPts = points.map((p, idx) => ({
        x: xOf(idx),
        y: weightToChartY(
          perfScores[idx],
          perfScale.minVal,
          perfScale.maxVal,
          SINGLE_PLOT_TOP,
          SINGLE_PLOT_HEIGHT
        ),
        label: p.label,
      }));
      return {
        isDual: false,
        isPerformance: true,
        perfSeries,
        weightScale: perfScale,
        repsScale: null,
        weightPts: perfPts,
        repsPts: [],
        weightLine: generateSmoothPath(perfPts),
        weightArea: generateAreaPath(perfPts, SINGLE_PLOT_BOTTOM),
        repsLine: '',
        repsArea: '',
        xTickIndices,
        dotRadius,
      };
    }

    const weights = points.map((p) => p.maxWeight);
    const reps = points.map((p) => p.repsAtMaxWeight);

    if (metric === 'weight') {
      const weightScale = buildIntegerAxisTicks(weights, SINGLE_PLOT_TOP, SINGLE_PLOT_HEIGHT, {
        maxTicks: 5,
        minGapPx: 24,
        minFloor: 0,
      });
      const weightPts = points.map((p, idx) => ({
        x: xOf(idx),
        y: weightToChartY(
          p.maxWeight,
          weightScale.minVal,
          weightScale.maxVal,
          SINGLE_PLOT_TOP,
          SINGLE_PLOT_HEIGHT
        ),
        label: p.label,
      }));
      return {
        isDual: false,
        isPerformance: false,
        perfSeries: null,
        weightScale,
        repsScale: null,
        weightPts,
        repsPts: [],
        weightLine: generateSmoothPath(weightPts),
        weightArea: generateAreaPath(weightPts, SINGLE_PLOT_BOTTOM),
        repsLine: '',
        repsArea: '',
        xTickIndices,
        dotRadius,
      };
    }

    const weightScale = buildIntegerAxisTicks(weights, TOP_PLOT_TOP, TOP_PLOT_HEIGHT, {
      maxTicks: 4,
      minGapPx: 22,
      minFloor: 0,
    });
    const repsScale = buildIntegerAxisTicks(reps, BOT_PLOT_TOP, BOT_PLOT_HEIGHT, {
      maxTicks: 4,
      minGapPx: 20,
      minFloor: 0,
    });

    const weightPts = points.map((p, idx) => ({
      x: xOf(idx),
      y: weightToChartY(
        p.maxWeight,
        weightScale.minVal,
        weightScale.maxVal,
        TOP_PLOT_TOP,
        TOP_PLOT_HEIGHT
      ),
      label: p.label,
    }));
    const repsPts = points.map((p, idx) => ({
      x: xOf(idx),
      y: weightToChartY(
        p.repsAtMaxWeight,
        repsScale.minVal,
        repsScale.maxVal,
        BOT_PLOT_TOP,
        BOT_PLOT_HEIGHT
      ),
    }));

    return {
      isDual: true,
      isPerformance: false,
      perfSeries: null,
      weightScale,
      repsScale,
      weightPts,
      repsPts,
      weightLine: generateSmoothPath(weightPts),
      weightArea: generateAreaPath(weightPts, TOP_PLOT_BOTTOM),
      repsLine: generateSmoothPath(repsPts),
      repsArea: generateAreaPath(repsPts, BOT_PLOT_BOTTOM),
      xTickIndices,
      dotRadius,
    };
  }, [count, metric, plotLeft, plotWidth, points]);

  const activeWeightPt = geometry?.weightPts[safeActiveIndex] ?? null;
  const activeRepsPt = geometry?.isDual ? geometry.repsPts[safeActiveIndex] ?? null : null;

  useEffect(() => {
    if (!activeWeightPt) return;

    const isChartChange = prevRevealKeyRef.current !== revealKey;
    prevRevealKeyRef.current = revealKey;

    if (reducedMotion || isChartChange || interactionModeRef.current === 'init') {
      cursorX.set(activeWeightPt.x);
      primaryY.set(activeWeightPt.y);
      if (activeRepsPt) {
        secondaryY.set(activeRepsPt.y);
      }
      haloScale.set(1);
      return;
    }

    if (interactionModeRef.current === 'scrub') {
      cursorX.set(withTiming(activeWeightPt.x, { duration: 80, easing: SCRUB_EASING }));
      primaryY.set(withTiming(activeWeightPt.y, { duration: 80, easing: SCRUB_EASING }));
      if (activeRepsPt) {
        secondaryY.set(withTiming(activeRepsPt.y, { duration: 80, easing: SCRUB_EASING }));
      }
      return;
    }

    cursorX.set(withSpring(activeWeightPt.x, TAP_SPRING));
    primaryY.set(withSpring(activeWeightPt.y, TAP_SPRING));
    if (activeRepsPt) {
      secondaryY.set(withSpring(activeRepsPt.y, TAP_SPRING));
    }
    haloScale.set(0.78);
    haloScale.set(withSpring(1, HALO_SPRING));
  }, [
    activeRepsPt,
    activeWeightPt,
    cursorX,
    haloScale,
    primaryY,
    reducedMotion,
    revealKey,
    secondaryY,
  ]);

  const crosshairStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: cursorX.get() }],
  }));

  const primaryHaloStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: cursorX.get() },
      { translateY: primaryY.get() },
      { scale: haloScale.get() },
    ],
  }));

  const secondaryHaloStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: cursorX.get() },
      { translateY: secondaryY.get() },
      { scale: haloScale.get() },
    ],
  }));

  if (!geometry || count === 0) {
    return null;
  }

  const activePoint = points[safeActiveIndex];
  const activePerf = geometry.perfSeries?.metrics[safeActiveIndex] ?? null;
  const strokeWidth = count > 20 ? 2 : 2.5;
  const dotStrokeWidth = count > 20 ? 1 : 1.5;

  const primaryLineColor = geometry.isPerformance ? '#38BDF8' : '#818CF8';
  const primaryGradId = geometry.isPerformance
    ? 'singleScreenPerfGrad'
    : 'singleScreenWeightGrad';
  const primaryCrosshairColor = geometry.isPerformance
    ? 'rgba(56, 189, 248, 0.75)'
    : 'rgba(192, 132, 252, 0.72)';
  const primaryHaloColor = geometry.isPerformance ? '#38BDF8' : '#C084FC';
  const primaryHaloBg = geometry.isPerformance
    ? 'rgba(56, 189, 248, 0.24)'
    : 'rgba(192, 132, 252, 0.24)';
  const primaryHeaderLabel = geometry.isPerformance
    ? geometry.perfSeries?.mode === 'e1rm'
      ? 'PERFORMANS (TAHMİNİ 1RM · KG)'
      : 'PERFORMANS (TOPLAM TEKRAR)'
    : 'AĞIRLIK (KG)';
  const primaryHeaderColor = geometry.isPerformance ? '#38BDF8' : '#C084FC';
  const primaryHeaderValue = geometry.isPerformance
    ? activePerf && geometry.perfSeries
      ? `${activePerf.score} ${geometry.perfSeries.unitLabel}`
      : ''
    : activePoint
    ? `${activePoint.maxWeight} kg`
    : '';
  const primaryHeaderValueColor = geometry.isPerformance ? '#BAE6FD' : '#E9D5FF';

  const beamOuterColor = geometry.isPerformance ? '#0284C7' : '#6C63FF';
  const beamMidColor = geometry.isPerformance ? '#0EA5E9' : '#8B5CF6';
  const beamCoreColor = geometry.isPerformance ? '#38BDF8' : '#C084FC';
  const beamLineColor = geometry.isPerformance ? '#E0F2FE' : '#F3E8FF';
  const curtainLeft = Math.max(0, plotLeft - 10);
  const curtainWidth = Math.max(120, safeWidth - curtainLeft);
  const beamLeft = Math.max(0, plotLeft - 6);
  const beamWidth = plotWidth + 12;
  const crosshairTop = geometry.isDual ? TOP_PLOT_TOP : SINGLE_PLOT_TOP;
  const crosshairHeight = geometry.isDual
    ? BOT_PLOT_BOTTOM - TOP_PLOT_TOP
    : SINGLE_PLOT_BOTTOM - SINGLE_PLOT_TOP;

  return (
    <View style={styles.chartBox} {...panResponder.panHandlers}>
      <View
        pointerEvents="none"
        style={[styles.chartStage, { width: safeWidth, height: CHART_HEIGHT }]}
      >
        {/* Katman 1: Statik memoized veri eğrileri ve noktalar (node seçiminde 0 SVG re-render) */}
        <StaticChartDataLayer
          geometry={geometry}
          safeWidth={safeWidth}
          strokeWidth={strokeWidth}
          dotStrokeWidth={dotStrokeWidth}
          primaryLineColor={primaryLineColor}
          primaryGradId={primaryGradId}
        />

        {/* Katman 1.5: UI thread'de 60 FPS süzülen dikey imleç ve aktif nokta haleleri */}
        <View pointerEvents="none" style={styles.cursorLayer}>
          <Reanimated.View
            style={[
              styles.crosshairLine,
              {
                top: crosshairTop,
                height: crosshairHeight,
                borderLeftColor: primaryCrosshairColor,
              },
              crosshairStyle,
            ]}
          />

          <Reanimated.View
            style={[
              styles.primaryHalo,
              { backgroundColor: primaryHaloBg },
              primaryHaloStyle,
            ]}
          >
            <View style={[styles.primaryDotCore, { borderColor: primaryHaloColor }]} />
          </Reanimated.View>

          {geometry.isDual ? (
            <Reanimated.View style={[styles.secondaryHalo, secondaryHaloStyle]}>
              <View style={styles.secondaryDotCore} />
            </Reanimated.View>
          ) : null}
        </View>

        {/* Katman 2: Yukarıdan aşağı kayan perde (sol Y ekseni açık kalır) */}
        <View
          style={{
            position: 'absolute',
            left: curtainLeft,
            top: 0,
            width: curtainWidth,
            height: REVEAL_BOTTOM,
            overflow: 'hidden',
            zIndex: 2,
          }}
        >
          <Animated.View
            style={{
              width: '100%',
              height: REVEAL_BOTTOM,
              backgroundColor: '#101524',
              transform: [
                {
                  translateY: beamProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, REVEAL_BOTTOM],
                  }),
                },
              ],
              opacity: beamProgress.interpolate({
                inputRange: [0, 0.98, 1],
                outputRange: [1, 1, 0],
              }),
            }}
          />
        </View>

        {/* Katman 3: Statik eksenler, kılavuz çizgileri, başlıklar ve tarihler */}
        <StaticChartAxisLayer
          geometry={geometry}
          safeWidth={safeWidth}
          plotLeft={plotLeft}
          plotRight={plotRight}
          count={count}
          primaryHeaderLabel={primaryHeaderLabel}
          primaryHeaderColor={primaryHeaderColor}
        />

        {/* Hafif canlı sağ üst değer etiketleri (SVG dışı) */}
        {primaryHeaderValue ? (
          <Text
            style={[styles.liveTopValue, { color: primaryHeaderValueColor }]}
            numberOfLines={1}
          >
            {primaryHeaderValue}
          </Text>
        ) : null}

        {geometry.isDual && activePoint ? (
          <Text style={styles.liveBottomValue} numberOfLines={1}>
            {`${activePoint.repsAtMaxWeight} tekrar`}
          </Text>
        ) : null}

        {/* Katman 4: Parlayan yatay lazer hüzmesi (yukarıdan aşağı tarama) */}
        <View
          style={{
            position: 'absolute',
            left: beamLeft,
            top: 0,
            width: beamWidth,
            height: REVEAL_BOTTOM,
            overflow: 'hidden',
            zIndex: 4,
          }}
        >
          <Animated.View
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: beamWidth,
              height: 92,
              transform: [
                {
                  translateY: beamProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-46, REVEAL_BOTTOM - 46],
                  }),
                },
              ],
              opacity: beamOpacity,
            }}
          >
            <Svg width={beamWidth} height={92}>
              <Defs>
                <LinearGradient id="singleScreenBeamGlowGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={beamOuterColor} stopOpacity="0" />
                  <Stop offset="36%" stopColor={beamOuterColor} stopOpacity="0.06" />
                  <Stop offset="48%" stopColor={beamMidColor} stopOpacity="0.25" />
                  <Stop offset="50%" stopColor={beamCoreColor} stopOpacity="0.48" />
                  <Stop offset="52%" stopColor={beamMidColor} stopOpacity="0.25" />
                  <Stop offset="64%" stopColor={beamOuterColor} stopOpacity="0.06" />
                  <Stop offset="100%" stopColor={beamOuterColor} stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Rect x={0} y={0} width={beamWidth} height={92} fill="url(#singleScreenBeamGlowGrad)" />
              <Line
                x1={0}
                y1={46}
                x2={beamWidth}
                y2={46}
                stroke={beamLineColor}
                strokeWidth={1.5}
                strokeOpacity={0.9}
              />
              <Line
                x1={0}
                y1={46}
                x2={beamWidth}
                y2={46}
                stroke={beamCoreColor}
                strokeWidth={4}
                strokeOpacity={0.35}
              />
            </Svg>
          </Animated.View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  chartBox: {
    width: '100%',
    paddingVertical: 4,
    marginBottom: 4,
  },
  chartStage: {
    position: 'relative',
    overflow: 'hidden',
  },
  dataLayer: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 1,
  },
  cursorLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
  },
  crosshairLine: {
    position: 'absolute',
    left: -0.75,
    width: 1.5,
    borderLeftWidth: 1.5,
    borderStyle: 'dashed',
  },
  primaryHalo: {
    position: 'absolute',
    left: -9,
    top: -9,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryDotCore: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
  },
  secondaryHalo: {
    position: 'absolute',
    left: -8,
    top: -8,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(34, 197, 94, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryDotCore: {
    width: 8.5,
    height: 8.5,
    borderRadius: 4.25,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#34D399',
  },
  axisOverlay: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 3,
  },
  liveTopValue: {
    position: 'absolute',
    top: 2,
    right: RIGHT_PAD,
    fontSize: 10,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    zIndex: 3,
  },
  liveBottomValue: {
    position: 'absolute',
    top: BOT_PLOT_TOP - 19,
    right: RIGHT_PAD,
    fontSize: 10,
    fontWeight: '800',
    color: '#6EE7B7',
    fontVariant: ['tabular-nums'],
    zIndex: 3,
  },
});
