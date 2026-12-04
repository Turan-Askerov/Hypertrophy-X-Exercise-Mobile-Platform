import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Reanimated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export type NutritionChartBarProps = {
  targetHeight: number;
  hasData: boolean;
  barWidth: number;
  activeMetricColor: string;
  isInspected: boolean;
  hasAnyInspected: boolean;
  barAnim: SharedValue<number>;
  chartHeight: number;
  horizontalHitSlop: number;
  onPress: () => void;
};

const BAR_SELECT_EASING = Easing.bezier(0.22, 1, 0.36, 1);

/**
 * Beslenme istatistik grafiğindeki tekil çubuk bileşeni.
 * Seçili çubuğu kendi metrik renginde tutar ve diğer çubuklardan daha parlak gösterir.
 */
export const NutritionChartBar = React.memo(function NutritionChartBar({
  targetHeight,
  hasData,
  barWidth,
  activeMetricColor,
  isInspected,
  hasAnyInspected,
  barAnim,
  chartHeight,
  horizontalHitSlop,
  onPress,
}: NutritionChartBarProps) {
  const selectAnim = useSharedValue(isInspected ? 1 : 0);
  const dimAnim = useSharedValue(hasAnyInspected && !isInspected ? 0.38 : 1);

  useEffect(() => {
    selectAnim.set(
      withTiming(isInspected ? 1 : 0, {
        duration: isInspected ? 260 : 210,
        easing: BAR_SELECT_EASING,
      })
    );
  }, [isInspected, selectAnim]);

  useEffect(() => {
    dimAnim.set(
      withTiming(hasAnyInspected && !isInspected ? 0.38 : 1, {
        duration: 220,
        easing: BAR_SELECT_EASING,
      })
    );
  }, [hasAnyInspected, isInspected, dimAnim]);

  const indicatorLineStyle = useAnimatedStyle(() => {
    const s = selectAnim.get();
    return {
      opacity: interpolate(s, [0, 1], [0, 0.85]),
      transform: [{ scaleY: interpolate(s, [0, 1], [0.01, 1]) }],
    };
  });

  const barPillStyle = useAnimatedStyle(() => {
    const progress = barAnim.get();
    return {
      opacity: dimAnim.get(),
      transform: [
        { translateY: interpolate(progress, [0, 1], [targetHeight / 2, 0]) },
        { scaleY: interpolate(progress, [0, 1], [0, 1]) },
      ],
    };
  }, [targetHeight]);

  const topCapStyle = useAnimatedStyle(() => {
    const s = selectAnim.get();
    return {
      opacity: s,
      transform: [{ scale: interpolate(s, [0, 1], [0.25, 1]) }],
    };
  });

  const barFillColor = hasData ? activeMetricColor : `${activeMetricColor}36`;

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
      onPress={onPress}
    >
      {/* Çubuğun tepesine uzanan kendi renginde ince gösterge çizgisi */}
      <Reanimated.View
        pointerEvents="none"
        style={[
          styles.indicatorLine,
          {
            bottom: targetHeight,
            height: Math.max(0, chartHeight - targetHeight),
            backgroundColor: activeMetricColor,
          },
          indicatorLineStyle,
        ]}
      />

      {/* Seçiliyken kendi renginde daha parlak kalan çubuk */}
      <Reanimated.View
        style={[
          styles.barPill,
          {
            width: barWidth,
            height: targetHeight,
            backgroundColor: barFillColor,
            shadowColor: isInspected || hasData ? activeMetricColor : 'transparent',
            shadowOpacity: isInspected ? 0.95 : 0.25,
            shadowRadius: isInspected ? 7 : 2,
          },
          barPillStyle,
        ]}
      />

      {/* Seçili çubuğun tepesinde kendi renginde ince parlak nokta */}
      <Reanimated.View
        pointerEvents="none"
        style={[
          styles.topCap,
          {
            bottom: Math.max(0, targetHeight - 2),
            width: barWidth + 4,
            backgroundColor: activeMetricColor,
            shadowColor: activeMetricColor,
          },
          topCapStyle,
        ]}
      />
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
  },
  barPill: {
    borderRadius: 999,
    shadowOffset: { width: 0, height: 0 },
  },
  topCap: {
    position: 'absolute',
    height: 4,
    borderRadius: 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 5,
  },
});
