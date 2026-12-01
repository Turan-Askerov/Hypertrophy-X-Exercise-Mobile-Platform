import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import {
  ExpertReorderShell,
  ModernReorderList,
  useRecommendationReorder,
} from '@/components/expert/modern-reorder-list';
import {
  RECOMMENDATION_WEEKDAYS,
  computeDayTrackingState,
  moveDayContentInWeek,
} from '@/lib/expert-recommendation';

const SHORT_WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'] as const;

type DayRowModel = {
  stableKey: string;
  shortWeekday: string;
  weekdayLabel: string;
  title: string;
  isRest: boolean;
  totalSets: number;
  exerciseCount: number;
};

export default function ReorderRecommendationDaysScreen() {
  const params = useLocalSearchParams<{ weekIndex?: string }>();
  const parsedWeekIndex = Number.parseInt(String(params.weekIndex ?? '0'), 10);

  const {
    recommendation,
    userCreatedAt,
    localWeeks,
    saveError,
    handleGoBack,
    commitWeeksChange,
  } = useRecommendationReorder();

  const safeWeekIndex = Math.max(
    0,
    Math.min(
      Math.max(0, localWeeks.length - 1),
      Number.isFinite(parsedWeekIndex) ? parsedWeekIndex : 0
    )
  );
  const activeWeek = localWeeks[safeWeekIndex];

  const rowModels: DayRowModel[] = useMemo(() => {
    const days = Array.isArray(activeWeek?.days) ? activeWeek.days : [];
    return days.map((day, idx) => {
      const computed = computeDayTrackingState(
        day,
        idx,
        safeWeekIndex,
        recommendation,
        [],
        'template',
        userCreatedAt
      );
      return {
        stableKey: String(day.content_id || day.slot_id || `day-content-${idx}`),
        shortWeekday: SHORT_WEEKDAYS[idx] || String(idx + 1),
        weekdayLabel: RECOMMENDATION_WEEKDAYS[idx] || computed.slotLabel,
        title: computed.displayTitle,
        isRest: computed.isRest,
        totalSets: computed.totalSets,
        exerciseCount: computed.exercises.length,
      };
    });
  }, [activeWeek, safeWeekIndex, recommendation, userCreatedAt]);

  const handleReorderDays = (fromIndex: number, toIndex: number) => {
    commitWeeksChange(moveDayContentInWeek(localWeeks, safeWeekIndex, fromIndex, toIndex));
  };

  return (
    <ExpertReorderShell
      title="Gün Sıralaması"
      subtitle={`${activeWeek?.label || `${safeWeekIndex + 1}. Hafta`} · ${rowModels.length} Gün`}
      hintText="Sıralamak için sağdaki ≡ simgesinden tutup yukarı/aşağı sürükleyin."
      saveError={saveError}
      isEmpty={rowModels.length === 0}
      emptyTitle="Sıralanacak gün yok"
      emptyDescription="Bu hafta için henüz program günü bulunmuyor."
      onGoBack={handleGoBack}
    >
      <ModernReorderList
        items={rowModels}
        keyExtractor={(item) => item.stableKey}
        onReorder={handleReorderDays}
        renderContent={(item) => (
          <>
            <View style={[styles.dayBadgeBox, item.isRest && styles.dayBadgeBoxRest]}>
              <Text style={[styles.dayBadgeText, item.isRest && styles.dayBadgeTextRest]}>
                {item.shortWeekday}
              </Text>
            </View>

            <View style={styles.itemInfo}>
              <Text style={styles.sessionTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <View style={styles.metaRow}>
                <View style={styles.weekdayPill}>
                  <Text style={styles.weekdayPillText}>{item.weekdayLabel}</Text>
                </View>
                {item.isRest ? (
                  <View style={styles.restPill}>
                    <Text style={styles.restPillText}>Dinlenme</Text>
                  </View>
                ) : (
                  <View style={styles.setsPill}>
                    <Text style={styles.setsPillText}>
                      {item.totalSets} Set · {item.exerciseCount} Har.
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </>
        )}
      />
    </ExpertReorderShell>
  );
}

const styles = StyleSheet.create({
  dayBadgeBox: {
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(167, 139, 250, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBadgeBoxRest: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: 'rgba(251, 191, 36, 0.35)',
  },
  dayBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#D8B4FE',
  },
  dayBadgeTextRest: {
    color: '#FBBF24',
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  sessionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  weekdayPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  weekdayPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  setsPill: {
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  setsPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#C084FC',
  },
  restPill: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  restPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FBBF24',
  },
});
