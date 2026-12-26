import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { NutritionChartBar } from '@/components/nutrition/nutrition-chart-bar';
import {
  CHART_HEIGHT,
  METRICS,
  type MetricKey,
  SmoothValueText,
  colors,
} from '@/components/nutrition/nutrition-theme';
import { resolveStatsMinBounds } from '@/lib/calendar-months';
import {
  type NutritionPeriod,
  buildPeriodChartSeries,
  calculatePeriodMacroAverages,
  calculateYAxisSteps,
  formatMonthTR,
  formatNumberTR,
  formatShortDateTR,
  getMonthShortNameTR,
  offsetMonth,
} from '@/lib/nutrition';
import type { NutritionLog } from '@/types/nutrition';

type StatCardButtonProps = {
  metricKey: MetricKey;
  label: string;
  value: string;
  color: string;
  isSelected: boolean;
  onSelectMetric: (metric: MetricKey) => void;
};

const StatCardButton = React.memo(function StatCardButton({
  metricKey,
  label,
  value,
  color,
  isSelected,
  onSelectMetric,
}: StatCardButtonProps) {
  const handlePress = useCallback(() => {
    onSelectMetric(metricKey);
  }, [metricKey, onSelectMetric]);

  return (
    <TouchableOpacity
      style={[
        styles.statCard,
        isSelected && {
          borderColor: color,
          backgroundColor: `${color}18`,
          shadowColor: color,
          shadowOpacity: 0.35,
          shadowRadius: 6,
        },
      ]}
      onPress={handlePress}
      activeOpacity={0.75}
    >
      <View style={styles.statCardHeader}>
        <Text
          numberOfLines={1}
          style={[
            styles.statLabel,
            isSelected && { color: '#FFFFFF', fontWeight: '800' },
          ]}
        >
          {label}
        </Text>
        {isSelected && (
          <View style={[styles.activeMetricDot, { backgroundColor: color }]} />
        )}
      </View>
      <SmoothValueText value={value} style={[styles.statValue, { color }]} />
    </TouchableOpacity>
  );
});

export type NutritionStatsSectionProps = {
  selectedDate: string;
  todayIso: string;
  minDateIso?: string;
  logMap: Map<string, NutritionLog>;
  onSelectDateFromBar: (dateStr: string) => void;
};

/**
 * Haftalık / Aylık / Yıllık beslenme istatistikleri ve çubuk grafik kartı.
 */
