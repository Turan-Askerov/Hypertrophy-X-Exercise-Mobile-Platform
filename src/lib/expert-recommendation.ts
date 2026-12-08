import type { Exercise } from '../types/exercise';
import type {
  ExpertDataState,
  ExpertRecommendation,
  RecommendationDay,
  RecommendationExercise,
  RecommendationWeek,
} from '../types/expert';
import type { Workout } from '../types/workout';
import { compareTR, fastLowerTR } from './tr-text.ts';

export const RECOMMENDATION_WEEKDAYS = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
] as const;

export const CYCLE_WEEK_OPTIONS = [1, 2, 3, 4] as const;

export const REPS_PRESETS = [
  '1-5',
  '4-6',
  '6-8',
  '6-10',
  '6-12',
  '8-10',
  '8-12',
  '10-12',
  '10-15',
  '12-15',
  '15-20',
  '20-25',
] as const;

export type RecommendationViewMode = 'template' | 'tracking';

export type DayTrackingStatus =
  | 'template_workout'
  | 'template_rest'
  | 'completed'
  | 'rest'
  | 'pre_program'
  | 'today'
  | 'missed'
  | 'upcoming';

export interface ResolvedRecommendationExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
}

export interface ComputedDayState {
  dayIndex: number;
  slotId: string;
  slotLabel: string;
  dateIso: string;
  dateDisplay: string;
  status: DayTrackingStatus;
  isRest: boolean;
  isLocked: boolean;
  displayTitle: string;
  displaySubtitle: string;
  displayReason: string;
  exercises: ResolvedRecommendationExercise[];
  totalSets: number;
  statusLabel: string;
}

export interface WeekTrackingSummary {
  totalSets: number;
  totalExercises: number;
  trainingDaysCount: number;
  totalDaysCount: number;
  completedCount: number;
  missedCount: number;
  todayCount: number;
  upcomingCount: number;
  restCount: number;
  plannedWorkoutsCount: number;
  adherencePct: number;
}

const DEFAULT_FOCUS_BY_KIND: Record<string, string> = {
  push: 'Göğüs, Ön Omuz, Triceps',
  pull: 'Latissimus, Üst Sırt, Biceps',
  legs: 'Quadriceps, Hamstring, Gluteus, Calf',
  leg: 'Quadriceps, Hamstring, Gluteus, Calf',
  upper: 'Göğüs, Sırt, Omuz, Kollar',
  lower: 'Quadriceps, Hamstring, Gluteus, Calf',
  full_body: 'Tüm Vücut (Compound Odaklı)',
};

const CONTENT_KEYS: (keyof RecommendationDay)[] = [
  'content_id',
  'type',
  'session_type',
  'focus',
  'content_reason',
  'isRest',
  'exercises',
];

function startOfDay(date: Date): Date {
  const d = new Date(date.getTime());
  d.setHours(0, 0, 0, 0);
  return d;
}

