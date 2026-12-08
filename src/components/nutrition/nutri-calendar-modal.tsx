import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { CalendarIcon, colors } from '@/components/nutrition/nutrition-theme';
import { formatMonthTR } from '@/lib/nutrition';
import type { NutritionLog } from '@/types/nutrition';

export type NutriCalendarModalProps = {
  visible: boolean;
  selectedDate: string;
  todayIso: string;
  logMap: Map<string, NutritionLog>;
  minCalories: number;
  onSelect: (dateStr: string) => void;
  onClose: () => void;
};

function resolveInitialCalendarMonth(
  selectedDate: string,
  todayIso: string,
  logMap: Map<string, NutritionLog>
): string {
  if (selectedDate) {
    return selectedDate.slice(0, 7);
  }
  if (logMap.size > 0) {
    let latestDate = '';
    for (const dateKey of logMap.keys()) {
      if (dateKey > latestDate) latestDate = dateKey;
    }
    if (latestDate) return latestDate.slice(0, 7);
  }
  return todayIso.slice(0, 7);
}

/**
 * Beslenme geçmişi için ay kaydırmalı takvim seçici.
 */
export function NutriCalendarModal({
  visible,
  selectedDate,
  todayIso,
  logMap,
  minCalories,
  onSelect,
  onClose,
}: NutriCalendarModalProps) {
  const [viewMonth, setViewMonth] = useState<string>(() =>
    resolveInitialCalendarMonth(selectedDate, todayIso, logMap)
  );

  const isMonthAnimating = useSharedValue(false);
  const slideAnim = useSharedValue(0);
  const opacityAnim = useSharedValue(1);

  const calGridAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slideAnim.get() }],
    opacity: opacityAnim.get(),
  }));

  useEffect(() => {
    if (!visible) return;
    isMonthAnimating.set(false);
    slideAnim.set(0);
    opacityAnim.set(1);
  }, [visible, isMonthAnimating, slideAnim, opacityAnim]);

  const completeMonthTransition = useCallback(
    (direction: 1 | -1, enterOffset: number) => {
      setViewMonth((cur) => {
        const [y, m] = cur.split('-').map(Number);
        const target = new Date(y, m - 1 + direction, 1);
        const tY = target.getFullYear();
        const tM = String(target.getMonth() + 1).padStart(2, '0');
        return `${tY}-${tM}`;
      });

      opacityAnim.set(withTiming(1, { duration: 180 }));
      slideAnim.set(
        withSequence(
          withTiming(enterOffset, { duration: 0 }),
          withTiming(
            0,
            { duration: 180, easing: ReanimatedEasing.out(ReanimatedEasing.cubic) },
            () => {
              isMonthAnimating.set(false);
            }
          )
        )
      );
    },
    [opacityAnim, slideAnim, isMonthAnimating]
  );

  const changeMonth = useCallback(
    (
      direction: 1 | -1,
      exitOffset = direction === 1 ? -65 : 65,
      enterOffset = direction === 1 ? 65 : -65,
      outDuration = 120
    ) => {
      if (isMonthAnimating.get()) return;
      isMonthAnimating.set(true);

      opacityAnim.set(withTiming(0.1, { duration: outDuration }));
      slideAnim.set(
        withTiming(exitOffset, { duration: outDuration }, (finished) => {
          if (finished) {
            scheduleOnRN(completeMonthTransition, direction, enterOffset);
          } else {
            isMonthAnimating.set(false);
          }
        })
      );
    },
    [isMonthAnimating, opacityAnim, slideAnim, completeMonthTransition]
  );

  const handlePrev = useCallback(() => changeMonth(-1), [changeMonth]);
  const handleNext = useCallback(() => changeMonth(1), [changeMonth]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return (
            Math.abs(gestureState.dx) > 12 &&
            Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
          );
        },
        onPanResponderMove: (_, gestureState) => {
          if (isMonthAnimating.get()) return;
          slideAnim.set(gestureState.dx * 0.7);
          const op = Math.max(0.3, 1 - Math.abs(gestureState.dx) / 250);
          opacityAnim.set(op);
        },
        onPanResponderRelease: (_, gestureState) => {
          if (isMonthAnimating.get()) return;
          const { dx, vx } = gestureState;

          if (dx < -35 || vx < -0.3) {
            changeMonth(1, -80, 80, 110);
          } else if (dx > 35 || vx > 0.3) {
            changeMonth(-1, 80, -80, 110);
          } else {
            slideAnim.set(withTiming(0, { duration: 140 }));
            opacityAnim.set(withTiming(1, { duration: 140 }));
          }
        },
        onPanResponderTerminate: () => {
          slideAnim.set(withTiming(0, { duration: 140 }));
          opacityAnim.set(withTiming(1, { duration: 140 }));
        },
      }),
    [changeMonth, isMonthAnimating, slideAnim, opacityAnim]
  );

  const calendarCells = useMemo(() => {
    const [y, m] = viewMonth.split('-').map(Number);
    const firstDayIndex = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(y, m, 0).getDate();
    const mStr = String(m).padStart(2, '0');

    const cells: ({
      dateIso: string;
      dayNum: number;
      isToday: boolean;
      status: 'none' | 'success' | 'warning';
    } | null)[] = [];

    for (let i = 0; i < firstDayIndex; i++) {
      cells.push(null);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = String(d).padStart(2, '0');
      const dateIso = `${y}-${mStr}-${dStr}`;

      const log = logMap.get(dateIso);
      const cal = log?.calories || 0;
      const hasLog = cal > 0 || (log?.protein || 0) > 0;

      let status: 'none' | 'success' | 'warning' = 'none';
      if (hasLog) {
        status = cal >= minCalories ? 'success' : 'warning';
      }

      cells.push({
        dateIso,
        dayNum: d,
        isToday: dateIso === todayIso,
        status,
      });
    }

    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    return cells;
  }, [viewMonth, todayIso, logMap, minCalories]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.modalBackdrop} onPress={onClose}>
        <Pressable style={styles.calendarCard} onPress={(e) => e.stopPropagation()}>
          <View style={styles.calHeader}>
            <View style={styles.calHeaderTitleBox}>
              <View style={styles.calIconBox}>
                <CalendarIcon size={18} color={colors.violet} />
              </View>
              <View style={styles.calHeaderTextWrap}>
                <Text style={styles.calTitle} numberOfLines={1}>
                  Tarih Seçimi
                </Text>
                <Text style={styles.calSubtitle} numberOfLines={1}>
                  Beslenme kaydı için tarih seç
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.calNav}>
            <Pressable
              style={({ pressed }) => [styles.calNavBtn, pressed && { opacity: 0.72 }]}
              onPress={handlePrev}
              hitSlop={8}
            >
              <Text style={styles.calNavArrow}>‹</Text>
            </Pressable>
            <Text style={styles.calMonthLabel}>{formatMonthTR(viewMonth)}</Text>
            <Pressable
              style={({ pressed }) => [styles.calNavBtn, pressed && { opacity: 0.72 }]}
              onPress={handleNext}
              hitSlop={8}
            >
              <Text style={styles.calNavArrow}>›</Text>
            </Pressable>
          </View>

          <View style={styles.calWeekdaysRow}>
            {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map((wName) => (
              <Text key={wName} style={styles.calWeekdayName}>
                {wName}
              </Text>
            ))}
          </View>

          <View style={styles.calGridContainer}>
            <Reanimated.View
              {...panResponder.panHandlers}
              style={[styles.calGrid, calGridAnimatedStyle]}
            >
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <View key={`blank-${idx}`} style={styles.calCell} />;
                }

                const isSelected = cell.dateIso === selectedDate;

                return (
                  <Pressable
                    key={cell.dateIso}
                    style={({ pressed }) => [
                      styles.calCell,
                      isSelected && styles.calCellSelected,
                      pressed && { opacity: 0.72 },
                    ]}
                    android_disableSound={true}
                    onPress={() => {
                      onSelect(cell.dateIso);
                      onClose();
                    }}
                  >
                    <Text
                      style={[
                        styles.calCellText,
                        isSelected && styles.calCellTextSelected,
                        cell.isToday && !isSelected && styles.calCellTextToday,
                      ]}
                    >
                      {cell.dayNum}
                    </Text>

                    <View style={styles.calDotsContainer}>
                      {cell.status === 'success' && !isSelected && (
                        <View style={styles.calWorkoutDot} />
                      )}
                      {cell.status === 'warning' && !isSelected && (
                        <View style={styles.calWarningDot} />
                      )}
                      {cell.isToday && !isSelected && <View style={styles.calTodayDot} />}
                    </View>
                  </Pressable>
                );
              })}
            </Reanimated.View>
          </View>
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
    backgroundColor: '#0F1528',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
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
    backgroundColor: colors.purpleBg,
    borderWidth: 1,
    borderColor: colors.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  calTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  calSubtitle: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  calNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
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
  calNavArrow: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '800',
  },
  calMonthLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  calWeekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  calWeekdayName: {
    width: 38,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: colors.textDim,
  },
  calGridContainer: {
    overflow: 'hidden',
    width: '100%',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  calCell: {
    width: 38,
    height: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
    position: 'relative',
  },
  calCellSelected: {
    backgroundColor: colors.violet,
    shadowColor: colors.violet,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 3,
  },
  calCellText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.text,
  },
  calCellTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  calCellTextToday: {
    color: colors.violet,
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
  calWarningDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#F59E0B',
  },
  calTodayDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: colors.violet,
  },
});