export const NutritionStatsSection = React.memo(function NutritionStatsSection({
  selectedDate,
  todayIso,
  minDateIso,
  logMap,
  onSelectDateFromBar,
}: NutritionStatsSectionProps) {
  const reducedMotion = useReducedMotion();
  const currentYear = Number(todayIso.slice(0, 4));
  const todayMonth = todayIso.slice(0, 7);
  const { minWeekOffset, minMonth, minYear } = useMemo(
    () => resolveStatsMinBounds(minDateIso, todayIso),
    [minDateIso, todayIso]
  );

  const [statPeriod, setStatPeriod] = useState<NutritionPeriod>('monthly');
  const [menuMounted, setMenuMounted] = useState(false);
  const menuAnim = useSharedValue(0);

  const finishCloseMenu = useCallback(() => {
    setMenuMounted(false);
  }, []);

  const openPeriodMenu = useCallback(() => {
    setMenuMounted(true);
    menuAnim.set(reducedMotion ? 1 : withSpring(1, { duration: 280, dampingRatio: 0.85 }));
  }, [menuAnim, reducedMotion]);

  const closePeriodMenu = useCallback(() => {
    if (reducedMotion) {
      menuAnim.set(0);
      setMenuMounted(false);
      return;
    }
    menuAnim.set(
      withTiming(
        0,
        {
          duration: 160,
          easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
        },
        (finished) => {
          if (finished) {
            scheduleOnRN(finishCloseMenu);
          }
        }
      )
    );
  }, [menuAnim, finishCloseMenu, reducedMotion]);

  const togglePeriodMenu = useCallback(() => {
    if (menuMounted) {
      closePeriodMenu();
    } else {
      openPeriodMenu();
    }
  }, [menuMounted, openPeriodMenu, closePeriodMenu]);

  const menuChevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(menuAnim.get(), [0, 1], [0, 180])}deg` }],
  }));

  const menuDropdownStyle = useAnimatedStyle(() => {
    const m = menuAnim.get();
    return {
      opacity: m,
      transform: [
        { scale: interpolate(m, [0, 1], [0.88, 1]) },
        { translateY: interpolate(m, [0, 1], [-6, 0]) },
      ],
    };
  });

  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('calories');
  const activeMetricColor = METRICS[selectedMetric].color;

  const [activeWeekOffset, setActiveWeekOffset] = useState<number>(0);
  const [activeMonth, setActiveMonth] = useState<string>(() => todayIso.slice(0, 7));
  const [activeYear, setActiveYear] = useState<number>(() => Number(todayIso.slice(0, 4)));
  const [activeBarIndex, setActiveBarIndex] = useState<number | null>(null);
  const [isPanelDismissed, setIsPanelDismissed] = useState<boolean>(false);

  const clampedWeekOffset = Math.max(minWeekOffset, Math.min(0, activeWeekOffset));
  const clampedMonth =
    activeMonth < minMonth ? minMonth : activeMonth > todayMonth ? todayMonth : activeMonth;
  const clampedYear = Math.max(minYear, Math.min(currentYear, activeYear));

  const prevSelectedDateRef = useRef(selectedDate);
  useEffect(() => {
    if (prevSelectedDateRef.current === selectedDate) return;
    prevSelectedDateRef.current = selectedDate;
    setActiveBarIndex(null);
    setIsPanelDismissed(false);
    if (statPeriod === 'monthly') {
      const rawMonth = selectedDate.slice(0, 7);
      const nextMonth = rawMonth < minMonth ? minMonth : rawMonth > todayMonth ? todayMonth : rawMonth;
      setActiveMonth((prev) => (prev !== nextMonth ? nextMonth : prev));
    }
  }, [selectedDate, statPeriod, minMonth, todayMonth]);

  const [chartCanvasWidth, setChartCanvasWidth] = useState<number>(0);
  const [measuredTooltipWidth, setMeasuredTooltipWidth] = useState<number>(86);

  const handleCanvasLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const w = e.nativeEvent.layout.width;
      if (w > 0 && Math.abs(w - chartCanvasWidth) > 1) {
        setChartCanvasWidth(w);
      }
    },
    [chartCanvasWidth]
  );

  const barAnim = useSharedValue(1);
  const tooltipAnim = useSharedValue(0);
  const tooltipXAnim = useSharedValue(0);
  const tooltipAnchoredRef = useRef(false);

  const barsRowAnimatedStyle = useAnimatedStyle(() => {
    const p = barAnim.get();
    return {
      opacity: interpolate(p, [0, 1], [0.25, 1]),
      transform: [
        { translateY: interpolate(p, [0, 1], [CHART_HEIGHT / 2, 0]) },
        { scaleY: interpolate(p, [0, 1], [0.15, 1]) },
      ],
    };
  });

  const tooltipAnimatedStyle = useAnimatedStyle(() => {
    const p = tooltipAnim.get();
    return {
      opacity: p,
      transform: [
        { translateX: tooltipXAnim.get() },
        { translateY: interpolate(p, [0, 1], [10, 0]) },
        { scale: interpolate(p, [0, 1], [0.94, 1]) },
      ],
    };
  });

  // Metrikten bağımsız periyot serisi: metrik değişiminde yeniden taranmaz
  const periodEntries = useMemo(
    () =>
      buildPeriodChartSeries({
        period: statPeriod,
        todayIso,
        activeWeekOffset: clampedWeekOffset,
        activeMonth: clampedMonth,
        activeYear: clampedYear,
        logMap,
      }),
    [statPeriod, todayIso, clampedWeekOffset, clampedMonth, clampedYear, logMap]
  );

  // 4 makro ortalaması tek geçişte hesaplanır (metrik değişiminde sabit kalır)
  const stats = useMemo(
    () => calculatePeriodMacroAverages(periodEntries),
    [periodEntries]
  );

  const chartDays = useMemo(
    () =>
      periodEntries.map((entry) => ({
        ...entry,
        value: entry[selectedMetric],
      })),
    [periodEntries, selectedMetric]
  );

  useEffect(() => {
    if (reducedMotion) {
      barAnim.set(1);
      return;
    }
    barAnim.set(
      withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(1, {
          duration: 320,
          easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
        })
      )
    );
  }, [statPeriod, selectedMetric, clampedWeekOffset, clampedMonth, clampedYear, barAnim, reducedMotion]);

  const ySteps = useMemo(() => {
    let maxVal = 10;
    for (const d of chartDays) {
      if (d.value > maxVal) maxVal = d.value;
    }
    return calculateYAxisSteps(maxVal);
  }, [chartDays]);

  const yMax = ySteps[0];

  const resolvedActiveIndex = useMemo(() => {
    if (isPanelDismissed) {
      return null;
    }
    if (activeBarIndex !== null && activeBarIndex >= 0 && activeBarIndex < chartDays.length) {
      return activeBarIndex;
    }
    if (statPeriod === 'weekly' || statPeriod === 'monthly') {
      const selIdx = chartDays.findIndex((d) => d.date === selectedDate);
      if (selIdx >= 0) return selIdx;
    }
    if (statPeriod === 'yearly') {
      const prefix = selectedDate.slice(0, 7);
      const selIdx = chartDays.findIndex((d) => d.date === prefix);
      if (selIdx >= 0) return selIdx;
    }
    return null;
  }, [isPanelDismissed, activeBarIndex, chartDays, selectedDate, statPeriod]);

  const inspectedDay =
    resolvedActiveIndex !== null ? chartDays[resolvedActiveIndex] || null : null;

  const { cardLeft, arrowOffset, isReadyWithPixels } = useMemo(() => {
    if (resolvedActiveIndex === null || chartDays.length === 0) {
      return { cardLeft: 0, arrowOffset: 0, isReadyWithPixels: false };
    }

    if (chartCanvasWidth <= 0) {
      const pct = ((resolvedActiveIndex + 0.5) / chartDays.length) * 100;
      return { cardLeft: pct, arrowOffset: measuredTooltipWidth / 2, isReadyWithPixels: false };
    }

    const barX = ((resolvedActiveIndex + 0.5) / chartDays.length) * chartCanvasWidth;
    const idealLeft = barX - measuredTooltipWidth / 2;
    const minLeft = -24;
    const maxLeft = chartCanvasWidth - measuredTooltipWidth + 6;
    const clampedCardLeft = Math.max(minLeft, Math.min(idealLeft, maxLeft));
    const rawArrowX = barX - clampedCardLeft;
    const clampedArrowX = Math.max(12, Math.min(rawArrowX, measuredTooltipWidth - 12));

    return {
      cardLeft: clampedCardLeft,
      arrowOffset: clampedArrowX,
      isReadyWithPixels: true,
    };
  }, [resolvedActiveIndex, chartDays.length, chartCanvasWidth, measuredTooltipWidth]);

  const tooltipSnapshot =
    inspectedDay && isReadyWithPixels ? { day: inspectedDay, arrowOffset } : null;

  useEffect(() => {
    if (inspectedDay && isReadyWithPixels) {
      if (!tooltipAnchoredRef.current) {
        tooltipAnchoredRef.current = true;
        tooltipXAnim.set(cardLeft);
        if (reducedMotion) {
          tooltipAnim.set(1);
        } else {
          tooltipAnim.set(
            withSequence(
              withTiming(0, { duration: 0 }),
              withTiming(1, {
                duration: 240,
                easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
              })
            )
          );
        }
      } else if (reducedMotion) {
        tooltipXAnim.set(cardLeft);
        tooltipAnim.set(1);
      } else {
        tooltipXAnim.set(
          withTiming(cardLeft, {
            duration: 240,
            easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
          })
        );
        tooltipAnim.set(
          withTiming(1, {
            duration: 180,
            easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
          })
        );
      }
    } else {
      tooltipAnchoredRef.current = false;
      tooltipAnim.set(0);
    }
  }, [inspectedDay, isReadyWithPixels, cardLeft, tooltipAnim, tooltipXAnim, reducedMotion]);

  const xAxisLabels = useMemo(() => {
    if (periodEntries.length === 0) return [];

    if (statPeriod === 'weekly') {
      return periodEntries.map((item, idx) => ({
        key: item.key,
        label: item.shortLabel,
        percent: ((idx + 0.5) / periodEntries.length) * 100,
      }));
    }

    if (statPeriod === 'monthly') {
      const lastIdx = periodEntries.length - 1;
      const targetIndices = [0, 7, 14, 21, lastIdx];
      const monthShort = getMonthShortNameTR(Number(clampedMonth.slice(5, 7)));
      return targetIndices.map((idx) => ({
        key: periodEntries[idx].key,
        label: `${idx + 1} ${monthShort}`,
        percent: ((idx + 0.5) / periodEntries.length) * 100,
      }));
    }

    const targetIndices = [0, 2, 4, 6, 8, 10];
    return targetIndices.map((idx) => ({
      key: periodEntries[idx].key,
      label: periodEntries[idx].shortLabel,
      percent: ((idx + 0.5) / periodEntries.length) * 100,
    }));
  }, [periodEntries, statPeriod, clampedMonth]);

  const periodTitle = useMemo(() => {
    if (statPeriod === 'weekly') {
      if (periodEntries.length >= 7) {
        return `${formatShortDateTR(periodEntries[0].date)} - ${formatShortDateTR(
          periodEntries[6].date
        )}`;
      }
      return 'Bu Hafta';
    }
    if (statPeriod === 'monthly') {
      return formatMonthTR(clampedMonth);
    }
    return `${clampedYear}`;
  }, [statPeriod, periodEntries, clampedMonth, clampedYear]);

  const periodBadgeLabel =
    statPeriod === 'weekly' ? 'Haftalık' : statPeriod === 'monthly' ? 'Aylık' : 'Yıllık';

  const canGoPrev = useMemo(() => {
    if (statPeriod === 'weekly') {
      return clampedWeekOffset > minWeekOffset;
    }
    if (statPeriod === 'monthly') {
      return clampedMonth > minMonth;
    }
    return clampedYear > minYear;
  }, [statPeriod, clampedWeekOffset, minWeekOffset, clampedMonth, minMonth, clampedYear, minYear]);

  const canGoNext = useMemo(() => {
    if (statPeriod === 'weekly') {
      return clampedWeekOffset < 0;
    }
    if (statPeriod === 'monthly') {
      return clampedMonth < todayMonth;
    }
    return clampedYear < currentYear;
  }, [statPeriod, clampedWeekOffset, clampedMonth, clampedYear, todayMonth, currentYear]);

  const handlePrevPeriod = useCallback(() => {
    if (!canGoPrev) return;
    setIsPanelDismissed(false);
    setActiveBarIndex(null);
    if (statPeriod === 'weekly') {
      setActiveWeekOffset(Math.max(minWeekOffset, clampedWeekOffset - 1));
    } else if (statPeriod === 'monthly') {
      const next = offsetMonth(clampedMonth, -1);
      setActiveMonth(next < minMonth ? minMonth : next);
    } else {
      setActiveYear(Math.max(minYear, clampedYear - 1));
    }
  }, [canGoPrev, statPeriod, minWeekOffset, clampedWeekOffset, clampedMonth, minMonth, minYear, clampedYear]);

  const handleNextPeriod = useCallback(() => {
    if (!canGoNext) return;
    setIsPanelDismissed(false);
    setActiveBarIndex(null);
    if (statPeriod === 'weekly') {
      setActiveWeekOffset(Math.min(0, clampedWeekOffset + 1));
    } else if (statPeriod === 'monthly') {
      const next = offsetMonth(clampedMonth, 1);
      setActiveMonth(next > todayMonth ? todayMonth : next);
    } else {
      setActiveYear(Math.min(currentYear, clampedYear + 1));
    }
  }, [canGoNext, statPeriod, clampedWeekOffset, clampedMonth, todayMonth, clampedYear, currentYear]);

  const chartPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          const { dx, dy } = gestureState;
          return Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) * 0.7;
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          const { dx, dy } = gestureState;
          return Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) * 0.7;
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: (_, gestureState) => {
          const { dx, vx } = gestureState;
          if (dx > 18 || vx > 0.18) {
            if (canGoPrev) {
              handlePrevPeriod();
            }
          } else if (dx < -18 || vx < -0.18) {
            if (canGoNext) {
              handleNextPeriod();
            }
          }
        },
      }),
    [handlePrevPeriod, handleNextPeriod, canGoPrev, canGoNext]
  );

  const handleSelectMetric = useCallback((metric: MetricKey) => {
    setIsPanelDismissed(false);
    setActiveBarIndex(null);
    setSelectedMetric(metric);
  }, []);

  const barPressStateRef = useRef({
    isPanelDismissed,
    resolvedActiveIndex,
    statPeriod,
  });
  useEffect(() => {
    barPressStateRef.current = { isPanelDismissed, resolvedActiveIndex, statPeriod };
  }, [isPanelDismissed, resolvedActiveIndex, statPeriod]);

  const handleBarPress = useCallback(
    (index: number, dateStr: string) => {
      const cur = barPressStateRef.current;
      if (!cur.isPanelDismissed && cur.resolvedActiveIndex === index) {
        setIsPanelDismissed(true);
        setActiveBarIndex(null);
        return;
      }
      setIsPanelDismissed(false);
      setActiveBarIndex(index);
      if (cur.statPeriod === 'weekly' || cur.statPeriod === 'monthly') {
        onSelectDateFromBar(dateStr);
      }
    },
    [onSelectDateFromBar]
  );

  return (
    <View
      style={[
        styles.card,
        {
          marginTop: 22,
          zIndex: menuMounted ? 200 : 1,
          elevation: menuMounted ? 10 : 0,
        },
      ]}
    >
      <View style={styles.statCardTopRow}>
        <Text style={styles.statCardTitle}>Beslenme istatistikleri</Text>

        <View style={{ position: 'relative', zIndex: 100 }}>
          <Pressable
            style={[styles.periodSelectBtn, menuMounted && styles.periodSelectBtnActive]}
            onPress={togglePeriodMenu}
            hitSlop={8}
            accessibilityLabel="Dönem Seçimi Menüsü"
          >
            <Text style={styles.periodSelectBtnText}>{periodBadgeLabel}</Text>
            <Reanimated.Text style={[styles.periodSelectChevron, menuChevronStyle]}>
              ▾
            </Reanimated.Text>
          </Pressable>

          {menuMounted && (
            <Reanimated.View style={[styles.periodDropdownMenu, menuDropdownStyle]}>
              {(['weekly', 'monthly', 'yearly'] as const).map((p) => {
                const label = p === 'weekly' ? 'Haftalık' : p === 'monthly' ? 'Aylık' : 'Yıllık';
                const isSelected = statPeriod === p;
                return (
                  <Pressable
                    key={p}
                    style={[
                      styles.periodDropdownItem,
                      isSelected && styles.periodDropdownItemActive,
                    ]}
                    onPress={() => {
                      setStatPeriod(p);
                      setIsPanelDismissed(false);
                      setActiveBarIndex(null);
                      closePeriodMenu();
                    }}
                  >
                    <Text
                      style={[
                        styles.periodDropdownItemText,
                        isSelected && styles.periodDropdownItemTextActive,
                      ]}
                    >
                      {label}
                    </Text>
                    {isSelected && <View style={styles.periodDropdownDot} />}
                  </Pressable>
                );
              })}
            </Reanimated.View>
          )}
        </View>
      </View>

      {menuMounted && (
        <Pressable style={styles.periodMenuBackdrop} onPress={() => closePeriodMenu()} />
      )}

      <View style={styles.statGrid}>
        <StatCardButton
          metricKey="calories"
          label={METRICS.calories.label}
          value={`${stats.avgCal} kcal`}
          color={METRICS.calories.color}
          isSelected={selectedMetric === 'calories'}
          onSelectMetric={handleSelectMetric}
        />
        <StatCardButton
          metricKey="protein"
          label={METRICS.protein.label}
          value={`${stats.avgProt} g`}
          color={METRICS.protein.color}
          isSelected={selectedMetric === 'protein'}
          onSelectMetric={handleSelectMetric}
        />
        <StatCardButton
          metricKey="carbs"
          label={METRICS.carbs.label}
          value={`${stats.avgCarb} g`}
          color={METRICS.carbs.color}
          isSelected={selectedMetric === 'carbs'}
          onSelectMetric={handleSelectMetric}
        />
        <StatCardButton
          metricKey="fat"
          label={METRICS.fat.label}
          value={`${stats.avgFat} g`}
          color={METRICS.fat.color}
          isSelected={selectedMetric === 'fat'}
          onSelectMetric={handleSelectMetric}
        />
      </View>

      <View style={styles.periodNavRow}>
        <TouchableOpacity
          style={[styles.periodNavBtn, !canGoPrev && { opacity: 0.25 }]}
          onPress={handlePrevPeriod}
          disabled={!canGoPrev}
          hitSlop={8}
          accessibilityLabel="Önceki Dönem"
        >
          <Text style={styles.periodNavArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.periodNavTitle}>{periodTitle}</Text>
        <TouchableOpacity
          style={[styles.periodNavBtn, !canGoNext && { opacity: 0.25 }]}
          onPress={handleNextPeriod}
          disabled={!canGoNext}
          hitSlop={8}
          accessibilityLabel="Sonraki Dönem"
        >
          <Text style={styles.periodNavArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.chartContainer} {...chartPanResponder.panHandlers}>
        <View style={styles.tooltipRow}>
          <View style={{ width: 32 }} />
          <View style={styles.tooltipCanvas}>
            {tooltipSnapshot && (
              <Reanimated.View
                key="chart-tooltip"
                pointerEvents={inspectedDay ? 'auto' : 'none'}
                style={[styles.tooltipWrapper, { left: 0 }, tooltipAnimatedStyle]}
              >
                <View
                  style={[
                    styles.tooltipCard,
                    {
                      borderColor: activeMetricColor,
                      shadowColor: activeMetricColor,
                    },
                  ]}
                  onLayout={(e) => {
                    const w = e.nativeEvent.layout.width;
                    if (w > 0 && Math.abs(w - measuredTooltipWidth) > 1) {
                      setMeasuredTooltipWidth(w);
                    }
                  }}
                >
                  <Text style={styles.tooltipValueText}>
                    {selectedMetric === 'calories'
                      ? `${formatNumberTR(tooltipSnapshot.day.calories)} Kcal`
                      : `${formatNumberTR(tooltipSnapshot.day[selectedMetric])} g`}
                  </Text>
                  <Text style={[styles.tooltipDateText, { color: activeMetricColor }]}>
                    {tooltipSnapshot.day.displayDate}
                  </Text>
                </View>
                <View
                  style={[
                    styles.tooltipArrow,
                    {
                      borderTopColor: activeMetricColor,
                      marginLeft: Math.max(0, tooltipSnapshot.arrowOffset - 5),
                    },
                  ]}
                />
              </Reanimated.View>
            )}
          </View>
        </View>

        <View style={styles.chartMainArea}>
          <View style={styles.yAxisCol}>
            {ySteps.map((stepVal, idx) => (
              <Text key={idx} style={styles.yAxisLabel}>
                {stepVal}
              </Text>
            ))}
          </View>

          <View style={styles.barsCanvas} onLayout={handleCanvasLayout}>
            {ySteps.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.gridLine,
                  {
                    top: (idx / (ySteps.length - 1)) * (CHART_HEIGHT - 1),
                  },
                ]}
              />
            ))}

            <Reanimated.View style={[styles.barsRow, barsRowAnimatedStyle]}>
              {chartDays.map((item, index) => {
                const isInspected =
                  resolvedActiveIndex !== null && index === resolvedActiveIndex;
                const barHeight =
                  yMax > 0 && item.value > 0
                    ? Math.max(4, Math.round((item.value / yMax) * CHART_HEIGHT))
                    : 0;
                const targetHeight = barHeight > 0 ? barHeight : 2;
                const barWidth =
                  statPeriod === 'weekly'
                    ? 14
                    : statPeriod === 'yearly'
                    ? 11
                    : chartDays.length > 28
                    ? 4.2
                    : 5.5;

                return (
                  <NutritionChartBar
                    key={item.key}
                    targetHeight={targetHeight}
                    hasData={barHeight > 0}
                    barWidth={barWidth}
                    activeMetricColor={activeMetricColor}
                    isInspected={isInspected}
                    hasAnyInspected={resolvedActiveIndex !== null}
                    chartHeight={CHART_HEIGHT}
                    horizontalHitSlop={statPeriod === 'monthly' ? 3 : 6}
                    index={index}
                    date={item.date}
                    onSelect={handleBarPress}
                  />
                );
              })}
            </Reanimated.View>
          </View>
        </View>

        <View style={styles.xAxisRow}>
          <View style={{ width: 34 }} />
          <View style={styles.xAxisLabelsContainer}>
            {xAxisLabels.map((lblItem) => (
              <Text
                key={lblItem.key}
                style={[styles.xAxisLabel, { left: `${lblItem.percent}%` }]}
              >
                {lblItem.label}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 18,
    padding: 15,
    backgroundColor: colors.surface,
  },
  statCardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    zIndex: 100,
    gap: 10,
  },
  statCardTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  periodSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(192, 132, 252, 0.12)',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.35)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  periodSelectBtnActive: {
    backgroundColor: 'rgba(192, 132, 252, 0.22)',
    borderColor: '#C084FC',
  },
  periodSelectBtnText: {
    color: '#C084FC',
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  periodSelectChevron: {
    color: '#C084FC',
    fontSize: 10,
    fontWeight: '800',
    marginLeft: 2,
  },
  periodDropdownMenu: {
    position: 'absolute',
    top: 36,
    right: 0,
    backgroundColor: '#0F1528',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.35)',
    padding: 5,
    minWidth: 115,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 14,
    zIndex: 999,
  },
  periodDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  periodDropdownItemActive: {
    backgroundColor: 'rgba(192, 132, 252, 0.16)',
  },
  periodDropdownItemText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  periodDropdownItemTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  periodDropdownDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#C084FC',
  },
  periodMenuBackdrop: {
    position: 'absolute',
    top: -1000,
    left: -1000,
    right: -1000,
    bottom: -1000,
    zIndex: 90,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  statCard: {
    width: '48.6%',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    justifyContent: 'center',
  },
  statCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statLabel: {
    color: colors.muted,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  activeMetricDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statValue: {
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: -0.2,
  },
  periodNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  periodNavBtn: {
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  periodNavArrow: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  periodNavTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: 0.3,
  },
  chartContainer: {
    backgroundColor: '#090D1A',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: 10,
    marginTop: 2,
  },
  tooltipRow: {
    height: 54,
    flexDirection: 'row',
    marginBottom: 6,
    position: 'relative',
  },
  tooltipCanvas: {
    flex: 1,
    height: '100%',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  tooltipWrapper: {
    position: 'absolute',
    bottom: 0,
    alignItems: 'flex-start',
    zIndex: 10,
  },
  tooltipCard: {
    backgroundColor: '#16102E',
    borderWidth: 1.5,
    borderColor: '#C084FC',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.55,
    shadowRadius: 8,
  },
  tooltipValueText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  tooltipDateText: {
    color: '#C084FC',
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 1,
  },
  tooltipArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#C084FC',
  },
  chartMainArea: {
    flexDirection: 'row',
    height: CHART_HEIGHT,
    position: 'relative',
  },
  yAxisCol: {
    width: 32,
    height: CHART_HEIGHT,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 2,
  },
  yAxisLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.muted,
  },
  barsCanvas: {
    flex: 1,
    height: CHART_HEIGHT,
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  barsRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: CHART_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  xAxisRow: {
    flexDirection: 'row',
    height: 20,
    marginTop: 8,
    alignItems: 'center',
  },
  xAxisLabelsContainer: {
    flex: 1,
    height: '100%',
    position: 'relative',
  },
  xAxisLabel: {
    position: 'absolute',
    fontSize: 9.5,
    fontWeight: '600',
    color: colors.muted,
    transform: [{ translateX: -14 }],
  },
});
