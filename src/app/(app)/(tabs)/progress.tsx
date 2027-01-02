import { Image } from 'expo-image';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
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
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';

import { AllImprovementsBottomSheetModal } from '@/components/progress/all-improvements-modal';
import { ExercisePickerBottomSheet } from '@/components/progress/exercise-picker-sheet';
import { PersonalRecordsTab } from '@/components/progress/personal-records-tab';
import {
  ChartAnalysisShimmer,
  InstagramShimmerCards,
} from '@/components/progress/progress-shimmers';
import { ProgressChartSection } from '@/components/progress/progress-chart-section';
import {
  AlertCircleIcon,
  C,
  ChevronDownIcon,
  ChevronRightIcon,
  ConnectionErrorNotice,
  DumbbellIcon,
  EmptySessionsCard,
  ImprovementCompactList,
  MultiBarChartIcon,
  type ProgressExerciseOption,
  getProgressMuscleGroup,
} from '@/components/progress/progress-theme';
import { useExercises } from '@/hooks/use-exercises';
import { getLatestWorkoutFirstExercise, PROGRESS_KEY, useProgress } from '@/hooks/use-progress';
import { useUser } from '@/hooks/use-user';
import { WORKOUTS_QUERY_KEY, useWorkouts } from '@/hooks/use-workouts';
import { getExerciseMedia } from '@/lib/exercise-media';
import { buildPersonalRecordGroups, type PrGroupData } from '@/lib/personal-records';
import {
  pushRecentExerciseId,
  resolveRecentProgressExercises,
} from '@/lib/progress-exercise-picker';
import {
  loadRecentProgressExerciseIds,
  saveRecentProgressExerciseIds,
} from '@/lib/progress-recent-storage';
import {
  type DayChartSummary,
  type ImprovementCardData,
  PROGRESS_CHART_TYPE_OPTIONS,
  PROGRESS_SINGLE_SCREEN_PERIOD_OPTIONS,
  buildPerformanceSeries,
  enrichChartSummariesWithWorkoutRir,
  filterChartPointsByPeriod,
  formatCompactDateRange,
  formatFullDateStr,
  getProgressChartTypeLabel,
  getProgressPeriodLabel,
  parseChartDataFromApi,
  parseChartDataFromWorkouts,
} from '@/lib/progress-chart';
import { fastLowerTR } from '@/lib/tr-text';
import { getUserErrorInfo } from '@/lib/user-error';
import type { ProgressMetric, ProgressPeriod, ProgressResponse } from '@/types/progress';
import type { Workout } from '@/types/workout';

const NATIVE_DRIVER = Platform.OS !== 'web';
const MODIFIER_SUFFIX_RE =
  /\s*\((?:vücut ağırlığı|vucut agirligi|ağırlıklı|agirlikli|bodyweight|weighted)\)/gi;
