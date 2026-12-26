import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  FlatList,
  type LayoutChangeEvent,
  type ListRenderItemInfo,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

export type CalendarMonthPagerHandle = {
  scrollToIndex: (index: number) => void;
};

export type CalendarMonthPagerProps = {
  months: readonly string[];
  initialIndex: number;
  onIndexChange: (index: number) => void;
  renderMonth: (yearMonth: string) => React.ReactNode;
};

type CalendarMonthPageProps = {
  width: number;
  pageIndex: number;
  scrollX: Animated.Value;
  reducedMotion: boolean;
  children: React.ReactNode;
};

const CalendarMonthPage = React.memo(function CalendarMonthPage({
  width,
  pageIndex,
  scrollX,
  reducedMotion,
  children,
}: CalendarMonthPageProps) {
  if (reducedMotion || width <= 0) {
    return <View style={{ width }}>{children}</View>;
  }

  const inputRange = [(pageIndex - 1) * width, pageIndex * width, (pageIndex + 1) * width];
  const opacity = scrollX.interpolate({
    inputRange,
    outputRange: [0.45, 1, 0.45],
    extrapolate: 'clamp',
  });
  const scale = scrollX.interpolate({
    inputRange,
    outputRange: [0.955, 1, 0.955],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ width }}>
      <Animated.View style={{ opacity, transform: [{ scale }] }}>{children}</Animated.View>
    </View>
  );
});

/**
 * "Haftalık Program" ile birebir aynı native Animated.event geçişini kullanan,
 * açılışta sabit kapak (cover) gösterip Animated.FlatList tam ölçülen genişlikte
 * hedef aya oturduğunda (görünmezken) açılan sanal ay pager bileşeni.
 * Böylece Android'de 0. aydan hedef aya sert kayma asla görünmez.
 */
