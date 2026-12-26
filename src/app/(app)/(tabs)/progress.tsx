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
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { useQueryClient } from '@tanstack/react-query';

import { AllImprovementsBottomSheetModal } from '@/components/progress/all-improvements-modal';
import { ExerciseDropdown } from '@/components/progress/exercise-dropdown';
import { PersonalRecordsTab } from '@/components/progress/personal-records-tab';
import {
  ChartAnalysisShimmer,
  InstagramShimmerCards,
} from '@/components/progress/progress-shimmers';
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
  PROGRESS_PERIOD_OPTIONS,
  buildWeightAxisTicks,
  filterChartPointsByPeriod,
  formatCompactDateRange,
  formatFullDateStr,
  generateAreaPath,
  generateSmoothPath,
  getProgressPeriodLabel,
  parseChartDataFromApi,
  parseChartDataFromWorkouts,
  weightToChartY,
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

  const openPeriodMenu = useCallback(() => {
    setMenuMounted(true);
    Animated.spring(menuAnim, {
      toValue: 1,
      friction: 8,
      tension: 90,
      useNativeDriver: NATIVE_DRIVER,
    }).start();
  }, [menuAnim]);

  const closePeriodMenu = useCallback(
    (onFinished?: () => void) => {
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
    [menuAnim]
  );

  const togglePeriodMenu = useCallback(() => {
    if (menuMounted) {
      closePeriodMenu();
    } else {
      openPeriodMenu();
    }
  }, [menuMounted, openPeriodMenu, closePeriodMenu]);

  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  const periodBadgeLabel = getProgressPeriodLabel(period);
  const chartScrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);

  const [showAllModal, setShowAllModal] = useState(false);
  const [isExerciseDropdownOpen, setIsExerciseDropdownOpen] = useState(false);
  const [exerciseDropdownMounted, setExerciseDropdownMounted] = useState(false);
  const [exerciseDropdownAnim] = useState(() => new Animated.Value(0));
  const [isSearching, setIsSearching] = useState(false);
  const [exerciseSearchQuery, setExerciseSearchQuery] = useState('');
  const searchInputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const openExerciseDropdown = useCallback(() => {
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
  }, [exerciseDropdownAnim]);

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

  // Grafik Hüzme Dolum & Node Seçimi Animasyonları
  const [hxBeamProgress] = useState(() => new Animated.Value(1));
  const [hxBeamOpacity] = useState(() => new Animated.Value(0));
  const [nodePulseAnim] = useState(() => new Animated.Value(1));
  const [nodePanoAnim] = useState(() => new Animated.Value(1));

  const triggerNodeSelectAnimation = useCallback(() => {
    nodePulseAnim.stopAnimation();
    nodePanoAnim.stopAnimation();

    nodePulseAnim.setValue(0.3);
    nodePanoAnim.setValue(0);

    Animated.parallel([
      Animated.spring(nodePulseAnim, {
        toValue: 1,
        tension: 38,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(nodePanoAnim, {
        toValue: 1,
        duration: 820,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
    ]).start();
  }, [nodePulseAnim, nodePanoAnim]);

  const playHxBeamReveal = useCallback(() => {
    hxBeamProgress.stopAnimation();
    hxBeamOpacity.stopAnimation();

    hxBeamProgress.setValue(0);
    hxBeamOpacity.setValue(1);

    Animated.timing(hxBeamProgress, {
      toValue: 1,
      duration: 820,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE_DRIVER,
    }).start(({ finished }) => {
      if (finished) {
        Animated.timing(hxBeamOpacity, {
          toValue: 0,
          duration: 160,
          easing: Easing.out(Easing.quad),
          useNativeDriver: NATIVE_DRIVER,
        }).start();
      }
    });
  }, [hxBeamProgress, hxBeamOpacity]);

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

  // Tek temiz grafik hüzme animasyonu tetikleyicisi
  useEffect(() => {
    if (hasChartPoints) {
      playHxBeamReveal();
    }
  }, [selectedExercise, period, metric, hasChartPoints, playHxBeamReveal]);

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

  // Grafik Alanı Boyutları
  const chartHeight = 180;
  const plotTop = 18;
  const plotBottom = chartHeight - 26;
  const plotHeight = plotBottom - plotTop;

  const leftColWidth = 38;
  const rightColWidth = metric === 'weight-reps' ? 22 : 0;
  const cardPadding = 24;
  const availablePlotWidth = Math.max(
    200,
    contentWidth - cardPadding - leftColWidth - rightColWidth
  );

  const isScrollable = displayChartPoints.length > 4;
  const pointSpacing = 76;
  const svgWidth = isScrollable
    ? Math.max(availablePlotWidth, (displayChartPoints.length - 1) * pointSpacing + 64)
    : availablePlotWidth;

  const initialScrollX = useMemo(
    () => (isScrollable ? Math.max(0, svgWidth - availablePlotWidth) : 0),
    [isScrollable, svgWidth, availablePlotWidth]
  );

  useEffect(() => {
    chartScrollRef.current?.scrollTo({ x: initialScrollX, animated: false });
  }, [initialScrollX, period, selectedExercise]);

  const plotLeft = 32;
  const plotRight = svgWidth - 28;
  const plotWidth = plotRight - plotLeft;

  const {
    weightPoints,
    repsPoints,
    yTicks,
    yRepsTicks,
    smoothWeightPath,
    areaWeightPath,
    smoothRepsPath,
  } = useMemo(() => {
    if (displayChartPoints.length === 0) {
      return {
        weightPoints: [],
        repsPoints: [],
        yTicks: [],
        yRepsTicks: [],
        smoothWeightPath: '',
        areaWeightPath: '',
        smoothRepsPath: '',
      };
    }

    const n = displayChartPoints.length;
    const weights = displayChartPoints.map((p) => p.maxWeight);

    const {
      minWeight: yWeightMin,
      maxWeight: yWeightMax,
      ticks,
    } = buildWeightAxisTicks(weights, plotTop, plotHeight);

    const tickCount = 5;
    const repsArr = displayChartPoints.map((p) => p.repsAtMaxWeight);
    const minReps = Math.max(1, Math.min(...repsArr));
    const maxReps = Math.max(minReps + 1, Math.max(...repsArr));
    const rTicks: { val: number; y: number }[] = [];
    for (let i = 0; i < tickCount; i++) {
      const val = maxReps - (i * (maxReps - minReps)) / (tickCount - 1);
      const y = plotTop + (i * plotHeight) / (tickCount - 1);
      rTicks.push({ val: Math.round(val), y });
    }

    const wPoints = displayChartPoints.map((item, idx) => {
      const x = n === 1 ? plotLeft + plotWidth / 2 : plotLeft + (idx / (n - 1)) * plotWidth;
      const y = weightToChartY(item.maxWeight, yWeightMin, yWeightMax, plotTop, plotHeight);
      return {
        x,
        y,
        weight: item.maxWeight,
        reps: item.repsAtMaxWeight,
        label: item.label,
        rawDateStr: item.rawDateStr,
        dateStr: item.dateStr,
        dateObj: item.dateObj,
        sets: item.sets,
      };
    });

    const wCurve = generateSmoothPath(wPoints);
    const wArea = generateAreaPath(wPoints, plotBottom);

    const rPoints = displayChartPoints.map((item, idx) => {
      const x = n === 1 ? plotLeft + plotWidth / 2 : plotLeft + (idx / (n - 1)) * plotWidth;
      const ratio = (item.repsAtMaxWeight - minReps) / (maxReps - minReps || 1);
      const y = plotBottom - Math.max(0, Math.min(1, ratio)) * plotHeight;
      return { x, y, reps: item.repsAtMaxWeight };
    });

    const rCurve = generateSmoothPath(rPoints);

    return {
      weightPoints: wPoints,
      repsPoints: rPoints,
      yTicks: ticks,
      yRepsTicks: rTicks,
      smoothWeightPath: wCurve,
      areaWeightPath: wArea,
      smoothRepsPath: rCurve,
    };
  }, [displayChartPoints, plotLeft, plotTop, plotBottom, plotWidth, plotHeight]);

  const selectedPointDetails = useMemo(() => {
    if (activePointIndex !== null && weightPoints[activePointIndex]) {
      return weightPoints[activePointIndex];
    }
    return null;
  }, [activePointIndex, weightPoints]);

  const handlePeriodChange = (p: ProgressPeriod) => {
    if (p === period) return;
    setPeriod(p);
    setSelectedPointIndex(null);
    chartScrollRef.current?.scrollTo({ x: 0, animated: false });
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
                  zIndex: menuMounted || isExerciseDropdownOpen ? 200 : 1,
                  elevation: menuMounted || isExerciseDropdownOpen ? 10 : 0,
                },
              ]}
            >
              {menuMounted && (
                <Pressable
                  style={styles.periodMenuBackdrop}
                  onPress={() => closePeriodMenu()}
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

                <View style={{ position: 'relative', zIndex: 210 }}>
                  <Pressable
                    style={[
                      styles.periodSelectBtn,
                      menuMounted && styles.periodSelectBtnActive,
                    ]}
                    onPress={togglePeriodMenu}
                    hitSlop={8}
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
                      {PROGRESS_PERIOD_OPTIONS.map(({ value: p, label }) => {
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
                pointerEvents={menuMounted ? 'none' : 'auto'}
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
                />
              )}

              {!isAnalysisLoading && displayChartPoints.length > 0 && (
                <View style={styles.chartLegendRow}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#6C63FF' }]} />
                    <Text style={styles.legendText}>En ağır set — Ağırlık (kg)</Text>
                  </View>
                  {metric === 'weight-reps' && (
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: '#22C55E' }]} />
                      <Text style={styles.legendText}>Bu ağırlıktaki tekrar</Text>
                    </View>
                  )}
                </View>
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
                  <View style={styles.chartWrapperContainer}>
                    <View style={styles.fixedYAxisLeft}>
                      {yTicks.map((tick, idx) => (
                        <View
                          key={`ytick-left-${idx}`}
                          style={[styles.fixedTickLeftWrapper, { top: tick.y - 7 }]}
                        >
                          <Text numberOfLines={1} style={styles.fixedTickLeftText}>
                            {tick.label} kg
                          </Text>
                        </View>
                      ))}
                    </View>

                    <View style={[styles.chartHorizontalScrollView, { overflow: 'hidden' }]}>
                      <ScrollView
                        ref={chartScrollRef}
                        horizontal
                        showsHorizontalScrollIndicator={isScrollable}
                        contentOffset={{ x: initialScrollX, y: 0 }}
                        contentContainerStyle={[
                          styles.chartHorizontalScrollContent,
                          !isScrollable && { width: availablePlotWidth },
                        ]}
                        style={{ flex: 1, height: 180 }}
                      >
                        <View
                          style={{
                            width: svgWidth,
                            height: chartHeight,
                            position: 'relative',
                          }}
                        >
                          <Svg width={svgWidth} height={chartHeight} style={StyleSheet.absoluteFill}>
                            <Defs>
                              <LinearGradient id="purpleAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                <Stop offset="0%" stopColor="#6C63FF" stopOpacity="0.38" />
                                <Stop offset="70%" stopColor="#6C63FF" stopOpacity="0.06" />
                                <Stop offset="100%" stopColor="#6C63FF" stopOpacity="0.0" />
                              </LinearGradient>
                            </Defs>

                            {areaWeightPath ? (
                              <Path d={areaWeightPath} fill="url(#purpleAreaGrad)" />
                            ) : null}

                            {smoothWeightPath ? (
                              <Path
                                d={smoothWeightPath}
                                stroke="#6C63FF"
                                strokeWidth={3}
                                fill="none"
                                strokeLinecap="round"
                              />
                            ) : null}

                            {metric === 'weight-reps' && smoothRepsPath ? (
                              <Path
                                d={smoothRepsPath}
                                stroke="#22C55E"
                                strokeWidth={2.6}
                                fill="none"
                                strokeLinecap="round"
                              />
                            ) : null}

                            {weightPoints.map((pt, idx) => {
                              const isSelected = activePointIndex === idx;
                              const rPt = repsPoints[idx];

                              return (
                                <React.Fragment key={`node-group-${idx}`}>
                                  {metric === 'weight-reps' && rPt && (
                                    <Circle
                                      cx={rPt.x}
                                      cy={rPt.y}
                                      r={isSelected ? 6 : 4}
                                      fill="#22C55E"
                                      stroke="#FFFFFF"
                                      strokeWidth={isSelected ? 2.5 : 1.8}
                                    />
                                  )}

                                  <Circle
                                    cx={pt.x}
                                    cy={pt.y}
                                    r={isSelected ? 6 : 4.5}
                                    fill={
                                      isSelected
                                        ? '#C084FC'
                                        : metric === 'weight-reps'
                                        ? '#6C63FF'
                                        : '#22C55E'
                                    }
                                    stroke="#FFFFFF"
                                    strokeWidth={isSelected ? 2.5 : 1.8}
                                  />
                                </React.Fragment>
                              );
                            })}
                          </Svg>

                          <Animated.View
                            pointerEvents="none"
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              width: svgWidth,
                              height: plotBottom + 2,
                              backgroundColor: '#101524',
                              transform: [
                                {
                                  translateY: hxBeamProgress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0, -(plotBottom + 2)],
                                  }),
                                },
                              ],
                              opacity: hxBeamProgress.interpolate({
                                inputRange: [0, 0.98, 1],
                                outputRange: [1, 1, 0],
                              }),
                              zIndex: 6,
                            }}
                          />

                          <Svg
                            width={svgWidth}
                            height={chartHeight}
                            pointerEvents="none"
                            style={[StyleSheet.absoluteFill, { zIndex: 7 }]}
                          >
                            {yTicks.map((tick, idx) => (
                              <Line
                                key={`grid-${idx}`}
                                x1={0}
                                y1={tick.y}
                                x2={svgWidth}
                                y2={tick.y}
                                stroke="rgba(255, 255, 255, 0.05)"
                                strokeWidth={1}
                                strokeDasharray="4 4"
                              />
                            ))}

                            <Line
                              x1={0}
                              y1={plotTop}
                              x2={0}
                              y2={plotBottom}
                              stroke="rgba(255, 255, 255, 0.12)"
                              strokeWidth={1}
                            />

                            {weightPoints.map((pt, idx) => (
                              <SvgText
                                key={`x-label-${idx}`}
                                x={pt.x}
                                y={chartHeight - 8}
                                fill={activePointIndex === idx ? '#FFFFFF' : '#8E8E93'}
                                fontSize="10"
                                fontWeight={activePointIndex === idx ? '700' : '500'}
                                textAnchor="middle"
                              >
                                {pt.label}
                              </SvgText>
                            ))}
                          </Svg>

                          <Animated.View
                            pointerEvents="none"
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              width: svgWidth,
                              height: 92,
                              transform: [
                                {
                                  translateY: hxBeamProgress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [plotBottom - 46, -46],
                                  }),
                                },
                              ],
                              opacity: hxBeamOpacity,
                              zIndex: 15,
                            }}
                          >
                            <Svg width={svgWidth} height={92}>
                              <Defs>
                                <LinearGradient id="hxBeamGlowGrad" x1="0" y1="0" x2="0" y2="1">
                                  <Stop offset="0%" stopColor="#6C63FF" stopOpacity="0" />
                                  <Stop offset="36%" stopColor="#6C63FF" stopOpacity="0.06" />
                                  <Stop offset="48%" stopColor="#8B5CF6" stopOpacity="0.25" />
                                  <Stop offset="50%" stopColor="#C084FC" stopOpacity="0.45" />
                                  <Stop offset="52%" stopColor="#8B5CF6" stopOpacity="0.25" />
                                  <Stop offset="64%" stopColor="#6C63FF" stopOpacity="0.08" />
                                  <Stop offset="100%" stopColor="#6C63FF" stopOpacity="0" />
                                </LinearGradient>
                              </Defs>
                              <Rect
                                x={0}
                                y={0}
                                width={svgWidth}
                                height={92}
                                fill="url(#hxBeamGlowGrad)"
                              />
                              <Line
                                x1={0}
                                y1={46}
                                x2={svgWidth}
                                y2={46}
                                stroke="#F3E8FF"
                                strokeWidth={1.5}
                                strokeOpacity={0.85}
                              />
                              <Line
                                x1={0}
                                y1={46}
                                x2={svgWidth}
                                y2={46}
                                stroke="#C084FC"
                                strokeWidth={4}
                                strokeOpacity={0.35}
                              />
                            </Svg>
                          </Animated.View>

                          {activePointIndex !== null &&
                            weightPoints[activePointIndex] &&
                            (() => {
                              const curPt = weightPoints[activePointIndex];
                              const curRPt = repsPoints[activePointIndex];
                              const lineTopY =
                                metric === 'weight-reps' && curRPt
                                  ? Math.min(curRPt.y, curPt.y)
                                  : curPt.y;
                              const lineHeight = Math.max(0, plotBottom - lineTopY);

                              return (
                                <View
                                  pointerEvents="none"
                                  style={{
                                    position: 'absolute',
                                    left: 0,
                                    top: 0,
                                    width: svgWidth,
                                    height: chartHeight,
                                    zIndex: 10,
                                  }}
                                >
                                  <Animated.View
                                    style={{
                                      position: 'absolute',
                                      left: curPt.x - 0.75,
                                      top: lineTopY,
                                      width: 1.5,
                                      height: lineHeight,
                                      borderStyle: 'dashed',
                                      borderLeftWidth: 1.5,
                                      borderLeftColor: 'rgba(192, 132, 252, 0.55)',
                                      opacity: nodePanoAnim,
                                    }}
                                  />

                                  <Animated.View
                                    style={{
                                      position: 'absolute',
                                      left: curPt.x - 14,
                                      top: curPt.y - 14,
                                      width: 28,
                                      height: 28,
                                      borderRadius: 14,
                                      backgroundColor: 'rgba(192, 132, 252, 0.22)',
                                      borderWidth: 2,
                                      borderColor: '#C084FC',
                                      transform: [{ scale: nodePulseAnim }],
                                      opacity: nodePanoAnim,
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <View
                                      style={{
                                        width: 8,
                                        height: 8,
                                        borderRadius: 4,
                                        backgroundColor: '#FFFFFF',
                                        shadowColor: '#C084FC',
                                        shadowOffset: { width: 0, height: 0 },
                                        shadowOpacity: 0.9,
                                        shadowRadius: 5,
                                      }}
                                    />
                                  </Animated.View>

                                  {metric === 'weight-reps' && curRPt && (
                                    <Animated.View
                                      style={{
                                        position: 'absolute',
                                        left: curRPt.x - 14,
                                        top: curRPt.y - 14,
                                        width: 28,
                                        height: 28,
                                        borderRadius: 14,
                                        backgroundColor: 'rgba(34, 197, 94, 0.22)',
                                        borderWidth: 2,
                                        borderColor: '#22C55E',
                                        transform: [{ scale: nodePulseAnim }],
                                        opacity: nodePanoAnim,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                      }}
                                    >
                                      <View
                                        style={{
                                          width: 8,
                                          height: 8,
                                          borderRadius: 4,
                                          backgroundColor: '#FFFFFF',
                                          shadowColor: '#22C55E',
                                          shadowOffset: { width: 0, height: 0 },
                                          shadowOpacity: 0.9,
                                          shadowRadius: 5,
                                        }}
                                      />
                                    </Animated.View>
                                  )}
                                </View>
                              );
                            })()}

                          {weightPoints.map((pt, idx) => (
                            <Pressable
                              key={`touch-col-${idx}`}
                              style={{
                                position: 'absolute',
                                left: Math.max(0, pt.x - 24),
                                top: 0,
                                width: 48,
                                height: chartHeight,
                                zIndex: 20,
                              }}
                              hitSlop={6}
                              onPress={() => {
                                setSelectedPointIndex(idx);
                                triggerNodeSelectAnimation();
                              }}
                            />
                          ))}
                        </View>
                      </ScrollView>
                    </View>

                    {metric === 'weight-reps' && (
                      <View style={styles.fixedYAxisRight}>
                        {yRepsTicks.map((tick, idx) => (
                          <View
                            key={`ytick-right-${idx}`}
                            style={[styles.fixedTickRightWrapper, { top: tick.y - 7 }]}
                          >
                            <Text style={styles.fixedTickRightText}>{tick.val}</Text>
                          </View>
                        ))}
                      </View>
                    )}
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
                                outputRange: [28, 0],
                              }),
                            },
                            {
                              scale: nodePanoAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.94, 1],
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
                              {selectedPointDetails.weight}{' '}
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
                              {selectedPointDetails.reps}{' '}
                              <Text style={styles.panoStatUnitGreen}>tekrar</Text>
                            </Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.panoSetsSection}>
                        <Text style={styles.panoSetsSectionTitle}>Setler</Text>
                        <View style={styles.panoSetsList}>
                          {selectedPointDetails.sets.map((s) => {
                            const isPr =
                              s.weight === selectedPointDetails.weight &&
                              s.reps === selectedPointDetails.reps;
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
                                    <Text style={styles.panoPrTagText}>PR</Text>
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

              {displayChartPoints.length > 0 && (
                <View style={styles.analysisBottomRow}>
                  <Pressable
                    onPress={() =>
                      setMetric((prev) => (prev === 'weight' ? 'weight-reps' : 'weight'))
                    }
                    style={styles.weightRepsBtnWrapper}
                    hitSlop={6}
                  >
                    {metric === 'weight-reps' && (
                      <View style={styles.weightRepsBtnBacklight} pointerEvents="none" />
                    )}
                    <View
                      style={[
                        styles.weightRepsBtn,
                        metric === 'weight-reps'
                          ? styles.weightRepsBtnActive
                          : styles.weightRepsBtnInactive,
                      ]}
                    >
                      <BarChartIcon
                        size={18}
                        color={metric === 'weight-reps' ? '#34D399' : '#8E8E93'}
                      />
                      <Text
                        style={[
                          styles.weightRepsBtnText,
                          metric === 'weight-reps'
                            ? styles.weightRepsBtnTextActive
                            : styles.weightRepsBtnTextInactive,
                        ]}
                      >
                        Ağırlık + Tekrar
                      </Text>
                      <ChevronRightIcon
                        size={15}
                        color={metric === 'weight-reps' ? '#34D399' : '#8E8E93'}
                      />
                    </View>
                  </Pressable>
                </View>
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
  chartLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 4,
    marginTop: 2,
    paddingLeft: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendText: {
    color: '#9CA3AF',
    fontSize: 11,
    fontWeight: '600',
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
  chartWrapperContainer: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginVertical: 6,
    height: 180,
  },
  fixedYAxisLeft: {
    width: 38,
    height: 180,
    position: 'relative',
    justifyContent: 'flex-start',
  },
  fixedTickLeftWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  fixedTickLeftText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#8995B2',
    textAlign: 'left',
  },
  chartHorizontalScrollView: {
    flex: 1,
    height: 180,
  },
  chartHorizontalScrollContent: {
    alignItems: 'center',
  },
  fixedYAxisRight: {
    width: 22,
    height: 180,
    position: 'relative',
    justifyContent: 'flex-start',
  },
  fixedTickRightWrapper: {
    position: 'absolute',
    left: 2,
    right: 0,
  },
  fixedTickRightText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#34D399',
    textAlign: 'left',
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
  analysisBottomRow: {
    width: '100%',
    alignItems: 'center',
    marginTop: 14,
  },
  weightRepsBtnWrapper: {
    width: '100%',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  weightRepsBtnBacklight: {
    position: 'absolute',
    top: -2,
    bottom: -2,
    left: -2,
    right: -2,
    borderRadius: 18,
    backgroundColor: 'rgba(16, 185, 129, 0.22)',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 12,
  },
  weightRepsBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1.2,
  },
  weightRepsBtnInactive: {
    backgroundColor: '#161E33',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  weightRepsBtnActive: {
    backgroundColor: '#132A20',
    borderColor: 'rgba(52, 211, 153, 0.50)',
  },
  weightRepsBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  weightRepsBtnTextInactive: {
    color: '#8E8E93',
  },
  weightRepsBtnTextActive: {
    color: '#34D399',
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
});
