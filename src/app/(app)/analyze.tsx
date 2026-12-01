import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';

import { DomsHealthPane } from '@/components/expert/doms-form';
import {
  AlertTriangleIcon,
  CheckIcon,
  HealthDeletePreviewCard,
  computeHealthCounts,
  flattenDomsHistory,
} from '@/components/expert/health-shared';
import { InjuriesHealthPane } from '@/components/expert/injury-picker';
import { RecommendationTabPane } from '@/components/expert/recommendation-pane';
import {
  DangerConfirmModal,
  WorkoutValidationModal,
} from '@/components/ui/alert-panels';
import { useExercises } from '@/hooks/use-exercises';
import { useExpertData } from '@/hooks/use-expert';
import { useWorkouts } from '@/hooks/use-workouts';
import type {
  DomsHistoryEntry,
  ExpertDataState,
  InjuryRecord,
} from '@/types/expert';

// ─── Cyber Dark Renk Paleti (workout-preferences / progress standardı) ───
const C = {
  bg: '#080B14',
  cardBg: '#101524',
  cardInner: '#0C101C',
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',

  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(139, 92, 246, 0.36)',

  cyan: '#38BDF8',
  cyanBg: 'rgba(56, 189, 248, 0.12)',
  cyanBorder: 'rgba(56, 189, 248, 0.34)',

  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.36)',

  amber: '#F59E0B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.14)',
  amberBorder: 'rgba(245, 158, 11, 0.36)',
};

// ─── Sekme Yapılandırması (Sonraki aşamalarda kolay genişletilebilir yapı) ───
export type ExpertTabKey = 'analysis' | 'health' | 'split';

interface ExpertTabConfig {
  key: ExpertTabKey;
  index: number;
  label: string;
  sectionTitle: string;
  sectionSubtitle: string;
  accentColor: string;
  badgeBg: string;
  badgeBorder: string;
  plannedModules: readonly string[];
}

const EXPERT_TABS: readonly ExpertTabConfig[] = [
  {
    key: 'analysis',
    index: 0,
    label: 'Analiz',
    sectionTitle: 'Uzman Analiz Motoru',
    sectionSubtitle:
      'Kural tabanlı kas dengesi, yorgunluk/toparlanma durumu, RPE sinyalleri ve hacim önerileri burada yer alacak.',
    accentColor: C.purpleLight,
    badgeBg: C.purpleBg,
    badgeBorder: C.purpleBorder,
    plannedModules: [
      'Kas Dengesi & Hacim',
      'Toparlanma Sinyalleri',
      'Kural Tabanlı Uyarılar',
      'RPE & Yüklenme Trendi',
    ],
  },
  {
    key: 'health',
    index: 1,
    label: 'Ağrı & Sakatlık',
    sectionTitle: 'Kas Ağrısı (DOMS) & Sakatlıklar',
    sectionSubtitle:
      'Günlük bölgesel DOMS şiddetleri ve aktif/geçmiş sakatlık kayıtları bu sekmeden yönetilecek.',
    accentColor: C.amberLight,
    badgeBg: C.amberBg,
    badgeBorder: C.amberBorder,
    plannedModules: [
      'Günlük DOMS Girişi',
      'Bölgesel Ağrı Haritası',
      'Aktif Sakatlık Kısıtları',
      'Alternatif Hareket Kalkanı',
    ],
  },
  {
    key: 'split',
    index: 2,
    label: 'Önerilen Program',
    sectionTitle: 'Akıllı Program Önerisi',
    sectionSubtitle:
      'Salon ekipmanların, hedef kasların ve sağlık durumuna göre kişiselleştirilen haftalık split kurgusu burada oluşturulacak.',
    accentColor: C.emeraldLight,
    badgeBg: C.emeraldBg,
    badgeBorder: C.emeraldBorder,
    plannedModules: [
      'Kişisel Split Üretimi',
      'Ekipman Uyumlu Egzersizler',
      'Hacim & Frekans Dağılımı',
      'Programa Doğrudan Aktarım',
    ],
  },
] as const;

const TAB_BAR_GAP = 8;
const SUBTAB_BAR_GAP = 10;

function parseExpertTab(raw?: string | string[]): ExpertTabKey {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'health' || value === 'analysis' || value === 'split') {
    return value;
  }
  return 'analysis';
}

// ─── Minimalist Vektörel İkonlar ───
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

