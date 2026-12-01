import React, { useCallback } from 'react';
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
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { ExpertPreferencesGateCard } from '@/components/expert/preferences-gate';
import { useExpertData } from '@/hooks/use-expert';
import { hasRequiredExpertPreferences } from '@/lib/expert-recommendation';

const C = {
  bg: '#080B14',
  cardBg: '#101524',
  cardInner: '#0C101C',
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  purpleLight: '#C084FC',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(139, 92, 246, 0.36)',
  cyan: '#38BDF8',
  cyanBg: 'rgba(56, 189, 248, 0.12)',
  cyanBorder: 'rgba(56, 189, 248, 0.34)',
  emeraldLight: '#34D399',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.14)',
  amberBorder: 'rgba(245, 158, 11, 0.36)',
};

const PLANNED_MODULES = [
  'Kas Dengesi & Hacim',
  'Toparlanma Sinyalleri',
  'Kural Tabanlı Uyarılar',
  'RPE & Yüklenme Trendi',
] as const;

function BackIcon({ color = C.text, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function SlidersIcon({ color = C.purpleLight, size = 16 }: { color?: string; size?: number }) {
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

function PulseRadarIcon({ color = C.purpleLight, size = 22 }: { color?: string; size?: number }) {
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

function ShieldPulseIcon({ color = C.amberLight, size = 18 }: { color?: string; size?: number }) {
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

function ChevronRightIcon({ color = C.textMuted, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </Svg>
  );
}

function MetricChip({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <View style={styles.metricChip}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, { color: accent }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export default function ExpertAnalysisScreen() {
  const router = useRouter();
  const { expertData, isLoading, isRefetching, refetch } = useExpertData();

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const injuryCount = Array.isArray(expertData?.injuries)
    ? expertData.injuries.filter((item) => item.is_active !== false).length
    : 0;
  const rpeCount = Array.isArray(expertData?.rpe_checkins) ? expertData.rpe_checkins.length : 0;
  const priorityCount = expertData?.target_muscles?.priority_muscles?.length ?? 0;
  const gymLabel =
    expertData?.default_gym_name || expertData?.equipment_source_label || 'Varsayılan Ekipman';
  const primaryGoalKey = expertData?.target_muscles?.primary_goal;
  const primaryGoalLabel =
    (primaryGoalKey && expertData?.catalog?.primary_goals?.[primaryGoalKey]) || 'Belirlenmedi';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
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
              Bilimsel Analiz
            </Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              RIR, hacim & toparlanma sinyalleri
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
          <Text style={styles.loadingText}>Analiz verileri hazırlanıyor...</Text>
        </View>
      ) : !hasRequiredExpertPreferences(expertData) ? (
        <View style={styles.gateCenter}>
          <ExpertPreferencesGateCard
            onGoToPreferences={() => router.push('/(app)/workout-preferences' as never)}
          />
        </View>
      ) : (
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.pageContent}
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
          <View style={styles.slotCard}>
            <View style={styles.slotHeaderRow}>
              <View style={styles.slotIconBox}>
                <PulseRadarIcon color={C.purpleLight} size={22} />
              </View>
              <View style={styles.slotTitleCol}>
                <View style={styles.slotTagRow}>
                  <Text style={styles.slotTitle}>Uzman Analiz Motoru</Text>
                  <View style={styles.stageBadge}>
                    <Text style={styles.stageBadgeText}>Hazır Altyapı</Text>
                  </View>
                </View>
                <Text style={styles.slotSubtitle}>
                  Kural tabanlı kas dengesi, yorgunluk/toparlanma durumu, RPE sinyalleri ve hacim
                  önerileri burada yer alacak.
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.metricsGrid}>
              <MetricChip label="Aktif Hedef" value={primaryGoalLabel} accent={C.purpleLight} />
              <MetricChip
                label="Odak Kas"
                value={`${priorityCount} kas seçili`}
                accent={C.cyan}
              />
              <MetricChip label="RPE Kaydı" value={`${rpeCount} kayıt`} accent={C.emeraldLight} />
            </View>

            <Text style={styles.slotListHeading}>EKLENECEK MODÜLLER</Text>
            <View style={styles.modulePillWrap}>
              {PLANNED_MODULES.map((moduleName) => (
                <View key={moduleName} style={styles.modulePill}>
                  <View style={styles.moduleDot} />
                  <Text style={styles.modulePillText}>{moduleName}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.bridgeCard}>
            <TouchableOpacity
              style={styles.bridgeRow}
              activeOpacity={0.75}
              onPress={() => router.push('/(app)/workout-preferences' as never)}
            >
              <View
                style={[styles.bridgeIconBox, { backgroundColor: C.cyanBg, borderColor: C.cyanBorder }]}
              >
                <SlidersIcon color={C.cyan} size={17} />
              </View>
              <View style={styles.bridgeTextCol}>
                <Text style={styles.bridgeTitle}>Antrenman ve Ekipman Tercihleri</Text>
                <Text style={styles.bridgeSub}>
                  Salonlar, ekipmanlar, hareket tercihleri ve hedef kaslar ({gymLabel})
                </Text>
              </View>
              <ChevronRightIcon color={C.textMuted} size={16} />
            </TouchableOpacity>

            <View style={styles.bridgeDivider} />

            <TouchableOpacity
              style={styles.bridgeRow}
              activeOpacity={0.75}
              onPress={() => router.push('/(app)/expert/health' as never)}
            >
              <View
                style={[
                  styles.bridgeIconBox,
                  { backgroundColor: C.amberBg, borderColor: C.amberBorder },
                ]}
              >
                <ShieldPulseIcon color={C.amberLight} size={17} />
              </View>
              <View style={styles.bridgeTextCol}>
                <Text style={styles.bridgeTitle}>Ağrı & Sakatlık Panosunu Aç</Text>
                <Text style={styles.bridgeSub}>
                  {injuryCount > 0
                    ? `${injuryCount} aktif sakatlık kaydı görünüyor`
                    : 'DOMS ve sakatlık durumunu kontrol et'}
                </Text>
              </View>
              <ChevronRightIcon color={C.textMuted} size={16} />
            </TouchableOpacity>
          </View>
        </ScrollView>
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
  gateCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  pageContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 14,
  },
  slotCard: {
    backgroundColor: C.cardBg,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: C.purpleBorder,
    padding: 16,
  },
  slotHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  slotIconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1.2,
    backgroundColor: C.purpleBg,
    borderColor: C.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotTitleCol: {
    flex: 1,
  },
  slotTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  slotTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.2,
  },
  stageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: C.purpleBg,
    borderColor: C.purpleBorder,
  },
  stageBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: C.purpleLight,
  },
  slotSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.textMuted,
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    marginVertical: 14,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  metricChip: {
    flexGrow: 1,
    minWidth: '45%',
    backgroundColor: C.cardInner,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  metricLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: C.textDim,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 3,
  },
  slotListHeading: {
    fontSize: 10.5,
    fontWeight: '800',
    color: C.textDim,
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  modulePillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
  },
  moduleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.purpleLight,
  },
  modulePillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  bridgeCard: {
    backgroundColor: C.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    overflow: 'hidden',
  },
  bridgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  bridgeIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bridgeTextCol: {
    flex: 1,
  },
  bridgeTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: C.text,
  },
  bridgeSub: {
    fontSize: 11.5,
    color: C.textMuted,
    marginTop: 2,
  },
  bridgeDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginHorizontal: 14,
  },
});
