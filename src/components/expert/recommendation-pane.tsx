import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useRouter } from 'expo-router';

import {
  CYCLE_WEEK_OPTIONS,
  REPS_PRESETS,
  addExerciseToDay,
  computeDayTrackingState,
  computeWeekSummary,
  normalizeRecommendationWeeks,
  resolveActiveRecommendationWeekIndex,
  updateExerciseSetsReps,
  type DayTrackingStatus,
} from '@/lib/expert-recommendation';
import type { Exercise } from '@/types/exercise';
import type { ExpertDataState, RecommendationWeek } from '@/types/expert';
import type { Workout } from '@/types/workout';

import { DayOptionsSheet } from './day-options-sheet';

const REC_C = {
  bg: '#080B14',
  cardBg: '#101524',
  cardInner: '#0C101C',
  cardBorder: 'rgba(108, 99, 255, 0.22)',
  subtleBorder: 'rgba(255, 255, 255, 0.08)',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleSoft: '#D8B4FE',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(167, 139, 250, 0.42)',
  cyan: '#38BDF8',
  cyanBg: 'rgba(56, 189, 248, 0.12)',
  cyanBorder: 'rgba(56, 189, 248, 0.38)',
  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.45)',
  amber: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.12)',
  amberBorder: 'rgba(251, 191, 36, 0.35)',
  rose: '#F43F5E',
  roseLight: '#FB7185',
  roseBg: 'rgba(244, 63, 94, 0.12)',
  roseBorder: 'rgba(244, 63, 94, 0.38)',
};

const SUBTAB_GAP = 10;

