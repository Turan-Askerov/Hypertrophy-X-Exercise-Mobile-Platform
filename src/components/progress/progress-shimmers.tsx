import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { C, themeStyles } from '@/components/progress/progress-theme';

const NATIVE_DRIVER = Platform.OS !== 'web';

export function InstagramShimmerCards({
  pageWidth,
  shimmerAnim: externalShimmerAnim,
  showStatusRow = true,
}: {
  pageWidth: number;
  shimmerAnim?: Animated.Value;
  showStatusRow?: boolean;
}) {
  const [internalShimmerAnim] = useState(() => new Animated.Value(0));
  const activeShimmerAnim = externalShimmerAnim ?? internalShimmerAnim;

  useEffect(() => {
    if (externalShimmerAnim) return;
    const anim = Animated.loop(
      Animated.timing(internalShimmerAnim, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: NATIVE_DRIVER,
      })
    );
    anim.start();
    return () => anim.stop();
  }, [externalShimmerAnim, internalShimmerAnim]);

  const shimmerTranslateX = activeShimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-180, pageWidth + 180],
  });

  return (
    <View style={{ marginBottom: 12 }}>
      <View
        style={[
          themeStyles.impCompactListCard,
          { overflow: 'hidden', position: 'relative' },
        ]}
      >
        {[0, 1, 2].map((rowIdx) => (
          <View
            key={`imp-shimmer-${rowIdx}`}
            style={[styles.impShimmerRow, rowIdx === 2 && { borderBottomWidth: 0 }]}
          >
            <View style={{ flex: 1, gap: 6 }}>
              <View
                style={{
                  width: rowIdx === 1 ? '48%' : '58%',
                  height: 13,
                  borderRadius: 4,
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                }}
              />
              <View
                style={{
                  width: rowIdx === 2 ? '36%' : '44%',
                  height: 10,
                  borderRadius: 4,
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                }}
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View
                style={{
                  width: 56,
                  height: 12,
                  borderRadius: 4,
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                }}
              />
              <View
                style={{
                  width: 42,
                  height: 22,
                  borderRadius: 6,
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                }}
              />
            </View>
          </View>
        ))}

        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmerLightBeam,
            {
              transform: [{ translateX: shimmerTranslateX }, { skewX: '-20deg' }],
            },
          ]}
        >
          <Svg width="160" height="100%" viewBox="0 0 160 160" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="igShimmerBeam" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.04" />
                <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <Stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.04" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="160" height="160" fill="url(#igShimmerBeam)" />
          </Svg>
        </Animated.View>
      </View>

      {showStatusRow && (
        <View style={styles.shimmerStatusRow}>
          <ActivityIndicator size="small" color="#38BDF8" />
          <Text style={styles.shimmerStatusText}>Veriler yükleniyor...</Text>
        </View>
      )}
    </View>
  );
}

