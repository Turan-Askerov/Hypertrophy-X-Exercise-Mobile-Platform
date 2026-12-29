import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { type DimensionValue, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  type SharedValue,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { C, CalendarIcon } from '@/components/progress/progress-theme';
import {
  buildSessionDetailTable,
  type DayChartSummary,
  type SessionPerformanceMetrics,
} from '@/lib/progress-chart';
import type { ProgressMetric } from '@/types/progress';

// Geçmiş sayfasındaki SmoothAccordion / SoftPageReveal ile birebir aynı ipeksi eğri
const SILKY_EASING = Easing.inOut(Easing.quad);

function CascadeSlot({
  masterProgress,
  startAt,
  endAt,
  reducedMotion,
  children,
}: {
  masterProgress: SharedValue<number>;
  startAt: number;
  endAt: number;
  reducedMotion: boolean;
  children: React.ReactNode;
}) {
  const animStyle = useAnimatedStyle(() => {
    const t = interpolate(
      masterProgress.get(),
      [startAt, endAt],
      [0, 1],
      Extrapolation.CLAMP
    );
    return {
      opacity: 0.08 + t * 0.92,
      transform: [{ translateY: (1 - t) * -7 }],
    };
  });

  if (reducedMotion) {
    return <View>{children}</View>;
  }

  return <Animated.View style={animStyle}>{children}</Animated.View>;
}

export type SessionDetailPanoProps = {
  point: DayChartSummary;
  metric: ProgressMetric;
  performance: SessionPerformanceMetrics | null;
  cascadeKey: string;
};

/**
 * Seçili grafik noktasının alt detay panosu (Alternatif 4 · İnce Tablo + Yoğunluk Çubuğu):
 * - Tek bir masterProgress shared value ile tüm satırlar senkron 120Hz UI thread'de akar.
 * - useLayoutEffect boyamadan önce başlar (sıfır 1-kare flaş, sıfır gecikme).
 * - SmoothAccordion / SoftPageReveal eğrisi (Easing.inOut(Easing.quad), -7px -> 0).
 */
export const SessionDetailPano = React.memo(function SessionDetailPano({
  point,
  metric,
  performance,
  cascadeKey,
}: SessionDetailPanoProps) {
  const reducedMotion = useReducedMotion();
  const masterProgress = useSharedValue(1);
  const prevKeyRef = useRef(cascadeKey);

  useLayoutEffect(() => {
    if (reducedMotion) {
      cancelAnimation(masterProgress);
      masterProgress.set(1);
      prevKeyRef.current = cascadeKey;
      return;
    }

    if (prevKeyRef.current === cascadeKey) {
      return;
    }
    prevKeyRef.current = cascadeKey;

    cancelAnimation(masterProgress);
    masterProgress.set(0);
    masterProgress.set(
      withTiming(1, {
        duration: 420,
        easing: SILKY_EASING,
      })
    );

    return () => {
      cancelAnimation(masterProgress);
    };
  }, [cascadeKey, masterProgress, reducedMotion]);

  const table = useMemo(
    () => buildSessionDetailTable(point, metric, performance),
    [point, metric, performance]
  );

  const isPerf = metric === 'performance';

  return (
    <View style={styles.nodeDetailPano}>
      <CascadeSlot
        masterProgress={masterProgress}
        startAt={0}
        endAt={0.55}
        reducedMotion={reducedMotion}
      >
        <View style={styles.headerRow}>
          <View style={styles.dateWrapper}>
            <CalendarIcon size={15} color={C.violet} />
            <Text style={styles.dateText}>{point.dateStr}</Text>
          </View>
          <Text
            style={[
              styles.summaryText,
              table.isBodyweight
                ? styles.summaryTextBodyweight
                : isPerf
                  ? styles.summaryTextPerf
                  : styles.summaryTextDefault,
            ]}
          >
            {table.summaryLabel}
          </Text>
        </View>
      </CascadeSlot>

      <CascadeSlot
        masterProgress={masterProgress}
        startAt={0.1}
        endAt={0.66}
        reducedMotion={reducedMotion}
      >
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.colHeaderText, styles.colSet]}>SET</Text>
          <Text style={[styles.colHeaderText, styles.colMain]}>AĞIRLIK</Text>
          <Text style={[styles.colHeaderText, styles.colReps, styles.textCenter]}>
            TEKRAR
          </Text>
          <Text style={[styles.colHeaderText, styles.colMetric, styles.textRight]}>
            {table.fourthColumnHeader}
          </Text>
        </View>
      </CascadeSlot>

      <View style={styles.rowsList}>
        {table.rows.map((row, idx) => {
          const startAt = Math.min(0.16 + idx * 0.07, 0.48);
          const endAt = Math.min(startAt + 0.46, 1);
          const barWidth: DimensionValue = `${row.barPercent}%`;
          const barBg = row.isBest
            ? isPerf
              ? 'rgba(56, 189, 248, 0.17)'
              : 'rgba(139, 92, 246, 0.18)'
            : isPerf
              ? 'rgba(56, 189, 248, 0.07)'
              : 'rgba(139, 92, 246, 0.07)';

          return (
            <CascadeSlot
              key={`${row.setNumber}-${idx}`}
              masterProgress={masterProgress}
              startAt={startAt}
              endAt={endAt}
              reducedMotion={reducedMotion}
            >
              <View style={styles.tableRow}>
                {row.barPercent > 0 ? (
                  <View
                    pointerEvents="none"
                    style={[styles.rowIntensityBar, { width: barWidth, backgroundColor: barBg }]}
                  />
                ) : null}

                <Text
                  style={[
                    styles.setIndexText,
                    styles.colSet,
                    row.isBest && (isPerf ? styles.textCyanSoft : styles.textVioletSoft),
                  ]}
                >
                  {row.setNumber}
                </Text>

                <Text
                  style={[
                    row.isBodyweightRow ? styles.bodyweightValueText : styles.primaryValueText,
                    styles.colMain,
                    !row.isBodyweightRow && row.isBest && styles.textWhite,
                  ]}
                >
                  {row.weightLabel}
                </Text>
                <Text style={[styles.repsValueText, styles.colReps, styles.textCenter]}>
                  {row.repsLabel}
                </Text>

                <Text
                  style={[
                    styles.metricValueText,
                    styles.colMetric,
                    styles.textRight,
                    row.rirTone === 'hard'
                      ? styles.rirHardText
                      : row.rirTone === 'moderate'
                        ? row.isBest
                          ? isPerf
                            ? styles.rirModerateBestPerfText
                            : styles.rirModerateBestDefaultText
                          : styles.rirModerateText
                        : row.rirTone === 'easy'
                          ? styles.rirEasyText
                          : styles.rirNoneText,
                  ]}
                >
                  {row.metricValueLabel}
                </Text>
              </View>
            </CascadeSlot>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  nodeDetailPano: {
    marginTop: 12,
    marginBottom: 6,
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#0F1528',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.28)',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  dateWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 1,
  },
  dateText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 0.15,
  },
  summaryText: {
    fontSize: 11.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  summaryTextDefault: {
    color: '#C4B5FD',
  },
  summaryTextPerf: {
    color: '#38BDF8',
  },
  summaryTextBodyweight: {
    color: '#34D399',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 6,
  },
  colHeaderText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  rowsList: {
    gap: 5,
  },
  tableRow: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  rowIntensityBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 10,
  },
  colSet: {
    width: 32,
  },
  colMain: {
    flex: 1,
  },
  colReps: {
    width: 66,
  },
  colMetric: {
    width: 58,
  },
  textCenter: {
    textAlign: 'center',
  },
  textRight: {
    textAlign: 'right',
  },
  setIndexText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    fontVariant: ['tabular-nums'],
  },
  primaryValueText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#E2E8F0',
    fontVariant: ['tabular-nums'],
  },
  bodyweightValueText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#34D399',
    fontVariant: ['tabular-nums'],
  },
  repsValueText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#34D399',
    fontVariant: ['tabular-nums'],
  },
  metricValueText: {
    fontSize: 12.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  rirHardText: {
    color: '#FBBF24',
    fontWeight: '800',
  },
  rirModerateText: {
    color: '#E2E8F0',
    fontWeight: '700',
  },
  rirModerateBestDefaultText: {
    color: '#DDD6FE',
    fontWeight: '700',
  },
  rirModerateBestPerfText: {
    color: '#7DD3FC',
    fontWeight: '700',
  },
  rirEasyText: {
    color: '#94A3B8',
    fontWeight: '600',
  },
  rirNoneText: {
    color: '#64748B',
    fontWeight: '600',
  },
  textWhite: {
    color: '#FFFFFF',
  },
  textVioletSoft: {
    color: '#C4B5FD',
  },
  textCyanSoft: {
    color: '#7DD3FC',
  },
});
