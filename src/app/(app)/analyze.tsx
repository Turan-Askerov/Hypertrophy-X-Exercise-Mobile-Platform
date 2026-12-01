import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';

import { computeHealthCounts, flattenDomsHistory } from '@/components/expert/health-shared';
import { ExpertPreferencesGateModal } from '@/components/expert/preferences-gate';
import { useExpertData } from '@/hooks/use-expert';
import { useWorkouts } from '@/hooks/use-workouts';
import {
  computeWeekSummary,
  hasRequiredExpertPreferences,
  normalizeRecommendationWeeks,
  resolveActiveRecommendationWeekIndex,
} from '@/lib/expert-recommendation';

const C = {
  bg: '#080B14',
  cardBg: '#101524',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  purple: '#A855F7',
  purpleLight: '#C084FC',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(139, 92, 246, 0.36)',
  cyan: '#38BDF8',
  cyanBg: 'rgba(56, 189, 248, 0.14)',
  cyanBorder: 'rgba(56, 189, 248, 0.35)',
  emerald: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.38)',
  rose: '#FB7185',
  roseBg: 'rgba(244, 63, 94, 0.14)',
  roseBorder: 'rgba(244, 63, 94, 0.35)',
};

function BackIcon({ color = C.text, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function SlidersIcon({ color = C.purpleLight, size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"
      />
    </Svg>
  );
}

function PulseRadarIcon({ color = C.purpleLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M3 12h4l3-7 4 14 3-7h4"
      />
    </Svg>
  );
}

function ShieldPulseIcon({ color = C.rose, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
      />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6M12 9v6" />
    </Svg>
  );
}

function CalendarProgramIcon({ color = C.emerald, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="3" y="4" width="18" height="17" rx="3" strokeWidth={2} />
      <Path strokeLinecap="round" strokeWidth={2} d="M16 2v4M8 2v4M3 10h18M9 15l2 2 4-4" />
    </Svg>
  );
}

function EditSplitIcon({ color = C.cyan, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
      />
    </Svg>
  );
}

function ChevronRightIcon({ color = C.textDim, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
    </Svg>
  );
}

interface HubCardProps {
  title: string;
  subtitle: string;
  badgeText: string;
  accentColor: string;
  badgeBg: string;
  badgeBorder: string;
  badgeTextColor: string;
  icon: React.ReactNode;
  onPress: () => void;
}

function ExpertHubCard({
  title,
  subtitle,
  badgeText,
  accentColor,
  badgeBg,
  badgeBorder,
  badgeTextColor,
  icon,
  onPress,
}: HubCardProps) {
  return (
    <TouchableOpacity
      style={styles.hubCard}
      onPress={onPress}
      activeOpacity={0.82}
    >
      <View pointerEvents="none" style={[styles.hubAccentBar, { backgroundColor: accentColor }]} />
      <View style={[styles.hubIconBox, { backgroundColor: badgeBg, borderColor: badgeBorder }]}>
        {icon}
      </View>

      <View style={styles.hubTextCol}>
        <View style={styles.hubTitleRow}>
          <Text style={styles.hubCardTitle} numberOfLines={1}>
            {title}
          </Text>
          <View style={[styles.hubPill, { backgroundColor: badgeBg, borderColor: badgeBorder }]}>
            <Text style={[styles.hubPillText, { color: badgeTextColor }]} numberOfLines={1}>
              {badgeText}
            </Text>
          </View>
        </View>
        <Text style={styles.hubCardSub} numberOfLines={2}>
          {subtitle}
        </Text>
      </View>

      <ChevronRightIcon color={C.textDim} size={18} />
    </TouchableOpacity>
  );
}

export default function ExpertSystemHubScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    tab?: string | string[];
    subtab?: string | string[];
  }>();

  const { expertData, isLoading, isRefetching, refetch } = useExpertData();
  const { workouts } = useWorkouts();
  const [prefsGateVisible, setPrefsGateVisible] = useState(false);
  const hasRequiredPrefs = hasRequiredExpertPreferences(expertData);

  const handleGuardedNavigate = useCallback(
    (path: '/(app)/expert/analysis' | '/(app)/expert/recommendation') => {
      if (!hasRequiredPrefs) {
        setPrefsGateVisible(true);
        return;
      }
      router.push(path as never);
    },
    [hasRequiredPrefs, router]
  );

  // Eski ?tab=... deep link'lerini yeni alt sayfalara yönlendir
  useEffect(() => {
    const rawTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
    const rawSubtab = Array.isArray(params.subtab) ? params.subtab[0] : params.subtab;
    if (rawTab === 'split' || rawTab === 'program') {
      router.replace('/(app)/expert/recommendation' as never);
    } else if (rawTab === 'health' || rawTab === 'injuries') {
      router.replace({
        pathname: '/(app)/expert/health',
        params: rawSubtab ? { subtab: rawSubtab } : undefined,
      } as never);
    } else if (rawTab === 'analysis') {
      router.replace('/(app)/expert/analysis' as never);
    }
  }, [params.tab, params.subtab, router]);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const domsHistory = useMemo(
    () => flattenDomsHistory(expertData?.doms_daily),
    [expertData?.doms_daily]
  );
  const { activeDomsCount, activeInjuryCount } = useMemo(
    () => computeHealthCounts(domsHistory, expertData?.injuries),
    [domsHistory, expertData?.injuries]
  );

  const activeGymName =
    expertData?.default_gym_name || expertData?.equipment_source_label || 'Salon seçilmedi';
  const healthSummary =
    activeInjuryCount > 0 && activeDomsCount > 0
      ? `${activeInjuryCount} aktif sakatlık · ${activeDomsCount} aktif ağrı`
      : activeInjuryCount > 0
        ? `${activeInjuryCount} aktif sakatlık`
        : activeDomsCount > 0
          ? `${activeDomsCount} aktif kas ağrısı`
          : 'Sağlık durumu temiz';

  const recommendation = expertData?.recommendation ?? null;
  const normalizedWeeks = useMemo(
    () => normalizeRecommendationWeeks(recommendation),
    [recommendation]
  );
  const hasRecommendation = normalizedWeeks.length > 0;
  const userCreatedAt = expertData?.user?.created_at ?? null;
  const activeWeekIdx = useMemo(
    () => resolveActiveRecommendationWeekIndex(recommendation, userCreatedAt),
    [recommendation, userCreatedAt]
  );
  const recTrackingSummary = useMemo(
    () =>
      hasRecommendation
        ? computeWeekSummary(
            normalizedWeeks[activeWeekIdx],
            activeWeekIdx,
            recommendation,
            workouts,
            'tracking',
            userCreatedAt
          )
        : null,
    [hasRecommendation, normalizedWeeks, activeWeekIdx, recommendation, workouts, userCreatedAt]
  );
  const recDraftSummary = useMemo(
    () =>
      hasRecommendation
        ? computeWeekSummary(
            normalizedWeeks[activeWeekIdx],
            activeWeekIdx,
            recommendation,
            workouts,
            'template',
            userCreatedAt
          )
        : null,
    [hasRecommendation, normalizedWeeks, activeWeekIdx, recommendation, workouts, userCreatedAt]
  );

  const rpeCount = Array.isArray(expertData?.rpe_checkins) ? expertData.rpe_checkins.length : 0;
  const priorityCount = expertData?.target_muscles?.priority_muscles?.length ?? 0;

  const hasHealthIssues = activeDomsCount > 0 || activeInjuryCount > 0;
  const healthBadgeText = hasHealthIssues
    ? `${activeDomsCount} Ağrı · ${activeInjuryCount} Kısıt`
    : 'Sorun Yok';

  const recBadgeText = hasRecommendation
    ? `${recDraftSummary?.trainingDaysCount ?? 0}/${recDraftSummary?.totalDaysCount ?? 7} Gün · %${recTrackingSummary?.adherencePct ?? 0}`
    : '1–4 Haftalık';
  const recSubtitle = hasRecommendation
    ? `${recommendation?.name || 'Uzman Öneri Programı'} · ${recDraftSummary?.totalExercises ?? 0} hareket, ${recDraftSummary?.totalSets ?? 0} set`
    : 'Ekipman, ağrı ve kısıtlarına göre 1–4 haftalık akıllı döngü üret';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Sade Tek Satır Üst Bar */}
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
            <View style={styles.titleLine}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                Uzman Sistemi
              </Text>
              <View style={styles.systemDot} />
            </View>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {activeGymName} · {healthSummary}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => router.push('/(app)/workout-preferences' as never)}
            style={styles.prefsBtn}
            activeOpacity={0.75}
            accessibilityLabel="Antrenman Tercihleri"
          >
            <SlidersIcon color={C.purpleLight} size={15} />
            <Text style={styles.prefsBtnText}>Tercihler</Text>
          </TouchableOpacity>
        </View>
      </View>

      {isLoading && !expertData ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={C.purpleLight} />
          <Text style={styles.loadingText}>Uzman verileri hazırlanıyor...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.hubListContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={handleRefresh}
              tintColor={C.purpleLight}
              colors={['#8B5CF6']}
            />
          }
        >
          <ExpertHubCard
            title="Bilimsel Analiz"
            subtitle={
              priorityCount > 0 || rpeCount > 0
                ? `${priorityCount} odak kas · ${rpeCount} RPE kaydı ile hacim & toparlanma analizi`
                : 'Haftalık set dağılımı, RIR ve toparlanma bulguları'
            }
            badgeText="Hacim & RIR"
            accentColor={C.purple}
            badgeBg={C.purpleBg}
            badgeBorder={C.purpleBorder}
            badgeTextColor="#D8B4FE"
            icon={<PulseRadarIcon color={C.purpleLight} size={20} />}
            onPress={() => handleGuardedNavigate('/(app)/expert/analysis')}
          />

          <ExpertHubCard
            title="Ağrı & Sakatlık"
            subtitle="Gecikmiş kas ağrısı (DOMS) ve aktif eklem kısıtlarını yönet"
            badgeText={healthBadgeText}
            accentColor={hasHealthIssues ? C.rose : C.emerald}
            badgeBg={hasHealthIssues ? C.roseBg : C.emeraldBg}
            badgeBorder={hasHealthIssues ? C.roseBorder : C.emeraldBorder}
            badgeTextColor={hasHealthIssues ? '#FDA4AF' : '#6EE7B7'}
            icon={<ShieldPulseIcon color={hasHealthIssues ? C.rose : C.emerald} size={20} />}
            onPress={() => router.push('/(app)/expert/health' as never)}
          />

          <ExpertHubCard
            title="Uzman Önerisi"
            subtitle={recSubtitle}
            badgeText={recBadgeText}
            accentColor={C.emerald}
            badgeBg={C.emeraldBg}
            badgeBorder={C.emeraldBorder}
            badgeTextColor="#6EE7B7"
            icon={<CalendarProgramIcon color={C.emerald} size={20} />}
            onPress={() => handleGuardedNavigate('/(app)/expert/recommendation')}
          />

          <ExpertHubCard
            title="Kendi Programım"
            subtitle="Haftalık antrenman günlerini ve kas gruplarını sıfırdan tasarla"
            badgeText="Manuel"
            accentColor={C.cyan}
            badgeBg={C.cyanBg}
            badgeBorder={C.cyanBorder}
            badgeTextColor="#7DD3FC"
            icon={<EditSplitIcon color={C.cyan} size={20} />}
            onPress={() => router.push('/(app)/program/custom' as never)}
          />
        </ScrollView>
      )}

      <ExpertPreferencesGateModal
        visible={prefsGateVisible}
        onClose={() => setPrefsGateVisible(false)}
        onGoToPreferences={() => {
          setPrefsGateVisible(false);
          router.push('/(app)/workout-preferences' as never);
        }}
      />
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
    paddingBottom: 12,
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
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.3,
  },
  systemDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.emerald,
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: C.textMuted,
    fontWeight: '500',
    marginTop: 2,
  },
  prefsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 11,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
  },
  prefsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.purpleLight,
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
  hubListContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 12,
  },
  hubCard: {
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 15,
    paddingRight: 14,
    paddingLeft: 17,
  },
  hubAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3.5,
  },
  hubIconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  hubTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  hubTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  hubCardTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.2,
  },
  hubPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  hubPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  hubCardSub: {
    fontSize: 12,
    color: C.textMuted,
    lineHeight: 17,
  },
});
