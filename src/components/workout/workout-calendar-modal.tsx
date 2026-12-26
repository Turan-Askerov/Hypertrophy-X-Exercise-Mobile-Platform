import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { FutureDateModal } from '@/components/ui/alert-panels';
import {
  CalendarMonthPager,
  type CalendarMonthPagerHandle,
} from '@/components/ui/calendar-month-pager';
import { Radius, Spacing } from '@/constants/theme';
import {
  addMonths,
  buildMonthRange,
  buildMonthSlots42,
  chunkIntoWeeks,
} from '@/lib/calendar-months';

export type WorkoutCalendarModalProps = {
  visible: boolean;
  selectedDate: string; // ISO "YYYY-MM-DD"
  workoutDatesSet?: Set<string>;
  minDateIso?: string; // ISO "YYYY-MM-DD"
  onSelect: (dateIso: string) => void;
  onClose: () => void;
};

function CalendarIcon({ size = 18, color = '#C084FC' }: { size?: number; color?: string }) {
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

export function WorkoutCalendarModal({
  visible,
  selectedDate,
  workoutDatesSet = EMPTY_DATE_SET,
  minDateIso,
  onSelect,
  onClose,
}: WorkoutCalendarModalProps) {
  const reducedMotion = useReducedMotion();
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
  const [futureModalOpen, setFutureModalOpen] = useState(false);

  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      const targetMonth =
        selectedDate && ISO_DATE_PATTERN.test(selectedDate) ? selectedDate.slice(0, 7) : maxMonth;
      const clampedTarget =
        minMonth && targetMonth < minMonth
          ? minMonth
          : targetMonth > maxMonth
            ? maxMonth
            : targetMonth;
      setActiveMonthIndex(resolveIndexForMonth(clampedTarget));
    }
  }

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
        <View style={styles.calGrid}>
          {weeks.map((week, weekIdx) => (
            <View key={`week-${yearMonth}-${weekIdx}`} style={styles.calWeekRow}>
              {week.map((dayNum, dayIdx) => {
                if (dayNum === null) {
                  return (
                    <View key={`blank-${weekIdx}-${dayIdx}`} style={styles.calCellCol}>
                      <View style={styles.calCell} />
                    </View>
                  );
                }

                const dStr = String(dayNum).padStart(2, '0');
                const dateIso = `${yearMonth}-${dStr}`;
                const isToday = dateIso === todayIso;
                const hasWorkout = workoutDatesSet.has(dateIso);
                const isSelected = dateIso === selectedDate;

                return (
                  <View key={dateIso} style={styles.calCellCol}>
                    <TouchableOpacity
                      style={[styles.calCell, isSelected && styles.calCellSelected]}
                      activeOpacity={0.75}
                      onPress={() => {
                        if (dateIso > todayIso) {
                          setFutureModalOpen(true);
                          return;
                        }
                        onSelect(dateIso);
                        onClose();
                      }}
                    >
                      <Text
                        style={[
                          styles.calCellText,
                          isSelected && styles.calCellTextSelected,
                          isToday && !isSelected && styles.calCellTextToday,
                        ]}
                      >
                        {dayNum}
                      </Text>

                      <View style={styles.calDotsContainer}>
                        {hasWorkout && !isSelected && <View style={styles.calWorkoutDot} />}
                        {isToday && !isSelected && <View style={styles.calTodayDot} />}
                      </View>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      );
    },
    [onClose, onSelect, selectedDate, todayIso, workoutDatesSet]
  );

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.calendarCard} onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={styles.calHeader}>
            <View style={styles.calHeaderTitleBox}>
              <View style={styles.calIconBox}>
                <CalendarIcon size={18} color="#C084FC" />
              </View>
              <View style={styles.calHeaderTextWrap}>
                <Text style={styles.calTitle} numberOfLines={1}>
                  Antrenman Tarihi
                </Text>
                <Text style={styles.calSubtitle} numberOfLines={1}>
                  Kaydın yapılacağı günü seçin
                </Text>
              </View>
            </View>
          </View>

          {/* Ay Gezintisi (< > Butonları) */}
          <View style={styles.calNav}>
            <TouchableOpacity
              style={[styles.calNavBtn, !canGoPrev && styles.calNavBtnDisabled]}
              disabled={!canGoPrev}
              onPress={handlePrev}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[styles.calNavArrow, !canGoPrev && styles.calNavArrowDisabled]}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.calMonthLabel}>{formatMonthTR(viewMonth)}</Text>
            <TouchableOpacity
              style={[styles.calNavBtn, !canGoNext && styles.calNavBtnDisabled]}
              disabled={!canGoNext}
              onPress={handleNext}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={[styles.calNavArrow, !canGoNext && styles.calNavArrowDisabled]}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Hafta Günleri */}
          <View style={styles.calWeekdaysRow}>
            {WEEKDAYS.map((wName) => (
              <View key={wName} style={styles.calWeekdayCol}>
                <Text style={styles.calWeekdayName}>{wName}</Text>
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

          {/* Hızlı Seçim Butonları (Bugün / Dün) */}
          <View style={styles.calFooter}>
            <TouchableOpacity
              style={[
                styles.quickBtn,
                selectedDate === yesterdayIso && styles.quickBtnActive,
              ]}
              onPress={() => {
                onSelect(yesterdayIso);
                onClose();
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.quickBtnText,
                  selectedDate === yesterdayIso && styles.quickBtnTextActive,
                ]}
              >
                Dün
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.quickBtn,
                styles.todayBtn,
                selectedDate === todayIso && styles.quickBtnActive,
              ]}
              onPress={() => {
                onSelect(todayIso);
                onClose();
              }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.quickBtnText,
                  styles.todayBtnText,
                  selectedDate === todayIso && styles.quickBtnTextActive,
                ]}
              >
                Bugün
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>

      {futureModalOpen ? (
        <FutureDateModal visible onClose={() => setFutureModalOpen(false)} />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: '#0D111E',
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    padding: 16,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    width: '100%',
  },
  calHeaderTitleBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginRight: 10,
    minWidth: 0,
  },
  calHeaderTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  calIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  calTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  calSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  calNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  calNavBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  calNavBtnDisabled: {
    opacity: 0.3,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  calNavArrow: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  calNavArrowDisabled: {
    color: '#64748B',
  },
  calMonthLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  calWeekdaysRow: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 6,
  },
  calWeekdayCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calWeekdayName: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  calGrid: {
    width: '100%',
  },
  calWeekRow: {
    flexDirection: 'row',
    width: '100%',
  },
  calCellCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  calCell: {
    width: 36,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  calCellSelected: {
    backgroundColor: '#8B5CF6',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#C084FC',
  },
  calCellText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  calCellTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  calCellTextToday: {
    color: '#C084FC',
    fontWeight: '800',
  },
  calDotsContainer: {
    position: 'absolute',
    bottom: 3.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  calWorkoutDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#10B981',
  },
  calTodayDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#C084FC',
  },
  calFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  quickBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  quickBtnActive: {
    borderColor: '#A855F7',
    backgroundColor: 'rgba(168, 85, 247, 0.2)',
  },
  todayBtn: {
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderColor: 'rgba(139, 92, 246, 0.35)',
  },
  quickBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
  },
  todayBtnText: {
    color: '#C084FC',
  },
  quickBtnTextActive: {
    color: '#FFFFFF',
  },
});
