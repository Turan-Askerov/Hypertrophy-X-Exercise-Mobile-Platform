import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  type LayoutChangeEvent,
  type ListRenderItemInfo,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { buildWeekRange } from '@/lib/calendar-months';
import {
  getMondayIso,
  getWeekDaysFromMonday,
} from '@/lib/nutrition';
import type { NutritionLog } from '@/types/nutrition';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SMOOTH_SCROLL_MAX_DISTANCE = 8;

type WeekDayStatusKind = 'success' | 'warning' | 'today' | 'dashed';

type WeekDayCellProps = {
  date: string;
  label: string;
  dayNum: number;
  isSelected: boolean;
  statusKind: WeekDayStatusKind;
  onSelect: (dateStr: string) => void;
};

const WeekDayCell = React.memo(function WeekDayCell({
  date,
  label,
  dayNum,
  isSelected,
  statusKind,
  onSelect,
}: WeekDayCellProps) {
  let circleStatusStyle: ViewStyle = styles.dayCircleDashed;
  let circleBgColor = 'transparent';

  if (statusKind === 'success') {
    circleStatusStyle = styles.dayCircleSuccess;
    if (isSelected) circleBgColor = 'rgba(16, 185, 129, 0.2)';
  } else if (statusKind === 'warning') {
    circleStatusStyle = styles.dayCircleWarning;
    if (isSelected) circleBgColor = 'rgba(245, 158, 11, 0.2)';
  } else if (statusKind === 'today') {
    circleStatusStyle = styles.dayCircleToday;
    if (isSelected) circleBgColor = 'rgba(192, 132, 252, 0.2)';
  } else if (isSelected) {
    circleBgColor = 'rgba(192, 132, 252, 0.15)';
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.weekDayCol,
        isSelected && styles.weekDayColSelected,
        pressed && { opacity: 0.78 },
      ]}
      onPress={() => onSelect(date)}
      android_disableSound={true}
    >
      <Text style={[styles.weekDayLabel, isSelected && styles.weekDayLabelSelected]}>
        {label}
      </Text>
      <View
        style={[
          styles.dayCircle,
          circleStatusStyle,
          { backgroundColor: circleBgColor },
        ]}
      >
        <Text
          style={[
            styles.dayCircleNum,
            isSelected && styles.dayCircleNumSelected,
          ]}
        >
          {dayNum}
        </Text>
      </View>
    </Pressable>
  );
});

type WeekStripPageProps = {
  mondayIso: string;
  activeDateInPage: string | null;
  todayIso: string;
  logMap: Map<string, NutritionLog>;
  minCalories: number;
  width: number;
  pageIndex: number;
  scrollX: Animated.Value;
  reducedMotion: boolean;
  onSelect: (dateStr: string) => void;
};

const WeekStripPage = React.memo(function WeekStripPage({
  mondayIso,
  activeDateInPage,
  todayIso,
  logMap,
  minCalories,
  width,
  pageIndex,
  scrollX,
  reducedMotion,
  onSelect,
}: WeekStripPageProps) {
  const days = useMemo(
    () => getWeekDaysFromMonday(mondayIso, activeDateInPage ?? '', todayIso),
    [mondayIso, activeDateInPage, todayIso]
  );

  const rowContent = (
    <View style={[styles.weekRow, { width }]}>
      {days.map((item) => {
        const log = logMap.get(item.date);
        const cal = log?.calories || 0;
        const hasLog = cal > 0 || (log?.protein || 0) > 0;
        const statusKind: WeekDayStatusKind = hasLog
          ? cal >= minCalories
            ? 'success'
            : 'warning'
          : item.isToday
          ? 'today'
          : 'dashed';

        return (
          <WeekDayCell
            key={item.date}
            date={item.date}
            label={item.label}
            dayNum={item.dayNum}
            isSelected={item.isSelected}
            statusKind={statusKind}
            onSelect={onSelect}
          />
        );
      })}
    </View>
  );

  if (reducedMotion || width <= 0) {
    return <View style={{ width }}>{rowContent}</View>;
  }

  const inputRange = [(pageIndex - 1) * width, pageIndex * width, (pageIndex + 1) * width];
  const opacity = scrollX.interpolate({
    inputRange,
    outputRange: [0.45, 1, 0.45],
    extrapolate: 'clamp',
  });
  const scale = scrollX.interpolate({
    inputRange,
    outputRange: [0.96, 1, 0.96],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ width }}>
      <Animated.View style={{ opacity, transform: [{ scale }] }}>{rowContent}</Animated.View>
    </View>
  );
});

export type WeekStripPagerProps = {
  selectedDate: string;
  todayIso: string;
  minDateIso?: string;
  logMap: Map<string, NutritionLog>;
  minCalories: number;
  estimatedWidth: number;
  onSelectDate: (dateStr: string) => void;
};

/**
 * Kayıt tarihinden (veya en eski kayıttan) bugünün haftasına kadar kısıtlanmış,
 * sabit indeksli, sanallaştırılmış yatay tarih şeridi.
 * - Kaydırma yalnızca haftaları gezdirir; alt pano kullanıcı güne dokunduğunda güncellenir.
 * - Kayan pencere/teleport olmadığı için yanlış hafta rakamları asla sıçramaz.
 * - "Haftalık Program" ve Takvim modalıyla aynı native Animated.event interpolasyonu.
 */
