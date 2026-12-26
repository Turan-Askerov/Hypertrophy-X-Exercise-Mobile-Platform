import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { CalendarIcon } from '@/components/nutrition/nutrition-theme';
import {
  CalendarMonthPager,
  type CalendarMonthPagerHandle,
} from '@/components/ui/calendar-month-pager';
import { Radius } from '@/constants/theme';
import {
  buildMonthRange,
  buildMonthSlots42,
  chunkIntoWeeks,
} from '@/lib/calendar-months';
import { formatMonthTR } from '@/lib/nutrition';
import { formatTrDate } from '@/lib/rpe';
import type { NutritionLog } from '@/types/nutrition';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type NutriCalendarModalProps = {
  visible: boolean;
  selectedDate: string;
  todayIso: string;
  minDateIso?: string;
  logMap: Map<string, NutritionLog>;
  minCalories: number;
  onSelect: (dateStr: string) => void;
  onClose: () => void;
};

function resolveInitialCalendarMonth(
  selectedDate: string,
  todayIso: string,
  logMap: Map<string, NutritionLog>,
  minMonth?: string
): string {
  const todayMonth = todayIso.slice(0, 7);
  const clamp = (m: string) => {
    if (m > todayMonth) return todayMonth;
    if (minMonth && m < minMonth) return minMonth;
    return m;
  };
  if (selectedDate) {
    return clamp(selectedDate.slice(0, 7));
  }
  if (logMap.size > 0) {
    let latestDate = '';
    for (const dateKey of logMap.keys()) {
      if (dateKey > latestDate) latestDate = dateKey;
    }
    if (latestDate) {
      return clamp(latestDate.slice(0, 7));
    }
  }
  return todayMonth;
}

