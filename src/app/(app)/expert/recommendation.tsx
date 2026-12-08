import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { ExpertPreferencesGateCard } from '@/components/expert/preferences-gate';
import { RecommendationTabPane } from '@/components/expert/recommendation-pane';
import { useExpertData } from '@/hooks/use-expert';
import { useWorkouts } from '@/hooks/use-workouts';
import { useFeedback } from '@/providers/feedback-provider';
import {
  computeWeekSummary,
  hasRequiredExpertPreferences,
  normalizeRecommendationWeeks,
} from '@/lib/expert-recommendation';

const C = {
  bg: '#080B14',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  purpleLight: '#C084FC',
  purpleSoft: '#D8B4FE',
  emeraldLight: '#34D399',
};

function BackIcon({ color = C.text, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function RefreshIcon({ color = C.purpleSoft, size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.2}
        d="M4 4v5h5M20 20v-5h-5M5.6 15a8 8 0 0013.4 1.6M18.4 9A8 8 0 005 7.4"
      />
    </Svg>
  );
}

export default function ExpertRecommendationScreen() {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const { showToast: showGlobalToast } = useFeedback();

  const {
    expertData,
    isLoading,
    isRefetching,
    refetch,
    generateRecommendationMutation,
    reorderRecommendationMutation,
  } = useExpertData();
  const { workouts } = useWorkouts();

  const [stageWidth, setStageWidth] = useState<number>(() =>
    Math.max(320, Math.round(windowWidth))
  );
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' = 'success') => {
      showGlobalToast({ message, tone });
    },
    [showGlobalToast]
  );

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleOpenWorkoutTab = useCallback(() => {
    router.push('/(app)/(tabs)/workout' as never);
  }, [router]);

  const recommendation = expertData?.recommendation ?? null;
  const normalizedWeeks = useMemo(
    () => normalizeRecommendationWeeks(recommendation),
    [recommendation]
  );
  const hasRecommendation = normalizedWeeks.length > 0;
  const firstWeekSummary = useMemo(
    () =>
      hasRecommendation
        ? computeWeekSummary(
            normalizedWeeks[0],
            0,
            recommendation,
            workouts,
            'template',
            expertData?.user?.created_at ?? null
          )
        : null,
    [hasRecommendation, normalizedWeeks, recommendation, workouts, expertData?.user?.created_at]
  );

  const hasRequiredPrefs = hasRequiredExpertPreferences(expertData);
  const headerSubtitle = hasRecommendation
    ? `${firstWeekSummary?.trainingDaysCount ?? recommendation?.days_per_week ?? 0} Gün/Hafta · ${recommendation?.duration_weeks || normalizedWeeks.length} Haftalık Döngü`
    : '1–4 Haftalık Akıllı Döngü';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Tek Satırlık Sade Üst Bar */}
      <View style={styles.topChrome}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            activeOpacity={0.7}
            accessibilityLabel="Geri dön"
          >
            <BackIcon color={C.text} size={20} />
          </TouchableOpacity>

          <View style={styles.headerTitleGroup}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Uzman Önerisi
            </Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {headerSubtitle}
            </Text>
          </View>

          {hasRecommendation && hasRequiredPrefs ? (
            <TouchableOpacity
              onPress={() => setRefreshTrigger((prev) => prev + 1)}
              style={[
                styles.refreshBtn,
                generateRecommendationMutation.isPending && styles.refreshBtnDisabled,
              ]}
              disabled={generateRecommendationMutation.isPending}
              activeOpacity={0.78}
            >
              {generateRecommendationMutation.isPending ? (
                <ActivityIndicator size="small" color={C.purpleSoft} />
              ) : (
                <RefreshIcon color={C.purpleSoft} size={13} />
              )}
              <Text style={styles.refreshBtnText}>Yenile</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {isLoading && !expertData ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={C.purpleLight} />
          <Text style={styles.loadingText}>Uzman programı hazırlanıyor...</Text>
        </View>
      ) : !hasRequiredPrefs ? (
        <View style={styles.gateCenter}>
          <ExpertPreferencesGateCard
            onGoToPreferences={() => router.push('/(app)/workout-preferences' as never)}
          />
        </View>
      ) : (
        <View
          style={styles.flexOne}
          onLayout={(e) => {
            const w = Math.round(e.nativeEvent.layout.width);
            if (w > 0 && w !== stageWidth) {
              setStageWidth(w);
            }
          }}
        >
          <RecommendationTabPane
            pagerWidth={Math.round(stageWidth > 0 ? stageWidth : windowWidth)}
            expertData={expertData}
            workouts={workouts}
            isRefetching={isRefetching}
            onRefresh={handleRefresh}
            onOpenWorkoutTab={handleOpenWorkoutTab}
            onGenerate={async (durationWeeks) => {
              await generateRecommendationMutation.mutateAsync({
                duration_weeks: durationWeeks,
              });
            }}
            onReorder={async (weeks) => {
              await reorderRecommendationMutation.mutateAsync({ weeks });
            }}
            isGenerating={generateRecommendationMutation.isPending}
            refreshTrigger={refreshTrigger}
            onToast={showToast}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },
  flexOne: {
    flex: 1,
  },
  topChrome: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    backgroundColor: C.bg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleGroup: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: C.textMuted,
    fontWeight: '500',
    marginTop: 2,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.60)',
  },
  refreshBtnDisabled: {
    opacity: 0.5,
  },
  refreshBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: C.purpleSoft,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.textMuted,
  },
  gateCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
});
