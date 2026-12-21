import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';

import { useAuth } from '@/auth/auth-provider';
import {
  ArrowRightIcon,
  BellIcon,
  ExpertPulseIcon,
} from '@/components/dashboard/dashboard-icons';
import {
  EmptyProgramBoardCard,
  MonthGridPage,
  WeekPage,
} from '@/components/dashboard/program-board-cards';
import {
  EmptyTodayPlanCard,
  TodayPlanHeroCard,
} from '@/components/dashboard/today-plan-hero';
import { useExercises } from '@/hooks/use-exercises';
import { useExpertData } from '@/hooks/use-expert';
import { useUser } from '@/hooks/use-user';
import { useWorkouts } from '@/hooks/use-workouts';
import {
  computeSessionAnatomyMap,
  resolveBodyGender,
} from '@/lib/anatomy-map';
import {
  DashboardProgramDay,
  DEFAULT_WEEKLY_SCHEDULE,
  applyProfileRestDaysToCustomWeek,
  buildDefaultWeeklySchedule,
  clampDaysPerWeek,
  parseCustomProgramWeeks,
} from '@/lib/custom-program';
import { parseDashboardPreferencesObject } from '@/lib/custom-session-types';
import {
  DEFAULT_EXERCISES_BY_KIND,
  type HeroExerciseItem,
  type MonthCellEntry,
  type WeekScheduleItem,
  buildMonthOffsetsFromStart,
  estimateSessionTotalReps,
  formatExerciseRepsRange,
  formatMonthTR,
  formatSessionTitle,
  getDefaultIsoForMonth,
  getMondayOfDate,
  getSessionInfoSentence,
  getSessionKind,
  parseExpertStartDate,
  recommendationDaysToScheduleDays,
  resolvePastWeekRestIndices,
  resolveSafeSessionFocus,
  resolveTrackingStartIso,
  toLocalIsoDate,
} from '@/lib/dashboard-schedule';
import type { ExpertRecommendation } from '@/types/expert';