function getYesterdayIso(todayIso: string): string {
  const [y, m, d] = todayIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Beslenme tarih seçimi panosu ("Hangi Günün Antrenmanı?" tasarımı ve
 * "Haftalık Program" yatay pager animasyonuyla birebir uyumlu).
 */
export function NutriCalendarModal({
  visible,
  selectedDate,
  todayIso,
  minDateIso,
  logMap,
  minCalories,
  onSelect,
  onClose,
}: NutriCalendarModalProps) {
  const reducedMotion = useReducedMotion();
  const pagerRef = useRef<CalendarMonthPagerHandle>(null);
  const todayMonth = todayIso.slice(0, 7);
  const selectedMonth = selectedDate ? selectedDate.slice(0, 7) : todayMonth;
  const minMonth = useMemo(() => {
    if (minDateIso && ISO_DATE_PATTERN.test(minDateIso)) {
      const m = minDateIso.slice(0, 7);
      return m > todayMonth ? todayMonth : m;
    }
    return todayMonth;
  }, [minDateIso, todayMonth]);

  const months = useMemo(() => {
    let earliest = minMonth;
    if (selectedMonth < earliest) earliest = selectedMonth;
    return buildMonthRange(earliest, todayMonth);
  }, [minMonth, selectedMonth, todayMonth]);

  const resolveIndexForMonth = useCallback(
    (month: string) => {
      const idx = months.indexOf(month);
      if (idx >= 0) return idx;
      if (month < months[0]) return 0;
      return Math.max(0, months.length - 1);
    },
    [months]
  );

  const [activeMonthIndex, setActiveMonthIndex] = useState<number>(() =>
    resolveIndexForMonth(resolveInitialCalendarMonth(selectedDate, todayIso, logMap, minMonth))
  );
  const [prevVisible, setPrevVisible] = useState(visible);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      const targetMonth = resolveInitialCalendarMonth(selectedDate, todayIso, logMap, minMonth);
      setActiveMonthIndex(resolveIndexForMonth(targetMonth));
    }
  }

  const safeIndex = Math.max(0, Math.min(months.length - 1, activeMonthIndex));
  const viewMonth = months[safeIndex] ?? todayMonth;
  const canGoPrev = safeIndex > 0;
  const canGoNext = safeIndex < months.length - 1;

  const yesterdayIso = useMemo(() => getYesterdayIso(todayIso), [todayIso]);

  const badgeLabel = useMemo(() => {
    if (!selectedDate) return '—';
    if (selectedDate === yesterdayIso) return 'Dün';
    if (selectedDate === todayIso) return 'Bugün';
    return formatTrDate(selectedDate);
  }, [selectedDate, yesterdayIso, todayIso]);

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
              {week.map((dayNum, dayIdx) => {
                if (dayNum === null) {
                  return (
                    <View key={`blank-${weekIdx}-${dayIdx}`} style={styles.cellCol}>
                      <View style={styles.cellBtn} />
                    </View>
                  );
                }

                const dStr = String(dayNum).padStart(2, '0');
                const dateIso = `${yearMonth}-${dStr}`;
                const log = logMap.get(dateIso);
                const cal = log?.calories || 0;
                const hasLog = cal > 0 || (log?.protein || 0) > 0;
                const status: 'none' | 'success' | 'warning' = hasLog
                  ? cal >= minCalories
                    ? 'success'
                    : 'warning'
                  : 'none';
                const isToday = dateIso === todayIso;
                const isFuture = dateIso > todayIso;
                const isSelected = dateIso === selectedDate;
                const showDots = status !== 'none' || isToday;

                return (
                  <View key={dateIso} style={styles.cellCol}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.cellBtn,
                        isSelected && styles.cellSelected,
                        pressed && { opacity: 0.72 },
                      ]}
                      android_disableSound={true}
                      onPress={() => {
                        onSelect(dateIso);
                        onClose();
                      }}
                    >
                      <Text
                        style={[
                          styles.cellText,
                          isToday && styles.cellTextToday,
                          isFuture && styles.cellTextFuture,
                          isSelected && styles.cellTextSelected,
                        ]}
                      >
                        {dayNum}
                      </Text>

                      {showDots && (
                        <View style={styles.dotsContainer}>
                          {status === 'success' && <View style={styles.successDot} />}
                          {status === 'warning' && <View style={styles.warningDot} />}
                          {isToday && status === 'none' && <View style={styles.todayDot} />}
                        </View>
                      )}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      );
    },
    [logMap, minCalories, onClose, onSelect, selectedDate, todayIso]
  );

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.calendarCard} onPress={(e) => e.stopPropagation()}>
          {/* Başlık Satırı */}
          <View style={styles.headerRow}>
            <View style={styles.titleWithIcon}>
              <View style={styles.iconBox}>
                <CalendarIcon size={16} color="#C084FC" />
              </View>
              <Text style={styles.titleText} numberOfLines={1}>
                Tarih Seçimi
              </Text>
            </View>

            <View style={styles.selectedBadge}>
              <Text style={styles.selectedBadgeText}>{badgeLabel}</Text>
            </View>
          </View>

          {/* Ay Değiştirme Çubuğu */}
          <View style={styles.navRow}>
            <Pressable
              style={({ pressed }) => [
                styles.navBtn,
                !canGoPrev && styles.navBtnDisabled,
                pressed && canGoPrev && { opacity: 0.72 },
              ]}
              disabled={!canGoPrev}
              onPress={handlePrev}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[styles.navArrow, !canGoPrev && styles.navArrowDisabled]}>‹</Text>
            </Pressable>
            <Text style={styles.monthLabel}>{formatMonthTR(viewMonth)}</Text>
            <Pressable
              style={({ pressed }) => [
                styles.navBtn,
                !canGoNext && styles.navBtnDisabled,
                pressed && canGoNext && { opacity: 0.72 },
              ]}
              disabled={!canGoNext}
              onPress={handleNext}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[styles.navArrow, !canGoNext && styles.navArrowDisabled]}>›</Text>
            </Pressable>
          </View>

          {/* Hafta Günleri Başlıkları (7 eşit flex sütun) */}
          <View style={styles.weekdaysRow}>
            {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((wName) => (
              <View key={wName} style={styles.columnCell}>
                <Text style={styles.weekdayName}>{wName}</Text>
              </View>
            ))}
          </View>

          {/* Haftalık Program tarzı yatay paging FlatList */}
          {visible ? (
            <CalendarMonthPager
              ref={pagerRef}
              months={months}
              initialIndex={safeIndex}
              onIndexChange={setActiveMonthIndex}
              renderMonth={renderMonth}
            />
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 360,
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
  columnCell: {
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
    color: '#64748B',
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
  successDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#10B981',
  },
  warningDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#F59E0B',
  },
  todayDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#C084FC',
  },
});