export function formatIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDmyDate(val: string | null | undefined): string {
  const raw = String(val ?? '').trim();
  if (!raw) return '';
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[3]}.${iso[2]}.${iso[1]}`;
  const dmy = raw.match(/^(\d{2})[./-](\d{2})[./-](\d{4})/);
  if (dmy) return `${dmy[1]}.${dmy[2]}.${dmy[3]}`;
  return raw;
}

export function normalizeWorkoutDateIso(raw?: string | null): string | null {
  const value = String(raw ?? '').trim();
  if (!value) return null;
  const iso = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return formatIsoDate(parsed);
}

export function resolveRecExerciseId(item: RecommendationExercise | null | undefined): string {
  if (!item) return '';
  const direct = String(item.id || item.exercise_id || '').trim();
  if (direct) return direct;
  const name = String(item.name || item.exercise_name || item.title || '').trim();
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export function resolveRecExerciseName(item: RecommendationExercise | null | undefined): string {
  if (!item) return 'Egzersiz';
  return String(item.name || item.exercise_name || item.title || 'Egzersiz').trim();
}

function cloneDayContent(day: RecommendationDay | undefined, fallbackContentId: string): RecommendationDay {
  const src = day || {};
  const isRest = day ? Boolean(src.isRest) : true;
  return {
    content_id: src.content_id || fallbackContentId,
    type: src.type ?? src.session_type ?? (isRest ? 'Rest Day' : 'Antrenman'),
    ...(src.session_type !== undefined ? { session_type: src.session_type } : {}),
    ...(src.focus !== undefined ? { focus: src.focus } : {}),
    ...(src.content_reason !== undefined ? { content_reason: src.content_reason } : {}),
    isRest,
    exercises: Array.isArray(src.exercises) ? src.exercises.map((ex) => ({ ...ex })) : [],
  };
}

export function normalizeRecommendationWeeks(
  recommendation: ExpertRecommendation | null | undefined
): RecommendationWeek[] {
  const rawWeeks = Array.isArray(recommendation?.weeks) ? recommendation.weeks : [];
  return rawWeeks.map((week, weekIdx) => {
    const rawDays = Array.isArray(week?.days) ? week.days : [];
    const days: RecommendationDay[] = RECOMMENDATION_WEEKDAYS.map((dayName, dayIdx) => {
      const slotId = `week-${weekIdx + 1}-day-${dayIdx + 1}`;
      const existing = rawDays[dayIdx];
      return {
        day_id: existing?.day_id || slotId,
        slot_id: existing?.slot_id || slotId,
        day: dayName,
        ...cloneDayContent(existing, `week-${weekIdx + 1}-content-${dayIdx + 1}`),
      };
    });
    return {
      label: week?.label || `${weekIdx + 1}. Hafta`,
      days,
    };
  });
}

export function getRecommendationDates(
  recommendation: ExpertRecommendation | null | undefined,
  weekIndex = 0,
  userCreatedAt?: string | null,
  nowDate: Date = new Date()
) {
  const today = startOfDay(nowDate);
  let genDate: Date | null = null;

  if (recommendation?.generated_at) {
    const parsed = new Date(recommendation.generated_at);
    if (!Number.isNaN(parsed.getTime())) genDate = parsed;
  }
  if (!genDate && userCreatedAt) {
    const parsed = new Date(userCreatedAt);
    if (!Number.isNaN(parsed.getTime())) genDate = parsed;
  }
  if (!genDate) {
    genDate = new Date(today.getTime());
  }

  const genDateDay = startOfDay(genDate);
  const genDow = genDateDay.getDay() === 0 ? 6 : genDateDay.getDay() - 1;
  const genMonday = startOfDay(genDateDay);
  genMonday.setDate(genDateDay.getDate() - genDow);

  const todayDow = today.getDay() === 0 ? 6 : today.getDay() - 1;
  const todayMonday = startOfDay(today);
  todayMonday.setDate(today.getDate() - todayDow);

  const cycleLength = Math.max(
    1,
    Array.isArray(recommendation?.weeks) && recommendation.weeks.length > 0
      ? recommendation.weeks.length
      : 1
  );
  const elapsedWeeks = Math.floor(
    (todayMonday.getTime() - genMonday.getTime()) / (7 * 24 * 60 * 60 * 1000)
  );
  const currentCycleIndex = elapsedWeeks >= 0 ? Math.floor(elapsedWeeks / cycleLength) : 0;
  const cycleStartMonday = startOfDay(genMonday);
  cycleStartMonday.setDate(genMonday.getDate() + currentCycleIndex * cycleLength * 7);

  const safeWeekIdx = Math.max(0, Math.trunc(weekIndex) || 0);
  const weekMonday = startOfDay(cycleStartMonday);
  weekMonday.setDate(cycleStartMonday.getDate() + safeWeekIdx * 7);

  let userRegDate: Date | null = null;
  if (userCreatedAt) {
    const parsed = new Date(userCreatedAt);
    if (!Number.isNaN(parsed.getTime())) userRegDate = startOfDay(parsed);
  }

  return {
    today,
    genDateDay,
    genMonday,
    currentCycleIndex,
    cycleStartMonday,
    weekMonday,
    programGenDate: recommendation?.generated_at
      ? (() => {
          const parsed = new Date(recommendation.generated_at);
          return Number.isNaN(parsed.getTime()) ? null : startOfDay(parsed);
        })()
      : null,
    userRegDate,
  };
}

export function resolveActiveRecommendationWeekIndex(
  recommendation: ExpertRecommendation | null | undefined,
  userCreatedAt?: string | null,
  nowDate: Date = new Date()
): number {
  const weeks = recommendation?.weeks || [];
  if (!weeks.length) return 0;
  const { today, genMonday } = getRecommendationDates(recommendation, 0, userCreatedAt, nowDate);
  const todayDow = today.getDay() === 0 ? 6 : today.getDay() - 1;
  const todayMonday = startOfDay(today);
  todayMonday.setDate(today.getDate() - todayDow);
  const elapsed = Math.floor(
    (todayMonday.getTime() - genMonday.getTime()) / (7 * 24 * 60 * 60 * 1000)
  );
  return elapsed >= 0 ? elapsed % weeks.length : 0;
}

function getDefaultFocus(rawType: string): string {
  const lower = rawType.toLowerCase();
  for (const [key, val] of Object.entries(DEFAULT_FOCUS_BY_KIND)) {
    if (lower.includes(key)) return val;
  }
  return 'Bölgesel Odak';
}

function isRestWord(text: string): boolean {
  return /^(toparlanma|dinlenme|recovery|rest|toparlanma\s*&\s*rejenerasyon)$/i.test(
    String(text || '').trim()
  );
}

export function computeDayTrackingState(
  day: RecommendationDay,
  dayIndex: number,
  weekIndex: number,
  recommendation: ExpertRecommendation | null | undefined,
  workouts: Workout[],
  mode: RecommendationViewMode,
  userCreatedAt?: string | null,
  nowDate: Date = new Date()
): ComputedDayState {
  const isTemplateMode = mode === 'template';
  const dates = getRecommendationDates(recommendation, weekIndex, userCreatedAt, nowDate);
  const slotDate = startOfDay(dates.weekMonday);
  slotDate.setDate(dates.weekMonday.getDate() + dayIndex);

  const dateIso = formatIsoDate(slotDate);
  const dateDisplay = formatDmyDate(dateIso);
  const isToday = slotDate.getTime() === dates.today.getTime();
  const isPast = slotDate.getTime() < dates.today.getTime();
  const isBeforeProgram = Boolean(
    (dates.programGenDate && slotDate.getTime() < dates.programGenDate.getTime()) ||
      (dates.userRegDate && slotDate.getTime() < dates.userRegDate.getTime())
  );

  const matchedSession =
    workouts.find((w) => normalizeWorkoutDateIso(w?.date) === dateIso) || null;
  const hasWorkout = Boolean(matchedSession);

  const rawWorkoutType = String(
    day?.type || day?.session_type || (day?.isRest ? 'Rest Day' : 'Antrenman')
  );
  const isTemplateRest =
    Boolean(day?.isRest) ||
    rawWorkoutType.toLowerCase().includes('dinlenme') ||
    rawWorkoutType.toLowerCase().includes('rest');
  const isRest = isTemplateMode ? isTemplateRest : !hasWorkout && isTemplateRest;

  let status: DayTrackingStatus = 'template_workout';
  let statusLabel = 'Taslak Seans';

  if (isTemplateMode) {
    if (isRest) {
      status = 'template_rest';
      statusLabel = 'Dinlenme Günü · Taslak';
    } else {
      status = 'template_workout';
      statusLabel = 'Taslak Seans';
    }
  } else if (hasWorkout) {
    status = 'completed';
    statusLabel = `Antrenman yapıldı · ${dateDisplay}`;
  } else if (isRest) {
    status = 'rest';
    statusLabel = `Dinlenme · ${dateDisplay}`;
  } else if (isBeforeProgram) {
    status = 'pre_program';
    statusLabel = `Plan Öncesi · ${dateDisplay}`;
  } else if (isToday) {
    status = 'today';
    statusLabel = `Bugünkü Seans · ${dateDisplay}`;
  } else if (isPast) {
    status = 'missed';
    statusLabel = `Antrenman yapılmadı · ${dateDisplay}`;
  } else {
    status = 'upcoming';
    statusLabel = `Seans · ${dateDisplay}`;
  }

  const isCompleted = status === 'completed';
  const isLocked = !isTemplateMode && isCompleted;

  const exercises: ResolvedRecommendationExercise[] = [];
  if (isCompleted && Array.isArray(matchedSession?.exercises) && matchedSession.exercises.length > 0) {
    matchedSession.exercises.forEach((item, idx) => {
      const setsCount =
        (Array.isArray(item.sets_data) && item.sets_data.length > 0
          ? item.sets_data.length
          : 3) || 3;
      const firstReps =
        Array.isArray(item.sets_data) && item.sets_data.length > 0
          ? String(item.sets_data[0]?.reps ?? '8-12')
          : '8-12';
      exercises.push({
        id: String(item.exercise_id || `actual-ex-${idx}`),
        name: String(item.exercise_name || 'Egzersiz'),
        sets: setsCount,
        reps: `${setsCount} Set · ${firstReps}`,
      });
    });
  } else if (!isRest && Array.isArray(day?.exercises)) {
    day.exercises.forEach((item, idx) => {
      if (!item || typeof item !== 'object') return;
      const name = resolveRecExerciseName(item);
      const id = resolveRecExerciseId(item) || `rec-ex-${idx}`;
      const setsCount =
        Number(item.sets) ||
        (Array.isArray(item.sets_data) && item.sets_data.length > 0
          ? item.sets_data.length
          : 3);
      let repsStr = item.reps !== undefined && item.reps !== null ? String(item.reps) : '';
      if (!repsStr && Array.isArray(item.sets_data) && item.sets_data.length > 0) {
        repsStr = String(item.sets_data[0]?.reps ?? '8-12');
      }
      exercises.push({
        id,
        name,
        sets: setsCount,
        reps: repsStr || '8-12',
      });
    });
  }

  const totalSets = isRest ? 0 : exercises.reduce((sum, ex) => sum + (Number(ex.sets) || 0), 0);

  let displayTitle = '';
  let displaySubtitle = '';
  const sessionNote = String(matchedSession?.notes || '').trim();
  const customFocus = String(day?.focus || '').trim();

  if (isRest) {
    displayTitle = 'Rest Day';
    if (sessionNote) {
      displaySubtitle = sessionNote;
    } else if (
      customFocus &&
      !customFocus.startsWith('Antrenman yapıldı') &&
      !customFocus.startsWith('Gerçek antrenman kaydı') &&
      customFocus !== 'Genel antrenman' &&
      customFocus !== 'Toparlanma & Rejenerasyon'
    ) {
      displaySubtitle = customFocus;
    } else {
      displaySubtitle = 'Toparlanma';
    }
  } else {
    const rawT =
      !isTemplateMode && isCompleted && matchedSession
        ? String(matchedSession.session_type || rawWorkoutType)
        : rawWorkoutType;
    let rawParenSubtitle = '';
    if (rawT.includes('(')) {
      const parts = rawT.split('(');
      displayTitle = parts[0].trim();
      rawParenSubtitle = parts[1].replace(')', '').trim();
    } else {
      displayTitle = rawT.trim();
    }

    if (sessionNote && !isRestWord(sessionNote)) {
      displaySubtitle = sessionNote;
    } else if (
      customFocus &&
      !isRestWord(customFocus) &&
      !customFocus.startsWith('Antrenman yapıldı') &&
      !customFocus.startsWith('Gerçek antrenman kaydı') &&
      customFocus !== 'Genel antrenman'
    ) {
      displaySubtitle = customFocus;
    } else if (rawParenSubtitle && !isRestWord(rawParenSubtitle)) {
      displaySubtitle = rawParenSubtitle;
    } else {
      displaySubtitle = getDefaultFocus(rawT);
    }

    if (isRestWord(displaySubtitle)) {
      displaySubtitle = getDefaultFocus(rawT);
    }
  }

  let displayReason = '';
  if (day?.content_reason) {
    const reasonText = String(day.content_reason).trim();
    const isActualReason =
      reasonText.includes('Kullanıcının kaydettiği') ||
      reasonText.includes('işlendi') ||
      reasonText.includes('Gerçek antrenman');
    if (!isActualReason || isCompleted) {
      displayReason = reasonText;
    }
  }

  const slotId = String(day?.slot_id || day?.day_id || `week-${weekIndex + 1}-day-${dayIndex + 1}`);
  const slotLabel = RECOMMENDATION_WEEKDAYS[dayIndex] || `Gün ${dayIndex + 1}`;

  return {
    dayIndex,
    slotId,
    slotLabel,
    dateIso,
    dateDisplay,
    status,
    isRest,
    isLocked,
    displayTitle: displayTitle || 'Antrenman',
    displaySubtitle,
    displayReason,
    exercises,
    totalSets,
    statusLabel,
  };
}

export function computeWeekSummary(
  week: RecommendationWeek | undefined,
  weekIndex: number,
  recommendation: ExpertRecommendation | null | undefined,
  workouts: Workout[],
  mode: RecommendationViewMode,
  userCreatedAt?: string | null,
  nowDate: Date = new Date()
): WeekTrackingSummary {
  const days = Array.isArray(week?.days) ? week.days : [];
  let totalSets = 0;
  let totalExercises = 0;
  let trainingDaysCount = 0;
  let completedCount = 0;
  let missedCount = 0;
  let todayCount = 0;
  let upcomingCount = 0;
  let restCount = 0;

  days.forEach((day, idx) => {
    const computed = computeDayTrackingState(
      day,
      idx,
      weekIndex,
      recommendation,
      workouts,
      mode,
      userCreatedAt,
      nowDate
    );
    if (!computed.isRest) {
      totalSets += computed.totalSets;
      totalExercises += computed.exercises.length;
      if (computed.exercises.length > 0) {
        trainingDaysCount += 1;
      }
    }
    if (computed.status === 'completed') completedCount += 1;
    else if (computed.status === 'missed') missedCount += 1;
    else if (computed.status === 'today') todayCount += 1;
    else if (computed.status === 'upcoming') upcomingCount += 1;
    else if (computed.status === 'rest' || computed.status === 'template_rest') restCount += 1;
  });

  const plannedWorkoutsCount = completedCount + missedCount + todayCount + upcomingCount;
  const elapsedDecisions = completedCount + missedCount;
  const adherencePct =
    elapsedDecisions > 0 ? Math.round((completedCount / elapsedDecisions) * 100) : 0;

  return {
    totalSets,
    totalExercises,
    trainingDaysCount,
    totalDaysCount: days.length,
    completedCount,
    missedCount,
    todayCount,
    upcomingCount,
    restCount,
    plannedWorkoutsCount,
    adherencePct,
  };
}

// ─── Değiştirilemez Düzenleme Yardımcıları (Web Paritesi) ───

export function moveDayContentInWeek(
  weeks: RecommendationWeek[],
  weekIndex: number,
  fromIdx: number,
  toIdx: number
): RecommendationWeek[] {
  if (
    fromIdx === toIdx ||
    weekIndex < 0 ||
    weekIndex >= weeks.length ||
    fromIdx < 0 ||
    toIdx < 0
  ) {
    return weeks;
  }

  return weeks.map((week, wIdx) => {
    if (wIdx !== weekIndex) return week;
    const days = Array.isArray(week.days) ? week.days : [];
    if (fromIdx >= days.length || toIdx >= days.length) return week;

    const contents = days.map((day, i) =>
      cloneDayContent(day, `week-${wIdx + 1}-content-${i + 1}`)
    );
    const [moved] = contents.splice(fromIdx, 1);
    contents.splice(toIdx, 0, moved);

    const nextDays: RecommendationDay[] = days.map((slot, i) => {
      const cleaned: RecommendationDay = { ...slot };
      CONTENT_KEYS.forEach((k) => {
        delete cleaned[k];
      });
      const slotId = slot?.slot_id || slot?.day_id || `week-${wIdx + 1}-day-${i + 1}`;
      return {
        ...cleaned,
        day_id: slotId,
        slot_id: slotId,
        day: RECOMMENDATION_WEEKDAYS[i] || slot?.day || `Gün ${i + 1}`,
        ...contents[i],
      };
    });

    return {
      ...week,
      days: nextDays,
    };
  });
}

export function moveExerciseInDay(
  weeks: RecommendationWeek[],
  weekIndex: number,
  dayIndex: number,
  fromExIdx: number,
  toExIdx: number
): RecommendationWeek[] {
  if (fromExIdx === toExIdx || weekIndex < 0 || weekIndex >= weeks.length) {
    return weeks;
  }

  return weeks.map((week, wIdx) => {
    if (wIdx !== weekIndex) return week;
    const days = Array.isArray(week.days) ? week.days : [];
    if (dayIndex < 0 || dayIndex >= days.length) return week;

    const targetDay = days[dayIndex];
    const exList = Array.isArray(targetDay?.exercises) ? [...targetDay.exercises] : [];
    if (
      fromExIdx < 0 ||
      toExIdx < 0 ||
      fromExIdx >= exList.length ||
      toExIdx >= exList.length
    ) {
      return week;
    }

    const [moved] = exList.splice(fromExIdx, 1);
    exList.splice(toExIdx, 0, moved);

    const nextDays = days.map((d, idx) =>
      idx === dayIndex ? { ...d, exercises: exList } : d
    );
    return { ...week, days: nextDays };
  });
}

export function updateExerciseSetsReps(
  weeks: RecommendationWeek[],
  weekIndex: number,
  dayIndex: number,
  exIndex: number,
  sets: number,
  reps: string
): RecommendationWeek[] {
  const safeSets = Math.max(1, Math.min(20, Math.round(sets) || 3));
  const safeReps = String(reps || '8-12').trim() || '8-12';

  return weeks.map((week, wIdx) => {
    if (wIdx !== weekIndex) return week;
    const days = Array.isArray(week.days) ? week.days : [];
    if (dayIndex < 0 || dayIndex >= days.length) return week;

    const nextDays = days.map((d, dIdx) => {
      if (dIdx !== dayIndex) return d;
      const exList = Array.isArray(d.exercises) ? d.exercises : [];
      const nextExList = exList.map((ex, eIdx) =>
        eIdx === exIndex ? { ...ex, sets: safeSets, reps: safeReps } : ex
      );
      return { ...d, exercises: nextExList };
    });

    return { ...week, days: nextDays };
  });
}

export function removeExerciseFromDay(
  weeks: RecommendationWeek[],
  weekIndex: number,
  dayIndex: number,
  exIndex: number
): RecommendationWeek[] {
  return weeks.map((week, wIdx) => {
    if (wIdx !== weekIndex) return week;
    const days = Array.isArray(week.days) ? week.days : [];
    if (dayIndex < 0 || dayIndex >= days.length) return week;

    const nextDays = days.map((d, dIdx) => {
      if (dIdx !== dayIndex) return d;
      const exList = Array.isArray(d.exercises) ? d.exercises : [];
      return {
        ...d,
        exercises: exList.filter((_, eIdx) => eIdx !== exIndex),
      };
    });

    return { ...week, days: nextDays };
  });
}

export function addExerciseToDay(
  weeks: RecommendationWeek[],
  weekIndex: number,
  dayIndex: number,
  exercise: RecommendationExercise
): RecommendationWeek[] {
  return weeks.map((week, wIdx) => {
    if (wIdx !== weekIndex) return week;
    const days = Array.isArray(week.days) ? week.days : [];
    if (dayIndex < 0 || dayIndex >= days.length) return week;

    const nextDays = days.map((d, dIdx) => {
      if (dIdx !== dayIndex) return d;
      const exList = Array.isArray(d.exercises) ? d.exercises : [];
      const incomingId = resolveRecExerciseId(exercise);
      const alreadyExists =
        incomingId.length > 0 && exList.some((ex) => resolveRecExerciseId(ex) === incomingId);
      if (alreadyExists) return d;
      return {
        ...d,
        exercises: [
          ...exList,
          {
            id: exercise.id || incomingId,
            name: resolveRecExerciseName(exercise),
            sets: Math.max(1, Math.min(20, Number(exercise.sets) || 3)),
            reps: String(exercise.reps || '8-12'),
          },
        ],
      };
    });

    return { ...week, days: nextDays };
  });
}

export function syncDayExercises(
  weeks: RecommendationWeek[],
  weekIndex: number,
  dayIndex: number,
  selectedExercises: readonly {
    id: string;
    canonical_exercise_id?: string | null;
    name: string;
  }[]
): RecommendationWeek[] {
  return weeks.map((week, wIdx) => {
    if (wIdx !== weekIndex) return week;
    const days = Array.isArray(week.days) ? week.days : [];
    if (dayIndex < 0 || dayIndex >= days.length) return week;

    const selectedById = new Map<
      string,
      { id: string; canonical_exercise_id?: string | null; name: string }
    >();
    const selectedIdSet = new Set<string>();
    for (const sel of selectedExercises) {
      const selId = String(sel.id || '').trim();
      const canonId = String(sel.canonical_exercise_id || '').trim();
      if (selId) {
        selectedIdSet.add(selId);
        selectedById.set(selId, sel);
      }
      if (canonId) {
        selectedIdSet.add(canonId);
        selectedById.set(canonId, sel);
      }
    }

    const nextDays = days.map((d, dIdx) => {
      if (dIdx !== dayIndex) return d;
      const exList = Array.isArray(d.exercises) ? d.exercises : [];
      const keptIds = new Set<string>();
      const keptExercises: RecommendationExercise[] = [];

      for (const existing of exList) {
        const existingId = resolveRecExerciseId(existing);
        if (!existingId || !selectedIdSet.has(existingId)) continue;
        keptIds.add(existingId);
        const matchedSel = selectedById.get(existingId);
        if (matchedSel?.id) keptIds.add(String(matchedSel.id));
        if (matchedSel?.canonical_exercise_id) keptIds.add(String(matchedSel.canonical_exercise_id));
        keptExercises.push(existing);
      }

      const appendedExercises: RecommendationExercise[] = [];
      for (const sel of selectedExercises) {
        const selId = String(sel.id || '').trim();
        const canonId = String(sel.canonical_exercise_id || '').trim();
        if ((selId && keptIds.has(selId)) || (canonId && keptIds.has(canonId))) {
          continue;
        }
        if (!selId && !canonId) continue;
        if (selId) keptIds.add(selId);
        if (canonId) keptIds.add(canonId);
        appendedExercises.push({
          id: selId || canonId,
          name: resolveRecExerciseName({ name: sel.name, id: selId || canonId }),
          sets: 3,
          reps: '8-12',
        });
      }

      return {
        ...d,
        exercises: [...keptExercises, ...appendedExercises],
      };
    });

    return { ...week, days: nextDays };
  });
}

// ─── Seans Türüne Göre Kas Grubu Eşleştirme & Sistem Önerisi Skorlama Motoru ───

export const SESSION_MUSCLE_MAP: Record<string, readonly string[]> = {
  push: ['Göğüs', 'Omuz', 'Triceps'],
  pull: ['Sırt', 'Biceps', 'Skapula'],
  legs: ['Quadriceps', 'Hamstring', 'Gluteus', 'Calf', 'Adductors'],
  lower: ['Quadriceps', 'Hamstring', 'Gluteus', 'Calf', 'Adductors'],
  upper: ['Göğüs', 'Sırt', 'Omuz', 'Biceps', 'Triceps', 'Rotatorlar', 'Skapula'],
  arms: ['Biceps', 'Triceps'],
  core: ['Core'],
  rotatorlar: ['Adductors', 'Rotatorlar'],
};

const KNOWN_DISPLAY_MUSCLES = [
  'Göğüs',
  'Sırt',
  'Omuz',
  'Biceps',
  'Triceps',
  'Quadriceps',
  'Hamstring',
  'Gluteus',
  'Calf',
  'Adductors',
  'Skapula',
  'Rotatorlar',
  'Core',
] as const;

const FOCUS_MUSCLE_ALIASES: [string, readonly string[]][] = [
  ['göğüs', ['Göğüs']],
  ['chest', ['Göğüs']],
  ['sırt', ['Sırt', 'Skapula']],
  ['lat', ['Sırt']],
  ['back', ['Sırt']],
  ['omuz', ['Omuz']],
  ['delt', ['Omuz']],
  ['shoulder', ['Omuz']],
  ['biceps', ['Biceps']],
  ['triceps', ['Triceps']],
  ['quad', ['Quadriceps']],
  ['hamstring', ['Hamstring']],
  ['glut', ['Gluteus']],
  ['kalça', ['Gluteus']],
  ['calf', ['Calf']],
  ['baldır', ['Calf']],
  ['adduct', ['Adductors']],
  ['iç bacak', ['Adductors']],
  ['bacak', ['Quadriceps', 'Hamstring', 'Gluteus', 'Calf', 'Adductors']],
  ['skapula', ['Skapula']],
  ['rotator', ['Rotatorlar']],
  ['core', ['Core']],
  ['karın', ['Core']],
];

const DETAILED_MUSCLE_EXPAND: Record<string, readonly string[]> = {
  göğüs: ['chest', 'upper_chest'],
  chest: ['chest', 'upper_chest'],
  upper_chest: ['chest', 'upper_chest'],
  sırt: ['lats', 'upper_back', 'traps', 'spinal_erectors', 'rear_delts'],
  lats: ['lats'],
  latissimus: ['lats'],
  kanat: ['lats'],
  upper_back: ['upper_back', 'rhomboids', 'middle_traps'],
  'üst sırt': ['upper_back'],
  traps: ['traps', 'upper_traps', 'middle_traps', 'lower_traps'],
  trapez: ['traps'],
  spinal_erectors: ['spinal_erectors'],
  bel: ['spinal_erectors'],
  omuz: ['front_delts', 'side_delts', 'rear_delts', 'rotator_cuff'],
  front_delts: ['front_delts'],
  'ön omuz': ['front_delts'],
  side_delts: ['side_delts'],
  'yan omuz': ['side_delts'],
  rear_delts: ['rear_delts'],
  'arka omuz': ['rear_delts'],
  rotator_cuff: ['rotator_cuff', 'infraspinatus', 'subscapularis', 'teres_minor'],
  rotatorlar: ['rotator_cuff'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  bacak: ['quadriceps', 'quads', 'hamstrings', 'glutes', 'calves', 'adductors'],
  quadriceps: ['quadriceps', 'quads'],
  quads: ['quadriceps', 'quads'],
  hamstring: ['hamstrings'],
  hamstrings: ['hamstrings'],
  gluteus: ['glutes', 'gluteus_maximus', 'gluteus_medius'],
  glutes: ['glutes', 'gluteus_maximus', 'gluteus_medius'],
  kalça: ['glutes'],
  calf: ['calves'],
  calves: ['calves'],
  baldır: ['calves'],
  adductors: ['adductors'],
  adductor: ['adductors'],
  'iç bacak': ['adductors'],
  core: ['core', 'abs', 'obliques'],
  karın: ['core', 'abs', 'obliques'],
  abs: ['core', 'abs'],
  forearms: ['forearms'],
};

function expandDetailedMuscleTokens(values: readonly string[] | undefined | null): Set<string> {
  const result = new Set<string>();
  for (const val of values ?? []) {
    const cleaned = fastLowerTR(String(val ?? '').trim()).replace(/\u0307/g, '');
    if (!cleaned) continue;
    result.add(cleaned);
    const expanded = DETAILED_MUSCLE_EXPAND[cleaned];
    if (expanded) {
      for (const token of expanded) result.add(token);
    }
  }
  return result;
}

function getExerciseDisplayGroups(ex: Exercise): string[] {
  const groups = Array.isArray(ex.display_muscle_groups)
    ? ex.display_muscle_groups.map((g) => String(g).trim()).filter(Boolean)
    : [];
  if (groups.length > 0) return groups;
  const fallback = [ex.muscle, ex.muscle_group]
    .map((g) => String(g ?? '').trim())
    .filter(Boolean);
  return [...new Set(fallback)];
}

export function resolveSessionTargetMuscles(
  dayType: string,
  dayFocus: string,
  existingExercises: ResolvedRecommendationExercise[],
  exercisesCatalog: Exercise[]
): string[] | null {
  const normalizedType = fastLowerTR(String(dayType ?? '').trim());

  if (
    normalizedType.includes('full body') ||
    normalizedType.includes('full_body') ||
    normalizedType.includes('tüm vücut') ||
    normalizedType.includes('custom') ||
    normalizedType.includes('özel')
  ) {
    return null;
  }

  const resolved: string[] = [];
  const pushAll = (items: readonly string[]) => {
    for (const m of items) {
      if (!resolved.includes(m)) resolved.push(m);
    }
  };

  if (normalizedType.includes('upper') || normalizedType.includes('üst vücut')) {
    pushAll(SESSION_MUSCLE_MAP.upper);
  } else if (
    normalizedType.includes('lower') ||
    normalizedType.includes('legs') ||
    normalizedType.includes('leg') ||
    normalizedType.includes('bacak') ||
    normalizedType.includes('alt vücut')
  ) {
    pushAll(SESSION_MUSCLE_MAP.legs);
  } else if (normalizedType.includes('push') || normalizedType.includes('itiş')) {
    pushAll(SESSION_MUSCLE_MAP.push);
  } else if (normalizedType.includes('pull') || normalizedType.includes('çekiş')) {
    pushAll(SESSION_MUSCLE_MAP.pull);
  } else if (normalizedType.includes('arms') || normalizedType.includes('kol')) {
    pushAll(SESSION_MUSCLE_MAP.arms);
  } else if (normalizedType.includes('rotator')) {
    pushAll(SESSION_MUSCLE_MAP.rotatorlar);
  } else if (normalizedType.includes('core') || normalizedType.includes('karın')) {
    pushAll(SESSION_MUSCLE_MAP.core);
  }

  if (resolved.length > 0) {
    return resolved;
  }

  // Tekil kas başlıkları veya odak metni (ör. "Göğüs & Triceps") üzerinden eşleştir
  const combinedHint = `${normalizedType} ${fastLowerTR(dayFocus)}`;
  for (const muscle of KNOWN_DISPLAY_MUSCLES) {
    if (combinedHint.includes(fastLowerTR(muscle))) {
      pushAll([muscle]);
    }
  }
  for (const [alias, mapped] of FOCUS_MUSCLE_ALIASES) {
    if (combinedHint.includes(alias)) {
      pushAll(mapped);
    }
  }
  if (resolved.length > 0) {
    return resolved;
  }

  // Son çare: gündeki mevcut hareketlerin katalog kas gruplarından çıkarım yap
  if (existingExercises.length > 0 && exercisesCatalog.length > 0) {
    const catalogById = new Map(exercisesCatalog.map((c) => [String(c.id), c]));
    for (const ex of existingExercises) {
      const cat = catalogById.get(String(ex.id));
      if (cat) {
        pushAll(getExerciseDisplayGroups(cat));
      }
    }
  }

  return resolved.length > 0 ? resolved : null;
}

export interface SessionCatalogCandidate {
  exercise: Exercise;
  isSystemRecommended: boolean;
  recommendationReason: string | null;
  score: number;
}

export function getSessionCatalogCandidates(params: {
  exercisesCatalog: Exercise[];
  existingIds: Set<string>;
  existingExercises?: ResolvedRecommendationExercise[];
  dayType: string;
  dayFocus?: string;
  query?: string;
  showAllMuscles?: boolean;
  expertData?: ExpertDataState | null;
  maxResults?: number;
}): { targetMuscles: string[] | null; candidates: SessionCatalogCandidate[] } {
  const {
    exercisesCatalog,
    existingIds,
    existingExercises = [],
    dayType,
    dayFocus = '',
    query = '',
    showAllMuscles = false,
    expertData = null,
    maxResults = 60,
  } = params;

  const targetMuscles = resolveSessionTargetMuscles(
    dayType,
    dayFocus,
    existingExercises,
    exercisesCatalog
  );
  const targetMuscleSet = targetMuscles ? new Set(targetMuscles) : null;
  const normalizedDayType = fastLowerTR(dayType);
  const isLegLikeSession =
    normalizedDayType.includes('leg') ||
    normalizedDayType.includes('lower') ||
    normalizedDayType.includes('bacak');

  const catalogById = new Map(exercisesCatalog.map((c) => [String(c.id), c]));
  const excludedIds = new Set<string>(Array.from(existingIds, (id) => String(id)));
  const existingFamilies = new Set<string>();

  for (const id of excludedIds) {
    const found = catalogById.get(id);
    if (found) {
      if (found.canonical_exercise_id) excludedIds.add(String(found.canonical_exercise_id));
      const family = String(found.analysis?.family ?? '').trim();
      if (family) existingFamilies.add(family);
    }
  }
  for (const ex of existingExercises) {
    const resolvedId = resolveRecExerciseId(ex);
    if (resolvedId) excludedIds.add(resolvedId);
    const found = catalogById.get(resolvedId);
    if (found) {
      if (found.canonical_exercise_id) excludedIds.add(String(found.canonical_exercise_id));
      const family = String(found.analysis?.family ?? '').trim();
      if (family) existingFamilies.add(family);
    }
  }

  const preferredIds = new Set((expertData?.preferred_exercise_ids ?? []).map(String));
  const avoidIds = new Set((expertData?.avoid_exercise_ids ?? []).map(String));
  const priorityTokenSet = expandDetailedMuscleTokens(expertData?.target_muscles?.priority_muscles);

  // Aktif salon ekipmanları
  let activeEquipment: string[] = [];
  if (expertData?.default_gym_id && Array.isArray(expertData.gyms)) {
    const matchedGym = expertData.gyms.find((g) => g.id === expertData.default_gym_id);
    if (matchedGym && Array.isArray(matchedGym.equipment)) {
      activeEquipment = matchedGym.equipment;
    }
  }
  if (activeEquipment.length === 0 && Array.isArray(expertData?.preferred_equipment)) {
    activeEquipment = expertData.preferred_equipment;
  }
  const availableEquipmentSet = new Set(activeEquipment.map((e) => String(e).toLowerCase()));

  // Aktif sakatlıklar & şiddetli DOMS kasları
  const blockedRawMuscles: string[] = [];
  for (const inj of expertData?.injuries ?? []) {
    if (inj && inj.is_active !== false && Number(inj.severity) >= 3 && inj.area) {
      blockedRawMuscles.push(String(inj.area));
    }
  }
  if (expertData?.doms_daily && typeof expertData.doms_daily === 'object') {
    const dateKeys = Object.keys(expertData.doms_daily).sort();
    const latestDate = dateKeys.length > 0 ? dateKeys[dateKeys.length - 1] : null;
    if (latestDate) {
      for (const entry of expertData.doms_daily[latestDate] ?? []) {
        if (entry && Number(entry.severity) >= 4 && entry.muscle_group) {
          blockedRawMuscles.push(String(entry.muscle_group));
        }
      }
    }
  }
  const blockedMuscleSet = expandDetailedMuscleTokens(blockedRawMuscles);

  const q = fastLowerTR(query.trim());

  const filtered = exercisesCatalog.filter((ex) => {
    const exId = String(ex.id);
    if (excludedIds.has(exId)) return false;
    if (ex.canonical_exercise_id && excludedIds.has(String(ex.canonical_exercise_id))) return false;

    if (!showAllMuscles && targetMuscleSet && targetMuscleSet.size > 0) {
      const displayGroups = getExerciseDisplayGroups(ex);
      const matchesMuscle = displayGroups.some((g) => targetMuscleSet.has(g));
      const deadliftException =
        isLegLikeSession && fastLowerTR(ex.name).includes('deadlift');
      if (!matchesMuscle && !deadliftException) return false;
    }

    if (q) {
      const displayGroups = getExerciseDisplayGroups(ex);
      const matchesQuery =
        fastLowerTR(ex.name).includes(q) ||
        fastLowerTR(ex.muscle).includes(q) ||
        fastLowerTR(ex.muscle_group).includes(q) ||
        displayGroups.some((g) => fastLowerTR(g).includes(q));
      if (!matchesQuery) return false;
    }

    return true;
  });

  const scored = filtered.map((ex) => {
    const exId = String(ex.id);
    const primary = (ex.analysis?.primary_muscles ?? []).map((m) => String(m).toLowerCase());
    const secondary = (ex.analysis?.secondary_muscles ?? []).map((m) => String(m).toLowerCase());
    const family = String(ex.analysis?.family ?? '').trim();
    const reqEquipment = Array.isArray(ex.analysis?.equipment)
      ? ex.analysis.equipment.map((e) => String(e).toLowerCase()).filter(Boolean)
      : [];

    const hasEquipmentConstraint = availableEquipmentSet.size > 0 && reqEquipment.length > 0 && !ex.bw;
    const isEquipmentCompatible =
      !hasEquipmentConstraint || reqEquipment.some((eq) => availableEquipmentSet.has(eq));

    const isAvoided = avoidIds.has(exId);
    const isBlockedByHealth =
      blockedMuscleSet.size > 0 && primary.some((m) => blockedMuscleSet.has(m));
    const isPreferred = preferredIds.has(exId);

    const priorityPrimaryHits = primary.filter((m) => priorityTokenSet.has(m)).length;
    const prioritySecondaryHits = secondary.filter((m) => priorityTokenSet.has(m)).length;

    let score = 0;
    if (!isEquipmentCompatible) score -= 30;
    if (isAvoided) score -= 50;
    if (isBlockedByHealth) score -= 35;
    if (isPreferred) score += 25;
    if (priorityPrimaryHits > 0) score += 18 * priorityPrimaryHits;
    if (prioritySecondaryHits > 0) score += 8 * prioritySecondaryHits;

    if (family) {
      score += existingFamilies.has(family) ? -15 : 10;
    }

    const loadMode = String(ex.analysis?.load_mode ?? '').toLowerCase();
    const category = String((ex.analysis as Record<string, unknown> | undefined)?.category ?? '').toLowerCase();
    if (loadMode === 'compound' || category === 'compound') {
      score += 4;
    }

    const canRecommend = !isAvoided && !isBlockedByHealth && isEquipmentCompatible && score >= 10;
    let reason: string | null = null;
    if (canRecommend) {
      if (isPreferred) reason = 'Tercih edilen';
      else if (priorityPrimaryHits > 0 || prioritySecondaryHits > 0) reason = 'Öncelikli kas';
      else reason = 'Seans uyumu';
    }

    return {
      exercise: ex,
      canRecommend,
      recommendationReason: reason,
      score,
    };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return compareTR(a.exercise.name, b.exercise.name);
  });

  let recommendedQuota = 5;
  const candidates: SessionCatalogCandidate[] = scored.slice(0, maxResults).map((item) => {
    const isSystemRecommended = item.canRecommend && recommendedQuota > 0;
    if (isSystemRecommended) recommendedQuota -= 1;
    return {
      exercise: item.exercise,
      isSystemRecommended,
      recommendationReason: isSystemRecommended ? item.recommendationReason : null,
      score: item.score,
    };
  });

  return { targetMuscles, candidates };
}

export const MUSCLE_KEY_TR_LABELS: Record<string, string> = {
  chest: 'Göğüs',
  upper_chest: 'Üst Göğüs',
  lats: 'Kanat',
  upper_back: 'Üst Sırt',
  traps: 'Trapez',
  upper_traps: 'Üst Trapez',
  middle_traps: 'Orta Trapez',
  mid_traps: 'Orta Trapez',
  lower_traps: 'Alt Trapez',
  rhomboids: 'Rhomboid',
  spinal_erectors: 'Bel',
  front_delts: 'Ön Omuz',
  side_delts: 'Yan Omuz',
  rear_delts: 'Arka Omuz',
  rotator_cuff: 'Rotator',
  infraspinatus: 'İnfraspinatus',
  subscapularis: 'Subskapularis',
  teres_minor: 'Teres Minor',
  serratus_anterior: 'Serratus Anterior',
  levator_scapulae: 'Levator Skapula',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Ön Kol',
  quadriceps: 'Quadriceps',
  quads: 'Quadriceps',
  hamstrings: 'Hamstring',
  glutes: 'Gluteus',
  gluteus_maximus: 'Gluteus Maximus',
  gluteus_medius: 'Gluteus Medius',
  calves: 'Calf',
  adductors: 'Adductor',
  hip_external_rotators: 'Kalça Dış Rotatör',
  hip_internal_rotators: 'Kalça İç Rotatör',
  core: 'Core',
  abs: 'Karın',
  obliques: 'Oblik',
};

function mapMuscleKeyToTurkish(rawKey: string): string {
  const cleaned = String(rawKey ?? '').trim();
  if (!cleaned) return '';
  const mapped = MUSCLE_KEY_TR_LABELS[cleaned.toLowerCase()];
  if (mapped) return mapped;
  return cleaned;
}

export function formatExerciseMuscleLabels(
  exercise?: Exercise | null,
  fallbackPrimary?: string[]
): { primary: string[]; secondary: string[] } {
  const rawPrimary = Array.isArray(exercise?.analysis?.primary_muscles)
    ? exercise.analysis.primary_muscles
    : [];
  const rawSecondary = Array.isArray(exercise?.analysis?.secondary_muscles)
    ? exercise.analysis.secondary_muscles
    : [];

  const primarySet = new Set<string>();
  const primary: string[] = [];

  for (const key of rawPrimary) {
    const label = mapMuscleKeyToTurkish(String(key));
    if (label && !primarySet.has(label)) {
      primarySet.add(label);
      primary.push(label);
    }
  }

  if (primary.length === 0) {
    const fallbacks =
      Array.isArray(fallbackPrimary) && fallbackPrimary.length > 0
        ? fallbackPrimary
        : exercise?.muscle
          ? [exercise.muscle]
          : exercise?.muscle_group
            ? [exercise.muscle_group]
            : [];
    for (const item of fallbacks) {
      const label = mapMuscleKeyToTurkish(String(item));
      if (label && !primarySet.has(label)) {
        primarySet.add(label);
        primary.push(label);
      }
    }
  }

  const secondarySet = new Set<string>();
  const secondary: string[] = [];
  for (const key of rawSecondary) {
    const label = mapMuscleKeyToTurkish(String(key));
    if (label && !primarySet.has(label) && !secondarySet.has(label)) {
      secondarySet.add(label);
      secondary.push(label);
    }
  }

  return { primary, secondary };
}

export function hasRequiredExpertPreferences(expertData?: ExpertDataState | null): boolean {
  if (!expertData) return false;
  const hasGymEquipment =
    Array.isArray(expertData.gyms) &&
    expertData.gyms.some((gym) => Array.isArray(gym?.equipment) && gym.equipment.length > 0);
  const hasPersonalEquipment =
    Array.isArray(expertData.preferred_equipment) && expertData.preferred_equipment.length > 0;
  return hasGymEquipment && hasPersonalEquipment;
}