function ShieldPulseIcon({ color = C.amberLight, size = 22 }: { color?: string; size?: number }) {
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

function LayersGridIcon({ color = C.emeraldLight, size = 22 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="3" y="4" width="18" height="16" rx="3" strokeWidth={2} />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M9 10v10" />
    </Svg>
  );
}

function ChevronRightIcon({ color = C.textDim, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </Svg>
  );
}

function TabSlotIcon({ tabKey }: { tabKey: ExpertTabKey }) {
  if (tabKey === 'health') return <ShieldPulseIcon color={C.amberLight} size={22} />;
  if (tabKey === 'split') return <LayersGridIcon color={C.emeraldLight} size={22} />;
  return <PulseRadarIcon color={C.purpleLight} size={22} />;
}

// ─── Modüler Sekme İskeleti (İçerikler Sonraki Adımda Buraya Takılacak) ───
interface TabScaffoldProps {
  config: ExpertTabConfig;
  expertData?: ExpertDataState;
  onOpenPreferences: () => void;
  onSelectTab: (tab: ExpertTabKey) => void;
}

function ExpertTabScaffold({
  config,
  expertData,
  onOpenPreferences,
  onSelectTab,
}: TabScaffoldProps) {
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
    <View style={styles.tabScaffoldWrap}>
      {/* Ana Sekme Tanıtım ve Altyapı Kartı */}
      <View style={[styles.slotCard, { borderColor: config.badgeBorder }]}>
        <View style={styles.slotHeaderRow}>
          <View
            style={[
              styles.slotIconBox,
              { backgroundColor: config.badgeBg, borderColor: config.badgeBorder },
            ]}
          >
            <TabSlotIcon tabKey={config.key} />
          </View>
          <View style={styles.slotTitleCol}>
            <View style={styles.slotTagRow}>
              <Text style={styles.slotTitle}>{config.sectionTitle}</Text>
              <View
                style={[
                  styles.stageBadge,
                  { backgroundColor: config.badgeBg, borderColor: config.badgeBorder },
                ]}
              >
                <Text style={[styles.stageBadgeText, { color: config.accentColor }]}>
                  Hazır Altyapı
                </Text>
              </View>
            </View>
            <Text style={styles.slotSubtitle}>{config.sectionSubtitle}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Canlı Bağlam Özeti (useExpertData üzerinden bağlı) */}
        <View style={styles.metricsGrid}>
          {config.key === 'analysis' && (
            <>
              <MetricChip label="Aktif Hedef" value={primaryGoalLabel} accent={C.purpleLight} />
              <MetricChip
                label="Odak Kas"
                value={`${priorityCount} kas seçili`}
                accent={C.cyan}
              />
              <MetricChip label="RPE Kaydı" value={`${rpeCount} kayıt`} accent={C.emeraldLight} />
            </>
          )}
          {config.key === 'health' && (
            <>
              <MetricChip
                label="Aktif Sakatlık"
                value={injuryCount > 0 ? `${injuryCount} kayıtlı` : 'Kayıt yok'}
                accent={injuryCount > 0 ? C.amberLight : C.emeraldLight}
              />
              <MetricChip
                label="Öneri Motoru"
                value={expertData?.recommendation ? 'Senkron' : 'Veri bekliyor'}
                accent={C.cyan}
              />
            </>
          )}
          {config.key === 'split' && (
            <>
              <MetricChip label="Aktif Salon" value={gymLabel} accent={C.emeraldLight} />
              <MetricChip label="Birincil Hedef" value={primaryGoalLabel} accent={C.purpleLight} />
            </>
          )}
        </View>

        {/* Planlanan Alt Modül Slotları */}
        <Text style={styles.slotListHeading}>EKLENECEK MODÜLLER</Text>
        <View style={styles.modulePillWrap}>
          {config.plannedModules.map((moduleName) => (
            <View key={moduleName} style={styles.modulePill}>
              <View style={[styles.moduleDot, { backgroundColor: config.accentColor }]} />
              <Text style={styles.modulePillText}>{moduleName}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Tercihler ve Sekmeler Arası Hızlı Köprü */}
      <View style={styles.bridgeCard}>
        <TouchableOpacity
          style={styles.bridgeRow}
          activeOpacity={0.75}
          onPress={onOpenPreferences}
        >
          <View style={[styles.bridgeIconBox, { backgroundColor: C.cyanBg, borderColor: C.cyanBorder }]}>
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

        {config.key !== 'health' && (
          <>
            <View style={styles.bridgeDivider} />
            <TouchableOpacity
              style={styles.bridgeRow}
              activeOpacity={0.75}
              onPress={() => onSelectTab('health')}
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
                <Text style={styles.bridgeTitle}>Ağrı & Sakatlık Sekmesine Geç</Text>
                <Text style={styles.bridgeSub}>
                  {injuryCount > 0
                    ? `${injuryCount} aktif sakatlık kaydı görünüyor`
                    : 'DOMS ve sakatlık durumunu kontrol et'}
                </Text>
              </View>
              <ChevronRightIcon color={C.textMuted} size={16} />
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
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

// ─── Ana Sayfa Bileşeni: Uzman Sistemi ───
type HealthSubTabKey = 'doms' | 'injuries';

function parseHealthSubTab(raw?: string | string[]): HealthSubTabKey | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'doms' || value === 'injuries') {
    return value;
  }
  return null;
}

export default function ExpertSystemScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    tab?: string | string[];
    subtab?: string | string[];
  }>();
  const { width: windowWidth } = useWindowDimensions();

  const {
    expertData,
    isLoading,
    isRefetching,
    refetch,
    saveDomsBatchMutation,
    updateDomsEntryMutation,
    deleteDomsEntryMutation,
    createInjuryMutation,
    updateInjuryMutation,
    deleteInjuryMutation,
    generateRecommendationMutation,
    reorderRecommendationMutation,
  } = useExpertData();

  const { workouts } = useWorkouts();
  const { exercises: exercisesCatalog } = useExercises();

  const parsedParamTab = params.tab !== undefined ? parseExpertTab(params.tab) : null;
  const [prevParamTab, setPrevParamTab] = useState<ExpertTabKey | null>(parsedParamTab);
  const [activeTab, setActiveTab] = useState<ExpertTabKey>(parsedParamTab ?? 'analysis');

  if (parsedParamTab && parsedParamTab !== prevParamTab) {
    setPrevParamTab(parsedParamTab);
    setActiveTab(parsedParamTab);
  }

  const parsedSubTab = params.subtab !== undefined ? parseHealthSubTab(params.subtab) : null;
  const [prevParamSubTab, setPrevParamSubTab] = useState<HealthSubTabKey | null>(parsedSubTab);
  const [healthSubTab, setHealthSubTab] = useState<HealthSubTabKey>(parsedSubTab ?? 'doms');

  if (parsedSubTab && parsedSubTab !== prevParamSubTab) {
    setPrevParamSubTab(parsedSubTab);
    setHealthSubTab(parsedSubTab);
  }

  // Silme Onay Modalı & Uyarı & Toast Durumları
  const [domsToDelete, setDomsToDelete] = useState<{
    entry: DomsHistoryEntry;
    muscleLabel: string;
  } | null>(null);
  const [injuryToDelete, setInjuryToDelete] = useState<{
    entry: InjuryRecord;
    typeLabel: string;
  } | null>(null);
  const [validationNotice, setValidationNotice] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [toastState, setToastState] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastState({ message, tone });
    toastTimerRef.current = setTimeout(() => {
      setToastState(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  const activeConfig = useMemo(
    () => EXPERT_TABS.find((t) => t.key === activeTab) ?? EXPERT_TABS[0],
    [activeTab]
  );

  // Ölçüm tabanlı 120Hz kayar sekme göstergesi ve yatay pager track'i
  const [tabsBarWidth, setTabsBarWidth] = useState<number>(() =>
    Math.max(240, Math.round(windowWidth - 32))
  );
  const [stageWidth, setStageWidth] = useState<number>(() =>
    Math.max(320, Math.round(windowWidth))
  );

  const singleTabWidth = Math.max(
    80,
    (tabsBarWidth - TAB_BAR_GAP * (EXPERT_TABS.length - 1)) / EXPERT_TABS.length
  );
  const pagerWidth = Math.round(stageWidth > 0 ? stageWidth : windowWidth);

  const tabProgress = useSharedValue(activeConfig.index);

  useEffect(() => {
    tabProgress.value = withTiming(activeConfig.index, {
      duration: 260,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });
  }, [activeConfig.index, tabProgress]);

  const indicatorAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tabProgress.value * (singleTabWidth + TAB_BAR_GAP) }],
  }));

  const pagerTrackAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -tabProgress.value * pagerWidth }],
  }));

  // Kas Ağrısı & Sakatlıklar alt sekmeleri için 120Hz kayar gösterge ve yatay pager
  const [subtabsInnerWidth, setSubtabsInnerWidth] = useState<number>(() =>
    Math.max(220, Math.round(windowWidth - 42))
  );
  const singleSubtabWidth = Math.max(80, (subtabsInnerWidth - SUBTAB_BAR_GAP) / 2);
  const subtabIndex = healthSubTab === 'injuries' ? 1 : 0;
  const subtabProgress = useSharedValue(subtabIndex);

  useEffect(() => {
    subtabProgress.value = withTiming(subtabIndex, {
      duration: 260,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });
  }, [subtabIndex, subtabProgress]);

  const subtabIndicatorAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: subtabProgress.value * (singleSubtabWidth + SUBTAB_BAR_GAP) }],
  }));

  const subPagerTrackAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -subtabProgress.value * pagerWidth }],
  }));

  const handleOpenPreferences = useCallback(() => {
    router.push('/(app)/workout-preferences' as any);
  }, [router]);

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleOpenCustomProgram = useCallback(() => {
    router.push('/(app)/program/custom' as any);
  }, [router]);

  const handleOpenWorkoutTab = useCallback(() => {
    router.push('/(app)/(tabs)/workout' as any);
  }, [router]);

  const handleConfirmDeleteDoms = useCallback(async () => {
    if (!domsToDelete) return;
    try {
      await deleteDomsEntryMutation.mutateAsync({
        reportDate: domsToDelete.entry.report_date,
        muscleGroup: domsToDelete.entry.muscle_group,
      });
      setDomsToDelete(null);
      showToast('Kas ağrısı kaydı silindi.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Kas ağrısı kaydı silinemedi.';
      showToast(msg, 'error');
    }
  }, [deleteDomsEntryMutation, domsToDelete, showToast]);

  const handleConfirmDeleteInjury = useCallback(async () => {
    if (!injuryToDelete) return;
    try {
      await deleteInjuryMutation.mutateAsync(injuryToDelete.entry.id);
      setInjuryToDelete(null);
      showToast('Sakatlık kaydı silindi.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sakatlık kaydı silinemedi.';
      showToast(msg, 'error');
    }
  }, [deleteInjuryMutation, injuryToDelete, showToast]);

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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Sabit Üst Başlık ve Sekme Çubuğu */}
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
            onPress={handleOpenPreferences}
            style={styles.prefsBtn}
            activeOpacity={0.75}
            accessibilityLabel="Antrenman Tercihleri"
          >
            <SlidersIcon color={C.purpleLight} size={15} />
            <Text style={styles.prefsBtnText}>Tercihler</Text>
          </TouchableOpacity>
        </View>

        {/* 3 Sekmeli Kayar Kapsül Çubuğu */}
        <View
          style={styles.tabsBar}
          onLayout={(e) => {
            const w = Math.round(e.nativeEvent.layout.width);
            if (w > 0 && w !== tabsBarWidth) {
              setTabsBarWidth(w);
            }
          }}
        >
          <Reanimated.View
            pointerEvents="none"
            style={[
              styles.tabIndicator,
              {
                width: singleTabWidth,
                borderColor: activeConfig.accentColor,
                backgroundColor: activeConfig.badgeBg,
              },
              indicatorAnimStyle,
            ]}
          />

          {EXPERT_TABS.map((tab) => {
            const isSelected = tab.key === activeTab;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={({ pressed }) => [
                  styles.tabButton,
                  pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
                ]}
              >
                <Text
                  style={[styles.tabButtonText, isSelected && styles.tabButtonTextActive]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Yükleme Durumu veya 120Hz Yatay Sekme Sahnesi */}
      {isLoading && !expertData ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={C.purpleLight} />
          <Text style={styles.loadingText}>Uzman verileri hazırlanıyor...</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={styles.pagerViewport}
            onLayout={(e) => {
              const w = Math.round(e.nativeEvent.layout.width);
              if (w > 0 && w !== stageWidth) {
                setStageWidth(w);
              }
            }}
          >
            <Reanimated.View
              style={[
                styles.pagerTrack,
                { width: pagerWidth * EXPERT_TABS.length },
                pagerTrackAnimStyle,
              ]}
            >
              {EXPERT_TABS.map((tab) =>
                tab.key === 'health' ? (
                  <View
                    key={tab.key}
                    style={{
                      width: pagerWidth,
                      flexGrow: 0,
                      flexShrink: 0,
                      height: '100%',
                      minHeight: 0,
                      overflow: 'hidden',
                    }}
                  >
                    {/* Web paritesinde 120Hz Kayar Kas Ağrısı & Sakatlıklar Alt Sekmeleri */}
                    <View style={styles.subtabsStickyWrap}>
                      <View style={styles.subtabsBar}>
                        <View
                          style={styles.subtabsInner}
                          onLayout={(e) => {
                            const w = Math.round(e.nativeEvent.layout.width);
                            if (w > 0 && w !== subtabsInnerWidth) {
                              setSubtabsInnerWidth(w);
                            }
                          }}
                        >
                          <Reanimated.View
                            pointerEvents="none"
                            style={[
                              styles.subtabIndicator,
                              { width: singleSubtabWidth },
                              subtabIndicatorAnimStyle,
                            ]}
                          />

                          <Pressable
                            style={({ pressed }) => [
                              styles.subtabButton,
                              pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
                            ]}
                            onPress={() => setHealthSubTab('doms')}
                          >
                            <View
                              style={[
                                styles.subtabDot,
                                healthSubTab === 'doms' && styles.subtabDotActive,
                              ]}
                            />
                            <Text
                              style={[
                                styles.subtabText,
                                healthSubTab === 'doms' && styles.subtabTextActive,
                              ]}
                            >
                              Kas Ağrısı
                            </Text>
                            {activeDomsCount > 0 ? (
                              <View style={styles.subtabCountPill}>
                                <Text style={styles.subtabCountText}>{activeDomsCount}</Text>
                              </View>
                            ) : null}
                          </Pressable>

                          <Pressable
                            style={({ pressed }) => [
                              styles.subtabButton,
                              pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
                            ]}
                            onPress={() => setHealthSubTab('injuries')}
                          >
                            <View
                              style={[
                                styles.subtabDot,
                                healthSubTab === 'injuries' && styles.subtabDotActive,
                              ]}
                            />
                            <Text
                              style={[
                                styles.subtabText,
                                healthSubTab === 'injuries' && styles.subtabTextActive,
                              ]}
                            >
                              Sakatlıklar
                            </Text>
                            {activeInjuryCount > 0 ? (
                              <View style={styles.subtabCountPillRed}>
                                <Text style={styles.subtabCountTextRed}>{activeInjuryCount}</Text>
                              </View>
                            ) : null}
                          </Pressable>
                        </View>
                      </View>
                    </View>

                    {/* 120Hz Yatay Alt Sekme Pager'ı */}
                    <View style={styles.subPagerViewport}>
                      <Reanimated.View
                        style={[
                          styles.subPagerTrack,
                          { width: pagerWidth * 2 },
                          subPagerTrackAnimStyle,
                        ]}
                      >
                        <ScrollView
                          style={{
                            width: pagerWidth,
                            flexGrow: 0,
                            flexShrink: 0,
                            height: '100%',
                          }}
                          contentContainerStyle={styles.subPageContent}
                          showsVerticalScrollIndicator={false}
                          keyboardShouldPersistTaps="handled"
                          nestedScrollEnabled
                          refreshControl={
                            <RefreshControl
                              refreshing={isRefetching}
                              onRefresh={handleRefresh}
                              tintColor={C.purpleLight}
                              colors={[C.purple]}
                            />
                          }
                        >
                          <DomsHealthPane
                            muscles={expertData?.catalog?.detailed_muscles ?? []}
                            domsDaily={expertData?.doms_daily}
                            isSavingBatch={saveDomsBatchMutation.isPending}
                            isUpdatingEntry={updateDomsEntryMutation.isPending}
                            onSaveBatch={async (items) => {
                              await saveDomsBatchMutation.mutateAsync(items);
                            }}
                            onUpdateEntry={async (reportDate, muscleGroup, severity) => {
                              await updateDomsEntryMutation.mutateAsync({
                                reportDate,
                                muscleGroup,
                                data: { severity, notes: '' },
                              });
                            }}
                            onRequestDelete={(entry, muscleLabel) =>
                              setDomsToDelete({ entry, muscleLabel })
                            }
                            onValidationError={(title, message) =>
                              setValidationNotice({ title, message })
                            }
                            onToast={showToast}
                          />
                        </ScrollView>

                        <ScrollView
                          style={{
                            width: pagerWidth,
                            flexGrow: 0,
                            flexShrink: 0,
                            height: '100%',
                          }}
                          contentContainerStyle={styles.subPageContent}
                          showsVerticalScrollIndicator={false}
                          keyboardShouldPersistTaps="handled"
                          nestedScrollEnabled
                          refreshControl={
                            <RefreshControl
                              refreshing={isRefetching}
                              onRefresh={handleRefresh}
                              tintColor={C.purpleLight}
                              colors={[C.purple]}
                            />
                          }
                        >
                          <InjuriesHealthPane
                            injuries={expertData?.injuries}
                            injuryAreas={expertData?.catalog?.injury_areas}
                            injuryTypes={expertData?.catalog?.injury_types}
                            isSubmitting={
                              createInjuryMutation.isPending || updateInjuryMutation.isPending
                            }
                            onCreateInjury={async (payload) => {
                              await createInjuryMutation.mutateAsync(payload);
                            }}
                            onUpdateInjury={async (injuryId, payload) => {
                              await updateInjuryMutation.mutateAsync({ injuryId, data: payload });
                            }}
                            onRequestDelete={(entry, typeLabel) =>
                              setInjuryToDelete({ entry, typeLabel })
                            }
                            onToast={showToast}
                          />
                        </ScrollView>
                      </Reanimated.View>
                    </View>
                  </View>
                ) : tab.key === 'split' ? (
                  <View
                    key={tab.key}
                    style={{
                      width: pagerWidth,
                      flexGrow: 0,
                      flexShrink: 0,
                      height: '100%',
                      minHeight: 0,
                      overflow: 'hidden',
                    }}
                  >
                    <RecommendationTabPane
                      pagerWidth={pagerWidth}
                      expertData={expertData}
                      workouts={workouts}
                      exercisesCatalog={exercisesCatalog}
                      isRefetching={isRefetching}
                      onRefresh={handleRefresh}
                      onOpenCustomProgram={handleOpenCustomProgram}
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
                      onToast={showToast}
                    />
                  </View>
                ) : (
                  <ScrollView
                    key={tab.key}
                    style={{
                      width: pagerWidth,
                      flexGrow: 0,
                      flexShrink: 0,
                      height: '100%',
                      overflow: 'hidden',
                    }}
                    contentContainerStyle={styles.pageContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    refreshControl={
                      <RefreshControl
                        refreshing={isRefetching}
                        onRefresh={handleRefresh}
                        tintColor={C.purpleLight}
                        colors={[C.purple]}
                      />
                    }
                  >
                    <ExpertTabScaffold
                      config={tab}
                      expertData={expertData}
                      onOpenPreferences={handleOpenPreferences}
                      onSelectTab={setActiveTab}
                    />
                  </ScrollView>
                )
              )}
            </Reanimated.View>
          </View>
        </KeyboardAvoidingView>
      )}

      {/* Yüzen Bildirim Çubuğu */}
      {toastState ? (
        <View
          pointerEvents="none"
          style={[
            styles.toastBanner,
            { bottom: Math.max(18, insets.bottom + 12) },
            toastState.tone === 'error' ? styles.toastBannerError : styles.toastBannerSuccess,
          ]}
        >
          {toastState.tone === 'error' ? (
            <AlertTriangleIcon color="#FB7185" size={16} />
          ) : (
            <CheckIcon color={C.emeraldLight} size={16} />
          )}
          <Text style={styles.toastText}>{toastState.message}</Text>
        </View>
      ) : null}

      {/* Kas Ağrısı Silme Onay Panosu (Ortak alert-panels.tsx içinde) */}
      <DangerConfirmModal
        visible={domsToDelete !== null}
        title="Kas Ağrısı Kaydını Sil"
        subtitle="Gecikmiş kas ağrısı (DOMS) kaydı kaldırılacak"
        highlightText={domsToDelete ? domsToDelete.muscleLabel : ''}
        descriptionText=" için kaydedilen gecikmiş kas ağrısı (DOMS) kaydını silmek istediğinize emin misiniz?"
        previewCard={
          domsToDelete ? (
            <HealthDeletePreviewCard
              domsEntry={domsToDelete.entry}
              muscleLabel={domsToDelete.muscleLabel}
            />
          ) : null
        }
        warningText="Bu kas ağrısı kaydı silindiğinde toparlanma skoru ve uzman planlama hacmi anında yeniden kalibre edilecektir."
        cancelText="Vazgeç"
        confirmText="Kaydı Sil"
        busy={deleteDomsEntryMutation.isPending}
        onCancel={() => setDomsToDelete(null)}
        onConfirm={() => {
          void handleConfirmDeleteDoms();
        }}
      />

      {/* Sakatlık Silme Onay Panosu (Ortak alert-panels.tsx içinde) */}
      <DangerConfirmModal
        visible={injuryToDelete !== null}
        title="Sakatlık Kaydını Sil"
        subtitle="Sakatlık ve hareket kısıtı kaydı kaldırılacak"
        highlightText={injuryToDelete ? injuryToDelete.entry.area : ''}
        descriptionText=" bölgesine ait sakatlık / hareket kısıtı kaydını silmek istediğinize emin misiniz?"
        previewCard={
          injuryToDelete ? (
            <HealthDeletePreviewCard
              injuryEntry={injuryToDelete.entry}
              injuryTypeLabel={injuryToDelete.typeLabel}
            />
          ) : null
        }
        warningText="Bu sakatlık kaydı silindiğinde ilgili kas ve eklemlere uygulanan hareket kısıtları ve güvenlik filtreleri anında kaldırılacaktır."
        cancelText="Vazgeç"
        confirmText="Kaydı Sil"
        busy={deleteInjuryMutation.isPending}
        onCancel={() => setInjuryToDelete(null)}
        onConfirm={() => {
          void handleConfirmDeleteInjury();
        }}
      />

      {/* Doğrulama Uyarı Panosu */}
      <WorkoutValidationModal
        visible={validationNotice !== null}
        onClose={() => setValidationNotice(null)}
        title={validationNotice?.title ?? ''}
        message={validationNotice?.message ?? ''}
        actionLabel="Tamam"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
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
    marginBottom: 14,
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
    backgroundColor: C.emeraldLight,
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

  // ─── Sekme Çubuğu ───
  tabsBar: {
    position: 'relative',
    flexDirection: 'row',
    gap: TAB_BAR_GAP,
  },
  tabIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 12,
    borderWidth: 1.5,
    shadowColor: C.purple,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.textMuted,
  },
  tabButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  // ─── Pager ───
  pagerViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  pagerTrack: {
    flex: 1,
    flexDirection: 'row',
  },
  pageContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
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

  // ─── Modüler Sekme İskeleti Stilleri ───
  tabScaffoldWrap: {
    gap: 14,
  },
  slotCard: {
    backgroundColor: C.cardBg,
    borderRadius: 18,
    borderWidth: 1.2,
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
  },
  stageBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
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
  },
  modulePillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#CBD5E1',
  },

  // ─── Köprü Kartı ───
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

  // ─── Ağrı & Sakatlık Alt Sekmeleri + Floating Toast ───
  flexOne: {
    flex: 1,
  },
  subtabsStickyWrap: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
  },
  subtabsBar: {
    padding: 4,
    borderRadius: 14,
    backgroundColor: '#0E1322',
    borderWidth: 1,
    borderColor: 'rgba(108, 99, 255, 0.18)',
  },
  subtabsInner: {
    position: 'relative',
    flexDirection: 'row',
    gap: SUBTAB_BAR_GAP,
  },
  subtabIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderColor: 'rgba(192, 132, 252, 0.42)',
  },
  subtabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  subPagerViewport: {
    flex: 1,
    minHeight: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  subPagerTrack: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
  },
  subPageContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 32,
  },
  subtabDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.textDim,
  },
  subtabDotActive: {
    backgroundColor: C.purpleLight,
  },
  subtabText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.textMuted,
  },
  subtabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  subtabCountPill: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  subtabCountText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: C.amberLight,
  },
  subtabCountPillRed: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  subtabCountTextRed: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FB7185',
  },
  toastBanner: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.2,
    backgroundColor: '#0D1324',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 10,
  },
  toastBannerSuccess: {
    borderColor: 'rgba(16, 185, 129, 0.55)',
  },
  toastBannerError: {
    borderColor: 'rgba(244, 63, 94, 0.55)',
  },
  toastText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#F8FAFC',
  },
});
