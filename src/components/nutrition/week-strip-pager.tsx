import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';

import {
  getMondayIso,
  getMondayWeekdayIndex,
  getWeekDaysFromMonday,
  offsetIsoDate,
} from '@/lib/nutrition';
import type { NutritionLog } from '@/types/nutrition';

const WEEK_WINDOW_OFFSETS = [-2, -1, 0, 1, 2] as const;
const WEEK_ANCHOR_INDEX = 2;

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
  onSelect: (dateStr: string) => void;
};

const WeekStripPage = React.memo(function WeekStripPage({
  mondayIso,
  activeDateInPage,
  todayIso,
  logMap,
  minCalories,
  width,
  onSelect,
}: WeekStripPageProps) {
  const days = useMemo(
    () => getWeekDaysFromMonday(mondayIso, activeDateInPage ?? '', todayIso),
    [mondayIso, activeDateInPage, todayIso]
  );

  return (
    <View style={[styles.weekRow, { width }]}>
      {days.map((item, dayIdx) => {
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
            key={dayIdx}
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
});

export type WeekStripPagerProps = {
  selectedDate: string;
  todayIso: string;
  logMap: Map<string, NutritionLog>;
  minCalories: number;
  width: number;
  onContainerLayout: (e: LayoutChangeEvent) => void;
  onSelectDate: (dateStr: string) => void;
};

/**
 * 5 haftalık (35 hücre) yatay sayfalama çubuğu — sıfır JS worklet maliyeti.
 */
export const WeekStripPager = React.memo(function WeekStripPager({
  selectedDate,
  todayIso,
  logMap,
  minCalories,
  width,
  onContainerLayout,
  onSelectDate,
}: WeekStripPagerProps) {
  const weekScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const selectedMonday = getMondayIso(selectedDate);
  const weekdayIdx = getMondayWeekdayIndex(selectedDate);
  const [anchorMonday, setAnchorMonday] = useState<string>(() => selectedMonday);

  const pages = useMemo(
    () => WEEK_WINDOW_OFFSETS.map((off) => offsetIsoDate(anchorMonday, off * 7)),
    [anchorMonday]
  );

  const rawPageIdx = pages.indexOf(selectedMonday);
  useEffect(() => {
    if (rawPageIdx === -1) {
      setAnchorMonday(selectedMonday);
    }
  }, [rawPageIdx, selectedMonday]);

  const resolvedPageIdx = rawPageIdx >= 0 ? rawPageIdx : WEEK_ANCHOR_INDEX;

  useEffect(() => {
    if (width <= 0) return;
    weekScrollRef.current?.scrollTo({
      x: resolvedPageIdx * width,
      animated: false,
    });
  }, [resolvedPageIdx, width, anchorMonday]);

  const handleMomentumScrollEnd = useCallback(
    (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      if (width <= 0) return;
      const offsetX = e.nativeEvent.contentOffset.x;
      const snappedIdx = Math.max(
        0,
        Math.min(pages.length - 1, Math.round(offsetX / width))
      );
      if (snappedIdx === resolvedPageIdx) return;

      const targetMonday = pages[snappedIdx];
      const nextDate = offsetIsoDate(targetMonday, weekdayIdx);
      if (snappedIdx === 0 || snappedIdx === pages.length - 1) {
        setAnchorMonday(targetMonday);
      }
      onSelectDate(nextDate);
    },
    [width, pages, resolvedPageIdx, weekdayIdx, onSelectDate]
  );

  return (
    <View style={styles.weekContainer} onLayout={onContainerLayout}>
      <ScrollView
        ref={weekScrollRef}
        horizontal
        pagingEnabled={true}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        nestedScrollEnabled={true}
        directionalLockEnabled={true}
        overScrollMode="never"
        scrollEventThrottle={16}
        contentOffset={{ x: resolvedPageIdx * width, y: 0 }}
        onMomentumScrollEnd={handleMomentumScrollEnd}
      >
        {pages.map((mondayIso) => (
          <WeekStripPage
            key={mondayIso}
            mondayIso={mondayIso}
            activeDateInPage={mondayIso === selectedMonday ? selectedDate : null}
            todayIso={todayIso}
            logMap={logMap}
            minCalories={minCalories}
            width={width}
            onSelect={onSelectDate}
          />
        ))}
      </ScrollView>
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
