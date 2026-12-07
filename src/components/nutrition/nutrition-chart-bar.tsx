import React, { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

export type NutritionChartBarProps = {
  targetHeight: number;
  hasData: boolean;
  barWidth: number;
  activeMetricColor: string;
  isInspected: boolean;
  hasAnyInspected: boolean;
  chartHeight: number;
  horizontalHitSlop: number;
  index?: number;
  date?: string;
  onSelect?: (index: number, date: string) => void;
  onPress?: () => void;
};

/**
 * Beslenme istatistik grafiğindeki tekil çubuk bileşeni.
 * JS thread maliyetini sıfıra indirmek için saf hafif View katmanlarıyla çizilir.
 */
export const NutritionChartBar = React.memo(function NutritionChartBar({
  targetHeight,
  hasData,
  barWidth,
  activeMetricColor,
  isInspected,
  hasAnyInspected,
  chartHeight,
  horizontalHitSlop,
  index,
  date,
  onSelect,
  onPress,
}: NutritionChartBarProps) {
  const handlePress = useCallback(() => {
    if (onSelect && index !== undefined && date !== undefined) {
      onSelect(index, date);
    } else {
      onPress?.();
    }
  }, [onSelect, index, date, onPress]);

  const barFillColor = hasData ? activeMetricColor : `${activeMetricColor}36`;
  const pillOpacity = hasAnyInspected && !isInspected ? 0.38 : 1;

  return (
    <Pressable
      style={styles.barSlot}
      unstable_pressDelay={0}
      android_disableSound={true}
      hitSlop={{
        top: 25,
        bottom: 25,
        left: horizontalHitSlop,
        right: horizontalHitSlop,
      }}
      onPress={handlePress}
    >
      {/* Yalnızca seçili çubukta ince gösterge çizgisi ve üst nokta çizilir */}
      {isInspected && (
        <View
          pointerEvents="none"
          style={[
            styles.indicatorLine,
            {
              bottom: targetHeight,
              height: Math.max(0, chartHeight - targetHeight),
              backgroundColor: activeMetricColor,
            },
          ]}
        />
      )}

      <View
        style={[
          styles.barPill,
          {
            width: barWidth,
            height: targetHeight,
            backgroundColor: barFillColor,
            opacity: pillOpacity,
          },
        ]}
      />

      {isInspected && (
        <View
          pointerEvents="none"
          style={[
            styles.topCap,
            {
              bottom: Math.max(0, targetHeight - 2),
              width: barWidth + 4,
              backgroundColor: activeMetricColor,
            },
          ]}
        />
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  barSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  indicatorLine: {
    position: 'absolute',
    width: 1.5,
    opacity: 0.85,
  },
  barPill: {
    borderRadius: 999,
  },
  topCap: {
    position: 'absolute',
    height: 4,
    borderRadius: 2,
  },
});