// ─── Vektörel İkonlar ───
function BackArrowIcon({ color = REC_C.purpleSoft, size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.3} d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function ChevronRightIcon({ color = REC_C.textMuted, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
    </Svg>
  );
}

function SparkBrainIcon({ color = REC_C.purpleLight, size = 21 }: { color?: string; size?: number }) {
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

function EditListIcon({ color = REC_C.cyan, size = 20 }: { color?: string; size?: number }) {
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

function CalendarIcon({ color = REC_C.cyan, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="3" y="4" width="18" height="18" rx="2" strokeWidth={2} />
      <Path strokeLinecap="round" strokeWidth={2} d="M16 2v4M8 2v4M3 10h18" />
    </Svg>
  );
}

function RefreshIcon({ color = REC_C.purpleSoft, size = 14 }: { color?: string; size?: number }) {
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

function PlusIcon({ color = REC_C.emeraldLight, size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M12 5v14M5 12h14" />
    </Svg>
  );
}

function CloseIcon({ color = REC_C.textMuted, size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.3} d="M18 6L6 18M6 6l12 12" />
    </Svg>
  );
}

function TargetIcon({ color = REC_C.purpleLight, size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="9" strokeWidth={2} />
      <Circle cx="12" cy="12" r="3" strokeWidth={2} />
    </Svg>
  );
}

function BoltIcon({ color = REC_C.emeraldLight, size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.1}
        d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"
      />
    </Svg>
  );
}

function getStatusAccent(status: DayTrackingStatus) {
  switch (status) {
    case 'completed':
      return {
        color: '#4ADE80',
        bg: 'rgba(34, 197, 94, 0.14)',
        border: 'rgba(74, 222, 128, 0.35)',
        cardBorder: 'rgba(74, 222, 128, 0.24)',
      };
    case 'rest':
    case 'template_rest':
      return {
        color: '#FBBF24',
        bg: 'rgba(245, 158, 11, 0.14)',
        border: 'rgba(251, 191, 36, 0.35)',
        cardBorder: 'rgba(251, 191, 36, 0.24)',
      };
    case 'today':
      return {
        color: '#38BDF8',
        bg: 'rgba(56, 189, 248, 0.14)',
        border: 'rgba(56, 189, 248, 0.38)',
        cardBorder: 'rgba(56, 189, 248, 0.26)',
      };
    case 'missed':
      return {
        color: '#F87171',
        bg: 'rgba(239, 68, 68, 0.14)',
        border: 'rgba(248, 113, 113, 0.35)',
        cardBorder: 'rgba(248, 113, 113, 0.24)',
      };
    case 'pre_program':
      return {
        color: '#94A3B8',
        bg: 'rgba(148, 163, 184, 0.14)',
        border: 'rgba(148, 163, 184, 0.32)',
        cardBorder: 'rgba(148, 163, 184, 0.22)',
      };
    case 'upcoming':
    case 'template_workout':
    default:
      return {
        color: '#C084FC',
        bg: 'rgba(168, 85, 247, 0.14)',
        border: 'rgba(168, 85, 247, 0.38)',
        cardBorder: 'rgba(139, 92, 246, 0.24)',
      };
  }
}

export interface RecommendationTabPaneProps {
  pagerWidth: number;
  expertData?: ExpertDataState;
  workouts: Workout[];
  exercisesCatalog: Exercise[];
  isRefetching: boolean;
  onRefresh: () => void;
  onOpenCustomProgram: () => void;
  onOpenWorkoutTab: () => void;
  onGenerate: (durationWeeks: number) => Promise<void>;
  onReorder: (weeks: RecommendationWeek[]) => Promise<void>;
  isGenerating: boolean;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function RecommendationTabPane({
  pagerWidth,
  expertData,
  workouts,
  exercisesCatalog,
  isRefetching,
  onRefresh,
  onOpenCustomProgram,
  onOpenWorkoutTab,
  onGenerate,
  onReorder,
  isGenerating,
  onToast,
}: RecommendationTabPaneProps) {
  const router = useRouter();
  const recommendation = expertData?.recommendation ?? null;
  const normalizedWeeks = useMemo(
    () => normalizeRecommendationWeeks(recommendation),
    [recommendation]
  );
  const hasRecommendation = normalizedWeeks.length > 0;
  const userCreatedAt = expertData?.user?.created_at ?? null;

  // Giriş Hub vs Uzman Öneri Programı ekranı + Alt sekmeler (Taslak / Takip)
  const [viewMode, setViewMode] = useState<'hub' | 'expert'>('hub');
  const [subTab, setSubTab] = useState<'draft' | 'tracking'>('draft');
  const [selectedCycleWeeks, setSelectedCycleWeeks] = useState<number>(1);
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number>(() =>
    resolveActiveRecommendationWeekIndex(recommendation, userCreatedAt)
  );

  // Öneri ilk geldiğinde aktif haftayı uyarla
  const [prevRecGenAt, setPrevRecGenAt] = useState<string | undefined>(recommendation?.generated_at);
  if (recommendation?.generated_at !== prevRecGenAt) {
    setPrevRecGenAt(recommendation?.generated_at);
    setSelectedWeekIndex(resolveActiveRecommendationWeekIndex(recommendation, userCreatedAt));
  }

  const safeWeekIndex = Math.max(
    0,
    Math.min(Math.max(0, normalizedWeeks.length - 1), selectedWeekIndex)
  );
  const activeWeek = normalizedWeeks[safeWeekIndex];

  // Alt sekme 120Hz Reanimated kayma animasyonu
  const [subtabsInnerWidth, setSubtabsInnerWidth] = useState<number>(() =>
    Math.max(220, Math.round(pagerWidth - 42))
  );
  const singleSubtabWidth = Math.max(80, (subtabsInnerWidth - SUBTAB_GAP) / 2);
  const subtabIndex = subTab === 'tracking' ? 1 : 0;
  const subtabProgress = useSharedValue(subtabIndex);

  useEffect(() => {
    subtabProgress.value = withTiming(subtabIndex, {
      duration: 260,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });
  }, [subtabIndex, subtabProgress]);

  const subtabIndicatorAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: subtabProgress.value * (singleSubtabWidth + SUBTAB_GAP) }],
  }));

  const subPagerTrackAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -subtabProgress.value * pagerWidth }],
  }));

  // Modallar
  const [refreshModalVisible, setRefreshModalVisible] = useState(false);
  const [refreshWeeksDraft, setRefreshWeeksDraft] = useState<number>(
    Math.max(1, Math.min(4, Number(recommendation?.duration_weeks) || 1))
  );

  const [editSetsModal, setEditSetsModal] = useState<{
    weekIndex: number;
    dayIndex: number;
    exIndex: number;
    exerciseName: string;
    sets: number;
    reps: string;
  } | null>(null);

  const [addExModal, setAddExModal] = useState<{
    weekIndex: number;
    dayIndex: number;
    dayLabel: string;
    dayTitle: string;
    existingIds: Set<string>;
  } | null>(null);
  const [addExQuery, setAddExQuery] = useState('');

  const [dayMenuTarget, setDayMenuTarget] = useState<{
    dayIndex: number;
    dayLabel: string;
    sessionTitle: string;
    accentColor: string;
    canReorderExercises: boolean;
  } | null>(null);

  const draftSummary = useMemo(
    () =>
      computeWeekSummary(
        activeWeek,
        safeWeekIndex,
        recommendation,
        workouts,
        'template',
        userCreatedAt
      ),
    [activeWeek, safeWeekIndex, recommendation, workouts, userCreatedAt]
  );

  const trackingSummary = useMemo(
    () =>
      computeWeekSummary(
        activeWeek,
        safeWeekIndex,
        recommendation,
        workouts,
        'tracking',
        userCreatedAt
      ),
    [activeWeek, safeWeekIndex, recommendation, workouts, userCreatedAt]
  );

  const filteredCatalogExercises = useMemo(() => {
    if (!addExModal) return [];
    const q = addExQuery.trim().toLocaleLowerCase('tr-TR');
    return exercisesCatalog
      .filter((ex) => {
        if (addExModal.existingIds.has(String(ex.id))) return false;
        if (!q) return true;
        return (
          ex.name.toLocaleLowerCase('tr-TR').includes(q) ||
          ex.muscle.toLocaleLowerCase('tr-TR').includes(q) ||
          ex.muscle_group.toLocaleLowerCase('tr-TR').includes(q)
        );
      })
      .slice(0, 60);
  }, [addExModal, addExQuery, exercisesCatalog]);

  const handleOpenRefreshModal = useCallback(() => {
    const curWeeks = Number(recommendation?.duration_weeks || normalizedWeeks.length || 1);
    const closest = CYCLE_WEEK_OPTIONS.includes(curWeeks as 1 | 2 | 3 | 4) ? curWeeks : 1;
    setRefreshWeeksDraft(closest);
    setRefreshModalVisible(true);
  }, [recommendation?.duration_weeks, normalizedWeeks.length]);

  const handleConfirmGenerate = useCallback(
    async (weeksCount: number) => {
      try {
        await onGenerate(weeksCount);
        setRefreshModalVisible(false);
        setSelectedWeekIndex(0);
        onToast(`${weeksCount} haftalık uzman öneri programı oluşturuldu.`, 'success');
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Öneri programı oluşturulamadı.';
        onToast(msg, 'error');
      }
    },
    [onGenerate, onToast]
  );

  const commitWeeksUpdate = useCallback(
    async (nextWeeks: RecommendationWeek[], successMessage?: string) => {
      try {
        await onReorder(nextWeeks);
        if (successMessage) onToast(successMessage, 'success');
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Değişiklik kaydedilemedi.';
        onToast(msg, 'error');
      }
    },
    [onReorder, onToast]
  );

  const handleSaveSetsModal = useCallback(async () => {
    if (!editSetsModal) return;
    const nextWeeks = updateExerciseSetsReps(
      normalizedWeeks,
      editSetsModal.weekIndex,
      editSetsModal.dayIndex,
      editSetsModal.exIndex,
      editSetsModal.sets,
      editSetsModal.reps
    );
    setEditSetsModal(null);
    await commitWeeksUpdate(nextWeeks, 'Set ve tekrar aralığı güncellendi.');
  }, [editSetsModal, normalizedWeeks, commitWeeksUpdate]);

  const handleAddExerciseFromCatalog = useCallback(
    async (ex: Exercise) => {
      if (!addExModal) return;
      const nextWeeks = addExerciseToDay(normalizedWeeks, addExModal.weekIndex, addExModal.dayIndex, {
        id: ex.id,
        name: ex.name,
        sets: 3,
        reps: '8-12',
      });
      setAddExModal(null);
      setAddExQuery('');
      await commitWeeksUpdate(nextWeeks, `"${ex.name}" programa eklendi.`);
    },
    [addExModal, normalizedWeeks, commitWeeksUpdate]
  );

  // ─── 1. GİRİŞ HUB GÖRÜNÜMÜ (2 KART: UZMAN SİSTEM ÖNERİSİ & KENDİ PROGRAMIM) ───
  if (viewMode === 'hub') {
    return (
      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={styles.hubContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={onRefresh}
            tintColor={REC_C.purpleLight}
            colors={[REC_C.purple]}
          />
        }
      >
        <View style={styles.hubIntroBox}>
          <Text style={styles.hubHeading}>Program Oluşturma & Planlama</Text>
          <Text style={styles.hubSub}>
            Uzman sisteminin bilimsel verilerinle ürettiği döngüsel programı seç veya sıfırdan kendi
            haftalık programını tasarla.
          </Text>
        </View>

        {/* Kart 1: Uzman Sistem Önerisi */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setViewMode('expert')}
          style={[styles.hubCard, styles.hubCardExpert]}
        >
          <View pointerEvents="none" style={[styles.hubAccentBar, { backgroundColor: REC_C.purpleLight }]} />
          <View style={styles.hubCardHeader}>
            <View style={[styles.hubIconBox, styles.hubIconBoxPurple]}>
              <SparkBrainIcon color={REC_C.purpleLight} size={22} />
            </View>
            <View style={styles.hubCardTitleCol}>
              <Text style={styles.hubCardTitle}>Uzman Sistem Önerisi</Text>
              <View
                style={[
                  styles.hubStatusPill,
                  hasRecommendation ? styles.hubStatusPillReady : styles.hubStatusPillEmpty,
                ]}
              >
                <Text
                  style={[
                    styles.hubStatusPillText,
                    { color: hasRecommendation ? REC_C.emeraldLight : REC_C.purpleSoft },
                  ]}
                  numberOfLines={1}
                >
                  {hasRecommendation
                    ? `${recommendation?.duration_weeks || normalizedWeeks.length} Haftalık · ${recommendation?.days_per_week || 0} Gün/Hafta`
                    : '1–4 Haftalık Akıllı Döngü'}
                </Text>
              </View>
            </View>
            <ChevronRightIcon color={REC_C.purpleSoft} size={18} />
          </View>

          <Text style={styles.hubCardDesc}>
            Profilindeki hedef kaslar, salon ekipmanların, kas ağrısı (DOMS) ve sakatlık
            kısıtlarına göre 1, 2, 3 veya 4 haftalık düzenlenebilir program üret ve canlı takip et.
          </Text>

          <View style={styles.hubActionBtnPurple}>
            <SparkBrainIcon color={REC_C.purpleSoft} size={15} />
            <Text style={styles.hubActionBtnPurpleText}>
              {hasRecommendation ? 'Programı & Takibi Aç' : 'Uzman Önerisini Başlat'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Kart 2: Kendi Programım */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onOpenCustomProgram}
          style={[styles.hubCard, styles.hubCardCustom]}
        >
          <View pointerEvents="none" style={[styles.hubAccentBar, { backgroundColor: REC_C.cyan }]} />
          <View style={styles.hubCardHeader}>
            <View style={[styles.hubIconBox, styles.hubIconBoxCyan]}>
              <EditListIcon color={REC_C.cyan} size={21} />
            </View>
            <View style={styles.hubCardTitleCol}>
              <Text style={styles.hubCardTitle}>Kendi Programım</Text>
              <View style={[styles.hubStatusPill, styles.hubStatusPillCyan]}>
                <Text style={[styles.hubStatusPillText, { color: REC_C.cyan }]} numberOfLines={1}>
                  Manuel Split Tasarımı
                </Text>
              </View>
            </View>
            <ChevronRightIcon color={REC_C.cyan} size={18} />
          </View>

          <Text style={styles.hubCardDesc}>
            Her günün antrenman türünü, dinlenme günlerini ve yapacağın egzersizleri kendi
            tercihlerine göre özgürce kurgula.
          </Text>

          <View style={styles.hubActionBtnCyan}>
            <EditListIcon color={REC_C.cyan} size={15} />
            <Text style={styles.hubActionBtnCyanText}>Kendi Programını Yaz</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // ─── 2. UZMAN SİSTEMİ PROGRAMI (2 SEKMELİ: ÖNERİ TASLAĞI & TAKİP DURUMU) ───
  const renderWeekPills = () => {
    if (normalizedWeeks.length <= 1) return null;
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.weekPillsScroll}
      >
        {normalizedWeeks.map((wk, idx) => {
          const isActive = idx === safeWeekIndex;
          return (
            <TouchableOpacity
              key={`${wk.label || idx}`}
              style={[styles.weekPill, isActive && styles.weekPillActive]}
              onPress={() => setSelectedWeekIndex(idx)}
              activeOpacity={0.78}
            >
              <Text style={[styles.weekPillText, isActive && styles.weekPillTextActive]}>
                {wk.label || `${idx + 1}. Hafta`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  };

  return (
    <View style={styles.flexOne}>
      {/* Sabit Üst Gezinti + 120Hz Alt Sekme Çubuğu */}
      <View style={styles.subtabsStickyWrap}>
        <View style={styles.expertSubHeaderRow}>
          <TouchableOpacity
            style={styles.hubBackBtn}
            onPress={() => setViewMode('hub')}
            activeOpacity={0.78}
          >
            <BackArrowIcon color={REC_C.purpleSoft} size={14} />
            <Text style={styles.hubBackBtnText}>Program Seçimi</Text>
          </TouchableOpacity>

          {hasRecommendation ? (
            <TouchableOpacity
              style={[styles.refreshPillBtn, isGenerating && styles.btnDisabled]}
              onPress={handleOpenRefreshModal}
              disabled={isGenerating}
              activeOpacity={0.78}
            >
              {isGenerating ? (
                <ActivityIndicator size="small" color={REC_C.purpleSoft} />
              ) : (
                <RefreshIcon color={REC_C.purpleSoft} size={13} />
              )}
              <Text style={styles.refreshPillBtnText}>Taslağı Yenile</Text>
            </TouchableOpacity>
          ) : null}
        </View>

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
              onPress={() => setSubTab('draft')}
            >
              <View style={[styles.subtabDot, subTab === 'draft' && styles.subtabDotActive]} />
              <Text
                style={[styles.subtabText, subTab === 'draft' && styles.subtabTextActive]}
                numberOfLines={1}
              >
                Öneri Taslağı
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.subtabButton,
                pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
              ]}
              onPress={() => setSubTab('tracking')}
            >
              <View style={[styles.subtabDot, subTab === 'tracking' && styles.subtabDotActive]} />
              <Text
                style={[styles.subtabText, subTab === 'tracking' && styles.subtabTextActive]}
                numberOfLines={1}
              >
                Takip Durumu
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* 120Hz Yatay Alt Sekme Pager'ı */}
      <View style={styles.subPagerViewport}>
        <Reanimated.View
          style={[styles.subPagerTrack, { width: pagerWidth * 2 }, subPagerTrackAnimStyle]}
        >
          {/* SEKME 1: ÖNERİ TASLAĞI (DÜZENLENEBİLİR PROGRAM) */}
          <ScrollView
            style={{ width: pagerWidth, flexGrow: 0, flexShrink: 0, height: '100%' }}
            contentContainerStyle={styles.subPageContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={onRefresh}
                tintColor={REC_C.purpleLight}
                colors={[REC_C.purple]}
              />
            }
          >
            {!hasRecommendation ? (
              <View style={styles.card}>
                <View style={styles.emptyHeroRow}>
                  <View style={styles.emptyIconCircle}>
                    <CalendarIcon color={REC_C.cyan} size={24} />
                  </View>
                  <View style={styles.flexOne}>
                    <Text style={styles.cardTitle}>Uzman Öneri Programı</Text>
                    <Text style={styles.cardSub}>
                      Profilindeki antrenman günü, ekipman, kas ağrısı (DOMS) ve aktif sakatlık
                      verilerine göre optimize edilmiş program oluştur.
                    </Text>
                  </View>
                </View>

                <View style={styles.cycleSelectBox}>
                  <View style={styles.cycleSelectHeader}>
                    <Text style={styles.cycleSelectTitle}>Kaç Haftalık Döngü Üretilsin?</Text>
                    <Text style={styles.cycleSelectHint}>{selectedCycleWeeks} Hafta</Text>
                  </View>
                  <View style={styles.cycleChipsRow}>
                    {CYCLE_WEEK_OPTIONS.map((wNum) => {
                      const isSel = selectedCycleWeeks === wNum;
                      return (
                        <TouchableOpacity
                          key={wNum}
                          style={[styles.cycleChip, isSel && styles.cycleChipActive]}
                          onPress={() => setSelectedCycleWeeks(wNum)}
                          activeOpacity={0.78}
                        >
                          <Text style={[styles.cycleChipText, isSel && styles.cycleChipTextActive]}>
                            {wNum} Hafta
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.generatePrimaryBtn, isGenerating && styles.btnDisabled]}
                  onPress={() => void handleConfirmGenerate(selectedCycleWeeks)}
                  disabled={isGenerating}
                  activeOpacity={0.82}
                >
                  {isGenerating ? (
                    <ActivityIndicator size="small" color={REC_C.emeraldLight} />
                  ) : (
                    <PlusIcon color={REC_C.emeraldLight} size={15} />
                  )}
                  <Text style={styles.generatePrimaryBtnText}>Öneri Programı Oluştur</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.paneStack}>
                {/* Özet Üst Kartı */}
                <View style={styles.card}>
                  <View style={styles.planHeadRow}>
                    <View style={[styles.hubIconBox, styles.hubIconBoxPurple]}>
                      <SparkBrainIcon color={REC_C.purpleLight} size={20} />
                    </View>
                    <View style={styles.flexOne}>
                      <Text style={styles.cardTitle} numberOfLines={2}>
                        {recommendation?.name || 'Uzman Öneri Programı'}
                      </Text>
                      <Text style={styles.cardSub}>
                        {recommendation?.generated_on_display || 'Bugün'} ·{' '}
                        {draftSummary.trainingDaysCount} Gün/Hafta ·{' '}
                        {recommendation?.duration_weeks || normalizedWeeks.length} Haftalık Döngü
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metricsRow}>
                    <View style={styles.metricBox}>
                      <View style={styles.metricIconLine}>
                        <CalendarIcon color={REC_C.purpleLight} size={13} />
                        <Text style={styles.metricLabel}>Antrenman</Text>
                      </View>
                      <Text style={styles.metricValue} numberOfLines={1}>
                        {draftSummary.trainingDaysCount}/{draftSummary.totalDaysCount}
                      </Text>
                    </View>

                    <View style={styles.metricBox}>
                      <View style={styles.metricIconLine}>
                        <TargetIcon color="#A78BFA" size={13} />
                        <Text style={styles.metricLabel}>Toplam</Text>
                      </View>
                      <Text style={styles.metricValue} numberOfLines={1}>
                        {draftSummary.totalExercises} Hareket
                      </Text>
                    </View>

                    <View style={styles.metricBox}>
                      <View style={styles.metricIconLine}>
                        <BoltIcon color={REC_C.emeraldLight} size={13} />
                        <Text style={styles.metricLabel}>Toplam Set</Text>
                      </View>
                      <Text style={[styles.metricValue, { color: REC_C.emeraldLight }]} numberOfLines={1}>
                        {draftSummary.totalSets} Set
                      </Text>
                    </View>
                  </View>

                  {renderWeekPills()}
                </View>

                {/* Gün Kartları (Düzenlenebilir Taslak) */}
                {(activeWeek?.days || []).map((day, dIdx) => {
                  const computed = computeDayTrackingState(
                    day,
                    dIdx,
                    safeWeekIndex,
                    recommendation,
                    workouts,
                    'template',
                    userCreatedAt
                  );
                  const accent = getStatusAccent(computed.status);

                  return (
                    <View
                      key={computed.slotId}
                      collapsable={false}
                      style={[styles.dayCard, { borderColor: accent.cardBorder }]}
                    >
                      <View
                        pointerEvents="none"
                        style={[styles.dayAccentBar, { backgroundColor: accent.color }]}
                      />

                      <View style={styles.dayTopRow}>
                        <View style={styles.dayTitleGroup}>
                          <Text style={styles.dayNameText}>{computed.slotLabel}</Text>
                          <Text style={styles.dayDotSep}>•</Text>
                          <Text style={[styles.dayTypeText, { color: accent.color }]} numberOfLines={1}>
                            {computed.displayTitle}
                          </Text>
                        </View>

                        <View style={styles.dayTopActions}>
                          <TouchableOpacity
                            style={styles.moreBtn}
                            onPress={() =>
                              setDayMenuTarget({
                                dayIndex: dIdx,
                                dayLabel: computed.slotLabel,
                                sessionTitle: computed.displayTitle,
                                accentColor: accent.color,
                                canReorderExercises: !computed.isRest && computed.exercises.length > 0,
                              })
                            }
                            activeOpacity={0.7}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Text style={styles.moreIcon}>⋮</Text>
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.daySubRow}>
                        <Text style={styles.dayFocusText} numberOfLines={2}>
                          {computed.displaySubtitle}
                        </Text>
                        {computed.totalSets > 0 ? (
                          <View style={styles.daySetsBadge}>
                            <Text style={styles.daySetsBadgeText}>{computed.totalSets} SET</Text>
                          </View>
                        ) : null}
                      </View>

                      {computed.displayReason ? (
                        <View style={styles.reasonBox}>
                          <Text style={styles.reasonText}>{computed.displayReason}</Text>
                        </View>
                      ) : null}

                      {!computed.isRest ? (
                        <View style={styles.exercisesCol}>
                          {computed.exercises.map((ex, exIdx) => (
                            <View key={`${ex.id}-${exIdx}`} style={styles.exerciseRow}>
                              {/* SOL: Animasyonlu GIF / Egzersiz Görsel Çerçevesi */}
                              <View style={styles.thumbnailFrame} />

                              {/* ORTA: Egzersiz Adı */}
                              <Text style={styles.exerciseNameText} numberOfLines={2}>
                                {exIdx + 1}. {ex.name}
                              </Text>

                              {/* SAĞ: Set x Tekrar Düzenleme Hapı */}
                              <TouchableOpacity
                                style={styles.setsRepsPill}
                                onPress={() =>
                                  setEditSetsModal({
                                    weekIndex: safeWeekIndex,
                                    dayIndex: dIdx,
                                    exIndex: exIdx,
                                    exerciseName: ex.name,
                                    sets: ex.sets,
                                    reps: ex.reps,
                                  })
                                }
                                activeOpacity={0.78}
                              >
                                <Text style={styles.setsRepsPillText}>
                                  {ex.sets} × {ex.reps} ✎
                                </Text>
                              </TouchableOpacity>
                            </View>
                          ))}

                          <TouchableOpacity
                            style={styles.addExerciseBtn}
                            onPress={() => {
                              setAddExQuery('');
                              setAddExModal({
                                weekIndex: safeWeekIndex,
                                dayIndex: dIdx,
                                dayLabel: computed.slotLabel,
                                dayTitle: computed.displayTitle,
                                existingIds: new Set(computed.exercises.map((e) => e.id)),
                              });
                            }}
                            activeOpacity={0.78}
                          >
                            <PlusIcon color={REC_C.purpleSoft} size={14} />
                            <Text style={styles.addExerciseBtnText}>Yeni Hareket Ekle</Text>
                          </TouchableOpacity>
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>

          {/* SEKME 2: TAKİP DURUMU */}
          <ScrollView
            style={{ width: pagerWidth, flexGrow: 0, flexShrink: 0, height: '100%' }}
            contentContainerStyle={styles.subPageContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={onRefresh}
                tintColor={REC_C.purpleLight}
                colors={[REC_C.purple]}
              />
            }
          >
            {!hasRecommendation ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Takip İçin Öneri Programı Gerekli</Text>
                <Text style={[styles.cardSub, { marginTop: 6, marginBottom: 14 }]}>
                  Canlı antrenman uyumunu ve eksik/tamamlanan seansları takip edebilmek için önce
                  Öneri Taslağı sekmesinden programını oluştur.
                </Text>
                <TouchableOpacity
                  style={styles.generatePrimaryBtn}
                  onPress={() => setSubTab('draft')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.generatePrimaryBtnText}>Öneri Taslağına Geç</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.paneStack}>
                {/* Haftalık Uyum / Takip Özeti */}
                <View style={styles.card}>
                  <View style={styles.trackingHeadRow}>
                    <View>
                      <Text style={styles.cardTitle}>Haftalık Takip Durumu</Text>
                      <Text style={styles.cardSub}>
                        {activeWeek?.label || `${safeWeekIndex + 1}. Hafta`} uyum özeti
                      </Text>
                    </View>
                    <View style={styles.adherenceBadge}>
                      <Text style={styles.adherenceBadgeText}>
                        %{trackingSummary.adherencePct} Uyum
                      </Text>
                    </View>
                  </View>

                  <View style={styles.adherenceTrack}>
                    <View
                      style={[
                        styles.adherenceFill,
                        { width: `${Math.min(100, trackingSummary.adherencePct)}%` },
                      ]}
                    />
                  </View>

                  <View style={styles.trackingStatsGrid}>
                    <View style={[styles.trackStatPill, { borderColor: 'rgba(74, 222, 128, 0.35)' }]}>
                      <Text style={[styles.trackStatVal, { color: '#4ADE80' }]}>
                        {trackingSummary.completedCount}
                      </Text>
                      <Text style={styles.trackStatLabel}>Tamamlanan</Text>
                    </View>
                    <View style={[styles.trackStatPill, { borderColor: 'rgba(56, 189, 248, 0.35)' }]}>
                      <Text style={[styles.trackStatVal, { color: '#38BDF8' }]}>
                        {trackingSummary.todayCount}
                      </Text>
                      <Text style={styles.trackStatLabel}>Bugün</Text>
                    </View>
                    <View style={[styles.trackStatPill, { borderColor: 'rgba(248, 113, 113, 0.35)' }]}>
                      <Text style={[styles.trackStatVal, { color: '#F87171' }]}>
                        {trackingSummary.missedCount}
                      </Text>
                      <Text style={styles.trackStatLabel}>Kaçırılan</Text>
                    </View>
                    <View style={[styles.trackStatPill, { borderColor: 'rgba(192, 132, 252, 0.35)' }]}>
                      <Text style={[styles.trackStatVal, { color: '#C084FC' }]}>
                        {trackingSummary.upcomingCount}
                      </Text>
                      <Text style={styles.trackStatLabel}>Planlı</Text>
                    </View>
                  </View>

                  {renderWeekPills()}
                </View>

                {/* Gün Kartları (Canlı Takip Renklendirmesi) */}
                {(activeWeek?.days || []).map((day, dIdx) => {
                  const computed = computeDayTrackingState(
                    day,
                    dIdx,
                    safeWeekIndex,
                    recommendation,
                    workouts,
                    'tracking',
                    userCreatedAt
                  );
                  const accent = getStatusAccent(computed.status);

                  return (
                    <View
                      key={`${computed.slotId}-track`}
                      collapsable={false}
                      style={[styles.dayCard, { borderColor: accent.cardBorder }]}
                    >
                      <View
                        pointerEvents="none"
                        style={[styles.dayAccentBar, { backgroundColor: accent.color }]}
                      />

                      <View style={styles.dayTopRow}>
                        <View style={styles.dayTitleGroup}>
                          <Text style={styles.dayNameText}>{computed.slotLabel}</Text>
                          <Text style={styles.dayDotSep}>•</Text>
                          <Text style={[styles.dayTypeText, { color: accent.color }]} numberOfLines={1}>
                            {computed.displayTitle}
                          </Text>
                        </View>

                        {computed.totalSets > 0 ? (
                          <View style={styles.daySetsBadge}>
                            <Text style={styles.daySetsBadgeText}>{computed.totalSets} SET</Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.daySubRow}>
                        <Text style={styles.dayFocusText} numberOfLines={2}>
                          {computed.displaySubtitle}
                        </Text>
                        <View
                          style={[
                            styles.dayStatusBadge,
                            { backgroundColor: accent.bg, borderColor: accent.border },
                          ]}
                        >
                          <Text style={[styles.dayStatusBadgeText, { color: accent.color }]}>
                            {computed.statusLabel}
                          </Text>
                        </View>
                      </View>

                      {!computed.isRest && computed.exercises.length > 0 ? (
                        <View style={styles.trackExercisesList}>
                          {computed.exercises.map((ex, idx) => (
                            <View key={`${ex.id}-${idx}`} style={styles.trackExerciseRow}>
                              <Text style={styles.trackExerciseName} numberOfLines={1}>
                                {idx + 1}. {ex.name}
                              </Text>
                              <Text style={styles.trackExerciseMeta}>
                                {computed.status === 'completed'
                                  ? ex.reps
                                  : `${ex.sets} × ${ex.reps}`}
                              </Text>
                            </View>
                          ))}
                        </View>
                      ) : null}

                      {computed.status === 'today' ? (
                        <TouchableOpacity
                          style={styles.startTodayBtn}
                          onPress={onOpenWorkoutTab}
                          activeOpacity={0.8}
                        >
                          <BoltIcon color={REC_C.cyan} size={14} />
                          <Text style={styles.startTodayBtnText}>Antrenmana Başla</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </Reanimated.View>
      </View>

      {/* ─── MODALLAR ─── */}
      {/* 1. Taslağı Yenile / Döngü Hafta Seçim Modalı */}
      <Modal
        visible={refreshModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setRefreshModalVisible(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setRefreshModalVisible(false)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHead}>
              <View style={styles.modalTitleGroup}>
                <RefreshIcon color={REC_C.purpleLight} size={18} />
                <Text style={styles.modalTitle}>Taslağı Yenile</Text>
              </View>
              <TouchableOpacity
                onPress={() => setRefreshModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <CloseIcon color={REC_C.textMuted} size={15} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDesc}>
              Kaç haftalık program döngüsü üretilsin? Mevcut haftalık seansların ve yeni dönem
              dağılımın seçilen süreye göre yeniden oluşturulur.
            </Text>

            <View style={styles.cycleChipsRow}>
              {CYCLE_WEEK_OPTIONS.map((wNum) => {
                const isSel = refreshWeeksDraft === wNum;
                return (
                  <TouchableOpacity
                    key={wNum}
                    style={[styles.cycleChip, isSel && styles.cycleChipActive]}
                    onPress={() => setRefreshWeeksDraft(wNum)}
                    activeOpacity={0.78}
                  >
                    <Text style={[styles.cycleChipText, isSel && styles.cycleChipTextActive]}>
                      {wNum} H
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRefreshModalVisible(false)}
                disabled={isGenerating}
              >
                <Text style={styles.modalCancelBtnText}>Vazgeç</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmPurpleBtn, isGenerating && styles.btnDisabled]}
                onPress={() => void handleConfirmGenerate(refreshWeeksDraft)}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalConfirmPurpleText}>Evet, Taslağı Yenile</Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* 2. Minimalist Set & Tekrar Düzenleme Modalı */}
      <Modal
        visible={editSetsModal !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setEditSetsModal(null)}
      >
        <Pressable style={styles.compactModalBackdrop} onPress={() => setEditSetsModal(null)}>
          <Pressable style={styles.compactModalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHead}>
              <View style={styles.flexOne}>
                <Text style={styles.compactModalTitle}>Set ve Tekrar</Text>
                {editSetsModal ? (
                  <Text style={styles.compactModalSub} numberOfLines={1}>
                    {editSetsModal.exerciseName}
                  </Text>
                ) : null}
              </View>
            </View>

            {editSetsModal ? (
              <>
                <View style={styles.compactSection}>
                  <Text style={styles.modalFieldLabel}>SET SAYISI</Text>
                  <View style={styles.stepperRow}>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() =>
                        setEditSetsModal((prev) =>
                          prev ? { ...prev, sets: Math.max(1, prev.sets - 1) } : prev
                        )
                      }
                      activeOpacity={0.75}
                    >
                      <Text style={styles.stepperBtnText}>−</Text>
                    </TouchableOpacity>
                    <Text style={styles.stepperValue}>{editSetsModal.sets}</Text>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() =>
                        setEditSetsModal((prev) =>
                          prev ? { ...prev, sets: Math.min(20, prev.sets + 1) } : prev
                        )
                      }
                      activeOpacity={0.75}
                    >
                      <Text style={styles.stepperBtnText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.compactSection}>
                  <Text style={styles.modalFieldLabel}>TEKRAR ARALIĞI</Text>
                  <View style={styles.presetsGrid}>
                    {[0, 4, 8].map((rowStart) => (
                      <View key={rowStart} style={styles.presetsGridRow}>
                        {REPS_PRESETS.slice(rowStart, rowStart + 4).map((preset) => {
                          const normalizedCurrent = editSetsModal.reps
                            .replace(/[–—]/g, '-')
                            .trim();
                          const isSelected = normalizedCurrent === preset;
                          return (
                            <TouchableOpacity
                              key={preset}
                              style={[
                                styles.presetChip,
                                isSelected && styles.presetChipActive,
                              ]}
                              onPress={() =>
                                setEditSetsModal((prev) =>
                                  prev ? { ...prev, reps: preset } : prev
                                )
                              }
                              activeOpacity={0.75}
                            >
                              <Text
                                style={[
                                  styles.presetChipText,
                                  isSelected && styles.presetChipTextActive,
                                ]}
                              >
                                {preset}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    ))}
                  </View>
                </View>

                <View style={styles.modalActionsRow}>
                  <TouchableOpacity
                    style={styles.modalCancelBtn}
                    onPress={() => setEditSetsModal(null)}
                    activeOpacity={0.78}
                  >
                    <Text style={styles.modalCancelBtnText}>Vazgeç</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalConfirmNeonGreenBtn}
                    onPress={() => void handleSaveSetsModal()}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.modalConfirmNeonGreenText}>Kaydet</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* 3. Yeni Hareket Ekle Modalı */}
      <Modal
        visible={addExModal !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setAddExModal(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setAddExModal(null)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Yeni Hareket Ekle</Text>
              <TouchableOpacity onPress={() => setAddExModal(null)} style={styles.modalCloseBtn}>
                <CloseIcon color={REC_C.textMuted} size={15} />
              </TouchableOpacity>
            </View>

            {addExModal ? (
              <>
                <Text style={styles.modalExercisePill} numberOfLines={1}>
                  {addExModal.dayLabel} · {addExModal.dayTitle}
                </Text>

                <TextInput
                  style={[styles.modalInput, { marginBottom: 10 }]}
                  value={addExQuery}
                  onChangeText={setAddExQuery}
                  placeholder="Hareket veya kas ara..."
                  placeholderTextColor={REC_C.textDim}
                  autoCorrect={false}
                />

                <ScrollView style={styles.modalListScroll} keyboardShouldPersistTaps="handled">
                  {filteredCatalogExercises.map((ex) => (
                    <TouchableOpacity
                      key={ex.id}
                      style={styles.modalSelectRow}
                      onPress={() => void handleAddExerciseFromCatalog(ex)}
                      activeOpacity={0.78}
                    >
                      <View style={styles.flexOne}>
                        <Text style={styles.modalSelectTitle}>{ex.name}</Text>
                        <Text style={styles.modalSelectSub}>
                          {ex.muscle || ex.muscle_group}
                        </Text>
                      </View>
                      <PlusIcon color={REC_C.emeraldLight} size={15} />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* 4. Gün Kartı 3 Nokta Seçenek Panosu */}
      <DayOptionsSheet
        visible={dayMenuTarget !== null}
        dayLabel={dayMenuTarget?.dayLabel ?? ''}
        sessionTitle={dayMenuTarget?.sessionTitle ?? ''}
        accentColor={dayMenuTarget?.accentColor ?? REC_C.purpleLight}
        canReorderExercises={dayMenuTarget?.canReorderExercises ?? false}
        onClose={() => setDayMenuTarget(null)}
        onOpenDayReorder={() =>
          router.push({
            pathname: '/(app)/expert/reorder-days',
            params: { weekIndex: String(safeWeekIndex) },
          } as never)
        }
        onOpenExerciseReorder={() => {
          const targetDayIdx = dayMenuTarget?.dayIndex ?? 0;
          router.push({
            pathname: '/(app)/expert/reorder-exercises',
            params: {
              weekIndex: String(safeWeekIndex),
              dayIndex: String(targetDayIdx),
            },
          } as never);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  hubContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 14,
  },
  hubIntroBox: {
    gap: 4,
    marginBottom: 2,
  },
  hubHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: REC_C.text,
    letterSpacing: -0.2,
  },
  hubSub: {
    fontSize: 12.5,
    color: REC_C.textMuted,
    lineHeight: 18,
  },
  hubCard: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: REC_C.cardBg,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    paddingLeft: 19,
    gap: 12,
  },
  hubCardExpert: {
    borderColor: REC_C.purpleBorder,
  },
  hubCardCustom: {
    borderColor: REC_C.cyanBorder,
  },
  hubAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  hubCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hubIconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubIconBoxPurple: {
    backgroundColor: REC_C.purpleBg,
    borderColor: REC_C.purpleBorder,
  },
  hubIconBoxCyan: {
    backgroundColor: REC_C.cyanBg,
    borderColor: REC_C.cyanBorder,
  },
  hubCardTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  hubCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  hubStatusPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  hubStatusPillReady: {
    backgroundColor: REC_C.emeraldBg,
    borderColor: REC_C.emeraldBorder,
  },
  hubStatusPillEmpty: {
    backgroundColor: REC_C.purpleBg,
    borderColor: REC_C.purpleBorder,
  },
  hubStatusPillCyan: {
    backgroundColor: REC_C.cyanBg,
    borderColor: REC_C.cyanBorder,
  },
  hubStatusPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  hubCardDesc: {
    fontSize: 12.5,
    color: REC_C.textSecondary,
    lineHeight: 18,
  },
  hubActionBtnPurple: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10.5,
    borderRadius: 11,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1.3,
    borderColor: 'rgba(192, 132, 252, 0.65)',
  },
  hubActionBtnPurpleText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#E9D5FF',
  },
  hubActionBtnCyan: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10.5,
    borderRadius: 11,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderWidth: 1.3,
    borderColor: 'rgba(56, 189, 248, 0.60)',
  },
  hubActionBtnCyanText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#BAE6FD',
  },

  // ─── Uzman Program Alt Sekmeleri ───
  subtabsStickyWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
  },
  expertSubHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hubBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6.5,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  hubBackBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: REC_C.textSecondary,
  },
  refreshPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: 9,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1.3,
    borderColor: 'rgba(192, 132, 252, 0.65)',
  },
  refreshPillBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#E9D5FF',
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
    gap: SUBTAB_GAP,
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
  subtabDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: REC_C.textDim,
  },
  subtabDotActive: {
    backgroundColor: REC_C.purpleLight,
  },
  subtabText: {
    fontSize: 13,
    fontWeight: '700',
    color: REC_C.textMuted,
  },
  subtabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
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

  // ─── Kartlar ve Döngü Seçimi ───
  paneStack: {
    gap: 12,
  },
  card: {
    backgroundColor: REC_C.cardBg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: REC_C.cardBorder,
    padding: 15,
    gap: 12,
  },
  emptyHeroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  emptyIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: REC_C.cyanBg,
    borderWidth: 1,
    borderColor: REC_C.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardSub: {
    fontSize: 12,
    color: REC_C.textMuted,
    lineHeight: 17,
    marginTop: 2,
  },
  cycleSelectBox: {
    backgroundColor: REC_C.cardInner,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.24)',
    padding: 12,
    gap: 10,
  },
  cycleSelectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cycleSelectTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cycleSelectHint: {
    fontSize: 11.5,
    fontWeight: '800',
    color: REC_C.purpleLight,
  },
  cycleChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cycleChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
  },
  cycleChipActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderColor: REC_C.purpleLight,
  },
  cycleChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: REC_C.textMuted,
  },
  cycleChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  generatePrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: REC_C.emeraldBg,
    borderWidth: 1.3,
    borderColor: 'rgba(16, 185, 129, 0.60)',
  },
  generatePrimaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#6EE7B7',
  },

  // ─── Öneri Başlık + Metrikler + Hafta Seçici ───
  planHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricBox: {
    flex: 1,
    backgroundColor: REC_C.cardInner,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: REC_C.subtleBorder,
    padding: 9,
    gap: 4,
  },
  metricIconLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: REC_C.textMuted,
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  weekPillsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  weekPill: {
    paddingHorizontal: 13,
    paddingVertical: 6.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  weekPillActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderColor: REC_C.purpleLight,
  },
  weekPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: REC_C.textMuted,
  },
  weekPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  // ─── Gün Kartları ───
  dayCard: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: REC_C.cardBg,
    borderRadius: 15,
    borderWidth: 1,
    padding: 13,
    paddingLeft: 16,
    gap: 8,
  },
  dayAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  dayTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dayTitleGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dayNameText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dayDotSep: {
    fontSize: 12,
    color: REC_C.textDim,
  },
  dayTypeText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '800',
  },
  dayTopActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0,
  },
  daySetsBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: REC_C.purpleBg,
    borderWidth: 1,
    borderColor: REC_C.purpleBorder,
  },
  daySetsBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: REC_C.purpleSoft,
  },
  moreBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreIcon: {
    fontSize: 17,
    color: '#CBD5E1',
    fontWeight: '800',
    lineHeight: 19,
  },
  daySubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dayFocusText: {
    flex: 1,
    minWidth: 0,
    fontSize: 11.5,
    color: REC_C.textSecondary,
  },
  dayStatusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 0,
  },
  dayStatusBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  reasonBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: REC_C.subtleBorder,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  reasonText: {
    fontSize: 11,
    color: REC_C.textSecondary,
    lineHeight: 16,
  },

  // ─── Düzenlenebilir Hareket Satırları ───
  exercisesCol: {
    gap: 7,
    marginTop: 2,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: REC_C.cardInner,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: REC_C.subtleBorder,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 10,
  },
  thumbnailFrame: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#101424',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    overflow: 'hidden',
    flexShrink: 0,
  },
  exerciseNameText: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 18,
  },
  setsRepsPill: {
    paddingHorizontal: 8.5,
    paddingVertical: 4.5,
    borderRadius: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.35)',
    flexShrink: 0,
  },
  setsRepsPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#E9D5FF',
  },
  addExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(167, 139, 250, 0.45)',
    marginTop: 2,
  },
  addExerciseBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: REC_C.purpleSoft,
  },

  // ─── Takip Durumu ───
  trackingHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  adherenceBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: REC_C.emeraldBg,
    borderWidth: 1,
    borderColor: REC_C.emeraldBorder,
  },
  adherenceBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: REC_C.emeraldLight,
  },
  adherenceTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  adherenceFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: REC_C.emeraldLight,
  },
  trackingStatsGrid: {
    flexDirection: 'row',
    gap: 7,
  },
  trackStatPill: {
    flex: 1,
    backgroundColor: REC_C.cardInner,
    borderRadius: 11,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  trackStatVal: {
    fontSize: 15,
    fontWeight: '800',
  },
  trackStatLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: REC_C.textMuted,
    marginTop: 2,
  },
  trackExercisesList: {
    gap: 5,
    marginTop: 2,
  },
  trackExerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: REC_C.cardInner,
    borderWidth: 1,
    borderColor: REC_C.subtleBorder,
  },
  trackExerciseName: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  trackExerciseMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: REC_C.textSecondary,
  },
  startTodayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9.5,
    borderRadius: 10,
    backgroundColor: REC_C.cyanBg,
    borderWidth: 1.2,
    borderColor: REC_C.cyanBorder,
    marginTop: 2,
  },
  startTodayBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#BAE6FD',
  },

  // ─── Modallar ───
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 7, 16, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    backgroundColor: '#0F1526',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(139, 92, 246, 0.42)',
    padding: 18,
    gap: 12,
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDesc: {
    fontSize: 12.5,
    color: REC_C.textSecondary,
    lineHeight: 18,
  },
  compactModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  compactModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#0D111E',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.42)',
    padding: 16,
    gap: 12,
  },
  compactModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  compactModalSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: REC_C.textMuted,
    marginTop: 2,
  },
  compactSection: {
    gap: 6,
  },
  modalExercisePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: REC_C.purpleBg,
    borderWidth: 1,
    borderColor: REC_C.purpleBorder,
    fontSize: 12,
    fontWeight: '700',
    color: REC_C.purpleSoft,
  },
  modalFieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: REC_C.purpleLight,
    letterSpacing: 0.6,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: REC_C.cardInner,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.28)',
    padding: 4,
  },
  stepperBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: REC_C.purpleBg,
    borderWidth: 1,
    borderColor: REC_C.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontSize: 17,
    fontWeight: '800',
    color: REC_C.purpleSoft,
  },
  stepperValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalInput: {
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: REC_C.purpleBorder,
    backgroundColor: REC_C.cardInner,
    paddingHorizontal: 12,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  presetsGrid: {
    gap: 6,
  },
  presetsGridRow: {
    flexDirection: 'row',
    gap: 6,
  },
  presetChip: {
    flex: 1,
    height: 34,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetChipActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.26)',
    borderColor: REC_C.purpleLight,
  },
  presetChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: REC_C.textSecondary,
  },
  presetChipTextActive: {
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  modalCancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: REC_C.textSecondary,
  },
  modalConfirmNeonGreenBtn: {
    flex: 1.2,
    height: 42,
    borderRadius: 11,
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderWidth: 1.6,
    borderColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalConfirmNeonGreenText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#6EE7B7',
    letterSpacing: 0.2,
  },
  modalConfirmPurpleBtn: {
    flex: 1.25,
    paddingVertical: 11,
    borderRadius: 11,
    backgroundColor: 'rgba(139, 92, 246, 0.20)',
    borderWidth: 1.3,
    borderColor: 'rgba(192, 132, 252, 0.65)',
    alignItems: 'center',
  },
  modalConfirmPurpleText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalLoadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  modalListScroll: {
    maxHeight: 310,
  },
  modalSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: REC_C.cardInner,
    borderWidth: 1,
    borderColor: REC_C.subtleBorder,
    marginBottom: 7,
  },
  modalSelectTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalSelectSub: {
    fontSize: 11,
    color: REC_C.textMuted,
    marginTop: 2,
  },
  btnDisabled: {
    opacity: 0.5,
  },
});
