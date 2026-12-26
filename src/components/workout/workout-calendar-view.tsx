import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { FutureDateModal } from '@/components/ui/alert-panels';
import {
  CalendarMonthPager,
  type CalendarMonthPagerHandle,
} from '@/components/ui/calendar-month-pager';
import { Radius } from '@/constants/theme';
import {
  addMonths,
  buildMonthRange,
  buildMonthSlots42,
  chunkIntoWeeks,
} from '@/lib/calendar-months';
import { formatTrDate } from '@/lib/rpe';

export type WorkoutCalendarViewProps = {
  selectedDate: string; // ISO "YYYY-MM-DD"
  workoutDatesSet?: Set<string>;
  minDateIso?: string; // ISO "YYYY-MM-DD"
  onSelect: (dateIso: string) => void;
  title?: string;
};

function CalendarIcon({ size = 16, color = '#C084FC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </Svg>
  );
}

function formatMonthTR(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const months = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
  ];
  return `${months[m - 1]} ${y}`;
}

const EMPTY_DATE_SET = new Set<string>();
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export function WorkoutCalendarView({
  selectedDate,
  workoutDatesSet = EMPTY_DATE_SET,
  minDateIso,
  onSelect,
  title = 'Hangi Günün Antrenmanı?',
}: WorkoutCalendarViewProps) {
  const pagerRef = useRef<CalendarMonthPagerHandle>(null);
  const todayIso = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const yesterdayIso = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const badgeLabel = useMemo(() => {
    if (!selectedDate) return '—';
    if (selectedDate === yesterdayIso) return 'Dün';
    if (selectedDate === todayIso) return 'Bugün';
    return formatTrDate(selectedDate);
  }, [selectedDate, yesterdayIso, todayIso]);

  const [futureModalOpen, setFutureModalOpen] = useState(false);

  const handleSelectDay = useCallback(
    (cellIso: string) => {
      if (cellIso > todayIso) {
        setFutureModalOpen(true);
        return;
      }
      onSelect(cellIso);
    },
    [onSelect, todayIso]
  );

  const maxMonth = todayIso.slice(0, 7);
  const minMonth = useMemo(() => {
    const validMin =
      minDateIso && ISO_DATE_PATTERN.test(minDateIso) ? minDateIso.slice(0, 7) : undefined;
    const validSelected =
      selectedDate && ISO_DATE_PATTERN.test(selectedDate) ? selectedDate.slice(0, 7) : undefined;
    if (validMin && validSelected && validSelected < validMin) {
      return validSelected;
    }
    return validMin;
  }, [minDateIso, selectedDate]);

  const months = useMemo(() => {
    const effectiveMin = minMonth ?? addMonths(maxMonth, -24);
    return buildMonthRange(effectiveMin, maxMonth);
  }, [minMonth, maxMonth]);

  const resolveIndexForMonth = useCallback(
    (month: string) => {
      const idx = months.indexOf(month);
      if (idx >= 0) return idx;
      if (month < months[0]) return 0;
      return Math.max(0, months.length - 1);
    },
    [months]
  );

  const [activeMonthIndex, setActiveMonthIndex] = useState<number>(() => {
    const initial =
      selectedDate && ISO_DATE_PATTERN.test(selectedDate) ? selectedDate.slice(0, 7) : maxMonth;
    const clamped = initial > maxMonth ? maxMonth : initial;
    return resolveIndexForMonth(clamped);
  });

  const safeIndex = Math.max(0, Math.min(months.length - 1, activeMonthIndex));
  const viewMonth = months[safeIndex] ?? maxMonth;
  const canGoPrev = safeIndex > 0;
  const canGoNext = safeIndex < months.length - 1;

  const handlePrev = useCallback(() => {
    const nextIdx = Math.max(0, safeIndex - 1);
    if (nextIdx === safeIndex) return;
    setActiveMonthIndex(nextIdx);
    pagerRef.current?.scrollToIndex(nextIdx);
  }, [safeIndex]);

  const handleNext = useCallback(() => {
    const nextIdx = Math.min(months.length - 1, safeIndex + 1);
    if (nextIdx === safeIndex) return;
    setActiveMonthIndex(nextIdx);
    pagerRef.current?.scrollToIndex(nextIdx);
  }, [months.length, safeIndex]);

  const renderMonth = useCallback(
    (yearMonth: string) => {
      const weeks = chunkIntoWeeks(buildMonthSlots42(yearMonth));
      return (
        <View style={styles.grid}>
          {weeks.map((week, weekIdx) => (
            <View key={`week-${yearMonth}-${weekIdx}`} style={styles.weekRow}>
              {week.map((day, dayIdx) => {
                if (day === null) {
                  return (
                    <View key={`empty-${weekIdx}-${dayIdx}`} style={styles.cellCol}>
                      <View style={styles.cellBtn} />
                    </View>
                  );
                }

                const dayStr = String(day).padStart(2, '0');
                const cellIso = `${yearMonth}-${dayStr}`;
                const isSelected = cellIso === selectedDate;
                const isToday = cellIso === todayIso;
                const isFuture = cellIso > todayIso;
                const hasWorkout = workoutDatesSet.has(cellIso);

                return (
                  <View key={cellIso} style={styles.cellCol}>
                    <TouchableOpacity
                      style={[styles.cellBtn, isSelected && styles.cellSelected]}
                      onPress={() => handleSelectDay(cellIso)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.cellText,
                          isToday && styles.cellTextToday,
                          isFuture && styles.cellTextFuture,
                          isSelected && styles.cellTextSelected,
                        ]}
                      >
                        {day}
                      </Text>

                      {(hasWorkout || isToday) && (
                        <View style={styles.dotsContainer}>
                          {hasWorkout && <View style={styles.workoutDot} />}
                          {isToday && !hasWorkout && <View style={styles.todayDot} />}
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      );
    },
    [handleSelectDay, selectedDate, todayIso, workoutDatesSet]
  );

  return (
    <View style={styles.container}>
      {/* Başlık Satırı */}
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={styles.iconBox}>
            <CalendarIcon size={16} color="#C084FC" />
          </View>
          <Text style={styles.titleText}>{title}</Text>
        </View>

        <View style={styles.selectedBadge}>
          <Text style={styles.selectedBadgeText}>{badgeLabel}</Text>
        </View>
      </View>

      {/* Ay Değiştirme Çubuğu */}
      <View style={styles.navRow}>
        <TouchableOpacity
          onPress={handlePrev}
          disabled={!canGoPrev}
          style={[styles.navBtn, !canGoPrev && styles.navBtnDisabled]}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.navArrow, !canGoPrev && styles.navArrowDisabled]}>‹</Text>
        </TouchableOpacity>

        <Text style={styles.monthLabel}>{formatMonthTR(viewMonth)}</Text>

        <TouchableOpacity
          onPress={handleNext}
          disabled={!canGoNext}
          style={[styles.navBtn, !canGoNext && styles.navBtnDisabled]}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.navArrow, !canGoNext && styles.navArrowDisabled]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Hafta Günleri Başlıkları (7 eşit flex kolon) */}
      <View style={styles.weekdaysRow}>
        {WEEKDAYS.map((day) => (
          <View key={day} style={styles.weekdayCol}>
            <Text style={styles.weekdayName}>{day}</Text>
          </View>
        ))}
      </View>

      {/* Haftalık Program tarzı yatay paging FlatList */}
      <CalendarMonthPager
        ref={pagerRef}
        months={months}
        initialIndex={safeIndex}
        onIndexChange={setActiveMonthIndex}
        renderMonth={renderMonth}
      />

      {futureModalOpen ? (
        <FutureDateModal visible onClose={() => setFutureModalOpen(false)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0D111E',
    borderRadius: Radius.xl,
    borderWidth: 1.8,
    borderColor: 'rgba(168, 85, 247, 0.4)',
    padding: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(168, 85, 247, 0.15)',
    borderWidth: 1.5,
    borderColor: '#C084FC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  selectedBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 8,
    backgroundColor: 'rgba(168, 85, 247, 0.16)',
    borderWidth: 1.5,
    borderColor: '#C084FC',
  },
  selectedBadgeText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#E9D5FF',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  navBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(168, 85, 247, 0.12)',
    borderWidth: 1.2,
    borderColor: 'rgba(168, 85, 247, 0.35)',
  },
  navBtnDisabled: {
    opacity: 0.3,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  navArrow: {
    fontSize: 16,
    color: '#E9D5FF',
    fontWeight: '900',
  },
  navArrowDisabled: {
    color: '#64748B',
  },
  monthLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  weekdaysRow: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 6,
  },
  weekdayCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayName: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  grid: {
    width: '100%',
  },
  weekRow: {
    flexDirection: 'row',
    width: '100%',
  },
  cellCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 3,
  },
  cellBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  cellSelected: {
    backgroundColor: 'rgba(168, 85, 247, 0.35)',
    borderWidth: 2,
    borderColor: '#C084FC',
  },
  cellText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  cellTextToday: {
    color: '#C084FC',
    fontWeight: '900',
  },
  cellTextFuture: {
    color: '#475569',
  },
  cellTextSelected: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2.5,
  },
  workoutDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#10B981',
  },
  todayDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#C084FC',
  },
});
