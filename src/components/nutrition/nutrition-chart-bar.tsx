import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet } from 'react-native';

export type NutritionChartBarProps = {
  targetHeight: number;
  hasData: boolean;
  barWidth: number;
  activeMetricColor: string;
  isInspected: boolean;
  hasAnyInspected: boolean;
  barAnim: Animated.Value;
  chartHeight: number;
  horizontalHitSlop: number;
  onPress: () => void;
};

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
  const useNative = Platform.OS !== 'web';
  const [selectAnim] = useState(() => new Animated.Value(isInspected ? 1 : 0));
  const [dimAnim] = useState(() =>
    new Animated.Value(hasAnyInspected && !isInspected ? 0.38 : 1)
  );

  useEffect(() => {
    selectAnim.stopAnimation();
    Animated.timing(selectAnim, {
      toValue: isInspected ? 1 : 0,
      duration: isInspected ? 260 : 210,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: useNative,
    }).start();
  }, [isInspected, selectAnim, useNative]);

  useEffect(() => {
    dimAnim.stopAnimation();
    Animated.timing(dimAnim, {
      toValue: hasAnyInspected && !isInspected ? 0.38 : 1,
      duration: 220,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: useNative,
    }).start();
  }, [hasAnyInspected, isInspected, dimAnim, useNative]);

  const translateY = useMemo(
    () =>
      barAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [targetHeight / 2, 0],
      }),
    [barAnim, targetHeight]
  );

  const scaleY = useMemo(
    () =>
      barAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
      }),
    [barAnim]
  );

  const lineOpacity = useMemo(
    () =>
      selectAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 0.85],
      }),
    [selectAnim]
  );

  const lineScaleY = useMemo(
    () =>
      selectAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.01, 1],
      }),
    [selectAnim]
  );

  const capScale = useMemo(
    () =>
      selectAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.25, 1],
      }),
    [selectAnim]
  );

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
      <Animated.View
        pointerEvents="none"
        style={[
          styles.indicatorLine,
          {
            bottom: targetHeight,
            height: Math.max(0, chartHeight - targetHeight),
            opacity: lineOpacity,
            backgroundColor: activeMetricColor,
            transform: [{ scaleY: lineScaleY }],
          },
        ]}
      />

      {/* Seçiliyken kendi renginde daha parlak kalan çubuk */}
      <Animated.View
        style={[
          styles.barPill,
          {
            width: barWidth,
            height: targetHeight,
            backgroundColor: barFillColor,
            shadowColor: isInspected || hasData ? activeMetricColor : 'transparent',
            shadowOpacity: isInspected ? 0.95 : 0.25,
            shadowRadius: isInspected ? 7 : 2,
            opacity: dimAnim,
            transform: [{ translateY }, { scaleY }],
          },
        ]}
      />

      {/* Seçili çubuğun tepesinde kendi renginde ince parlak nokta */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.topCap,
          {
            bottom: Math.max(0, targetHeight - 2),
            width: barWidth + 4,
            backgroundColor: activeMetricColor,
            shadowColor: activeMetricColor,
            opacity: selectAnim,
            transform: [{ scale: capScale }],
          },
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