export default function DashboardScreen() {
  const router = useRouter();
  const { state } = useAuth();
  const { user } = useUser();
  const { workouts } = useWorkouts();
  const { expertData } = useExpertData();
  const { exercises: catalogExercises } = useExercises();

  const [viewTab, setViewTab] = useState<'weekly' | 'monthly'>('weekly');
  const isWeeklyView = viewTab === 'weekly';
  const [monthlyReady, setMonthlyReady] = useState<boolean>(false);
  const [isHeroOpen, setIsHeroOpen] = useState<boolean>(false);
  const [isHeroMounted, setIsHeroMounted] = useState<boolean>(false);
  const [heroContentHeight, setHeroContentHeight] = useState<number>(360);

  // Açılış çizimi bittikten sonra Aylık Takip penceresini arka planda sessizce ön-ısıt
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;
    const raf = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        if (!cancelled) {
          setMonthlyReady(true);
        }
      }, 350);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const [tabProgress] = useState(() => new Animated.Value(0));

  const handleTabChange = (newTab: 'weekly' | 'monthly') => {
    if (newTab === viewTab) return;
    if (newTab === 'monthly' && !monthlyReady) {
      setMonthlyReady(true);
    }
    tabProgress.stopAnimation();
    setViewTab(newTab);

    Animated.timing(tabProgress, {
      toValue: newTab === 'weekly' ? 0 : 1,
      duration: 460,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const [heroHeightAnim] = useState(() => new Animated.Value(0));
  const [heroFadeAnim] = useState(() => new Animated.Value(0));
  const [heroDriftAnim] = useState(() => new Animated.Value(-8));

  const toggleHeroDetail = useCallback(() => {
    heroHeightAnim.stopAnimation();
    heroFadeAnim.stopAnimation();
    heroDriftAnim.stopAnimation();
    const useNative = Platform.OS !== 'web';

    if (isHeroOpen) {
      setIsHeroOpen(false);
      Animated.parallel([
        Animated.timing(heroFadeAnim, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.ease),
          useNativeDriver: useNative,
        }),
        Animated.timing(heroDriftAnim, {
          toValue: -6,
          duration: 240,
          easing: Easing.out(Easing.ease),
          useNativeDriver: useNative,
        }),
        Animated.timing(heroHeightAnim, {
          toValue: 0,
          duration: 480,
          delay: 60,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setIsHeroMounted(false);
        }
      });
    } else {
      setIsHeroOpen(true);
      if (!isHeroMounted) {
        setIsHeroMounted(true);
        heroFadeAnim.setValue(0);
        heroDriftAnim.setValue(-8);
      }

      Animated.parallel([
        Animated.timing(heroHeightAnim, {
          toValue: 1,
          duration: 480,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.timing(heroFadeAnim, {
          toValue: 1,
          duration: 540,
          delay: 90,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: useNative,
        }),
        Animated.timing(heroDriftAnim, {
          toValue: 0,
          duration: 540,
          delay: 90,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: useNative,
        }),
      ]).start();
    }
  }, [heroDriftAnim, heroFadeAnim, heroHeightAnim, isHeroMounted, isHeroOpen]);

  const detailHeight = heroHeightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, heroContentHeight],
  });

  const handleMeasureDetailHeight = useCallback(
    (h: number) => {
      if (h > 14 && Math.abs(h - heroContentHeight) > 1) {
        setHeroContentHeight(h);
      }
    },
    [heroContentHeight]
  );

  // Kullanıcı Bilgisi
  const username =
    user?.nickname?.trim() ||
    user?.username ||
    (state.status === 'signedIn' ? state.user.username : 'Turan');
  const avatarUrl = (user?.avatar_url ?? '').trim();
  const userInitials = username.slice(0, 1).toUpperCase();
  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false);

  // Tarih Bilgisi
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toLocalIsoDate(today), [today]);

  const trackingStartIso = useMemo(
    () => resolveTrackingStartIso(workouts, user?.created_at, todayIso),
    [workouts, user?.created_at, todayIso]
  );
  const monthOffsets = useMemo(
    () => buildMonthOffsetsFromStart(trackingStartIso, todayIso),
    [trackingStartIso, todayIso]
  );
  const lastMonthIndex = Math.max(0, monthOffsets.length - 1);
  const monthOffsetsKey = monthOffsets.join(',');

  const todayFormatted = useMemo(() => {
    const dayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const monthNames = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
    ];
    return `Bugün, ${today.getDate()} ${monthNames[today.getMonth()]} ${dayNames[today.getDay()]}`;
  }, [today]);

  // ─── PAGER & GENİŞLİK YÖNETİMİ ───
  const { width: windowWidth } = useWindowDimensions();
  const initialBoardOuterWidth = Math.max(300, windowWidth - 32);
  const initialBoardInnerWidth = Math.max(270, initialBoardOuterWidth - 30);
  const [segTabWidth, setSegTabWidth] = useState<number>(initialBoardOuterWidth);
  const [tabStageWidth, setTabStageWidth] = useState<number>(initialBoardOuterWidth);
  const [containerWidth, setContainerWidth] = useState<number>(initialBoardInnerWidth);
  const [monthGridWidth, setMonthGridWidth] = useState<number>(initialBoardInnerWidth);

  const weekScrollRef = useRef<any>(null);
  const [weekScrollX] = useState(() => new Animated.Value(4 * initialBoardInnerWidth));
  const [activeWeekIndex, setActiveWeekIndex] = useState<number>(4);

  const monthScrollRef = useRef<any>(null);
  const [monthScrollX] = useState(() => new Animated.Value(lastMonthIndex * initialBoardInnerWidth));
  const [activeMonthIndex, setActiveMonthIndex] = useState<number>(lastMonthIndex);
  const [prevMonthOffsetsKey, setPrevMonthOffsetsKey] = useState<string>(monthOffsetsKey);
  if (monthOffsetsKey !== prevMonthOffsetsKey) {
    setPrevMonthOffsetsKey(monthOffsetsKey);
    setActiveMonthIndex(lastMonthIndex);
  }

  const [detailTransition, setDetailTransition] = useState<{
    seq: number;
    currentIso: string;
    exitingIso: string | null;
    direction: 1 | -1;
  }>(() => ({
    seq: 0,
    currentIso: todayIso,
    exitingIso: null,
    direction: 1,
  }));
  const selectedMonthIso = detailTransition.currentIso;
  const exitingDetailIso = detailTransition.exitingIso;
  const detailSlideDirection = detailTransition.direction;
  const selectedMonthIsoRef = useRef<string>(todayIso);

  const [monthDetailProgress] = useState(() => new Animated.Value(1));

  const selectMonthIso = useCallback((nextIso: string) => {
    const prevIso = selectedMonthIsoRef.current;
    if (nextIso === prevIso) return;
    const dir: 1 | -1 = nextIso > prevIso ? 1 : -1;
    selectedMonthIsoRef.current = nextIso;
    setDetailTransition((prev) => ({
      seq: prev.seq + 1,
      currentIso: nextIso,
      exitingIso: prevIso,
      direction: dir,
    }));
  }, []);

  useEffect(() => {
    if (detailTransition.seq === 0) return;
    let active = true;
    const seq = detailTransition.seq;
    monthDetailProgress.stopAnimation();
    monthDetailProgress.setValue(0);
    Animated.timing(monthDetailProgress, {
      toValue: 1,
      duration: 280,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (active && finished) {
        setDetailTransition((prev) =>
          prev.seq === seq ? { ...prev, exitingIso: null } : prev
        );
      }
    });
    return () => {
      active = false;
    };
  }, [detailTransition.seq, monthDetailProgress]);

  const { enteringDetailStyle, exitingDetailStyle } = useMemo(
    () => ({
      enteringDetailStyle: {
        opacity: monthDetailProgress.interpolate({
          inputRange: [0, 0.35, 1],
          outputRange: [0, 0.25, 1],
        }),
        transform: [
          {
            translateX: monthDetailProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [detailSlideDirection * 56, 0],
            }),
          },
          {
            scale: monthDetailProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [0.955, 1],
            }),
          },
        ],
      },
      exitingDetailStyle: {
        opacity: monthDetailProgress.interpolate({
          inputRange: [0, 0.65, 1],
          outputRange: [1, 0.25, 0],
        }),
        transform: [
          {
            translateX: monthDetailProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -detailSlideDirection * 56],
            }),
          },
          {
            scale: monthDetailProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0.955],
            }),
          },
        ],
      },
    }),
    [monthDetailProgress, detailSlideDirection]
  );

  const handleSelectMonthDay = useCallback(
    (cellIso: string) => {
      selectMonthIso(cellIso);
    },
    [selectMonthIso]
  );

  const activeWeekIndexRef = useRef(activeWeekIndex);
  const activeMonthIndexRef = useRef(activeMonthIndex);

  useEffect(() => {
    activeWeekIndexRef.current = activeWeekIndex;
  }, [activeWeekIndex]);

  useEffect(() => {
    activeMonthIndexRef.current = activeMonthIndex;
  }, [activeMonthIndex]);

  // Aynı günde birden fazla antrenman varsa en yenisini koru
  const workoutDatesMap = useMemo(() => {
    const map = new Map<string, (typeof workouts)[0]>();
    for (const w of workouts) {
      if (w.date && !map.has(w.date)) {
        map.set(w.date, w);
      }
    }
    return map;
  }, [workouts]);

  const userCustomSplit = user?.custom_split;
  const userDashboardPreferencesRaw = user?.dashboard_preferences;
  const profileDaysPerWeek = clampDaysPerWeek(user?.days_per_week);

  const { baseProgram, hasCustomProgram } = useMemo(() => {
    const parsed = parseCustomProgramWeeks(userCustomSplit);
    return {
      baseProgram: parsed.firstWeekDashboardDays,
      hasCustomProgram: parsed.hasCustomProgram,
    };
  }, [userCustomSplit]);

  const effectiveBaseProgram = useMemo(
    () =>
      hasCustomProgram
        ? applyProfileRestDaysToCustomWeek(baseProgram, profileDaysPerWeek)
        : buildDefaultWeeklySchedule(profileDaysPerWeek),
    [hasCustomProgram, baseProgram, profileDaysPerWeek]
  );

  const parsedDashboardPrefs = useMemo(
    () => parseDashboardPreferencesObject(userDashboardPreferencesRaw),
    [userDashboardPreferencesRaw]
  );

  const expertRecommendation: ExpertRecommendation | null = useMemo(() => {
    const fromExpert = expertData?.recommendation;
    if (fromExpert && Array.isArray(fromExpert.weeks) && fromExpert.weeks.length > 0) {
      return fromExpert;
    }
    const rawPrefRec = parsedDashboardPrefs.expert_recommendation as ExpertRecommendation | undefined;
    if (rawPrefRec && Array.isArray(rawPrefRec.weeks) && rawPrefRec.weeks.length > 0) {
      return rawPrefRec;
    }
    return null;
  }, [expertData?.recommendation, parsedDashboardPrefs]);

  const [manualProgramSource, setManualProgramSource] = useState<'custom' | 'expert' | null>(null);
  const [sourceCascadeTrigger, setSourceCascadeTrigger] = useState(0);

  const defaultProgramSource: 'custom' | 'expert' = useMemo(() => {
    if (hasCustomProgram) return 'custom';
    if (expertRecommendation) return 'expert';
    return 'custom';
  }, [hasCustomProgram, expertRecommendation]);

  const programSource: 'custom' | 'expert' = manualProgramSource ?? defaultProgramSource;

  const handleSelectProgramSource = (nextSource: 'custom' | 'expert') => {
    if (!isWeeklyView || nextSource === programSource) return;
    setManualProgramSource(nextSource);
    setSourceCascadeTrigger((prev) => prev + 1);
  };

  const expertStartDate = useMemo(
    () => parseExpertStartDate(expertRecommendation?.generated_at),
    [expertRecommendation?.generated_at]
  );

  const expertStartIso = useMemo(
    () => (expertStartDate ? toLocalIsoDate(expertStartDate) : null),
    [expertStartDate]
  );

  const elapsedExpertWeeks = useMemo(() => {
    if (!expertStartDate) return 0;
    const todayMon = getMondayOfDate(today);
    const startMon = getMondayOfDate(expertStartDate);
    const diffWeeks = Math.floor((todayMon.getTime() - startMon.getTime()) / (7 * 24 * 60 * 60 * 1000));
    return Math.max(0, diffWeeks);
  }, [expertStartDate, today]);

  const weekOffsets = useMemo(() => {
    if (programSource === 'custom') {
      return hasCustomProgram ? [-4, -3, -2, -1, 0] : [0];
    }
    const weeksLen = expertRecommendation?.weeks?.length ?? 0;
    if (!weeksLen) {
      return [0];
    }
    const minBack = -Math.min(3, elapsedExpertWeeks);
    const maxForward =
      weeksLen <= 1
        ? 0
        : elapsedExpertWeeks < weeksLen - 1
          ? weeksLen - 1 - elapsedExpertWeeks
          : Math.min(weeksLen - 1, 3);
    const result: number[] = [];
    for (let o = minBack; o <= maxForward; o += 1) {
      result.push(o);
    }
    return result.length > 0 ? result : [0];
  }, [programSource, hasCustomProgram, expertRecommendation?.weeks?.length, elapsedExpertWeeks]);

  const thisWeekIndex = useMemo(() => {
    const idx = weekOffsets.indexOf(0);
    return idx >= 0 ? idx : 0;
  }, [weekOffsets]);

  const maxWeekIndex = Math.max(0, weekOffsets.length - 1);
  const weekOffsetsKey = weekOffsets.join(',');
  const prevWeekModeKeyRef = useRef('');

  useEffect(() => {
    const modeKey = `${programSource}:${weekOffsetsKey}`;
    if (prevWeekModeKeyRef.current !== modeKey) {
      prevWeekModeKeyRef.current = modeKey;
      activeWeekIndexRef.current = thisWeekIndex;
      setActiveWeekIndex(thisWeekIndex);
      const targetX = thisWeekIndex * containerWidth;
      requestAnimationFrame(() => {
        weekScrollRef.current?.scrollTo({ x: targetX, animated: false });
        weekScrollX.setValue(targetX);
      });
    }
  }, [programSource, weekOffsetsKey, thisWeekIndex, containerWidth, weekScrollX]);

  const handlePrevWeek = () => {
    if (activeWeekIndex > 0) {
      const target = activeWeekIndex - 1;
      activeWeekIndexRef.current = target;
      setActiveWeekIndex(target);
      weekScrollRef.current?.scrollTo({ x: target * containerWidth, animated: true });
    }
  };

  const handleNextWeek = () => {
    if (activeWeekIndex < maxWeekIndex) {
      const target = activeWeekIndex + 1;
      activeWeekIndexRef.current = target;
      setActiveWeekIndex(target);
      weekScrollRef.current?.scrollTo({ x: target * containerWidth, animated: true });
    }
  };

  useEffect(() => {
    const targetX = activeWeekIndexRef.current * containerWidth;
    requestAnimationFrame(() => {
      weekScrollRef.current?.scrollTo({ x: targetX, animated: false });
      weekScrollX.setValue(targetX);
    });
  }, [containerWidth, weekScrollX]);

  const prevMonthOffsetsKeyEffectRef = useRef<string>(monthOffsetsKey);
  useEffect(() => {
    if (!monthlyReady) return;
    const keyChanged = prevMonthOffsetsKeyEffectRef.current !== monthOffsetsKey;
    prevMonthOffsetsKeyEffectRef.current = monthOffsetsKey;
    const targetIndex = keyChanged
      ? lastMonthIndex
      : Math.max(0, Math.min(lastMonthIndex, activeMonthIndexRef.current));
    activeMonthIndexRef.current = targetIndex;
    const targetX = targetIndex * monthGridWidth;
    requestAnimationFrame(() => {
      monthScrollRef.current?.scrollTo({ x: targetX, animated: false });
      monthScrollX.setValue(targetX);
    });
  }, [monthlyReady, monthGridWidth, monthScrollX, monthOffsetsKey, lastMonthIndex]);

  const buildWeekSchedule = useCallback(
    (offset: number, sourceOverride?: 'custom' | 'expert') => {
      const targetSource = sourceOverride ?? programSource;
      const isExpertActive =
        targetSource === 'expert' &&
        Boolean(expertRecommendation?.weeks?.length);

      const weeksList = expertRecommendation?.weeks ?? [];
      let activeDaysPool: DashboardProgramDay[] = effectiveBaseProgram;
      if (isExpertActive && weeksList.length > 0) {
        const rawWeekIdx = elapsedExpertWeeks + offset;
        const safeWeekIdx = ((rawWeekIdx % weeksList.length) + weeksList.length) % weeksList.length;
        activeDaysPool = recommendationDaysToScheduleDays(weeksList[safeWeekIdx]?.days);
      }

      const dayOfWeek = today.getDay();
      const distToMon = (dayOfWeek + 6) % 7;

      const dayLabelsTR = ['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'];
      const fullDayLabelsTR = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

      const weekDates: {
        dateIso: string;
        dayNum: string;
        dayName: string;
        fullDayName: string;
        index: number;
      }[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - distToMon + offset * 7 + i);
        weekDates.push({
          dateIso: toLocalIsoDate(d),
          dayNum: String(d.getDate()),
          dayName: dayLabelsTR[i],
          fullDayName: fullDayLabelsTR[i],
          index: i,
        });
      }

      const result: WeekScheduleItem[] = weekDates.map((wDate, idx) => {
        const base = activeDaysPool[idx] || DEFAULT_WEEKLY_SCHEDULE[idx];
        const rawTitle = base.type || (base.isRest ? 'Dinlenme Günü' : 'Antrenman');
        const title = formatSessionTitle(rawTitle);
        const focusText = base.isRest
          ? 'Toparlanma ve Dinlenme'
          : resolveSafeSessionFocus(title, base.focus);
        return {
          dayNum: wDate.dayNum,
          dayName: wDate.dayName,
          fullDayName: wDate.fullDayName,
          dateIso: wDate.dateIso,
          title,
          subtitle: focusText,
          plannedFocus: focusText,
          isRest: !!base.isRest,
          exercises: base.exercises || [],
          status: 'planned',
          badgeText: 'Planlandı',
          actualWorkout: undefined,
        };
      });

      const actualSlots = new Map<number, (typeof workouts)[0]>();
      for (let i = 0; i < 7; i++) {
        const w = workoutDatesMap.get(weekDates[i].dateIso);
        if (w) {
          actualSlots.set(i, w);
        }
      }

      const isPreExpertStart = (idx: number) =>
        isExpertActive && Boolean(expertStartIso && weekDates[idx].dateIso < expertStartIso);

      const extractActualMuscles = (w: (typeof workouts)[0]) =>
        Array.from(
          new Set((w.exercises || []).map((e: any) => String(e?.muscle_group || '').trim()).filter(Boolean))
        );

      if (offset === 0) {
        for (const [sourceIndex, actual] of actualSlots.entries()) {
          const actualMuscles = extractActualMuscles(actual);
          if (isPreExpertStart(sourceIndex)) {
            const actualTitle = formatSessionTitle(actual.session_type || result[sourceIndex].title);
            const safeFocus = resolveSafeSessionFocus(actualTitle, null, actualMuscles);
            result[sourceIndex].title = actualTitle;
            result[sourceIndex].plannedFocus = safeFocus;
            result[sourceIndex].subtitle = actual.exercises?.length
              ? `${actual.exercises.length} Egzersiz Tamamlandı`
              : safeFocus;
            result[sourceIndex].isRest = false;
            result[sourceIndex].status = 'done';
            result[sourceIndex].badgeText = 'Yapıldı ✓';
            result[sourceIndex].actualWorkout = actual;
            if (actual.exercises && actual.exercises.length > 0) {
              result[sourceIndex].exercises = actual.exercises;
            }
            continue;
          }

          const actualKind = getSessionKind(actual.session_type);
          if (!actualKind || actualKind === 'rest') continue;

          const plannedKind = getSessionKind(result[sourceIndex].title);

          if (plannedKind === actualKind && !result[sourceIndex].isRest) {
            const actualTitle = formatSessionTitle(actual.session_type || result[sourceIndex].title);
            const safeFocus = resolveSafeSessionFocus(actualTitle, result[sourceIndex].plannedFocus, actualMuscles);
            result[sourceIndex].title = actualTitle;
            result[sourceIndex].plannedFocus = safeFocus;
            result[sourceIndex].subtitle = safeFocus;
            result[sourceIndex].status = 'done';
            result[sourceIndex].badgeText = 'Yapıldı ✓';
            result[sourceIndex].actualWorkout = actual;
            if (actual.exercises && actual.exercises.length > 0) {
              result[sourceIndex].exercises = actual.exercises;
            }
            continue;
          }

          const candidates = [
            ...Array.from({ length: 7 - sourceIndex - 1 }, (_, k) => sourceIndex + 1 + k),
            ...Array.from({ length: sourceIndex }, (_, k) => sourceIndex - 1 - k),
          ].filter((idx) => !isPreExpertStart(idx));

          let targetIndex = candidates.find(
            (idx) =>
              !actualSlots.has(idx) &&
              !result[idx].isRest &&
              getSessionKind(result[idx].title) === actualKind
          );

          if (targetIndex === undefined) {
            targetIndex = candidates.find((idx) => !actualSlots.has(idx));
          }

          const actualTitle = formatSessionTitle(actual.session_type);
          const safeFocus = resolveSafeSessionFocus(actualTitle, null, actualMuscles);

          if (targetIndex !== undefined) {
            const displacedContent = {
              title: result[sourceIndex].title,
              subtitle: result[sourceIndex].subtitle,
              plannedFocus: result[sourceIndex].plannedFocus,
              isRest: result[sourceIndex].isRest,
              exercises: result[sourceIndex].exercises,
            };

            result[sourceIndex].title = actualTitle;
            result[sourceIndex].plannedFocus = safeFocus;
            result[sourceIndex].subtitle = actual.exercises?.length
              ? `${actual.exercises.length} Egzersiz Tamamlandı`
              : safeFocus;
            result[sourceIndex].isRest = false;
            result[sourceIndex].status = 'done';
            result[sourceIndex].badgeText = 'Yapıldı ✓';
            result[sourceIndex].actualWorkout = actual;
            if (actual.exercises && actual.exercises.length > 0) {
              result[sourceIndex].exercises = actual.exercises;
            }

            result[targetIndex].title = displacedContent.title;
            result[targetIndex].subtitle = displacedContent.subtitle;
            result[targetIndex].plannedFocus = displacedContent.plannedFocus;
            result[targetIndex].isRest = displacedContent.isRest;
            result[targetIndex].exercises = displacedContent.exercises;
          } else {
            result[sourceIndex].title = actualTitle;
            result[sourceIndex].plannedFocus = safeFocus;
            result[sourceIndex].subtitle = safeFocus;
            result[sourceIndex].status = 'done';
            result[sourceIndex].badgeText = 'Yapıldı ✓';
            result[sourceIndex].actualWorkout = actual;
          }
        }

        const todayIndex = distToMon;
        for (let i = 0; i < 7; i++) {
          if (!actualSlots.has(i)) {
            if (isPreExpertStart(i)) {
              result[i].status = 'neutral';
              result[i].badgeText = '';
            } else if (i < todayIndex) {
              if (result[i].isRest) {
                result[i].status = 'rest';
                result[i].badgeText = 'Dinlenme ☾';
              } else {
                result[i].status = 'missed';
                result[i].badgeText = 'Kaçırıldı !';
              }
            } else if (i === todayIndex) {
              if (result[i].isRest) {
                result[i].status = 'rest';
                result[i].badgeText = 'Dinlenme ☾';
              } else {
                result[i].status = 'today';
                result[i].badgeText = 'BUGÜN 🔥';
              }
            } else {
              if (result[i].isRest) {
                result[i].status = 'rest';
                result[i].badgeText = 'Dinlenme ☾';
              } else {
                result[i].status = 'planned';
                result[i].badgeText = 'Planlandı';
              }
            }
          }
        }
      } else if (offset < 0) {
        const loggedIndices = new Set(actualSlots.keys());
        const pastWeekRestIndices = resolvePastWeekRestIndices(
          activeDaysPool,
          loggedIndices,
          isExpertActive ? null : profileDaysPerWeek
        );
        for (let i = 0; i < 7; i++) {
          const actual = actualSlots.get(i);
          if (actual) {
            const actualMuscles = extractActualMuscles(actual);
            const actualTitle = formatSessionTitle(actual.session_type || result[i].title);
            const safeFocus = resolveSafeSessionFocus(actualTitle, null, actualMuscles);
            result[i].title = actualTitle;
            result[i].plannedFocus = safeFocus;
            result[i].subtitle = actual.exercises?.length
              ? `${actual.exercises.length} Egzersiz Tamamlandı`
              : safeFocus;
            result[i].isRest = false;
            result[i].status = 'done';
            result[i].badgeText = 'Yapıldı ✓';
            result[i].actualWorkout = actual;
            if (actual.exercises && actual.exercises.length > 0) {
              result[i].exercises = actual.exercises;
            }
          } else if (isPreExpertStart(i)) {
            result[i].status = 'neutral';
            result[i].badgeText = '';
          } else if (pastWeekRestIndices.has(i)) {
            result[i].isRest = true;
            result[i].title = 'Dinlenme Günü';
            result[i].subtitle = 'Toparlanma ve Dinlenme';
            result[i].plannedFocus = 'Toparlanma ve Dinlenme';
            result[i].exercises = [];
            result[i].status = 'rest';
            result[i].badgeText = 'Dinlenme ☾';
          } else {
            result[i].status = 'missed';
            result[i].badgeText = 'Kaçırıldı !';
          }
        }
      } else {
        for (let i = 0; i < 7; i++) {
          if (result[i].isRest) {
            result[i].status = 'rest';
            result[i].badgeText = 'Dinlenme ☾';
          } else {
            result[i].status = 'planned';
            result[i].badgeText = 'Planlandı';
          }
        }
      }

      return result;
    },
    [
      programSource,
      expertRecommendation,
      effectiveBaseProgram,
      profileDaysPerWeek,
      elapsedExpertWeeks,
      today,
      workoutDatesMap,
      expertStartIso,
    ]
  );

  const getWeekInfo = useCallback(
    (offset: number) => {
      const dayOfWeek = today.getDay();
      const distToMon = (dayOfWeek + 6) % 7;
      const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - distToMon + offset * 7);
      const sunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - distToMon + offset * 7 + 6);

      const monthNamesTR = [
        'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
        'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
      ];

      let label = 'Bu Hafta';
      if (offset === -1) label = 'Geçen Hafta';
      else if (offset < -1) label = `${Math.abs(offset)} Hafta Önce`;
      else if (offset === 1) label = 'Gelecek Hafta';
      else if (offset > 1) label = `${offset} Hafta Sonra`;

      const mMonth = monthNamesTR[monday.getMonth()];
      const sMonth = monthNamesTR[sunday.getMonth()];

      const rangeText =
        mMonth === sMonth
          ? `${monday.getDate()} - ${sunday.getDate()} ${sMonth}`
          : `${monday.getDate()} ${mMonth} - ${sunday.getDate()} ${sMonth}`;

      return { label, rangeText };
    },
    [today]
  );

  const allWeeksData = useMemo(() => {
    return weekOffsets.map((offset) => ({
      offset,
      schedule: buildWeekSchedule(offset),
      info: getWeekInfo(offset),
    }));
  }, [weekOffsets, buildWeekSchedule, getWeekInfo]);

  const currentWeekItem = allWeeksData[activeWeekIndex] || allWeeksData[thisWeekIndex] || allWeeksData[0];

  const hasExpertProgram = Boolean(expertRecommendation?.weeks?.length);
  const hasAnyProgram = hasCustomProgram || hasExpertProgram;

  const todayEffectiveSource: 'custom' | 'expert' =
    programSource === 'expert' && hasExpertProgram
      ? 'expert'
      : programSource === 'custom' && hasCustomProgram
      ? 'custom'
      : hasCustomProgram
      ? 'custom'
      : hasExpertProgram
      ? 'expert'
      : 'custom';

  const currentWeekSchedule = useMemo(() => {
    if (todayEffectiveSource === programSource && allWeeksData[thisWeekIndex]) {
      return allWeeksData[thisWeekIndex].schedule;
    }
    return buildWeekSchedule(0, todayEffectiveSource);
  }, [allWeeksData, buildWeekSchedule, programSource, thisWeekIndex, todayEffectiveSource]);

  const todayIndex = useMemo(() => (today.getDay() + 6) % 7, [today]);
  const todayCard = useMemo(
    () => currentWeekSchedule[todayIndex] || currentWeekSchedule[0],
    [currentWeekSchedule, todayIndex]
  );

  const todayExercisesList = useMemo<HeroExerciseItem[]>(() => {
    if (todayCard.isRest) {
      return DEFAULT_EXERCISES_BY_KIND.rest;
    }
    if (todayCard.exercises && todayCard.exercises.length > 0) {
      return todayCard.exercises.map((ex: any, idx: number) => {
        const setsCount = Array.isArray(ex.sets_data)
          ? ex.sets_data.length
          : Number(ex.sets) || 3;
        return {
          index: idx + 1,
          exerciseId: String(ex.exercise_id || ex.id || ''),
          name: String(ex.exercise_name || ex.name || 'Egzersiz'),
          target: String(ex.muscle_group || ex.target || todayCard.plannedFocus || todayCard.subtitle),
          setsCount,
          sets: `${setsCount} set`,
          reps: formatExerciseRepsRange(ex.sets_data, ex.reps),
        };
      });
    }
    const kind = getSessionKind(todayCard.title);
    return DEFAULT_EXERCISES_BY_KIND[kind || 'other'] || DEFAULT_EXERCISES_BY_KIND.other;
  }, [todayCard]);

  const todayAnatomy = useMemo(
    () => computeSessionAnatomyMap(todayExercisesList, catalogExercises, todayCard.isRest),
    [catalogExercises, todayCard.isRest, todayExercisesList]
  );

  const bodyGender = useMemo(() => resolveBodyGender(user?.gender), [user?.gender]);

  const todayExerciseCount = todayCard.isRest ? 0 : todayExercisesList.length;

  const todayTotalSets = useMemo(() => {
    if (todayCard.isRest) return 0;
    return todayExercisesList.reduce((sum, item) => sum + item.setsCount, 0);
  }, [todayCard.isRest, todayExercisesList]);

  const todayTotalRepsLabel = useMemo(() => {
    if (todayCard.isRest) return '0 Tekrar';
    const sourceExercises =
      todayCard.exercises && todayCard.exercises.length > 0
        ? todayCard.exercises
        : todayExercisesList;
    return estimateSessionTotalReps(sourceExercises, todayCard.isRest).label;
  }, [todayCard.exercises, todayCard.isRest, todayExercisesList]);

  const todayHeroSentence = useMemo(
    () =>
      getSessionInfoSentence(todayCard.title, {
        isRest: todayCard.isRest,
        isDone: todayCard.status === 'done',
        exercises: todayCard.exercises,
      }),
    [todayCard.exercises, todayCard.isRest, todayCard.status, todayCard.title]
  );

  const pastWeekRestLookup = useMemo(() => {
    const cache = new Map<string, Set<number>>();
    return (cellIso: string): boolean => {
      const [y, m, d] = cellIso.split('-').map(Number);
      if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return false;
      const cellDate = new Date(y, m - 1, d);
      const dayIdx = (cellDate.getDay() + 6) % 7;
      const monday = new Date(y, m - 1, d - dayIdx);
      const sunday = new Date(y, m - 1, d - dayIdx + 6);
      const mondayIso = toLocalIsoDate(monday);
      const sundayIso = toLocalIsoDate(sunday);
      if (sundayIso >= todayIso) {
        const planned = effectiveBaseProgram[dayIdx] || DEFAULT_WEEKLY_SCHEDULE[dayIdx];
        return Boolean(planned?.isRest);
      }
      let restSet = cache.get(mondayIso);
      if (!restSet) {
        const loggedIndices = new Set<number>();
        for (let i = 0; i < 7; i += 1) {
          const wDate = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
          if (workoutDatesMap.has(toLocalIsoDate(wDate))) {
            loggedIndices.add(i);
          }
        }
        restSet = resolvePastWeekRestIndices(effectiveBaseProgram, loggedIndices, profileDaysPerWeek);
        cache.set(mondayIso, restSet);
      }
      return restSet.has(dayIdx);
    };
  }, [effectiveBaseProgram, profileDaysPerWeek, todayIso, workoutDatesMap]);

  // Aylık Takip: yalnızca arka plan ön-ısıtması / tıklama sonrası hesaplanır
  const allMonthsData = useMemo(() => {
    if (!monthlyReady) return [];
    return monthOffsets.map((offset) => {
      const target = new Date(today.getFullYear(), today.getMonth() + offset, 1);
      const y = target.getFullYear();
      const m = String(target.getMonth() + 1).padStart(2, '0');
      const monthIso = `${y}-${m}`;

      const firstDay = new Date(y, target.getMonth(), 1);
      const lastDay = new Date(y, target.getMonth() + 1, 0);

      let startDayIdx = firstDay.getDay() - 1;
      if (startDayIdx === -1) startDayIdx = 6;

      const totalDays = lastDay.getDate();
      const cells: MonthCellEntry[] = [];
      let completed = 0;
      let missed = 0;
      let rest = 0;

      for (let i = 0; i < startDayIdx; i++) {
        cells.push({ kind: 'empty', key: `empty-lead-${monthIso}-${i}` });
      }

      for (let d = 1; d <= totalDays; d++) {
        const dayStr = String(d).padStart(2, '0');
        const cellIso = `${monthIso}-${dayStr}`;
        const hasRealWorkout = workoutDatesMap.has(cellIso);
        const isToday = cellIso === todayIso;
        const isFuture = cellIso > todayIso;
        const isPreTracking = !hasRealWorkout && cellIso < trackingStartIso;

        const isDone = hasRealWorkout;
        let isMissed = false;
        let isRest = false;

        if (hasRealWorkout) {
          completed++;
        } else if (!isFuture && !isPreTracking) {
          const dayIdx = (startDayIdx + d - 1) % 7;
          const plannedDay = effectiveBaseProgram[dayIdx] || DEFAULT_WEEKLY_SCHEDULE[dayIdx];

          if (cellIso < todayIso) {
            if (pastWeekRestLookup(cellIso)) {
              isRest = true;
              rest++;
            } else {
              isMissed = true;
              missed++;
            }
          } else if (isToday && plannedDay.isRest) {
            isRest = true;
            rest++;
          }
        }

        cells.push({
          kind: 'day',
          key: `day-${cellIso}`,
          day: d,
          cellIso,
          isToday,
          isDone,
          isMissed,
          isRest,
        });
      }

      let trailIdx = 0;
      while (cells.length < 42) {
        cells.push({ kind: 'empty', key: `empty-trail-${monthIso}-${trailIdx++}` });
      }

      return {
        offset,
        monthIso,
        title: formatMonthTR(monthIso),
        cells,
        stats: { completed, missed, rest },
      };
    });
  }, [monthlyReady, monthOffsets, today, todayIso, trackingStartIso, workoutDatesMap, effectiveBaseProgram, pastWeekRestLookup]);

  const currentMonthItem = allMonthsData[activeMonthIndex] || allMonthsData[allMonthsData.length - 1];
  const monthStats = currentMonthItem?.stats ?? { completed: 0, missed: 0, rest: 0 };

  const syncMonthIndexAndSelection = useCallback(
    (targetIdx: number) => {
      activeMonthIndexRef.current = targetIdx;
      setActiveMonthIndex(targetIdx);
      const targetMonthIso = allMonthsData[targetIdx]?.monthIso;
      if (!targetMonthIso) return;
      const currentIso = selectedMonthIsoRef.current;
      if (!currentIso.startsWith(targetMonthIso)) {
        selectMonthIso(getDefaultIsoForMonth(targetMonthIso, todayIso, currentIso, trackingStartIso));
      }
    },
    [allMonthsData, todayIso, trackingStartIso, selectMonthIso]
  );

  const handlePrevMonth = () => {
    if (activeMonthIndex > 0) {
      const target = activeMonthIndex - 1;
      syncMonthIndexAndSelection(target);
      monthScrollRef.current?.scrollTo({ x: target * monthGridWidth, animated: true });
    }
  };

  const handleNextMonth = () => {
    if (activeMonthIndex < allMonthsData.length - 1) {
      const target = activeMonthIndex + 1;
      syncMonthIndexAndSelection(target);
      monthScrollRef.current?.scrollTo({ x: target * monthGridWidth, animated: true });
    }
  };

  const resolveMonthDayInfo = useCallback(
    (targetIso: string) => {
      if (!targetIso) return null;
      const realW = workoutDatesMap.get(targetIso);
      const isToday = targetIso === todayIso;
      const isFuture = targetIso > todayIso;

      if (realW) {
        const realSets =
          realW.exercises?.reduce((sum, ex) => sum + (ex.sets_data?.length || 0), 0) || 0;
        const setDisplay =
          realSets > 0 ? `${realSets} Set` : `${realW.exercises?.length || 4} Egzersiz`;

        const uniqueMuscles = Array.from(
          new Set(realW.exercises?.map((e) => e.muscle_group).filter(Boolean))
        );
        const muscles = resolveSafeSessionFocus(realW.session_type, null, uniqueMuscles);

        const rawNote = realW.notes?.replace(/\s+/g, ' ').trim() || '';
        const NOTE_MAX_CHARS = 42;
        const truncatedNote = rawNote
          ? rawNote.length > NOTE_MAX_CHARS
            ? `${rawNote.slice(0, NOTE_MAX_CHARS - 3).trimEnd()}...`
            : rawNote
          : '';

        return {
          sessionType: formatSessionTitle(realW.session_type),
          totalSets: setDisplay,
          subtitleText: truncatedNote || muscles,
          hasNote: Boolean(truncatedNote),
          statusBadge: isToday ? 'Bugün Tamamlandı ✓' : 'Tamamlandı ✓',
          statusType: 'done' as const,
        };
      }

      if (targetIso < trackingStartIso) {
        return {
          sessionType: 'Kayıt Öncesi',
          totalSets: '0 Set',
          subtitleText: 'İlk antrenman kaydından önceki tarih',
          hasNote: false,
          statusBadge: 'Kayıt Yok',
          statusType: 'neutral' as const,
        };
      }

      const [y, m, d] = targetIso.split('-').map(Number);
      const cellDate = new Date(y, m - 1, d);
      const dayIdx = (cellDate.getDay() + 6) % 7;
      const planned = effectiveBaseProgram[dayIdx] || DEFAULT_WEEKLY_SCHEDULE[dayIdx];
      const title = formatSessionTitle(planned.type);
      const focusMuscles = resolveSafeSessionFocus(title, planned.focus);

      if (isToday) {
        if (planned.isRest) {
          return {
            sessionType: 'Dinlenme Günü',
            totalSets: '0 Set',
            subtitleText: 'Toparlanma ve Dinlenme',
            hasNote: false,
            statusBadge: 'Bugün Dinlenme ☾',
            statusType: 'rest' as const,
          };
        }
        return {
          sessionType: todayCard.title || title,
          totalSets: `${todayTotalSets} Set`,
          subtitleText: todayCard.plannedFocus || focusMuscles,
          hasNote: false,
          statusBadge: 'Bugünün Planı 🔥',
          statusType: 'today' as const,
        };
      }

      if (!isFuture) {
        if (pastWeekRestLookup(targetIso)) {
          return {
            sessionType: 'Dinlenme Günü',
            totalSets: '0 Set',
            subtitleText: 'Toparlanma ve Dinlenme',
            hasNote: false,
            statusBadge: 'Dinlenme ☾',
            statusType: 'rest' as const,
          };
        }
        return {
          sessionType: title,
          totalSets: '0 Set',
          subtitleText: focusMuscles,
          hasNote: false,
          statusBadge: 'Kaçırıldı !',
          statusType: 'missed' as const,
        };
      }

      if (planned.isRest) {
        return {
          sessionType: 'Dinlenme Günü',
          totalSets: '0 Set',
          subtitleText: 'Toparlanma ve Dinlenme',
          hasNote: false,
          statusBadge: 'Planlanan Dinlenme',
          statusType: 'rest' as const,
        };
      }

      const kind = getSessionKind(title);
      const exList =
        planned.exercises && planned.exercises.length > 0
          ? planned.exercises
          : DEFAULT_EXERCISES_BY_KIND[kind || 'other'] || DEFAULT_EXERCISES_BY_KIND.other;
      const plannedSetSum = exList.reduce((acc: number, ex: any) => {
        const count = Array.isArray(ex?.sets_data)
          ? ex.sets_data.length
          : Number(ex?.setsCount || ex?.sets) || 3;
        return acc + count;
      }, 0);

      return {
        sessionType: title,
        totalSets: `${plannedSetSum} Set`,
        subtitleText: focusMuscles,
        hasNote: false,
        statusBadge: 'Planlandı',
        statusType: 'planned' as const,
      };
    },
    [workoutDatesMap, todayIso, trackingStartIso, effectiveBaseProgram, pastWeekRestLookup, todayCard, todayTotalSets]
  );

  const selectedDayInfo = useMemo(
    () => (monthlyReady ? resolveMonthDayInfo(selectedMonthIso) : null),
    [monthlyReady, resolveMonthDayInfo, selectedMonthIso]
  );
  const exitingDayInfo = useMemo(
    () => (monthlyReady && exitingDetailIso ? resolveMonthDayInfo(exitingDetailIso) : null),
    [monthlyReady, resolveMonthDayInfo, exitingDetailIso]
  );

  const renderMonthDetailContent = (
    info: NonNullable<typeof selectedDayInfo>,
    interactive: boolean
  ) => (
    <>
      <View style={styles.detailLeftCol}>
        <View style={styles.detailTypeWrap}>
          <Text style={styles.detailSessionType} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
            {info.sessionType}
          </Text>
          <View
            style={[
              styles.detailStatusBadge,
              info.statusType === 'done' && styles.detailBadgeDone,
              info.statusType === 'today' && styles.detailBadgeToday,
              info.statusType === 'rest' && styles.detailBadgeRest,
              info.statusType === 'missed' && styles.detailBadgeMissed,
            ]}
          >
            <Text
              style={[
                styles.detailStatusText,
                info.statusType === 'done' && styles.detailTextDone,
                info.statusType === 'today' && styles.detailTextToday,
                info.statusType === 'rest' && styles.detailTextRest,
                info.statusType === 'missed' && styles.detailTextMissed,
              ]}
            >
              {info.statusBadge}
            </Text>
          </View>
        </View>

        <View style={styles.detailMuscleRow}>
          <Text
            style={[
              styles.detailMuscleVal,
              info.hasNote && styles.detailNoteVal,
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {info.subtitleText}
          </Text>
        </View>
      </View>

      <View style={styles.detailSetBox}>
        <View style={styles.detailSetRow}>
          <Text style={styles.detailSetLabel}>TOPLAM SET</Text>
          <Text style={styles.detailSetVal}>{info.totalSets}</Text>
        </View>
        <TouchableOpacity
          style={styles.detailHistoryBtn}
          activeOpacity={0.65}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          disabled={!interactive}
          onPress={interactive ? () => router.push('/(app)/history') : undefined}
        >
          <Text style={styles.detailHistoryBtnText}>Detayları Gör →</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const handleOpenPool = useCallback(() => router.push('/(app)/program/pool'), [router]);
  const handleStartTodayWorkout = useCallback(() => router.push('/(app)/(tabs)/workout'), [router]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
      >
        {/* ─── 1. ÜST HEADER ─── */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            style={styles.avatarWrap}
            activeOpacity={0.8}
            onPress={() => router.push('/(app)/(tabs)/profile')}
          >
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.avatarImageFill}
                contentFit="cover"
              />
            ) : (
              <Text style={styles.avatarText}>{userInitials}</Text>
            )}
          </TouchableOpacity>

          <View style={styles.greetingCol}>
            <Text style={styles.greetingTitle} numberOfLines={1} adjustsFontSizeToFit>
              Hoş Geldiniz {username} 👋
            </Text>
            <Text style={styles.greetingDate}>{todayFormatted}</Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.expertHeaderBtn}
              activeOpacity={0.75}
              onPress={() => router.push('/(app)/expert/analysis' as never)}
              accessibilityLabel="AI ile Sohbet"
            >
              <ExpertPulseIcon size={15} color="#C084FC" />
              <Text style={styles.expertHeaderBtnText}>AI</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bellBtn}
              activeOpacity={0.75}
              onPress={() => setNotificationsModalOpen(true)}
            >
              <BellIcon size={18} color="#A98BFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* ─── 2. HERO KART: BUGÜNÜN PLANI ─── */}
        {!hasAnyProgram ? (
          <EmptyTodayPlanCard onOpenPool={handleOpenPool} />
        ) : (
          <TodayPlanHeroCard
            title={todayCard.title}
            infoSentence={todayHeroSentence}
            isRest={todayCard.isRest}
            isDone={todayCard.status === 'done'}
            anatomy={todayAnatomy}
            gender={bodyGender}
            exerciseCount={todayExerciseCount}
            totalSets={todayTotalSets}
            totalRepsLabel={todayTotalRepsLabel}
            exercisesList={todayExercisesList}
            isHeroOpen={isHeroOpen}
            isHeroMounted={isHeroMounted}
            detailHeight={detailHeight}
            heroFadeAnim={heroFadeAnim}
            heroDriftAnim={heroDriftAnim}
            onMeasureDetailHeight={handleMeasureDetailHeight}
            onToggleDetail={toggleHeroDetail}
            onPressStart={handleStartTodayWorkout}
          />
        )}

        {/* ─── 3. BÖLÜM BAŞLIĞI & SEKMELER ─── */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Antrenman Programım</Text>
            <View style={styles.programSourceRow}>
              <TouchableOpacity
                disabled={!isWeeklyView}
                style={[
                  styles.programSourceChip,
                  isWeeklyView && programSource === 'custom' && styles.programSourceChipActive,
                  !isWeeklyView && styles.programSourceChipDisabled,
                ]}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Özel programım kartını göster"
                accessibilityState={{ disabled: !isWeeklyView, selected: isWeeklyView && programSource === 'custom' }}
                onPress={() => handleSelectProgramSource('custom')}
              >
                <Text
                  style={[
                    styles.programSourceChipText,
                    isWeeklyView && programSource === 'custom' && styles.programSourceChipTextActive,
                    !isWeeklyView && styles.programSourceChipTextDisabled,
                  ]}
                >
                  Özel
                </Text>
              </TouchableOpacity>
              <Text style={[styles.programSourceSep, !isWeeklyView && styles.programSourceSepDisabled]}>/</Text>
              <TouchableOpacity
                disabled={!isWeeklyView}
                style={[
                  styles.programSourceChip,
                  isWeeklyView && programSource === 'expert' && styles.programSourceChipActive,
                  !isWeeklyView && styles.programSourceChipDisabled,
                ]}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Uzman sistemi öneri kartını göster"
                accessibilityState={{ disabled: !isWeeklyView, selected: isWeeklyView && programSource === 'expert' }}
                onPress={() => handleSelectProgramSource('expert')}
              >
                <Text
                  style={[
                    styles.programSourceChipText,
                    isWeeklyView && programSource === 'expert' && styles.programSourceChipTextActive,
                    !isWeeklyView && styles.programSourceChipTextDisabled,
                  ]}
                >
                  Uzman
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.programPoolArrowBtn}
            activeOpacity={0.75}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Program Havuzu sayfasına git"
            onPress={handleOpenPool}
          >
            <ArrowRightIcon size={18} color="#38BDF8" />
          </TouchableOpacity>
        </View>

        <View
          style={styles.segmentedTabs}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - segTabWidth) > 1) {
              setSegTabWidth(w);
            }
          }}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.segTabIndicator,
              {
                width: Math.max(80, (segTabWidth - 8) / 2),
                transform: [
                  {
                    translateX: tabProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, Math.max(80, (segTabWidth - 8) / 2)],
                    }),
                  },
                ],
              },
            ]}
          />

          <TouchableOpacity
            style={styles.segTab}
            activeOpacity={0.85}
            onPress={() => handleTabChange('weekly')}
          >
            <Text style={[styles.segTabText, viewTab === 'weekly' && styles.segTabTextActive]}>
              Haftalık Program
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.segTab}
            activeOpacity={0.85}
            onPress={() => handleTabChange('monthly')}
          >
            <Text style={[styles.segTabText, viewTab === 'monthly' && styles.segTabTextActive]}>
              Aylık Takip
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sekmeler Arası Yatay Kaydırma Sahnesi */}
        <View
          style={styles.tabStageOuter}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - tabStageWidth) > 1) {
              setTabStageWidth(w);
            }
          }}
        >
          <Animated.View
            style={{
              flexDirection: 'row',
              width: tabStageWidth * 2,
              alignItems: 'flex-start',
              transform: [
                {
                  translateX: tabProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -tabStageWidth],
                  }),
                },
              ],
            }}
          >
            {/* ─── 4A. HAFTALIK PROGRAM KARTLARI ─── */}
            <Animated.View
              pointerEvents={viewTab === 'weekly' ? 'auto' : 'none'}
              style={{
                width: tabStageWidth,
                opacity: tabProgress.interpolate({
                  inputRange: [0, 0.65, 1],
                  outputRange: [1, 0.25, 0],
                }),
                transform: [
                  {
                    scale: tabProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0.955],
                    }),
                  },
                ],
              }}
            >
              <View style={styles.weeklyBoard}>
                {programSource === 'custom' && !hasCustomProgram ? (
                  <EmptyProgramBoardCard
                    variant="custom"
                    onPrimaryPress={() => router.push('/(app)/program/custom')}
                    onSwitchSource={() => handleSelectProgramSource('expert')}
                  />
                ) : programSource === 'expert' && !expertRecommendation?.weeks?.length ? (
                  <EmptyProgramBoardCard
                    variant="expert"
                    onPrimaryPress={() => router.push('/(app)/expert/recommendation')}
                    onSwitchSource={() => handleSelectProgramSource('custom')}
                  />
                ) : (
                  <>
                    <View style={styles.weekCenterNav}>
                      <TouchableOpacity
                        style={[styles.weekArrowBtn, activeWeekIndex <= 0 && styles.arrowBtnDisabled]}
                        onPress={handlePrevWeek}
                        disabled={activeWeekIndex <= 0}
                        activeOpacity={0.7}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Text style={[styles.weekArrowText, activeWeekIndex <= 0 && styles.arrowTextDisabled]}>‹</Text>
                      </TouchableOpacity>

                      <View style={styles.weekTitleWrap}>
                        <Text style={styles.weekTitleText}>{currentWeekItem.info.label}</Text>
                        <Text style={styles.weekRangeText}>{currentWeekItem.info.rangeText}</Text>
                      </View>

                      <TouchableOpacity
                        style={[styles.weekArrowBtn, activeWeekIndex >= maxWeekIndex && styles.arrowBtnDisabled]}
                        onPress={handleNextWeek}
                        disabled={activeWeekIndex >= maxWeekIndex}
                        activeOpacity={0.7}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Text style={[styles.weekArrowText, activeWeekIndex >= maxWeekIndex && styles.arrowTextDisabled]}>›</Text>
                      </TouchableOpacity>
                    </View>

                    <View
                      style={styles.weekContainer}
                      onLayout={(e) => {
                        const w = e.nativeEvent.layout.width;
                        if (w > 0 && Math.abs(w - containerWidth) > 1) {
                          setContainerWidth(w);
                        }
                      }}
                    >
                      <Animated.ScrollView
                        key={`week-pager-${programSource}-${weekOffsetsKey}`}
                        ref={weekScrollRef}
                        horizontal
                        pagingEnabled={true}
                        scrollEnabled={allWeeksData.length > 1}
                        decelerationRate="normal"
                        showsHorizontalScrollIndicator={false}
                        nestedScrollEnabled={true}
                        directionalLockEnabled={true}
                        overScrollMode="never"
                        scrollEventThrottle={16}
                        contentOffset={{ x: thisWeekIndex * containerWidth, y: 0 }}
                        onScroll={Animated.event(
                          [{ nativeEvent: { contentOffset: { x: weekScrollX } } }],
                          { useNativeDriver: Platform.OS !== 'web' }
                        )}
                        onMomentumScrollEnd={(e) => {
                          const x = e.nativeEvent.contentOffset.x;
                          const idx = Math.max(0, Math.min(maxWeekIndex, Math.round(x / containerWidth)));
                          if (idx !== activeWeekIndexRef.current) {
                            activeWeekIndexRef.current = idx;
                            setActiveWeekIndex(idx);
                          }
                        }}
                      >
                        {allWeeksData.map((weekItem, wIndex) => (
                          <WeekPage
                            key={`week-${programSource}-${weekItem.offset}`}
                            schedule={weekItem.schedule}
                            width={containerWidth}
                            pageIndex={wIndex}
                            scrollX={weekScrollX}
                            cascadeTrigger={sourceCascadeTrigger}
                            isCascadeTarget={weekItem.offset === 0}
                          />
                        ))}
                      </Animated.ScrollView>
                    </View>

                    {programSource === 'expert' && expertRecommendation ? (
                      <View style={styles.expertBoardFooterBar}>
                        <View style={styles.expertBoardTopInfo}>
                          <Text style={styles.expertBoardTopTitle} numberOfLines={1}>
                            {expertRecommendation.name || 'Uzman Önerisi'}
                          </Text>
                          {expertRecommendation.weeks.length > 1 ? (
                            <Text style={styles.expertBoardTopSub}>
                              {expertRecommendation.weeks.length} Haftalık Döngüsel Plan
                            </Text>
                          ) : null}
                        </View>
                        <TouchableOpacity
                          style={styles.expertEditMiniBtn}
                          activeOpacity={0.75}
                          onPress={() => router.push('/(app)/expert/recommendation')}
                        >
                          <Text style={styles.expertEditMiniText}>Düzenle</Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </>
                )}
              </View>
            </Animated.View>

            {/* ─── 4B. AYLIK TAKİP GÖRÜNÜMÜ (ZERO-HITCH ÖN-ISITMALI + ±2 PENCERE) ─── */}
            <Animated.View
              pointerEvents={viewTab === 'monthly' ? 'auto' : 'none'}
              style={{
                width: tabStageWidth,
                opacity: tabProgress.interpolate({
                  inputRange: [0, 0.35, 1],
                  outputRange: [0, 0.25, 1],
                }),
                transform: [
                  {
                    scale: tabProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.955, 1],
                    }),
                  },
                ],
              }}
            >
              {monthlyReady ? (
                <View style={styles.monthBoard}>
                  <View style={styles.neonBadgesRow}>
                    <View style={[styles.neonBadge, styles.neonBadgeGreen]}>
                      <Text style={styles.neonBadgeLabelGreen}>YAPILDI</Text>
                      <Text style={styles.neonBadgeValGreen}>{monthStats.completed}</Text>
                    </View>

                    <View style={[styles.neonBadge, styles.neonBadgeRed]}>
                      <Text style={styles.neonBadgeLabelRed}>KAÇIRILDI</Text>
                      <Text style={styles.neonBadgeValRed}>{monthStats.missed}</Text>
                    </View>

                    <View style={[styles.neonBadge, styles.neonBadgeYellow]}>
                      <Text style={styles.neonBadgeLabelYellow}>DİNLENME</Text>
                      <Text style={styles.neonBadgeValYellow}>{monthStats.rest}</Text>
                    </View>
                  </View>

                  <View style={styles.monthCenterNav}>
                    <TouchableOpacity
                      onPress={handlePrevMonth}
                      style={[styles.monthArrowBtn, activeMonthIndex <= 0 && styles.arrowBtnDisabled]}
                      disabled={activeMonthIndex <= 0}
                      activeOpacity={0.7}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Text style={[styles.monthArrowText, activeMonthIndex <= 0 && styles.arrowTextDisabled]}>‹</Text>
                    </TouchableOpacity>

                    <Text style={styles.monthTitleText}>{currentMonthItem?.title ?? ''}</Text>

                    <TouchableOpacity
                      onPress={handleNextMonth}
                      style={[styles.monthArrowBtn, activeMonthIndex >= allMonthsData.length - 1 && styles.arrowBtnDisabled]}
                      disabled={activeMonthIndex >= allMonthsData.length - 1}
                      activeOpacity={0.7}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Text style={[styles.monthArrowText, activeMonthIndex >= allMonthsData.length - 1 && styles.arrowTextDisabled]}>›</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.monthDaysHeadRow}>
                    {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((d, i) => (
                      <View key={i} style={styles.monthDayHeadCol}>
                        <Text style={styles.monthDayHeadText}>{d}</Text>
                      </View>
                    ))}
                  </View>

                  <View
                    style={styles.gridContainer}
                    onLayout={(e) => {
                      const w = e.nativeEvent.layout.width;
                      if (w > 0 && Math.abs(w - monthGridWidth) > 1) {
                        setMonthGridWidth(w);
                      }
                    }}
                  >
                    <Animated.ScrollView
                      ref={monthScrollRef}
                      horizontal
                      pagingEnabled={true}
                      scrollEnabled={allMonthsData.length > 1}
                      decelerationRate="normal"
                      showsHorizontalScrollIndicator={false}
                      nestedScrollEnabled={true}
                      directionalLockEnabled={true}
                      overScrollMode="never"
                      scrollEventThrottle={16}
                      contentOffset={{ x: lastMonthIndex * monthGridWidth, y: 0 }}
                      onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { x: monthScrollX } } }],
                        { useNativeDriver: Platform.OS !== 'web' }
                      )}
                      onMomentumScrollEnd={(e) => {
                        const x = e.nativeEvent.contentOffset.x;
                        const idx = Math.max(0, Math.min(allMonthsData.length - 1, Math.round(x / monthGridWidth)));
                        syncMonthIndexAndSelection(idx);
                      }}
                    >
                      {allMonthsData.map((mItem, mIndex) => (
                        <MonthGridPage
                          key={`month-${mItem.monthIso}`}
                          cells={mItem.cells}
                          selectedIsoInMonth={
                            selectedMonthIso.startsWith(mItem.monthIso) ? selectedMonthIso : null
                          }
                          width={monthGridWidth}
                          pageIndex={mIndex}
                          scrollX={monthScrollX}
                          onSelectDay={handleSelectMonthDay}
                          shouldRenderCells={Math.abs(mIndex - activeMonthIndex) <= 2}
                        />
                      ))}
                    </Animated.ScrollView>
                  </View>

                  {selectedDayInfo ? (
                    <View style={styles.monthDetailCard}>
                      <View style={{ position: 'relative' }}>
                        {exitingDayInfo ? (
                          <Animated.View
                            pointerEvents="none"
                            style={[
                              StyleSheet.absoluteFill,
                              styles.detailContentRow,
                              exitingDetailStyle,
                            ]}
                          >
                            {renderMonthDetailContent(exitingDayInfo, false)}
                          </Animated.View>
                        ) : null}

                        <Animated.View
                          style={[
                            styles.detailContentRow,
                            enteringDetailStyle,
                          ]}
                        >
                          {renderMonthDetailContent(selectedDayInfo, true)}
                        </Animated.View>
                      </View>
                    </View>
                  ) : null}
                </View>
              ) : (
                <View style={styles.monthBoardPlaceholder} />
              )}
            </Animated.View>
          </Animated.View>
        </View>
      </ScrollView>

      {/* ─── BİLDİRİM PANOSU ─── */}
      {notificationsModalOpen ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => setNotificationsModalOpen(false)}
          statusBarTranslucent
        >
          <Pressable
            style={styles.notifModalOverlay}
            onPress={() => setNotificationsModalOpen(false)}
          >
            <Pressable
              style={styles.notifModalCard}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.notifModalHeader}>
                <View style={styles.notifModalHeaderIcon}>
                  <BellIcon size={16} color="#A98BFF" />
                </View>
                <Text style={styles.notifModalTitle}>Bildirimler</Text>
              </View>

              <View style={styles.notifEmptyBody}>
                <View style={styles.notifEmptyCircle}>
                  <BellIcon size={24} color="#A98BFF" />
                </View>
                <Text style={styles.notifEmptyTitle}>Henüz bildiriminiz yok</Text>
                <Text style={styles.notifEmptySubtitle}>
                  Yeni antrenman ve uygulama bildirimleri burada görünecektir.
                </Text>
              </View>

              <View style={styles.notifModalFooter}>
                <TouchableOpacity
                  style={styles.notifCloseBtn}
                  onPress={() => setNotificationsModalOpen(false)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.notifCloseBtnText}>Kapat</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#060813',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
    marginBottom: 16,
  },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#7049DF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#8C5CFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  avatarImageFill: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  greetingCol: {
    flex: 1,
  },
  greetingTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  greetingDate: {
    fontSize: 10,
    color: '#8E99B5',
    marginTop: 2,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expertHeaderBtn: {
    height: 38,
    paddingHorizontal: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.35)',
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  expertHeaderBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#D8B4FE',
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  programSourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  programSourceChip: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.28)',
    justifyContent: 'center',
  },
  programSourceChipActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderColor: 'rgba(192, 132, 252, 0.65)',
  },
  programSourceChipDisabled: {
    opacity: 0.35,
    backgroundColor: 'rgba(148, 163, 184, 0.06)',
    borderColor: 'rgba(148, 163, 184, 0.16)',
  },
  programSourceChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A98BFF',
    letterSpacing: 0.15,
  },
  programSourceChipTextActive: {
    color: '#DDD6FE',
    fontWeight: '800',
  },
  programSourceChipTextDisabled: {
    color: '#64748B',
  },
  programSourceSep: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(169, 139, 255, 0.45)',
  },
  programSourceSepDisabled: {
    color: 'rgba(148, 163, 184, 0.25)',
  },
  programPoolArrowBtn: {
    paddingVertical: 4,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  segmentedTabs: {
    flexDirection: 'row',
    position: 'relative',
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 13,
    marginBottom: 12,
  },
  segTabIndicator: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#A98BFF',
    backgroundColor: 'rgba(169, 139, 255, 0.16)',
  },
  segTab: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    zIndex: 1,
  },
  segTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8E99B5',
  },
  segTabTextActive: {
    color: '#FFFFFF',
  },
  tabStageOuter: {
    overflow: 'hidden',
  },
  weeklyBoard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: '#0E1528',
    padding: 14,
  },
  weekContainer: {
    overflow: 'hidden',
  },
  weekCenterNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  weekArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekArrowText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#A98BFF',
    lineHeight: 20,
  },
  arrowBtnDisabled: {
    opacity: 0.25,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    backgroundColor: 'transparent',
  },
  arrowTextDisabled: {
    color: '#8E99B5',
  },
  weekTitleWrap: {
    alignItems: 'center',
  },
  weekTitleText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  weekRangeText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#8E99B5',
    marginTop: 2,
  },
  expertBoardFooterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  expertBoardTopInfo: {
    flex: 1,
    minWidth: 0,
  },
  expertBoardTopTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#DDD6FE',
  },
  expertBoardTopSub: {
    fontSize: 10,
    fontWeight: '600',
    color: '#55D6FF',
    marginTop: 2,
  },
  expertEditMiniBtn: {
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 8,
    backgroundColor: 'rgba(85, 214, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(85, 214, 255, 0.35)',
  },
  expertEditMiniText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#55D6FF',
  },
  monthBoard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: '#0E1528',
    padding: 14,
  },
  monthBoardPlaceholder: {
    height: 440,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: '#0E1528',
  },
  neonBadgesRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  neonBadge: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 3.5,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4.5,
  },
  neonBadgeGreen: {
    borderColor: 'rgba(53, 214, 159, 0.45)',
    backgroundColor: 'rgba(53, 214, 159, 0.1)',
  },
  neonBadgeRed: {
    borderColor: 'rgba(255, 113, 136, 0.45)',
    backgroundColor: 'rgba(255, 113, 136, 0.1)',
  },
  neonBadgeYellow: {
    borderColor: 'rgba(244, 195, 92, 0.45)',
    backgroundColor: 'rgba(244, 195, 92, 0.1)',
  },
  neonBadgeLabelGreen: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#8E99B5',
    letterSpacing: 0.3,
  },
  neonBadgeValGreen: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#35D69F',
  },
  neonBadgeLabelRed: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#8E99B5',
    letterSpacing: 0.3,
  },
  neonBadgeValRed: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#FF7188',
  },
  neonBadgeLabelYellow: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#8E99B5',
    letterSpacing: 0.3,
  },
  neonBadgeValYellow: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#F4C35C',
  },
  monthCenterNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  monthArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthArrowText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#A98BFF',
    lineHeight: 20,
  },
  monthTitleText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  monthDaysHeadRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  monthDayHeadCol: {
    width: '14.2857%',
    alignItems: 'center',
  },
  monthDayHeadText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#8E99B5',
  },
  gridContainer: {
    overflow: 'hidden',
    height: 270,
  },
  monthDetailCard: {
    marginTop: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    backgroundColor: '#151B32',
    paddingVertical: 10,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  detailContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailLeftCol: {
    flex: 1,
    paddingRight: 10,
    justifyContent: 'center',
    minWidth: 0,
  },
  detailTypeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 4,
  },
  detailSessionType: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  detailStatusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  detailBadgeDone: {
    borderColor: 'rgba(53, 214, 159, 0.45)',
    backgroundColor: 'rgba(53, 214, 159, 0.12)',
  },
  detailBadgeToday: {
    borderColor: 'rgba(169, 139, 255, 0.55)',
    backgroundColor: 'rgba(169, 139, 255, 0.18)',
  },
  detailBadgeRest: {
    borderColor: 'rgba(244, 195, 92, 0.45)',
    backgroundColor: 'rgba(244, 195, 92, 0.12)',
  },
  detailBadgeMissed: {
    borderColor: 'rgba(255, 113, 136, 0.45)',
    backgroundColor: 'rgba(255, 113, 136, 0.12)',
  },
  detailStatusText: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#8E99B5',
  },
  detailTextDone: { color: '#35D69F' },
  detailTextToday: { color: '#BFA7FF' },
  detailTextRest: { color: '#F4C35C' },
  detailTextMissed: { color: '#FF7188' },
  detailMuscleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailMuscleVal: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#D8CAFF',
    flex: 1,
  },
  detailNoteVal: {
    fontWeight: '500',
    color: '#CBD5E1',
  },
  detailSetBox: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  detailSetRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  detailSetLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: '#8E99B5',
    letterSpacing: 0.5,
  },
  detailSetVal: {
    fontSize: 10,
    fontWeight: '800',
    color: '#55D6FF',
  },
  detailHistoryBtn: {
    marginTop: 3,
    paddingVertical: 1,
    paddingHorizontal: 0,
    backgroundColor: 'transparent',
  },
  detailHistoryBtnText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#A98BFF',
    letterSpacing: 0.2,
  },
  notifModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  notifModalCard: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: '#12182D',
    borderRadius: 22,
    borderWidth: 1.6,
    borderColor: 'rgba(169, 139, 255, 0.42)',
    overflow: 'hidden',
    shadowColor: '#743BFF',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  notifModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  notifModalHeaderIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(169, 139, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  notifEmptyBody: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    paddingHorizontal: 22,
    gap: 8,
  },
  notifEmptyCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(169, 139, 255, 0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  notifEmptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#F8FAFC',
    textAlign: 'center',
  },
  notifEmptySubtitle: {
    fontSize: 12,
    color: '#8E99B5',
    textAlign: 'center',
    lineHeight: 18,
  },
  notifModalFooter: {
    paddingHorizontal: 18,
    paddingBottom: 18,
  },
  notifCloseBtn: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1.4,
    borderColor: 'rgba(169, 139, 255, 0.42)',
    backgroundColor: 'rgba(169, 139, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifCloseBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#D8CAFF',
  },
});
