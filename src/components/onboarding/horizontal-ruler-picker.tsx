import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

const TICK_SPACING = 12;

type Props = {
  min: number;
  max: number;
  step?: number;
  majorStep?: number;
  value: number;
  unitLabel: string;
  onChange: (nextValue: number) => void;
  formatValue?: (value: number) => string;
  formatTickLabel?: (value: number) => string;
  accentColor?: string;
};

function roundToStepPrecision(raw: number, step: number): number {
  const decimals = step < 1 ? 1 : 0;
  const factor = Math.pow(10, decimals);
  return Math.round(raw * factor) / factor;
}

export function HorizontalRulerPicker({
  min,
  max,
  step = 1,
  majorStep = 5,
  value,
  unitLabel,
  onChange,
  formatValue,
  formatTickLabel,
  accentColor = '#C084FC',
}: Props) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const isDraggingRef = useRef(false);
  const didInitialScrollRef = useRef(false);
  const [containerWidth, setContainerWidth] = useState(0);

  const totalSteps = useMemo(
    () => Math.max(1, Math.round((max - min) / step)),
    [min, max, step],
  );

  const clampedValue = useMemo(() => {
    const clamped = Math.min(max, Math.max(min, value));
    const idx = Math.round((clamped - min) / step);
    return roundToStepPrecision(min + idx * step, step);
  }, [min, max, step, value]);

  const currentIndex = useMemo(
    () => Math.min(totalSteps, Math.max(0, Math.round((clampedValue - min) / step))),
    [clampedValue, min, step, totalSteps],
  );

  const ticks = useMemo(() => {
    const items: number[] = [];
    for (let i = 0; i <= totalSteps; i += 1) {
      items.push(roundToStepPrecision(min + i * step, step));
    }
    return items;
  }, [min, step, totalSteps]);

  const sidePadding = containerWidth > 0 ? Math.max(0, (containerWidth - TICK_SPACING) / 2) : 0;

  useEffect(() => {
    if (containerWidth <= 0) return;
    if (!didInitialScrollRef.current) {
      didInitialScrollRef.current = true;
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({
          x: currentIndex * TICK_SPACING,
          animated: false,
        });
      });
    }
  }, [containerWidth, currentIndex]);

  const commitOffset = useCallback(
    (offsetX: number) => {
      const idx = Math.min(totalSteps, Math.max(0, Math.round(offsetX / TICK_SPACING)));
      const nextVal = roundToStepPrecision(min + idx * step, step);
      if (Math.abs(nextVal - clampedValue) > 1e-6) {
        onChange(nextVal);
      }
    },
    [clampedValue, min, onChange, step, totalSteps],
  );

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!isDraggingRef.current) return;
      commitOffset(event.nativeEvent.contentOffset.x);
    },
    [commitOffset],
  );

  const handleScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      isDraggingRef.current = false;
      commitOffset(event.nativeEvent.contentOffset.x);
    },
    [commitOffset],
  );

  const adjustByStep = (deltaSteps: number) => {
    const nextIdx = Math.min(totalSteps, Math.max(0, currentIndex + deltaSteps));
    const nextVal = roundToStepPrecision(min + nextIdx * step, step);
    onChange(nextVal);
    scrollRef.current?.scrollTo({
      x: nextIdx * TICK_SPACING,
      animated: true,
    });
  };

  const displayText = formatValue
    ? formatValue(clampedValue)
    : step < 1
      ? clampedValue.toFixed(1)
      : String(Math.round(clampedValue));

  const majorEveryIndices = Math.max(1, Math.round(majorStep / step));

  return (
    <View style={styles.wrapper}>
      {/* Büyük Sayısal Değer & Adım Kontrolü */}
      <View style={styles.readoutRow}>
        <TouchableOpacity
          onPress={() => adjustByStep(-1)}
          disabled={currentIndex <= 0}
          style={[styles.stepBtn, currentIndex <= 0 && styles.stepBtnDisabled]}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Azalt"
        >
          <Text style={styles.stepBtnText}>−</Text>
        </TouchableOpacity>

        <View style={styles.valueWrap}>
          <Text style={[styles.valueNumber, { color: accentColor }]}>{displayText}</Text>
          <Text style={styles.unitLabel}>{unitLabel}</Text>
        </View>

        <TouchableOpacity
          onPress={() => adjustByStep(1)}
          disabled={currentIndex >= totalSteps}
          style={[styles.stepBtn, currentIndex >= totalSteps && styles.stepBtnDisabled]}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Artır"
        >
          <Text style={styles.stepBtnText}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Yatay Cetvel */}
      <View
        style={styles.rulerCard}
        onLayout={(event) => {
          const width = Math.round(event.nativeEvent.layout.width);
          if (width > 0 && width !== containerWidth) {
            setContainerWidth(width);
          }
        }}
      >
        <View pointerEvents="none" style={styles.centerIndicatorWrap}>
          <View style={[styles.centerNeedle, { backgroundColor: accentColor }]} />
        </View>

        {containerWidth > 0 ? (
          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={TICK_SPACING}
            decelerationRate="fast"
            scrollEventThrottle={16}
            bounces={false}
            contentContainerStyle={{
              paddingHorizontal: sidePadding,
              alignItems: 'flex-start',
            }}
            onScrollBeginDrag={() => {
              isDraggingRef.current = true;
            }}
            onScroll={handleScroll}
            onMomentumScrollEnd={handleScrollEnd}
            onScrollEndDrag={(e) => {
              const vel = Math.abs(e.nativeEvent.velocity?.x ?? 0);
              if (vel < 0.05) {
                handleScrollEnd(e);
              }
            }}
          >
            {ticks.map((tickValue, index) => {
              const isMajor = index % majorEveryIndices === 0;
              const isMid = !isMajor && index % Math.max(1, Math.floor(majorEveryIndices / 2)) === 0;
              const isNearCenter = Math.abs(index - currentIndex) <= 1;
              const labelText = isMajor
                ? formatTickLabel
                  ? formatTickLabel(tickValue)
                  : step < 1 && tickValue % 1 !== 0
                    ? tickValue.toFixed(1)
                    : String(Math.round(tickValue))
                : '';

              return (
                <View key={index} style={styles.tickColumn}>
                  <View style={styles.tickTrack}>
                    <View
                      style={[
                        styles.tickLine,
                        isMajor
                          ? styles.tickMajor
                          : isMid
                            ? styles.tickMedium
                            : styles.tickMinor,
                        isNearCenter && styles.tickNearCenter,
                      ]}
                    />
                  </View>
                  {isMajor ? (
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.tickLabel,
                        index === currentIndex && { color: accentColor, fontWeight: '800' },
                      ]}
                    >
                      {labelText}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      <Text style={styles.dragHint}>Hassas ayar için cetveli sola veya sağa kaydır</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignItems: 'center',
  },
  readoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 14,
    marginBottom: 24,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#101524',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.35,
  },
  stepBtnText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#F8FAFC',
    lineHeight: 24,
  },
  valueWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
  },
  valueNumber: {
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  unitLabel: {
    fontSize: 20,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  rulerCard: {
    width: '100%',
    height: 112,
    backgroundColor: '#0E1322',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  centerIndicatorWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 14,
    zIndex: 10,
  },
  centerNeedle: {
    width: 5,
    height: 60,
    borderRadius: 3,
  },
  tickColumn: {
    width: TICK_SPACING,
    height: 112,
    alignItems: 'center',
    paddingTop: 22,
  },
  tickTrack: {
    height: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tickLine: {
    width: 2,
    borderRadius: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.35)',
  },
  tickMajor: {
    height: 42,
    width: 2.2,
    backgroundColor: 'rgba(248, 250, 252, 0.72)',
  },
  tickMedium: {
    height: 28,
    backgroundColor: 'rgba(148, 163, 184, 0.55)',
  },
  tickMinor: {
    height: 18,
  },
  tickNearCenter: {
    backgroundColor: 'rgba(248, 250, 252, 0.85)',
  },
  tickLabel: {
    marginTop: 8,
    width: 44,
    textAlign: 'center',
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94A3B8',
  },
  dragHint: {
    marginTop: 12,
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
});
