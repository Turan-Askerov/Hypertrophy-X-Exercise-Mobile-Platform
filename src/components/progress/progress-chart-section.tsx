import React, { useCallback, useState } from 'react';
import { View } from 'react-native';

import { SessionDetailPano } from '@/components/progress/session-detail-pano';
import { SingleScreenProgressChart } from '@/components/progress/single-screen-progress-chart';
import type { DayChartSummary, PerformanceSeriesResult } from '@/lib/progress-chart';
import type { ProgressMetric } from '@/types/progress';

export type ProgressChartSectionProps = {
  points: readonly DayChartSummary[];
  metric: ProgressMetric;
  performanceSeries: PerformanceSeriesResult;
  width: number;
  revealKey: string;
  pointerEventsDisabled: boolean;
};

/**
 * Grafik ve alt seans detay panosu için izole state sarmalayıcısı.
 * Node seçimi / parmakla sürükleme yalnızca bu hafif alt ağacı günceller;
 * üstteki ProgressScreen (en iyi ilerlemeler, rekorlar, menüler) hiç yeniden render edilmez.
 */
export const ProgressChartSection = React.memo(function ProgressChartSection({
  points,
  metric,
  performanceSeries,
  width,
  revealKey,
  pointerEventsDisabled,
}: ProgressChartSectionProps) {
  const [selection, setSelection] = useState<{
    key: string;
    index: number | null;
    cascadeCount: number;
  }>({
    key: revealKey,
    index: null,
    cascadeCount: 0,
  });

  const currentIdx = selection.key === revealKey ? selection.index : null;
  const activeIndex =
    points.length === 0
      ? 0
      : currentIdx !== null && currentIdx >= 0 && currentIdx < points.length
        ? currentIdx
        : points.length - 1;
  const cascadeCount = selection.key === revealKey ? selection.cascadeCount : 0;

  const handleSelectIndex = useCallback(
    (idx: number, source?: 'tap' | 'scrub') => {
      setSelection((prev) => {
        const sameKey = prev.key === revealKey;
        const baseCascade = sameKey ? prev.cascadeCount : 0;
        const nextCascade = source === 'tap' ? baseCascade + 1 : baseCascade;
        if (sameKey && prev.index === idx && prev.cascadeCount === nextCascade) {
          return prev;
        }
        return {
          key: revealKey,
          index: idx,
          cascadeCount: nextCascade,
        };
      });
    },
    [revealKey]
  );

  const selectedPoint = points[activeIndex] ?? null;
  const selectedPerformance = performanceSeries.metrics[activeIndex] ?? null;

  return (
    <>
      <View pointerEvents={pointerEventsDisabled ? 'none' : 'auto'}>
        <SingleScreenProgressChart
          points={points}
          metric={metric}
          activeIndex={activeIndex}
          width={width}
          onSelectIndex={handleSelectIndex}
          revealKey={revealKey}
        />
      </View>

      {selectedPoint ? (
        <SessionDetailPano
          point={selectedPoint}
          metric={metric}
          performance={selectedPerformance}
          cascadeKey={`${revealKey}|${cascadeCount}`}
        />
      ) : null}
    </>
  );
});