export const CalendarMonthPager = React.memo(
  forwardRef<CalendarMonthPagerHandle, CalendarMonthPagerProps>(function CalendarMonthPager(
    { months, initialIndex, onIndexChange, renderMonth },
    ref
  ) {
    const reducedMotion = useReducedMotion();
    const listRef = useRef<FlatList<string>>(null);

    const maxIndex = Math.max(0, months.length - 1);
    const clampedInitialIndex = Math.max(0, Math.min(maxIndex, initialIndex));
    const [mountInitialIndex] = useState<number>(clampedInitialIndex);

    const [pageWidth, setPageWidth] = useState<number>(0);
    const [isPagerReady, setIsPagerReady] = useState<boolean>(false);

    const pageWidthRef = useRef<number>(0);
    const isPagerReadyRef = useRef<boolean>(false);
    const readyScheduledRef = useRef<boolean>(false);
    const isMountedRef = useRef<boolean>(true);
    const raf1Ref = useRef<number | null>(null);
    const raf2Ref = useRef<number | null>(null);
    const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const currentIndexRef = useRef<number>(mountInitialIndex);

    const [scrollX] = useState(() => new Animated.Value(0));

    useEffect(() => {
      isMountedRef.current = true;
      return () => {
        isMountedRef.current = false;
        if (raf1Ref.current !== null) {
          cancelAnimationFrame(raf1Ref.current);
          raf1Ref.current = null;
        }
        if (raf2Ref.current !== null) {
          cancelAnimationFrame(raf2Ref.current);
          raf2Ref.current = null;
        }
        if (fallbackTimerRef.current !== null) {
          clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
      };
    }, []);

    const scheduleReady = useCallback(() => {
      if (readyScheduledRef.current || isPagerReadyRef.current || pageWidthRef.current <= 0) {
        return;
      }
      readyScheduledRef.current = true;

      const offset = currentIndexRef.current * pageWidthRef.current;
      listRef.current?.scrollToOffset({ offset, animated: false });
      scrollX.setValue(offset);

      raf1Ref.current = requestAnimationFrame(() => {
        raf1Ref.current = null;
        if (!isMountedRef.current || isPagerReadyRef.current) return;
        const settleOffset = currentIndexRef.current * pageWidthRef.current;
        listRef.current?.scrollToOffset({ offset: settleOffset, animated: false });
        scrollX.setValue(settleOffset);

        raf2Ref.current = requestAnimationFrame(() => {
          raf2Ref.current = null;
          if (!isMountedRef.current || isPagerReadyRef.current) return;
          isPagerReadyRef.current = true;
          setIsPagerReady(true);
        });
      });
    }, [scrollX]);

    useEffect(() => {
      if (pageWidth <= 0 || isPagerReady) return;
      fallbackTimerRef.current = setTimeout(() => {
        fallbackTimerRef.current = null;
        scheduleReady();
      }, 90);
      return () => {
        if (fallbackTimerRef.current !== null) {
          clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
      };
    }, [isPagerReady, pageWidth, scheduleReady]);

    useImperativeHandle(
      ref,
      () => ({
        scrollToIndex(targetIdx: number) {
          if (months.length === 0) return;
          const clamped = Math.max(0, Math.min(months.length - 1, targetIdx));
          currentIndexRef.current = clamped;
          if (pageWidthRef.current <= 0) return;
          if (!isPagerReadyRef.current) {
            isPagerReadyRef.current = true;
            setIsPagerReady(true);
          }
          const offset = clamped * pageWidthRef.current;
          if (reducedMotion) {
            scrollX.setValue(offset);
          }
          listRef.current?.scrollToOffset({
            offset,
            animated: !reducedMotion,
          });
        },
      }),
      [months.length, reducedMotion, scrollX]
    );

    const handleLayout = useCallback(
      (e: LayoutChangeEvent) => {
        const measured = Math.floor(e.nativeEvent.layout.width);
        if (measured <= 0) return;
        if (pageWidthRef.current === 0) {
          pageWidthRef.current = measured;
          scrollX.setValue(currentIndexRef.current * measured);
          setPageWidth(measured);
          return;
        }
        if (Math.abs(measured - pageWidthRef.current) <= 1) return;
        pageWidthRef.current = measured;
        setPageWidth(measured);
        const offset = currentIndexRef.current * measured;
        scrollX.setValue(offset);
        requestAnimationFrame(() => {
          if (!isMountedRef.current) return;
          listRef.current?.scrollToOffset({
            offset,
            animated: false,
          });
        });
      },
      [scrollX]
    );

    const handleContentSizeChange = useCallback(
      (contentWidth: number) => {
        if (contentWidth > 0 && pageWidthRef.current > 0 && !isPagerReadyRef.current) {
          scheduleReady();
        }
      },
      [scheduleReady]
    );

    const handleScroll = useMemo(
      () =>
        Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: Platform.OS !== 'web',
        }),
      [scrollX]
    );

    const handleMomentumScrollEnd = useCallback(
      (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (pageWidthRef.current <= 0 || months.length === 0) return;
        const x = e.nativeEvent.contentOffset.x;
        const nextIndex = Math.max(
          0,
          Math.min(months.length - 1, Math.round(x / pageWidthRef.current))
        );
        if (nextIndex !== currentIndexRef.current) {
          currentIndexRef.current = nextIndex;
          onIndexChange(nextIndex);
        }
      },
      [months.length, onIndexChange]
    );

    const keyExtractor = useCallback((yearMonth: string) => yearMonth, []);

    const getItemLayout = useCallback(
      (_data: ArrayLike<string> | null | undefined, index: number) => ({
        length: pageWidth,
        offset: pageWidth * index,
        index,
      }),
      [pageWidth]
    );

    const renderItem = useCallback(
      ({ item, index }: ListRenderItemInfo<string>) => (
        <CalendarMonthPage
          width={pageWidth}
          pageIndex={index}
          scrollX={scrollX}
          reducedMotion={reducedMotion}
        >
          {renderMonth(item)}
        </CalendarMonthPage>
      ),
      [pageWidth, reducedMotion, renderMonth, scrollX]
    );

    const coverMonth = months[mountInitialIndex] ?? months[0];

    return (
      <View style={styles.container} onLayout={handleLayout}>
        {pageWidth <= 0 ? (
          coverMonth ? <View style={styles.coverStatic}>{renderMonth(coverMonth)}</View> : null
        ) : (
          <>
            <Animated.FlatList
              ref={listRef}
              style={isPagerReady ? styles.visiblePager : styles.hiddenPager}
              data={months}
              extraData={renderMonth}
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              getItemLayout={getItemLayout}
              initialScrollIndex={months.length > 0 ? mountInitialIndex : undefined}
              horizontal
              pagingEnabled
              scrollEnabled={months.length > 1}
              decelerationRate="normal"
              showsHorizontalScrollIndicator={false}
              nestedScrollEnabled
              directionalLockEnabled
              overScrollMode="never"
              scrollEventThrottle={16}
              windowSize={3}
              initialNumToRender={3}
              maxToRenderPerBatch={2}
              removeClippedSubviews={false}
              onContentSizeChange={handleContentSizeChange}
              onScroll={handleScroll}
              onMomentumScrollEnd={handleMomentumScrollEnd}
            />
            {!isPagerReady && coverMonth ? (
              <View style={styles.coverOverlay}>{renderMonth(coverMonth)}</View>
            ) : null}
          </>
        )}
      </View>
    );
  })
);

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    width: '100%',
  },
  coverStatic: {
    width: '100%',
  },
  coverOverlay: {
    ...StyleSheet.absoluteFill,
    opacity: 1,
  },
  hiddenPager: {
    opacity: 0,
  },
  visiblePager: {
    opacity: 1,
  },
});
