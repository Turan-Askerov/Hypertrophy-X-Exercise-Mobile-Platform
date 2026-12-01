import type {
  ExpertRecommendation,
  RecommendationDay,
  RecommendationExercise,
  RecommendationWeek,
} from '../types/expert';
import type { Workout } from '../types/workout';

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

  const safeWeekIdx = Math.max(0, Math.trunc(weekIndex) || 0);
  const weekMonday = startOfDay(genMonday);
  weekMonday.setDate(genMonday.getDate() + safeWeekIdx * 7);

  let userRegDate: Date | null = null;
  if (userCreatedAt) {
    const parsed = new Date(userCreatedAt);
    if (!Number.isNaN(parsed.getTime())) userRegDate = startOfDay(parsed);
  }

  return {
    today,
    genDateDay,
    genMonday,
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
  return Math.max(0, Math.min(weeks.length - 1, elapsed >= 0 ? elapsed : 0));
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