export function ChartAnalysisShimmer({
  pageWidth,
  shimmerAnim: externalShimmerAnim,
  showStatusRow = true,
}: {
  pageWidth: number;
  shimmerAnim?: Animated.Value;
  showStatusRow?: boolean;
}) {
  const [internalShimmerAnim] = useState(() => new Animated.Value(0));
  const activeShimmerAnim = externalShimmerAnim ?? internalShimmerAnim;

  useEffect(() => {
    if (externalShimmerAnim) return;
    const anim = Animated.loop(
      Animated.timing(internalShimmerAnim, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: NATIVE_DRIVER,
      })
    );
    anim.start();
    return () => anim.stop();
  }, [externalShimmerAnim, internalShimmerAnim]);

  const shimmerTranslateX = activeShimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-180, pageWidth + 180],
  });

  return (
    <View style={styles.chartShimmerWrapper}>
      <View style={styles.chartShimmerSurface}>
        <View style={styles.chartShimmerLegendRow}>
          <View style={styles.chartShimmerLegendItem}>
            <View style={styles.chartShimmerLegendDot} />
            <View style={[styles.chartShimmerLegendBar, { width: 112 }]} />
          </View>
          <View style={styles.chartShimmerLegendItem}>
            <View style={styles.chartShimmerLegendDot} />
            <View style={[styles.chartShimmerLegendBar, { width: 88 }]} />
          </View>
        </View>

        <View style={styles.chartShimmerPlotArea}>
          {[0, 1, 2, 3].map((idx) => (
            <View key={`guide-${idx}`} style={styles.chartShimmerGuideRow}>
              <View style={styles.chartShimmerYTick} />
              <View style={styles.chartShimmerGuideLine} />
            </View>
          ))}

          <View style={styles.chartShimmerWaveRow} pointerEvents="none">
            <View style={[styles.chartShimmerBar, { height: 28 }]} />
            <View style={[styles.chartShimmerBar, { height: 42 }]} />
            <View style={[styles.chartShimmerBar, { height: 36 }]} />
            <View style={[styles.chartShimmerBar, { height: 56 }]} />
            <View style={[styles.chartShimmerBar, { height: 68 }]} />
          </View>
        </View>

        <View style={styles.chartShimmerXAxisRow}>
          {[0, 1, 2, 3].map((idx) => (
            <View key={`xtick-${idx}`} style={styles.chartShimmerXTick} />
          ))}
        </View>

        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmerLightBeam,
            {
              transform: [{ translateX: shimmerTranslateX }, { skewX: '-20deg' }],
            },
          ]}
        >
          <Svg width="160" height="100%" viewBox="0 0 160 160" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="chartShimmerBeam" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.04" />
                <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <Stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.04" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="160" height="160" fill="url(#chartShimmerBeam)" />
          </Svg>
        </Animated.View>
      </View>

      {showStatusRow && (
        <View style={styles.shimmerStatusRow}>
          <ActivityIndicator size="small" color="#38BDF8" />
          <Text style={styles.shimmerStatusText}>Veriler yükleniyor...</Text>
        </View>
      )}
    </View>
  );
}

export function PersonalRecordsShimmer() {
  const [shimmerAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: NATIVE_DRIVER,
      })
    );
    anim.start();
    return () => anim.stop();
  }, [shimmerAnim]);

  const shimmerTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-180, 420],
  });

  return (
    <View style={styles.prShimmerContainer}>
      {[0, 1, 2].map((rowIdx) => (
        <View key={rowIdx} style={styles.prShimmerRow}>
          <View style={{ flex: 1, gap: 6 }}>
            <View
              style={{
                width: rowIdx === 0 ? '60%' : rowIdx === 1 ? '50%' : '65%',
                height: 13,
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                borderRadius: 4,
              }}
            />
            <View
              style={{
                width: rowIdx === 0 ? '40%' : rowIdx === 1 ? '35%' : '45%',
                height: 9,
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                borderRadius: 3,
              }}
            />
          </View>
          <View
            style={{
              width: 50,
              height: 14,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              borderRadius: 4,
            }}
          />
          <View
            style={{
              width: 40,
              height: 14,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              borderRadius: 4,
            }}
          />
        </View>
      ))}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerLightBeam,
          {
            transform: [{ translateX: shimmerTranslateX }, { skewX: '-20deg' }],
          },
        ]}
      >
        <Svg width="160" height="100%" viewBox="0 0 160 160" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id="prShimmerBeam" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <Stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.04" />
              <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.20" />
              <Stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.04" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="160" height="160" fill="url(#prShimmerBeam)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  impShimmerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  shimmerLightBeam: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 160,
  },
  shimmerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
    marginBottom: 4,
  },
  shimmerStatusText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  chartShimmerWrapper: {
    marginTop: 6,
  },
  chartShimmerSurface: {
    backgroundColor: '#12182B',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    paddingHorizontal: 12,
    paddingVertical: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  chartShimmerLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 12,
  },
  chartShimmerLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chartShimmerLegendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  chartShimmerLegendBar: {
    height: 9,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  chartShimmerPlotArea: {
    height: 146,
    justifyContent: 'space-between',
    paddingVertical: 8,
    position: 'relative',
  },
  chartShimmerGuideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chartShimmerYTick: {
    width: 28,
    height: 8,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  chartShimmerGuideLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  chartShimmerWaveRow: {
    position: 'absolute',
    left: 44,
    right: 12,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
  },
  chartShimmerBar: {
    width: 22,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  chartShimmerXAxisRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 42,
    paddingRight: 10,
    marginTop: 8,
  },
  chartShimmerXTick: {
    width: 36,
    height: 8,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  prShimmerContainer: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: C.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    overflow: 'hidden',
    position: 'relative',
    gap: 12,
  },
  prShimmerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.04)',
  },
});