export default function ProgressScreen() {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const contentWidth = width - 32;
  const queryClient = useQueryClient();

  // Ana Sekme State'i ('progress' | 'records') & Kişisel Rekorlar Lazy-Mount
  const [activeTab, setActiveTab] = useState<'progress' | 'records'>('progress');
  const [hasVisitedRecordsTab, setHasVisitedRecordsTab] = useState(false);
  const progressScrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const recordsScrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const [mainTabsWidth, setMainTabsWidth] = useState<number>(() => Math.max(220, width - 32));
  const [stageWidth, setStageWidth] = useState<number>(() => width);

  const singleMainTabWidth = Math.max(90, (mainTabsWidth - 10) / 2);
  const pagerWidth = stageWidth > 0 ? stageWidth : width;

  const tabScrollProgress = useSharedValue(0);
  const pagerWidthSV = useSharedValue(pagerWidth);
  const singleTabWidthSV = useSharedValue(singleMainTabWidth);

  useEffect(() => {
    pagerWidthSV.set(pagerWidth);
  }, [pagerWidth, pagerWidthSV]);

  useEffect(() => {
    singleTabWidthSV.set(singleMainTabWidth);
  }, [singleMainTabWidth, singleTabWidthSV]);

  const pagerTrackAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -tabScrollProgress.get() * pagerWidthSV.get() }],
  }));

  const mainTabIndicatorAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tabScrollProgress.get() * (singleTabWidthSV.get() + 10) }],
  }));

  const progressTabTextAnimStyle = useAnimatedStyle(() => ({
    opacity: 1 - 0.42 * tabScrollProgress.get(),
  }));

  const recordsTabTextAnimStyle = useAnimatedStyle(() => ({
    opacity: 0.58 + 0.42 * tabScrollProgress.get(),
  }));

  // Grafik Seçici State'leri
  const [metric, setMetric] = useState<ProgressMetric>('weight');
  const [period, setPeriod] = useState<ProgressPeriod>('3months');
  const [userSelectedExercise, setUserSelectedExercise] = useState<{
    id?: string;
    name: string;
  } | null>(null);

  // Dönem Menüsü Animasyonu
  const [menuMounted, setMenuMounted] = useState(false);
  const [menuAnim] = useState(() => new Animated.Value(0));

  // Grafik Tipi Menüsü Animasyonu (Dönem menüsüyle birebir aynı geçiş)
  const [chartTypeMenuMounted, setChartTypeMenuMounted] = useState(false);
  const [chartTypeMenuAnim] = useState(() => new Animated.Value(0));

  // Egzersiz Seçici Bottom Sheet State'i
  const [isExercisePickerOpen, setIsExercisePickerOpen] = useState(false);
  const [recentExerciseIds, setRecentExerciseIds] = useState<string[]>([]);

  const closeChartTypeMenu = useCallback(
    (onFinished?: () => void) => {
      if (reducedMotion) {
        chartTypeMenuAnim.setValue(0);
        setChartTypeMenuMounted(false);
        onFinished?.();
        return;
      }
      Animated.timing(chartTypeMenuAnim, {
        toValue: 0,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }).start(({ finished }) => {
        if (finished) {
          setChartTypeMenuMounted(false);
          onFinished?.();
        }
      });
    },
    [chartTypeMenuAnim, reducedMotion]
  );

  const closePeriodMenu = useCallback(
    (onFinished?: () => void) => {
      if (reducedMotion) {
        menuAnim.setValue(0);
        setMenuMounted(false);
        onFinished?.();
        return;
      }
      Animated.timing(menuAnim, {
        toValue: 0,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }).start(({ finished }) => {
        if (finished) {
          setMenuMounted(false);
          onFinished?.();
        }
      });
    },
    [menuAnim, reducedMotion]
  );

  const openPeriodMenu = useCallback(() => {
    if (chartTypeMenuMounted) {
      closeChartTypeMenu();
    }
    setMenuMounted(true);
    if (reducedMotion) {
      menuAnim.setValue(1);
      return;
    }
    Animated.spring(menuAnim, {
      toValue: 1,
      friction: 8,
      tension: 90,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [chartTypeMenuMounted, closeChartTypeMenu, menuAnim, reducedMotion]);

  const togglePeriodMenu = useCallback(() => {
    if (menuMounted) {
      closePeriodMenu();
    } else {
      openPeriodMenu();
    }
  }, [menuMounted, openPeriodMenu, closePeriodMenu]);

  const openChartTypeMenu = useCallback(() => {
    if (menuMounted) {
      closePeriodMenu();
    }
    setChartTypeMenuMounted(true);
    if (reducedMotion) {
      chartTypeMenuAnim.setValue(1);
      return;
    }
    Animated.spring(chartTypeMenuAnim, {
      toValue: 1,
      friction: 8,
      tension: 90,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [chartTypeMenuAnim, closePeriodMenu, menuMounted, reducedMotion]);

  const toggleChartTypeMenu = useCallback(() => {
    if (chartTypeMenuMounted) {
      closeChartTypeMenu();
    } else {
      openChartTypeMenu();
    }
  }, [chartTypeMenuMounted, closeChartTypeMenu, openChartTypeMenu]);

  const periodBadgeLabel = getProgressPeriodLabel(period);
  const chartTypeBadgeLabel = getProgressChartTypeLabel(metric);

  const [showAllModal, setShowAllModal] = useState(false);

  const openExercisePicker = useCallback(() => {
    if (menuMounted) {
      closePeriodMenu();
    }
    if (chartTypeMenuMounted) {
      closeChartTypeMenu();
    }
    setIsExercisePickerOpen(true);
  }, [chartTypeMenuMounted, closeChartTypeMenu, closePeriodMenu, menuMounted]);

  const switchMainTab = useCallback(
    (targetTab: 'progress' | 'records') => {
      if (targetTab === 'records') {
        setHasVisitedRecordsTab(true);
      }
      setActiveTab((prev) => {
        if (prev === targetTab) return prev;
        return targetTab;
      });

      if (targetTab !== 'progress' && isExercisePickerOpen) {
        setIsExercisePickerOpen(false);
      }

      tabScrollProgress.set(
        withTiming(targetTab === 'records' ? 1 : 0, {
          duration: 340,
          easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
        })
      );
    },
    [isExercisePickerOpen, tabScrollProgress]
  );

  // Kişisel Rekorlar Akordiyon State'i
  const [expandedPrGroups, setExpandedPrGroups] = useState<Record<string, boolean>>({
    compound: true,
  });

  const togglePrGroup = useCallback((groupId: string) => {
    setExpandedPrGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  }, []);

  // ─── Backend API Hook Entegrasyonu ───
  const { user } = useUser();
  const {
    exercises: catalogExercises,
    loading: isExercisesLoading,
    error: exercisesError,
    isError: isExercisesError,
    refetch: refetchExercises,
  } = useExercises();
  const {
    workouts,
    loading: isWorkoutsLoading,
    refetch: refetchWorkouts,
  } = useWorkouts();

  useEffect(() => {
    let active = true;
    loadRecentProgressExerciseIds(user?.id).then((ids) => {
      if (active) {
        setRecentExerciseIds(ids);
      }
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const recordRecentExercise = useCallback(
    (idOrName: string) => {
      setRecentExerciseIds((prev) => {
        const next = pushRecentExerciseId(prev, idOrName, 6);
        void saveRecentProgressExerciseIds(user?.id, next);
        return next;
      });
    },
    [user?.id]
  );

  const autoExercise = useMemo(() => {
    const cachedWorkouts = queryClient.getQueryData<Workout[]>(WORKOUTS_QUERY_KEY);
    const cachedProgress = queryClient.getQueryData<ProgressResponse>(PROGRESS_KEY);
    const candidateWorkouts = workouts && workouts.length > 0 ? workouts : cachedWorkouts;
    return getLatestWorkoutFirstExercise(candidateWorkouts, cachedProgress?.personal_records);
  }, [workouts, queryClient]);

  const activeExercise = userSelectedExercise ||
    autoExercise || { id: 'bench-press', name: 'Bench Press' };
  const selectedExercise = activeExercise.name;
  const selectedExerciseId = activeExercise.id || '';
  const selectedExerciseLower = useMemo(
    () => fastLowerTR(selectedExercise),
    [selectedExercise]
  );

  const {
    topProgress,
    personalRecords,
    chartData: rawChartData,
    isLoading: isProgressLoading,
    isFetching: isProgressFetching,
    isChartLoading,
    isChartFetching,
    isProgressError,
    isChartError,
    progressError,
    chartError,
    refetch: refetchProgress,
  } = useProgress(selectedExercise, selectedExerciseId);

  const [sharedShimmerAnim] = useState(() => new Animated.Value(0));

  const showProgressLoading = isProgressLoading || (isProgressError && isProgressFetching);
  const showChartLoading = isChartLoading || (isChartError && isChartFetching);

  const progressErrorInfo = useMemo(
    () =>
      getUserErrorInfo(
        progressError,
        'İlerleme verileri yüklenirken bir sorun oluştu. Bağlantınızı kontrol edip tekrar deneyin.',
        'Veriler Yüklenemedi'
      ),
    [progressError]
  );

  const chartErrorInfo = useMemo(
    () =>
      getUserErrorInfo(
        chartError,
        'Grafik verileri yüklenirken bir sorun oluştu. Bağlantınızı kontrol edip tekrar deneyin.',
        'Grafik Yüklenemedi'
      ),
    [chartError]
  );

  const exercisesErrorInfo = useMemo(
    () =>
      getUserErrorInfo(
        exercisesError,
        'Egzersiz listesi yüklenirken bir sorun oluştu. Bağlantınızı kontrol edip tekrar deneyin.',
        'Liste Yüklenemedi'
      ),
    [exercisesError]
  );

  const handleGlobalRetry = useCallback(() => {
    refetchExercises();
    refetchProgress();
    refetchWorkouts();
  }, [refetchExercises, refetchProgress, refetchWorkouts]);

  // Tüm İlerlemeler Listesi
  const allImprovements = useMemo<ImprovementCardData[]>(() => {
    if (topProgress && topProgress.length > 0) {
      return topProgress.map((item) => {
        const unit = item.metric_type === 'reps' ? 'tkr' : 'kg';
        return {
          name: item.exercise,
          muscle: item.muscle,
          from: `${item.first_value} ${unit}`,
          to: `${item.current_pr_value} ${unit}`,
          valueRange: `${item.first_value} → ${item.current_pr_value} ${unit}`,
          change: `+${item.percentage}%`,
          startDate: formatFullDateStr(item.first_date, '01.07.2024'),
          endDate: formatFullDateStr(item.current_pr_date, '20.10.2024'),
          dateRange: formatCompactDateRange(item.first_date, item.current_pr_date),
        };
      });
    }
    return [];
  }, [topProgress]);

  // Kişisel Rekorlar Grupları (Yalnızca sekme ziyaret edildiğinde hesaplanır)
  const prGroups = useMemo<PrGroupData[]>(() => {
    if (!hasVisitedRecordsTab || !personalRecords || personalRecords.length === 0) {
      return [];
    }
    return buildPersonalRecordGroups(personalRecords);
  }, [hasVisitedRecordsTab, personalRecords]);

  // Egzersiz Havuzu (Ön-normalizasyonlu — arama sırasında 0 JNI maliyeti)
  const selectableExercises = useMemo<ProgressExerciseOption[]>(() => {
    const list: ProgressExerciseOption[] = [];
    const seenNames = new Set<string>();
    const seenIds = new Set<string>();

    const addExercise = (
      rawId: string | undefined,
      rawName: string | undefined,
      rawMuscle?: string,
      rawGroup?: string,
      isBw?: boolean,
      isWeighted?: boolean
    ) => {
      const name = String(rawName || '').trim();
      if (!name) return;
      const cleanName = name.replace(MODIFIER_SUFFIX_RE, '').trim();
      const nameLower = fastLowerTR(cleanName);
      const id = String(rawId || '').trim() || nameLower.replace(/\s+/g, '-');
      const idKey = fastLowerTR(id);
      if (seenNames.has(nameLower) || seenIds.has(idKey)) return;
      seenNames.add(nameLower);
      seenIds.add(idKey);

      const muscle = rawMuscle || rawGroup || 'Diğer';
      const group = getProgressMuscleGroup(rawMuscle, rawGroup);
      list.push({
        id,
        name: cleanName,
        muscle,
        group,
        bw: Boolean(isBw),
        weighted: Boolean(isWeighted),
        nameLower,
        muscleLower: fastLowerTR(muscle),
        groupLower: fastLowerTR(group),
      });
    };

    if (catalogExercises && catalogExercises.length > 0) {
      for (const ex of catalogExercises) {
        const isBw = Boolean(
          ex.is_bodyweight || ex.bw || ex.analysis?.load_mode === 'bodyweight'
        );
        const isWeighted = Boolean(ex.weighted && !isBw);
        addExercise(
          ex.id || ex.canonical_exercise_id,
          ex.name,
          ex.muscle,
          ex.muscle_group,
          isBw,
          isWeighted
        );
      }
    }

    if (personalRecords && personalRecords.length > 0) {
      for (const pr of personalRecords) {
        const isBw = pr.metric_type === 'reps' || Boolean(pr.is_bodyweight);
        addExercise(pr.exercise_id, pr.exercise, pr.muscle, undefined, isBw, !isBw);
      }
    }

    if (workouts && workouts.length > 0) {
      for (const w of workouts) {
        for (const e of w.exercises || []) {
          addExercise(
            e.canonical_exercise_id || e.exercise_id,
            e.exercise_name,
            e.muscle_group,
            e.muscle_group,
            false,
            true
          );
        }
      }
    }

    return list;
  }, [catalogExercises, personalRecords, workouts]);

  const selectedExerciseOption = useMemo<ProgressExerciseOption | null>(
    () =>
      selectableExercises.find(
        (e) =>
          e.nameLower === selectedExerciseLower ||
          (selectedExerciseId.length > 0 && e.id === selectedExerciseId)
      ) ?? null,
    [selectableExercises, selectedExerciseId, selectedExerciseLower]
  );

  const selectedExerciseMedia = useMemo(
    () =>
      getExerciseMedia(
        selectedExerciseOption?.id || selectedExerciseId,
        selectedExerciseOption?.name || selectedExercise
      ),
    [selectedExercise, selectedExerciseId, selectedExerciseOption]
  );

  const recentExercises = useMemo<ProgressExerciseOption[]>(
    () =>
      resolveRecentProgressExercises(recentExerciseIds, selectableExercises, workouts, 6),
    [recentExerciseIds, selectableExercises, workouts]
  );

  // Anlık Grafik Verisi: API yanıtı varsa onu kullan ve bellekteki RIR değerleriyle zenginleştir; yoksa workouts üzerinden 0ms üret
  const parsedChartSummaries = useMemo<DayChartSummary[]>(() => {
    const fromApi = parseChartDataFromApi(rawChartData);
    const fromWorkouts = parseChartDataFromWorkouts(
      workouts,
      selectedExercise,
      selectedExerciseId
    );
    if (fromApi.length > 0) {
      return fromWorkouts.length > 0
        ? enrichChartSummariesWithWorkoutRir(fromApi, fromWorkouts)
        : fromApi;
    }
    return fromWorkouts;
  }, [rawChartData, workouts, selectedExercise, selectedExerciseId]);

  const displayChartPoints = useMemo<DayChartSummary[]>(
    () => filterChartPointsByPeriod(parsedChartSummaries, period),
    [period, parsedChartSummaries]
  );

  const displayPerformanceSeries = useMemo(
    () => buildPerformanceSeries(displayChartPoints),
    [displayChartPoints]
  );

  const isImprovementsLoading = showProgressLoading && allImprovements.length === 0;
  const isAnalysisLoading =
    parsedChartSummaries.length === 0 && (isWorkoutsLoading || showChartLoading);

  const isAnyShimmerActive = isImprovementsLoading || isAnalysisLoading;
  useEffect(() => {
    if (!isAnyShimmerActive) {
      sharedShimmerAnim.stopAnimation();
      sharedShimmerAnim.setValue(0);
      return;
    }
    sharedShimmerAnim.setValue(0);
    const anim = Animated.loop(
      Animated.timing(sharedShimmerAnim, {
        toValue: 1,
        duration: 1400,
        easing: Easing.linear,
        useNativeDriver: NATIVE_DRIVER,
      })
    );
    anim.start();
    return () => anim.stop();
  }, [isAnyShimmerActive, sharedShimmerAnim]);

  const handlePeriodChange = (p: ProgressPeriod) => {
    if (p === period) return;
    setPeriod(p);
  };

  const handleSelectExercise = useCallback(
    (item: ProgressExerciseOption | string) => {
      const exName = typeof item === 'string' ? item : item.name;
      const cleanName = exName.replace(MODIFIER_SUFFIX_RE, '').trim();
      const cleanLower = fastLowerTR(cleanName);
      const matched = selectableExercises.find(
        (e) => e.nameLower === cleanLower || e.id === cleanLower
      );
      const exId = typeof item === 'string' ? matched?.id : item.id;

      setUserSelectedExercise({ id: exId, name: cleanName });
      recordRecentExercise(exId || cleanName);
      setIsExercisePickerOpen(false);
    },
    [recordRecentExercise, selectableExercises]
  );

  const handleGraphLinkClick = useCallback(
    (exerciseName: string) => {
      const cleanName = exerciseName.replace(MODIFIER_SUFFIX_RE, '').trim();
      const cleanLower = fastLowerTR(cleanName);
      const matched = selectableExercises.find(
        (e) => e.nameLower === cleanLower || e.id === cleanLower
      );
      setUserSelectedExercise({ id: matched?.id, name: cleanName });
      recordRecentExercise(matched?.id || cleanName);
      setShowAllModal(false);
      switchMainTab('progress');
      progressScrollRef.current?.scrollTo({ y: 0, animated: true });
    },
    [recordRecentExercise, selectableExercises, switchMainTab]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.topChrome}>
        <View style={styles.header}>
          <Text style={styles.title}>İlerleme</Text>
        </View>

        <View
          style={styles.mainTabs}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - mainTabsWidth) > 1) {
              setMainTabsWidth(w);
            }
          }}
        >
          <Reanimated.View
            pointerEvents="none"
            style={[
              styles.mainTabIndicator,
              { width: singleMainTabWidth },
              mainTabIndicatorAnimStyle,
            ]}
          />

          <Pressable
            onPress={() => switchMainTab('progress')}
            style={({ pressed }) => [
              styles.mainTab,
              pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
            ]}
          >
            <Reanimated.Text
              style={[
                styles.mainTabText,
                activeTab === 'progress' && styles.activeMainTabText,
                progressTabTextAnimStyle,
              ]}
              numberOfLines={1}
            >
              Grafik & İlerleme
            </Reanimated.Text>
          </Pressable>

          <Pressable
            onPress={() => switchMainTab('records')}
            style={({ pressed }) => [
              styles.mainTab,
              pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
            ]}
          >
            <Reanimated.Text
              style={[
                styles.mainTabText,
                activeTab === 'records' && styles.activeMainTabText,
                recordsTabTextAnimStyle,
              ]}
              numberOfLines={1}
            >
              Kişisel Rekorlar
            </Reanimated.Text>
          </Pressable>
        </View>
      </View>

      <View
        style={styles.pagerViewport}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && Math.abs(w - stageWidth) > 1) {
            setStageWidth(w);
          }
        }}
      >
        <Reanimated.View
          style={[
            styles.pagerTrack,
            { width: pagerWidth * 2 },
            pagerTrackAnimStyle,
          ]}
        >
          {/* Sayfa 0: Grafik & İlerleme */}
          <ScrollView
            ref={progressScrollRef}
            style={{ width: pagerWidth, flexGrow: 0, flexShrink: 0, height: '100%' }}
            contentContainerStyle={styles.pagerPageContent}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled={true}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.impSectionHeader}>
              <View style={styles.impSectionHeaderLeft}>
                <MultiBarChartIcon size={20} />
                <View style={styles.impSectionHeaderTextCol}>
                  <Text style={styles.impSectionTitle}>En iyi ilerlemeler</Text>
                  <Text style={styles.impSectionSubtitle}>
                    Grafiğe gitmek için satıra dokun
                  </Text>
                </View>
              </View>

              {!isImprovementsLoading && allImprovements.length > 0 && (
                <Pressable
                  style={({ pressed }) => [
                    styles.impViewAllBtn,
                    pressed && { opacity: 0.72 },
                  ]}
                  onPress={() => setShowAllModal(true)}
                  hitSlop={8}
                >
                  <Text style={styles.impViewAllBtnText}>
                    Tümü ({allImprovements.length})
                  </Text>
                  <ChevronRightIcon size={14} color="#38BDF8" />
                </Pressable>
              )}
            </View>

            {isImprovementsLoading ? (
              <InstagramShimmerCards
                pageWidth={contentWidth}
                shimmerAnim={sharedShimmerAnim}
              />
            ) : allImprovements.length > 0 ? (
              <ImprovementCompactList
                items={allImprovements}
                maxVisible={3}
                showThumbnails
                onPressGraph={handleGraphLinkClick}
              />
            ) : isProgressError ? (
              <ConnectionErrorNotice
                title={progressErrorInfo.title}
                message={progressErrorInfo.message}
                onRetry={handleGlobalRetry}
              />
            ) : (
              <EmptySessionsCard
                title="Kayıtlı Seans Bulunamadı"
                subtitle="En iyi ilerlemelerini görebilmek için henüz yeterli kayıtlı seans bulunmuyor. Antrenmanlarını kaydettikçe güç artışların burada otomatik olarak listelenecektir."
              />
            )}

            <View
              style={[
                styles.analysisCard,
                {
                  marginTop: 22,
                  zIndex: menuMounted || chartTypeMenuMounted ? 200 : 1,
                  elevation: menuMounted || chartTypeMenuMounted ? 10 : 0,
                },
              ]}
            >
              {(menuMounted || chartTypeMenuMounted) && (
                <Pressable
                  style={styles.periodMenuBackdrop}
                  onPress={() => {
                    if (menuMounted) closePeriodMenu();
                    if (chartTypeMenuMounted) closeChartTypeMenu();
                  }}
                />
              )}

              <View style={styles.analysisCardTopRow}>
                <View style={styles.analysisCardTitleLeft}>
                  <View style={styles.analysisCardTitleIconWrap}>
                    <DumbbellIcon size={16} color="#C084FC" />
                  </View>
                  <Text numberOfLines={1} style={styles.analysisCardTitle}>
                    Egzersiz ilerleme analizi
                  </Text>
                </View>

                <View style={styles.chartControlsMeta}>
                    <View
                      style={[
                        styles.legendDot,
                        { backgroundColor: metric === 'performance' ? '#38BDF8' : '#818CF8' },
                      ]}
                    />
                    {metric === 'weight-reps' && (
                      <View style={[styles.legendDot, { backgroundColor: '#22C55E' }]} />
                    )}
                    <Text numberOfLines={1} style={styles.chartControlsCountText}>
                      {metric === 'performance'
                        ? `${displayChartPoints.length} kayıt · ${
                            displayPerformanceSeries.mode === 'e1rm' ? 'e1RM' : 'Tekrar'
                          }`
                        : `${displayChartPoints.length} kayıt`}
                    </Text>
                </View>
              </View>

              <View
                  style={[
                    styles.chartFilterRow,
                    (menuMounted || chartTypeMenuMounted) && { zIndex: 220, elevation: 25 },
                  ]}
                >
                  <View
                    style={{
                      flex: 1,
                      position: 'relative',
                      zIndex: chartTypeMenuMounted ? 225 : 205,
                    }}
                  >
                    <Pressable
                      style={[
                        styles.periodSelectBtn,
                        styles.filterPillBtnWide,
                        chartTypeMenuMounted && styles.periodSelectBtnActive,
                      ]}
                      onPress={toggleChartTypeMenu}
                      hitSlop={6}
                      accessibilityLabel="Grafik Tipi Seçimi Menüsü"
                    >
                      <Text numberOfLines={1} style={styles.periodSelectBtnText}>
                        {chartTypeBadgeLabel}
                      </Text>
                      <Animated.Text
                        style={[
                          styles.periodSelectChevron,
                          {
                            transform: [
                              {
                                rotate: chartTypeMenuAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: ['0deg', '180deg'],
                                }),
                              },
                            ],
                          },
                        ]}
                      >
                        ▾
                      </Animated.Text>
                    </Pressable>

                    {chartTypeMenuMounted && (
                      <Animated.View
                        style={[
                          styles.periodDropdownMenu,
                          styles.chartTypeDropdownMenuLeft,
                          {
                            opacity: chartTypeMenuAnim,
                            transform: [
                              {
                                scale: chartTypeMenuAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [0.88, 1],
                                }),
                              },
                              {
                                translateY: chartTypeMenuAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [-6, 0],
                                }),
                              },
                            ],
                          },
                        ]}
                      >
                        {PROGRESS_CHART_TYPE_OPTIONS.map(({ value: t, label }) => {
                          const isSelected = metric === t;
                          return (
                            <Pressable
                              key={t}
                              style={[
                                styles.periodDropdownItem,
                                isSelected && styles.periodDropdownItemActive,
                              ]}
                              onPress={() => {
                                setMetric(t);
                                closeChartTypeMenu();
                              }}
                            >
                              <Text
                                style={[
                                  styles.periodDropdownItemText,
                                  isSelected && styles.periodDropdownItemTextActive,
                                ]}
                              >
                                {label}
                              </Text>
                              {isSelected && <View style={styles.periodDropdownDot} />}
                            </Pressable>
                          );
                        })}
                      </Animated.View>
                    )}
                  </View>

                  <View style={{ position: 'relative', zIndex: menuMounted ? 225 : 205 }}>
                    <Pressable
                      style={[
                        styles.periodSelectBtn,
                        styles.filterPillBtn,
                        menuMounted && styles.periodSelectBtnActive,
                      ]}
                      onPress={togglePeriodMenu}
                      hitSlop={6}
                      accessibilityLabel="Dönem Seçimi Menüsü"
                    >
                      <Text style={styles.periodSelectBtnText}>{periodBadgeLabel}</Text>
                      <Animated.Text
                        style={[
                          styles.periodSelectChevron,
                          {
                            transform: [
                              {
                                rotate: menuAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: ['0deg', '180deg'],
                                }),
                              },
                            ],
                          },
                        ]}
                      >
                        ▾
                      </Animated.Text>
                    </Pressable>

                    {menuMounted && (
                      <Animated.View
                        style={[
                          styles.periodDropdownMenu,
                          styles.periodDropdownMenuRight,
                          {
                            opacity: menuAnim,
                            transform: [
                              {
                                scale: menuAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [0.88, 1],
                                }),
                              },
                              {
                                translateY: menuAnim.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [-6, 0],
                                }),
                              },
                            ],
                          },
                        ]}
                      >
                        {PROGRESS_SINGLE_SCREEN_PERIOD_OPTIONS.map(({ value: p, label }) => {
                          const isSelected = period === p;
                          return (
                            <Pressable
                              key={p}
                              style={[
                                styles.periodDropdownItem,
                                isSelected && styles.periodDropdownItemActive,
                              ]}
                              onPress={() => {
                                handlePeriodChange(p);
                                closePeriodMenu();
                              }}
                            >
                              <Text
                                style={[
                                  styles.periodDropdownItemText,
                                  isSelected && styles.periodDropdownItemTextActive,
                                ]}
                              >
                                {label}
                              </Text>
                              {isSelected && <View style={styles.periodDropdownDot} />}
                            </Pressable>
                          );
                        })}
                      </Animated.View>
                    )}
                  </View>
                </View>

              <View
                style={styles.exerciseSelectorSection}
                pointerEvents={menuMounted || chartTypeMenuMounted ? 'none' : 'auto'}
              >
                <Pressable
                  style={({ pressed }) => [
                    styles.exerciseSearchBar,
                    isExercisePickerOpen && styles.exerciseSearchBarActive,
                    pressed && styles.exerciseSearchBarPressed,
                  ]}
                  onPress={openExercisePicker}
                  hitSlop={4}
                  accessibilityRole="button"
                  accessibilityLabel="Egzersiz seçiciyi aç"
                >
                  {selectedExerciseMedia ? (
                    <View style={styles.exerciseBarThumbFrame}>
                      <Image
                        source={selectedExerciseMedia.thumb}
                        contentFit="contain"
                        cachePolicy="memory-disk"
                        recyclingKey={selectedExerciseMedia.id}
                        style={styles.exerciseBarThumbImg}
                      />
                    </View>
                  ) : (
                    <View style={styles.exerciseBarThumbFallback}>
                      <DumbbellIcon size={16} color="#94A3B8" />
                    </View>
                  )}

                  <View style={styles.exerciseBarTextCol}>
                    <Text numberOfLines={1} style={styles.exerciseBarTitle}>
                      {selectedExercise || 'Hareket seçin...'}
                    </Text>
                    <View style={styles.exerciseBarMetaRow}>
                      <Text numberOfLines={1} style={styles.exerciseBarSubtitle}>
                        {selectedExerciseOption?.muscle ||
                          selectedExerciseOption?.group ||
                          'Hareket değiştirmek için dokun'}
                      </Text>
                      {selectedExerciseOption?.bw ? (
                        <View style={styles.exerciseBarBadgeBw}>
                          <Text style={styles.exerciseBarBadgeBwText}>Vücut Ağırlığı</Text>
                        </View>
                      ) : selectedExerciseOption?.weighted ? (
                        <View style={styles.exerciseBarBadgeWeighted}>
                          <Text style={styles.exerciseBarBadgeWeightedText}>Ağırlıklı</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <View style={styles.exerciseChevronWrap}>
                    <ChevronDownIcon size={14} color="#C084FC" />
                  </View>
                </Pressable>
              </View>

              {isAnalysisLoading ? (
                <ChartAnalysisShimmer
                  pageWidth={Math.max(240, contentWidth - 24)}
                  shimmerAnim={sharedShimmerAnim}
                />
              ) : isChartError && displayChartPoints.length === 0 ? (
                <View style={styles.chartEmptyContainer}>
                  <View style={styles.errorNoticeIconWrap}>
                    <AlertCircleIcon size={24} color="#F87171" />
                  </View>
                  <Text style={[styles.chartEmptyTitle, { color: '#FCA5A5' }]}>
                    {chartErrorInfo.title}
                  </Text>
                  <Text style={styles.chartEmptySubtitle}>{chartErrorInfo.message}</Text>
                  <TouchableOpacity
                    style={[styles.errorNoticeRetryBtn, { marginTop: 12 }]}
                    onPress={handleGlobalRetry}
                  >
                    <Text style={styles.errorNoticeRetryText}>Tekrar Dene</Text>
                  </TouchableOpacity>
                </View>
              ) : displayChartPoints.length === 0 ? (
                <View style={styles.chartEmptyContainer}>
                  <View style={styles.chartEmptyIconWrap}>
                    <DumbbellIcon size={24} color="#C084FC" />
                  </View>
                  <Text style={styles.chartEmptyTitle}>Kayıtlı Seans Bulunamadı</Text>
                  <Text style={styles.chartEmptySubtitle}>
                    {selectedExercise || 'Seçili hareket'} için henüz kayıtlı seans bulunmuyor.
                    Yeni bir antrenman kaydettikçe ilerleme grafiğin burada otomatik olarak
                    çizilecektir.
                  </Text>
                </View>
              ) : (
                <ProgressChartSection
                  points={displayChartPoints}
                  metric={metric}
                  performanceSeries={displayPerformanceSeries}
                  width={Math.max(240, contentWidth - 24)}
                  revealKey={`${selectedExercise}|${period}|${metric}`}
                  pointerEventsDisabled={
                    menuMounted || chartTypeMenuMounted || isExercisePickerOpen
                  }
                />
              )}

            </View>
          </ScrollView>

          {/* Sayfa 1: Kişisel Rekorlar (İlk ziyarette Lazy-Mount edilir) */}
          <ScrollView
            ref={recordsScrollRef}
            style={{ width: pagerWidth, flexGrow: 0, flexShrink: 0, height: '100%' }}
            contentContainerStyle={styles.pagerPageContent}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled={true}
            keyboardShouldPersistTaps="handled"
          >
            {hasVisitedRecordsTab ? (
              <PersonalRecordsTab
                totalRecordsCount={personalRecords.length}
                prGroups={prGroups}
                expandedPrGroups={expandedPrGroups}
                onToggleGroup={togglePrGroup}
                onPressGraph={handleGraphLinkClick}
                showProgressLoading={showProgressLoading}
                isProgressError={isProgressError}
                errorTitle={progressErrorInfo.title}
                errorMessage={progressErrorInfo.message}
                onRetry={handleGlobalRetry}
              />
            ) : null}
          </ScrollView>
        </Reanimated.View>
      </View>

      {showAllModal && (
        <AllImprovementsBottomSheetModal
          visible={showAllModal}
          onClose={() => setShowAllModal(false)}
          items={allImprovements}
          onPressGraph={handleGraphLinkClick}
          onRetry={handleGlobalRetry}
          isLoading={showProgressLoading}
          isError={isProgressError}
          errorTitle={progressErrorInfo.title}
          errorMessage={progressErrorInfo.message}
        />
      )}

      {isExercisePickerOpen && (
        <ExercisePickerBottomSheet
          visible={isExercisePickerOpen}
          onClose={() => setIsExercisePickerOpen(false)}
          exercises={selectableExercises}
          recentExercises={recentExercises}
          selectedExerciseId={selectedExerciseId}
          selectedExerciseLower={selectedExerciseLower}
          isLoading={isExercisesLoading}
          isError={isExercisesError}
          errorMessage={exercisesErrorInfo.message}
          onSelectExercise={handleSelectExercise}
          onRetry={handleGlobalRetry}
        />
      )}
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
    paddingTop: 10,
  },
  pagerViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  pagerTrack: {
    flex: 1,
    flexDirection: 'row',
  },
  pagerPageContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
  },
  header: {
    marginTop: 6,
    marginBottom: 16,
  },
  title: {
    color: C.text,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  mainTabs: {
    position: 'relative',
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  mainTab: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(168, 85, 247, 0.34)',
    backgroundColor: 'rgba(168, 85, 247, 0.05)',
  },
  mainTabIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 12,
    borderColor: '#C084FC',
    borderWidth: 1.8,
    backgroundColor: 'rgba(168, 85, 247, 0.22)',
    shadowColor: '#A855F7',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.75,
    shadowRadius: 10,
  },
  mainTabText: {
    color: '#D8B4FE',
    fontSize: 12.5,
    fontWeight: '700',
  },
  activeMainTabText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  impSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 4,
  },
  impSectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  impSectionHeaderTextCol: {
    flex: 1,
  },
  impSectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.2,
  },
  impSectionSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 2,
  },
  impViewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 4,
    paddingLeft: 8,
  },
  impViewAllBtnText: {
    color: '#38BDF8',
    fontSize: 12.5,
    fontWeight: '700',
  },
  analysisCard: {
    backgroundColor: '#101524',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    paddingHorizontal: 12,
    paddingVertical: 16,
    marginTop: 6,
    position: 'relative',
    overflow: 'visible',
  },
  periodMenuBackdrop: {
    position: 'absolute',
    top: -1000,
    left: -1000,
    right: -1000,
    bottom: -1000,
    zIndex: 190,
  },
  analysisCardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    position: 'relative',
    zIndex: 200,
  },
  analysisCardTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    flexShrink: 1,
    marginRight: 8,
  },
  analysisCardTitleIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: 'rgba(192, 132, 252, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  analysisCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  exerciseSelectorSection: {
    marginBottom: 10,
    zIndex: 10,
    position: 'relative',
  },
  exerciseSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(22, 30, 51, 0.92)',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.32)',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 54,
  },
  exerciseSearchBarActive: {
    borderColor: '#C084FC',
    backgroundColor: 'rgba(192, 132, 252, 0.14)',
  },
  exerciseSearchBarPressed: {
    opacity: 0.85,
  },
  exerciseBarThumbFrame: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: '#131A2E',
    borderWidth: 1.3,
    borderColor: 'rgba(167, 139, 250, 0.48)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  exerciseBarThumbImg: {
    width: '96%',
    height: '96%',
  },
  exerciseBarThumbFallback: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: '#101424',
    borderWidth: 1.2,
    borderStyle: 'dashed',
    borderColor: 'rgba(148, 163, 184, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  exerciseBarTextCol: {
    flex: 1,
    minWidth: 0,
  },
  exerciseBarTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  exerciseBarMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  exerciseBarSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    flexShrink: 1,
  },
  exerciseBarBadgeBw: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  exerciseBarBadgeBwText: {
    color: '#FBBF24',
    fontSize: 9,
    fontWeight: '700',
  },
  exerciseBarBadgeWeighted: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.35)',
  },
  exerciseBarBadgeWeightedText: {
    color: '#60A5FA',
    fontSize: 9,
    fontWeight: '700',
  },
  exerciseChevronWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(192, 132, 252, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  periodSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(192, 132, 252, 0.12)',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.35)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  periodSelectBtnActive: {
    backgroundColor: 'rgba(192, 132, 252, 0.22)',
    borderColor: '#C084FC',
  },
  periodSelectBtnText: {
    color: '#C084FC',
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  periodSelectChevron: {
    color: '#C084FC',
    fontSize: 10,
    fontWeight: '800',
    marginLeft: 2,
  },
  periodDropdownMenu: {
    position: 'absolute',
    top: 36,
    right: 0,
    backgroundColor: '#0F1528',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(139, 92, 246, 0.45)',
    padding: 6,
    minWidth: 120,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.65,
    shadowRadius: 14,
    elevation: 25,
    zIndex: 250,
  },
  periodDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  periodDropdownItemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  periodDropdownItemText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  periodDropdownItemTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  periodDropdownDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#C084FC',
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  chartEmptyContainer: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartEmptyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(192, 132, 252, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.25)',
  },
  chartEmptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 4,
    textAlign: 'center',
  },
  chartEmptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 290,
  },
  errorNoticeIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  errorNoticeRetryBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  errorNoticeRetryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  chartFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
    position: 'relative',
    zIndex: 20,
  },
  filterPillBtn: {
    minWidth: 104,
    minHeight: 36,
    borderRadius: 14,
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  filterPillBtnWide: {
    width: '100%',
    minHeight: 36,
    borderRadius: 14,
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  periodDropdownMenuRight: {
    right: 0,
    left: undefined,
    minWidth: 132,
  },
  chartControlsMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chartControlsCountText: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  chartTypeDropdownMenuLeft: {
    left: 0,
    right: undefined,
    minWidth: 185,
  },
});
