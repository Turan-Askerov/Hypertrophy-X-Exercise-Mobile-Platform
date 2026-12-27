import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
import { ExerciseDropdown } from '@/components/progress/exercise-dropdown';
import { PersonalRecordsTab } from '@/components/progress/personal-records-tab';
import {
  ChartAnalysisShimmer,
  InstagramShimmerCards,
} from '@/components/progress/progress-shimmers';
import { SingleScreenProgressChart } from '@/components/progress/single-screen-progress-chart';
import {
  AlertCircleIcon,
  BarChartIcon,
  C,
  CalendarIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ConnectionErrorNotice,
  DumbbellIcon,
  EmptySessionsCard,
  ImprovementCompactList,
  MultiBarChartIcon,
  PROGRESS_GROUP_ORDER,
  type ProgressExerciseOption,
  RepeatIcon,
  SearchIcon,
  getProgressMuscleGroup,
} from '@/components/progress/progress-theme';
import { useExercises } from '@/hooks/use-exercises';
import { getLatestWorkoutFirstExercise, PROGRESS_KEY, useProgress } from '@/hooks/use-progress';
import { WORKOUTS_QUERY_KEY, useWorkouts } from '@/hooks/use-workouts';
import { buildPersonalRecordGroups, type PrGroupData } from '@/lib/personal-records';
import {
  type DayChartSummary,
  type ImprovementCardData,
  PROGRESS_CHART_TYPE_OPTIONS,
  PROGRESS_SINGLE_SCREEN_PERIOD_OPTIONS,
  buildPerformanceSeries,
  filterChartPointsByPeriod,
  formatCompactDateRange,
  formatFullDateStr,
  getProgressChartTypeLabel,
  getProgressPeriodLabel,
  parseChartDataFromApi,
  parseChartDataFromWorkouts,
} from '@/lib/progress-chart';
import { compareTR, fastLowerTR } from '@/lib/tr-text';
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

  // Egzersiz Dropdown State'leri (menülerin birbirini kapatabilmesi için önce tanımlanır)
  const [isExerciseDropdownOpen, setIsExerciseDropdownOpen] = useState(false);
  const [exerciseDropdownMounted, setExerciseDropdownMounted] = useState(false);
  const [exerciseDropdownAnim] = useState(() => new Animated.Value(0));
  const [exerciseDropdownTop, setExerciseDropdownTop] = useState<number>(154);
  const [isSearching, setIsSearching] = useState(false);
  const [exerciseSearchQuery, setExerciseSearchQuery] = useState('');
  const searchInputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const closeExerciseDropdown = useCallback(
    (onFinished?: () => void) => {
      setIsSearching(false);
      setExerciseSearchQuery('');
      searchInputRef.current?.blur();
      exerciseDropdownAnim.stopAnimation();
      Animated.timing(exerciseDropdownAnim, {
        toValue: 0,
        duration: 260,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }).start(({ finished }) => {
        if (finished) {
          setIsExerciseDropdownOpen(false);
          setExerciseDropdownMounted(false);
          onFinished?.();
        }
      });
    },
    [exerciseDropdownAnim]
  );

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
    if (exerciseDropdownMounted) {
      closeExerciseDropdown();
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
  }, [
    chartTypeMenuMounted,
    closeChartTypeMenu,
    closeExerciseDropdown,
    exerciseDropdownMounted,
    menuAnim,
    reducedMotion,
  ]);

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
    if (exerciseDropdownMounted) {
      closeExerciseDropdown();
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
  }, [
    chartTypeMenuAnim,
    closeExerciseDropdown,
    closePeriodMenu,
    exerciseDropdownMounted,
    menuMounted,
    reducedMotion,
  ]);

  const toggleChartTypeMenu = useCallback(() => {
    if (chartTypeMenuMounted) {
      closeChartTypeMenu();
    } else {
      openChartTypeMenu();
    }
  }, [chartTypeMenuMounted, closeChartTypeMenu, openChartTypeMenu]);

  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  const periodBadgeLabel = getProgressPeriodLabel(period);
  const chartTypeBadgeLabel = getProgressChartTypeLabel(metric);

  const [showAllModal, setShowAllModal] = useState(false);

  const openExerciseDropdown = useCallback(() => {
    if (menuMounted) {
      closePeriodMenu();
    }
    if (chartTypeMenuMounted) {
      closeChartTypeMenu();
    }
    setExerciseDropdownMounted(true);
    setIsExerciseDropdownOpen(true);
    exerciseDropdownAnim.stopAnimation();
    exerciseDropdownAnim.setValue(0);
    Animated.timing(exerciseDropdownAnim, {
      toValue: 1,
      duration: 420,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [
    chartTypeMenuMounted,
    closeChartTypeMenu,
    closePeriodMenu,
    exerciseDropdownAnim,
    menuMounted,
  ]);

  const toggleExerciseDropdown = useCallback(() => {
    if (exerciseDropdownMounted) {
      closeExerciseDropdown();
    } else {
      openExerciseDropdown();
    }
  }, [exerciseDropdownMounted, openExerciseDropdown, closeExerciseDropdown]);

  const handleBarPress = useCallback(() => {
    if (!exerciseDropdownMounted) {
      openExerciseDropdown();
    } else if (!isSearching) {
      setIsSearching(true);
      setExerciseSearchQuery('');
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [exerciseDropdownMounted, isSearching, openExerciseDropdown]);

  const chevronRotate = useMemo(
    () =>
      exerciseDropdownAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '180deg'],
      }),
    [exerciseDropdownAnim]
  );

  const switchMainTab = useCallback(
    (targetTab: 'progress' | 'records') => {
      if (targetTab === 'records') {
        setHasVisitedRecordsTab(true);
      }
      setActiveTab((prev) => {
        if (prev === targetTab) return prev;
        return targetTab;
      });

      if (targetTab !== 'progress' && exerciseDropdownMounted) {
        closeExerciseDropdown();
      }

      tabScrollProgress.set(
        withTiming(targetTab === 'records' ? 1 : 0, {
          duration: 340,
          easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
        })
      );
    },
    [exerciseDropdownMounted, closeExerciseDropdown, tabScrollProgress]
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

  // Seans Detay Panosu Geçiş Animasyonu
  const [nodePanoAnim] = useState(() => new Animated.Value(1));

  const triggerSoftPanoTransition = useCallback(() => {
    nodePanoAnim.stopAnimation();
    if (reducedMotion) {
      nodePanoAnim.setValue(1);
      return;
    }
    nodePanoAnim.setValue(0.32);
    Animated.timing(nodePanoAnim, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [nodePanoAnim, reducedMotion]);

  const triggerNodeTapMicroTransition = useCallback(() => {
    nodePanoAnim.stopAnimation();
    if (reducedMotion) {
      nodePanoAnim.setValue(1);
      return;
    }
    nodePanoAnim.setValue(0.84);
    Animated.timing(nodePanoAnim, {
      toValue: 1,
      duration: 140,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [nodePanoAnim, reducedMotion]);

  // ─── Backend API Hook Entegrasyonu ───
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

  const groupedExercises = useMemo(() => {
    const search = fastLowerTR(exerciseSearchQuery.trim());
    const grouped = new Map<string, ProgressExerciseOption[]>();

    for (const exercise of selectableExercises) {
      if (!exercise.name) continue;
      if (search) {
        const matched =
          exercise.nameLower.includes(search) ||
          exercise.muscleLower.includes(search) ||
          exercise.groupLower.includes(search);
        if (!matched) continue;
      }

      let bucket = grouped.get(exercise.group);
      if (!bucket) {
        bucket = [];
        grouped.set(exercise.group, bucket);
      }
      bucket.push(exercise);
    }

    const groups = Array.from(grouped.keys()).sort((a, b) => {
      const aOrder = PROGRESS_GROUP_ORDER.indexOf(
        a as (typeof PROGRESS_GROUP_ORDER)[number]
      );
      const bOrder = PROGRESS_GROUP_ORDER.indexOf(
        b as (typeof PROGRESS_GROUP_ORDER)[number]
      );
      return (aOrder < 0 ? 99 : aOrder) - (bOrder < 0 ? 99 : bOrder) || compareTR(a, b);
    });

    return groups.map((group) => ({
      group,
      items: grouped.get(group)!.sort((a, b) => compareTR(a.name, b.name)),
    }));
  }, [selectableExercises, exerciseSearchQuery]);

  const totalMatchingExercises = useMemo(
    () => groupedExercises.reduce((sum, g) => sum + g.items.length, 0),
    [groupedExercises]
  );

  // Anlık Grafik Verisi: API yanıtı varsa onu kullan, yoksa bellekteki workouts üzerinden 0ms üret
  const parsedChartSummaries = useMemo<DayChartSummary[]>(() => {
    const fromApi = parseChartDataFromApi(rawChartData);
    if (fromApi.length > 0) return fromApi;

    const fromWorkouts = parseChartDataFromWorkouts(
      workouts,
      selectedExercise,
      selectedExerciseId
    );
    if (fromWorkouts.length > 0) return fromWorkouts;

    return [];
  }, [rawChartData, workouts, selectedExercise, selectedExerciseId]);

  const displayChartPoints = useMemo<DayChartSummary[]>(
    () => filterChartPointsByPeriod(parsedChartSummaries, period),
    [period, parsedChartSummaries]
  );

  const displayPerformanceSeries = useMemo(
    () => buildPerformanceSeries(displayChartPoints),
    [displayChartPoints]
  );

  const hasChartPoints = displayChartPoints.length > 0;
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

  // Grafik değişimlerinde alttaki seans detay panosu için yumuşak geçiş
  useEffect(() => {
    if (!hasChartPoints) return;
    triggerSoftPanoTransition();
  }, [selectedExercise, period, metric, hasChartPoints, triggerSoftPanoTransition]);

  const activePointIndex = useMemo(() => {
    if (displayChartPoints.length === 0) return null;
    if (
      selectedPointIndex !== null &&
      selectedPointIndex >= 0 &&
      selectedPointIndex < displayChartPoints.length
    ) {
      return selectedPointIndex;
    }
    return displayChartPoints.length - 1;
  }, [displayChartPoints.length, selectedPointIndex]);

  const selectedPointDetails = useMemo(() => {
    if (activePointIndex !== null && displayChartPoints[activePointIndex]) {
      return displayChartPoints[activePointIndex];
    }
    return null;
  }, [activePointIndex, displayChartPoints]);

  const selectedPerformance = useMemo(() => {
    if (activePointIndex !== null && displayPerformanceSeries.metrics[activePointIndex]) {
      return displayPerformanceSeries.metrics[activePointIndex];
    }
    return null;
  }, [activePointIndex, displayPerformanceSeries.metrics]);

  const handlePeriodChange = (p: ProgressPeriod) => {
    if (p === period) return;
    setPeriod(p);
    setSelectedPointIndex(null);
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
      closeExerciseDropdown();
      setSelectedPointIndex(null);
    },
    [selectableExercises, closeExerciseDropdown]
  );

  const handleGraphLinkClick = useCallback(
    (exerciseName: string) => {
      const cleanName = exerciseName.replace(MODIFIER_SUFFIX_RE, '').trim();
      const cleanLower = fastLowerTR(cleanName);
      const matched = selectableExercises.find(
        (e) => e.nameLower === cleanLower || e.id === cleanLower
      );
      setUserSelectedExercise({ id: matched?.id, name: cleanName });
      setSelectedPointIndex(null);
      setShowAllModal(false);
      switchMainTab('progress');
      progressScrollRef.current?.scrollTo({ y: 0, animated: true });
    },
    [selectableExercises, switchMainTab]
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
            {exerciseDropdownMounted && (
              <Pressable
                style={[StyleSheet.absoluteFill, { zIndex: 120 }]}
                onPress={() => closeExerciseDropdown()}
              />
            )}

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
                  zIndex:
                    menuMounted || chartTypeMenuMounted || isExerciseDropdownOpen ? 200 : 1,
                  elevation:
                    menuMounted || chartTypeMenuMounted || isExerciseDropdownOpen ? 10 : 0,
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
                                setSelectedPointIndex(null);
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
                onLayout={(e) => {
                  const { y, height } = e.nativeEvent.layout;
                  const nextTop = Math.round(y + height + 6);
                  setExerciseDropdownTop((prev) =>
                    Math.abs(prev - nextTop) > 1 ? nextTop : prev
                  );
                }}
              >
                <Pressable
                  style={[
                    styles.exerciseSearchBar,
                    exerciseDropdownMounted && styles.exerciseSearchBarActive,
                  ]}
                  onPress={handleBarPress}
                  hitSlop={4}
                  accessibilityLabel="Egzersiz Arama ve Seçici Çubuğu"
                >
                  <View style={styles.exerciseSearchIconWrap}>
                    <SearchIcon size={16} color="#C084FC" />
                  </View>

                  <View style={styles.exerciseSearchInputCol}>
                    <TextInput
                      ref={searchInputRef}
                      style={styles.exerciseBarInput}
                      value={isSearching ? exerciseSearchQuery : selectedExercise}
                      placeholder={
                        isSearching
                          ? 'Hareket ara...'
                          : selectedExercise || 'Hareket seçin...'
                      }
                      placeholderTextColor="#94A3B8"
                      editable={isSearching}
                      pointerEvents={isSearching ? 'auto' : 'none'}
                      onChangeText={setExerciseSearchQuery}
                      autoCorrect={false}
                      autoCapitalize="words"
                    />
                  </View>

                  <View style={styles.exerciseSearchRightActions}>
                    {isSearching && (
                      <TouchableOpacity
                        onPress={() => {
                          if (exerciseSearchQuery.length > 0) {
                            setExerciseSearchQuery('');
                          } else {
                            setIsSearching(false);
                            searchInputRef.current?.blur();
                          }
                        }}
                        hitSlop={8}
                        style={styles.exerciseSearchClearBtn}
                      >
                        <Text style={styles.exerciseSearchClearText}>✕</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      onPress={toggleExerciseDropdown}
                      hitSlop={8}
                      style={styles.exerciseChevronWrap}
                      activeOpacity={0.7}
                    >
                      <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
                        <ChevronDownIcon size={14} color="#C084FC" />
                      </Animated.View>
                    </TouchableOpacity>
                  </View>
                </Pressable>
              </View>

              {exerciseDropdownMounted && (
                <Pressable
                  style={styles.exerciseDropdownBackdrop}
                  onPress={() => closeExerciseDropdown()}
                />
              )}

              {exerciseDropdownMounted && (
                <ExerciseDropdown
                  anim={exerciseDropdownAnim}
                  groupedExercises={groupedExercises}
                  totalMatchingExercises={totalMatchingExercises}
                  selectableCount={selectableExercises.length}
                  isExercisesLoading={isExercisesLoading}
                  isExercisesError={isExercisesError}
                  exercisesErrorMessage={exercisesErrorInfo.message}
                  selectedExerciseLower={selectedExerciseLower}
                  selectedExerciseId={selectedExerciseId}
                  onSelectExercise={handleSelectExercise}
                  onRetry={handleGlobalRetry}
                  topOffset={exerciseDropdownTop}
                />
              )}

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
                <>
                  <View
                      pointerEvents={
                        menuMounted || chartTypeMenuMounted || exerciseDropdownMounted
                          ? 'none'
                          : 'auto'
                      }
                    >
                      <SingleScreenProgressChart
                        points={displayChartPoints}
                        metric={metric}
                        activeIndex={
                          activePointIndex ?? Math.max(0, displayChartPoints.length - 1)
                        }
                        width={Math.max(240, contentWidth - 24)}
                        onSelectIndex={(idx) => setSelectedPointIndex(idx)}
                        revealKey={`${selectedExercise}|${period}|${metric}`}
                        onTapSelect={triggerNodeTapMicroTransition}
                      />
                    </View>
                  {selectedPointDetails && (
                    <Animated.View
                      style={[
                        styles.nodeDetailPano,
                        {
                          opacity: nodePanoAnim,
                          transform: [
                            {
                              translateY: nodePanoAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [10, 0],
                              }),
                            },
                            {
                              scale: nodePanoAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.985, 1],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      <View style={styles.panoHeaderRow}>
                        <View style={styles.panoDateWrapper}>
                          <CalendarIcon size={16} color={C.violet} />
                          <Text style={styles.panoDateText}>
                            {selectedPointDetails.dateStr}
                          </Text>
                        </View>
                        <View style={styles.panoSetsBadge}>
                          <Text style={styles.panoSetsBadgeText}>
                            {parsedChartSummaries.length} Seans
                          </Text>
                        </View>
                      </View>

                      {metric === 'performance' && selectedPerformance ? (
                        <View style={styles.panoStatsRow}>
                          <View style={[styles.panoStatCard, styles.panoStatCardCyan]}>
                            <View style={styles.panoStatIconWrapCyan}>
                              <BarChartIcon size={20} color="#38BDF8" />
                            </View>
                            <View style={styles.panoStatTextCol}>
                              <Text numberOfLines={1} style={styles.panoStatLabel}>
                                {displayPerformanceSeries.mode === 'e1rm'
                                  ? 'Tahmini 1RM'
                                  : 'Performans'}
                              </Text>
                              <Text numberOfLines={1} style={styles.panoStatValueCyan}>
                                {selectedPerformance.score}{' '}
                                <Text style={styles.panoStatUnitCyan}>
                                  {displayPerformanceSeries.unitLabel}
                                </Text>
                              </Text>
                            </View>
                          </View>

                          <View style={[styles.panoStatCard, styles.panoStatCardPurple]}>
                            <View style={styles.panoStatIconWrapPurple}>
                              {displayPerformanceSeries.mode === 'e1rm' ? (
                                <DumbbellIcon size={20} color="#C084FC" />
                              ) : (
                                <RepeatIcon size={20} color="#C084FC" />
                              )}
                            </View>
                            <View style={styles.panoStatTextCol}>
                              <Text numberOfLines={1} style={styles.panoStatLabel}>
                                {displayPerformanceSeries.mode === 'e1rm'
                                  ? 'Toplam Hacim'
                                  : 'En İyi Set'}
                              </Text>
                              <Text numberOfLines={1} style={styles.panoStatValuePurple}>
                                {displayPerformanceSeries.mode === 'e1rm'
                                  ? selectedPerformance.totalVolume.toLocaleString('tr-TR')
                                  : selectedPointDetails.repsAtMaxWeight}{' '}
                                <Text style={styles.panoStatUnitPurple}>
                                  {displayPerformanceSeries.mode === 'e1rm' ? 'kg' : 'tekrar'}
                                </Text>
                              </Text>
                            </View>
                          </View>
                        </View>
                      ) : (
                        <View style={styles.panoStatsRow}>
                          <View style={[styles.panoStatCard, styles.panoStatCardPurple]}>
                            <View style={styles.panoStatIconWrapPurple}>
                              <DumbbellIcon size={20} color="#C084FC" />
                            </View>
                            <View style={styles.panoStatTextCol}>
                              <Text numberOfLines={1} style={styles.panoStatLabel}>
                                En Ağır Set
                              </Text>
                              <Text numberOfLines={1} style={styles.panoStatValuePurple}>
                                {selectedPointDetails.maxWeight}{' '}
                                <Text style={styles.panoStatUnitPurple}>kg</Text>
                              </Text>
                            </View>
                          </View>

                          <View style={[styles.panoStatCard, styles.panoStatCardGreen]}>
                            <View style={styles.panoStatIconWrapGreen}>
                              <RepeatIcon size={20} color="#34D399" />
                            </View>
                            <View style={styles.panoStatTextCol}>
                              <Text numberOfLines={1} style={styles.panoStatLabel}>
                                Max Tekrar
                              </Text>
                              <Text numberOfLines={1} style={styles.panoStatValueGreen}>
                                {selectedPointDetails.repsAtMaxWeight}{' '}
                                <Text style={styles.panoStatUnitGreen}>tekrar</Text>
                              </Text>
                            </View>
                          </View>
                        </View>
                      )}

                      <View style={styles.panoSetsSection}>
                        <Text style={styles.panoSetsSectionTitle}>Setler</Text>
                        <View style={styles.panoSetsList}>
                          {selectedPointDetails.sets.map((s, setIdx) => {
                            const isPerfMode =
                              metric === 'performance' && selectedPerformance !== null;
                            const isPr = isPerfMode
                              ? setIdx === selectedPerformance.bestSetIndex
                              : s.weight === selectedPointDetails.maxWeight &&
                                s.reps === selectedPointDetails.repsAtMaxWeight;
                            return (
                              <View
                                key={s.set}
                                style={[styles.panoSetRow, isPr && styles.panoSetRowPr]}
                              >
                                <View
                                  style={[styles.panoSetCircle, isPr && styles.panoSetCirclePr]}
                                >
                                  <Text
                                    style={[
                                      styles.panoSetCircleText,
                                      isPr && styles.panoSetCircleTextPr,
                                    ]}
                                  >
                                    {s.set}
                                  </Text>
                                </View>
                                <View style={styles.panoSetValuesRow}>
                                  <Text style={styles.panoSetWeightText}>{s.weight} kg</Text>
                                  <Text style={styles.panoSetMultiplyText}> × </Text>
                                  <Text style={styles.panoSetRepsText}>{s.reps} tekrar</Text>
                                </View>
                                {isPr && (
                                  <View style={styles.panoPrTag}>
                                    <Text style={styles.panoPrTagText}>
                                      {isPerfMode ? 'EN İYİ' : 'PR'}
                                    </Text>
                                  </View>
                                )}
                              </View>
                            );
                          })}
                        </View>
                      </View>
                    </Animated.View>
                  )}
                </>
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
    zIndex: 160,
    position: 'relative',
  },
  exerciseDropdownBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 145,
  },
  exerciseSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.25)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 48,
    zIndex: 140,
  },
  exerciseSearchBarActive: {
    borderColor: '#C084FC',
    backgroundColor: 'rgba(192, 132, 252, 0.12)',
  },
  exerciseSearchIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(192, 132, 252, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  exerciseSearchInputCol: {
    flex: 1,
    justifyContent: 'center',
  },
  exerciseBarInput: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.1,
    paddingVertical: 0,
    paddingHorizontal: 0,
    margin: 0,
  },
  exerciseSearchRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 6,
  },
  exerciseSearchClearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exerciseSearchClearText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: '800',
  },
  exerciseChevronWrap: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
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
  nodeDetailPano: {
    marginTop: 12,
    marginBottom: 6,
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#0F1528',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.28)',
  },
  panoHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  panoDateWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  panoDateText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  panoSetsBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: 'rgba(108, 99, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(108, 99, 255, 0.35)',
  },
  panoSetsBadgeText: {
    color: '#C4B5FD',
    fontSize: 12,
    fontWeight: '800',
  },
  panoStatsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  panoStatCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  panoStatCardPurple: {
    backgroundColor: 'rgba(108, 99, 255, 0.08)',
    borderColor: 'rgba(108, 99, 255, 0.25)',
  },
  panoStatCardGreen: {
    backgroundColor: 'rgba(34, 197, 94, 0.08)',
    borderColor: 'rgba(34, 197, 94, 0.22)',
  },
  panoStatCardCyan: {
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  panoStatIconWrapPurple: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: 'rgba(108, 99, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panoStatIconWrapGreen: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panoStatIconWrapCyan: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panoStatTextCol: {
    flex: 1,
    gap: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  panoStatLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  panoStatValuePurple: {
    fontSize: 16,
    fontWeight: '900',
    color: '#C084FC',
  },
  panoStatUnitPurple: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C084FC',
  },
  panoStatValueGreen: {
    fontSize: 16,
    fontWeight: '900',
    color: '#34D399',
  },
  panoStatUnitGreen: {
    fontSize: 12,
    fontWeight: '700',
    color: '#34D399',
  },
  panoStatValueCyan: {
    fontSize: 16,
    fontWeight: '900',
    color: '#38BDF8',
  },
  panoStatUnitCyan: {
    fontSize: 12,
    fontWeight: '700',
    color: '#38BDF8',
  },
  panoSetsSection: {
    paddingTop: 4,
  },
  panoSetsSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 8,
  },
  panoSetsList: {
    gap: 8,
  },
  panoSetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    gap: 12,
  },
  panoSetRowPr: {
    backgroundColor: 'rgba(108, 99, 255, 0.08)',
    borderColor: 'rgba(108, 99, 255, 0.25)',
  },
  panoSetCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(108, 99, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(108, 99, 255, 0.35)',
  },
  panoSetCirclePr: {
    backgroundColor: '#6C63FF',
    borderColor: '#6C63FF',
  },
  panoSetCircleText: {
    color: '#C4B5FD',
    fontSize: 12.5,
    fontWeight: '800',
  },
  panoSetCircleTextPr: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  panoSetValuesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  panoSetWeightText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  panoSetMultiplyText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    marginHorizontal: 10,
  },
  panoSetRepsText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#34D399',
  },
  panoPrTag: {
    backgroundColor: '#6C63FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  panoPrTagText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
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