export const WeekStripPager = React.memo(function WeekStripPager({
  selectedDate,
  todayIso,
  minDateIso,
  logMap,
  minCalories,
  estimatedWidth,
  onSelectDate,
}: WeekStripPagerProps) {
  const reducedMotion = useReducedMotion();
  const listRef = useRef<FlatList<string>>(null);

  const todayMonday = useMemo(() => getMondayIso(todayIso), [todayIso]);
  const selectedMonday = getMondayIso(selectedDate);
  const minMonday = useMemo(() => {
    if (minDateIso && ISO_DATE_PATTERN.test(minDateIso)) {
      const m = getMondayIso(minDateIso);
      return m > todayMonday ? todayMonday : m;
    }
    return todayMonday;
  }, [minDateIso, todayMonday]);

  const weeks = useMemo(() => {
    const start = selectedMonday < minMonday ? selectedMonday : minMonday;
    const end = selectedMonday > todayMonday ? selectedMonday : todayMonday;
    return buildWeekRange(start, end);
  }, [minMonday, selectedMonday, todayMonday]);

  const [mountInitialIndex] = useState<number>(() => {
    const idx = weeks.indexOf(selectedMonday);
    return idx >= 0 ? idx : Math.max(0, weeks.length - 1);
  });

  const initialWidth = Math.max(280, Math.floor(estimatedWidth));
  const [pageWidth, setPageWidth] = useState<number>(initialWidth);
  const pageWidthRef = useRef(pageWidth);
  const currentIndexRef = useRef(mountInitialIndex);
  const prevSelectedMondayRef = useRef(selectedMonday);
  const prevWeeksStartRef = useRef(weeks[0]);
  const [scrollX] = useState(() => new Animated.Value(mountInitialIndex * initialWidth));

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const measured = Math.floor(e.nativeEvent.layout.width);
      if (measured <= 0 || Math.abs(measured - pageWidthRef.current) <= 1) return;
      pageWidthRef.current = measured;
      setPageWidth(measured);
      const offset = currentIndexRef.current * measured;
      scrollX.setValue(offset);
      requestAnimationFrame(() => {
        listRef.current?.scrollToOffset({
          offset,
          animated: false,
        });
      });
    },
    [scrollX]
  );

  // Dışarıdan tarih seçildiğinde (Tarih Seçimi modalı veya grafik barı) aktif haftaya hizala
  useEffect(() => {
    const weeksShifted = prevWeeksStartRef.current !== weeks[0];
    const selectedChanged = prevSelectedMondayRef.current !== selectedMonday;
    prevWeeksStartRef.current = weeks[0];
    prevSelectedMondayRef.current = selectedMonday;

    if (!selectedChanged && !weeksShifted) return;

    const targetIdx = weeks.indexOf(selectedMonday);
    if (targetIdx < 0) return;
    if (!weeksShifted && targetIdx === currentIndexRef.current) return;

    const shouldAnimate =
      !reducedMotion &&
      !weeksShifted &&
      Math.abs(targetIdx - currentIndexRef.current) <= SMOOTH_SCROLL_MAX_DISTANCE;

    currentIndexRef.current = targetIdx;
    const offset = targetIdx * pageWidthRef.current;
    if (!shouldAnimate) {
      scrollX.setValue(offset);
    }
    listRef.current?.scrollToOffset({
      offset,
      animated: shouldAnimate,
    });
    if (weeksShifted) {
      const raf = requestAnimationFrame(() => {
        listRef.current?.scrollToOffset({
          offset,
          animated: false,
        });
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [reducedMotion, scrollX, selectedMonday, weeks]);

  const handleScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
        useNativeDriver: Platform.OS !== 'web',
      }),
    [scrollX]
  );

  const handleMomentumScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (pageWidthRef.current <= 0 || weeks.length === 0) return;
      const x = e.nativeEvent.contentOffset.x;
      const nextIndex = Math.max(
        0,
        Math.min(weeks.length - 1, Math.round(x / pageWidthRef.current))
      );
      currentIndexRef.current = nextIndex;
    },
    [weeks.length]
  );

  const keyExtractor = useCallback((mondayIso: string) => mondayIso, []);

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
      <WeekStripPage
        mondayIso={item}
        activeDateInPage={item === selectedMonday ? selectedDate : null}
        todayIso={todayIso}
        logMap={logMap}
        minCalories={minCalories}
        width={pageWidth}
        pageIndex={index}
        scrollX={scrollX}
        reducedMotion={reducedMotion}
        onSelect={onSelectDate}
      />
    ),
    [
      logMap,
      minCalories,
      onSelectDate,
      pageWidth,
      reducedMotion,
      scrollX,
      selectedDate,
      selectedMonday,
      todayIso,
    ]
  );

  return (
    <View style={styles.weekContainer} onLayout={handleLayout}>
      <Animated.FlatList
        ref={listRef}
        data={weeks}
        extraData={renderItem}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        getItemLayout={getItemLayout}
        initialScrollIndex={weeks.length > 0 ? mountInitialIndex : undefined}
        horizontal
        pagingEnabled
        scrollEnabled={weeks.length > 1}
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
        onScroll={handleScroll}
        onMomentumScrollEnd={handleMomentumScrollEnd}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  weekContainer: {
    overflow: 'hidden',
    width: '100%',
    marginVertical: 14,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  weekDayCol: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 20,
    minWidth: 44,
  },
  weekDayColSelected: {
    backgroundColor: '#161E33',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.45)',
    paddingVertical: 8,
  },
  weekDayLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 6,
  },
  weekDayLabelSelected: {
    color: '#F8FAFC',
    fontWeight: '700',
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  dayCircleSuccess: {
    borderColor: '#10B981',
    borderStyle: 'solid',
  },
  dayCircleWarning: {
    borderColor: '#F59E0B',
    borderStyle: 'solid',
  },
  dayCircleToday: {
    borderColor: '#C084FC',
    borderStyle: 'solid',
  },
  dayCircleDashed: {
    borderColor: 'rgba(192, 132, 252, 0.45)',
    borderStyle: 'dashed',
  },
  dayCircleNum: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  dayCircleNumSelected: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
