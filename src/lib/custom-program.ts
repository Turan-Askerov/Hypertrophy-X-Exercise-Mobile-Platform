import type { CustomDay } from '../types/program';
import { fastLowerTR } from './tr-text.ts';

export const WEEKDAYS = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
] as const;

export type DashboardProgramDay = CustomDay & {
  exercises?: unknown[];
};

const REST_TOKENS = new Set([
  'dinlenme',
  'rest',
  'off',
  'tatil',
  'toparlanma',
  'recovery',
]);

// Standart Web / Uzman Önerisi Split (Özel programı olmayan veya yeni kayıt olan kullanıcılar için)
export const DEFAULT_WEEKLY_SCHEDULE: DashboardProgramDay[] = [
  { day: 'Pazartesi', type: 'Push Day', focus: 'Göğüs, Omuz, Triceps', isRest: false },
  { day: 'Salı', type: 'Pull Day', focus: 'Latissimus, Üst Sırt, Biceps', isRest: false },
  { day: 'Çarşamba', type: 'Dinlenme Günü', focus: 'Dinlenme & Toparlanma', isRest: true },
  { day: 'Perşembe', type: 'Push Day', focus: 'Göğüs, Omuz, Triceps', isRest: false },
  { day: 'Cuma', type: 'Legs Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf', isRest: false },
  { day: 'Cumartesi', type: 'Legs Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf', isRest: false },
  { day: 'Pazar', type: 'Pull Day', focus: 'Latissimus, Üst Sırt, Biceps', isRest: false },
];

export function isRestDayLabel(value?: string | null): boolean {
  if (!value) return false;
  const text = fastLowerTR(value)
    .replace(/[^a-z0-9ğüşıöç]/g, ' ')
    .trim();
  if (!text) return false;
  return text.split(/\s+/).some((token) => REST_TOKENS.has(token));
}

function parseRestFlag(record: Record<string, unknown>, typeText: string): boolean {
  const rawFlag = record.isRest !== undefined ? record.isRest : record.is_rest;
  if (typeof rawFlag === 'boolean') return rawFlag;
  if (rawFlag === 1 || rawFlag === '1' || rawFlag === 'true') return true;
  if (rawFlag === 0 || rawFlag === '0' || rawFlag === 'false') return false;
  return isRestDayLabel(typeText);
}

function normalizeCustomDay(rawDay: unknown, dayIndex: number): DashboardProgramDay {
  const weekday = WEEKDAYS[dayIndex % WEEKDAYS.length];
  if (!rawDay || typeof rawDay !== 'object' || Array.isArray(rawDay)) {
    return {
      day: weekday,
      type: 'Dinlenme',
      focus: 'Toparlanma',
      isRest: true,
    };
  }

  const record = rawDay as Record<string, unknown>;
  const rawType = typeof record.type === 'string' ? record.type : '';
  const rawFocus = typeof record.focus === 'string' ? record.focus : '';
  const isRest = parseRestFlag(record, rawType);

  const normalized: DashboardProgramDay = {
    day: weekday,
    type: isRest ? (rawType.trim() ? rawType : 'Dinlenme') : rawType,
    focus: isRest ? (rawFocus.trim() ? rawFocus : 'Toparlanma') : rawFocus,
    isRest,
  };

  if (Array.isArray(record.exercises) && record.exercises.length > 0) {
    normalized.exercises = record.exercises;
  }

  return normalized;
}

function toEditableCustomDay(day: DashboardProgramDay): CustomDay {
  return {
    day: day.day,
    type: day.type,
    focus: day.focus,
    isRest: day.isRest,
  };
}

const TRAINING_POSITION_PATTERNS: Record<number, readonly number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 5],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};

const DEFAULT_TRAINING_TEMPLATES: Record<number, readonly { type: string; focus: string }[]> = {
  1: [{ type: 'Full Body Day', focus: 'Tüm Vücut Bileşik Egzersizler' }],
  2: [
    { type: 'Upper Body Day', focus: 'Göğüs, Sırt, Omuz, Kollar' },
    { type: 'Lower Body Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf' },
  ],
  3: [
    { type: 'Push Day', focus: 'Göğüs, Omuz, Triceps' },
    { type: 'Pull Day', focus: 'Latissimus, Üst Sırt, Biceps' },
    { type: 'Legs Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf' },
  ],
  4: [
    { type: 'Upper Body Day', focus: 'Göğüs, Sırt, Omuz, Kollar' },
    { type: 'Lower Body Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf' },
    { type: 'Upper Body Day', focus: 'Göğüs, Sırt, Omuz, Kollar' },
    { type: 'Lower Body Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf' },
  ],
  5: [
    { type: 'Push Day', focus: 'Göğüs, Omuz, Triceps' },
    { type: 'Pull Day', focus: 'Latissimus, Üst Sırt, Biceps' },
    { type: 'Legs Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf' },
    { type: 'Upper Body Day', focus: 'Göğüs, Sırt, Omuz, Kollar' },
    { type: 'Lower Body Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf' },
  ],
  6: [
    { type: 'Push Day', focus: 'Göğüs, Omuz, Triceps' },
    { type: 'Pull Day', focus: 'Latissimus, Üst Sırt, Biceps' },
    { type: 'Legs Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf' },
    { type: 'Push Day', focus: 'Göğüs, Omuz, Triceps' },
    { type: 'Pull Day', focus: 'Latissimus, Üst Sırt, Biceps' },
    { type: 'Legs Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf' },
  ],
  7: [
    { type: 'Push Day', focus: 'Göğüs, Omuz, Triceps' },
    { type: 'Pull Day', focus: 'Latissimus, Üst Sırt, Biceps' },
    { type: 'Legs Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf' },
    { type: 'Push Day', focus: 'Göğüs, Omuz, Triceps' },
    { type: 'Pull Day', focus: 'Latissimus, Üst Sırt, Biceps' },
    { type: 'Legs Day', focus: 'Quadriceps, Hamstring, Gluteus, Calf' },
    { type: 'Core Day', focus: 'Karın, Oblikler, Stabilite' },
  ],
};

export function clampDaysPerWeek(daysPerWeek?: number | null): number | null {
  if (typeof daysPerWeek !== 'number' || !Number.isFinite(daysPerWeek)) {
    return null;
  }
  const rounded = Math.round(daysPerWeek);
  if (rounded < 1) return null;
  return Math.min(7, rounded);
}

/**
 * Backend `expert_system/recommendation.py` `_training_positions` ile birebir uyumlu
 * önerilen dinlenme günü indeksleri (0=Pazartesi .. 6=Pazar).
 */
export function getRecommendedRestIndices(daysPerWeek?: number | null): Set<number> {
  const clamped = clampDaysPerWeek(daysPerWeek);
  if (clamped === null) {
    return new Set([2]);
  }
  const training = new Set(TRAINING_POSITION_PATTERNS[clamped] ?? TRAINING_POSITION_PATTERNS[4]);
  const rest = new Set<number>();
  for (let i = 0; i < WEEKDAYS.length; i += 1) {
    if (!training.has(i)) rest.add(i);
  }
  return rest;
}

export function buildDefaultWeeklySchedule(daysPerWeek?: number | null): DashboardProgramDay[] {
  const clamped = clampDaysPerWeek(daysPerWeek);
  if (clamped === null) {
    return DEFAULT_WEEKLY_SCHEDULE.map((item) => ({ ...item }));
  }
  const trainingPositions = TRAINING_POSITION_PATTERNS[clamped] ?? TRAINING_POSITION_PATTERNS[4];
  const templates = DEFAULT_TRAINING_TEMPLATES[clamped] ?? DEFAULT_TRAINING_TEMPLATES[4];
  const slotMap = new Map<number, { type: string; focus: string }>();
  trainingPositions.forEach((pos, idx) => {
    slotMap.set(pos, templates[idx] ?? { type: 'Antrenman', focus: 'Genel Kuvvet & Hipertrofi' });
  });

  return WEEKDAYS.map((day, idx) => {
    const workout = slotMap.get(idx);
    if (!workout) {
      return {
        day,
        type: 'Dinlenme Günü',
        focus: 'Toparlanma ve Dinlenme',
        isRest: true,
      };
    }
    return {
      day,
      type: workout.type,
      focus: workout.focus,
      isRest: false,
    };
  });
}

function isDayRest(day?: DashboardProgramDay | CustomDay | null): boolean {
  if (!day) return true;
  return Boolean(day.isRest) || isRestDayLabel(day.type);
}

function exerciseCountOf(day?: DashboardProgramDay | null): number {
  return Array.isArray(day?.exercises) ? day.exercises.length : 0;
}

/**
 * Özel programda profil `days_per_week` hedefinden daha az dinlenme günü kalmışsa
 * (örn. geçmiş senkronizasyonların dinlenme günlerini ezmesi sonucu 0/7 dinlenme),
 * boş/egzersizsiz ve önerilen dinlenme slotlarını önceliklendirerek eksik dinlenme
 * günlerini güvenli şekilde tamamlar. Orijinal diziyi mutasyona uğratmaz.
 */
export function applyProfileRestDaysToCustomWeek(
  days: readonly DashboardProgramDay[],
  daysPerWeek?: number | null
): DashboardProgramDay[] {
  const normalized = WEEKDAYS.map((day, idx) => {
    const source = days[idx];
    if (!source) {
      return {
        day,
        type: 'Dinlenme Günü',
        focus: 'Toparlanma ve Dinlenme',
        isRest: true,
      };
    }
    return { ...source, day };
  });

  const clamped = clampDaysPerWeek(daysPerWeek);
  if (clamped === null || clamped >= WEEKDAYS.length) {
    return normalized;
  }

  const targetRestCount = WEEKDAYS.length - clamped;
  const existingRestCount = normalized.filter((d) => isDayRest(d)).length;
  let needed = targetRestCount - existingRestCount;
  if (needed <= 0) {
    return normalized;
  }

  const recommended = getRecommendedRestIndices(clamped);
  const nonRestIndicesDesc = WEEKDAYS.map((_, idx) => idx)
    .reverse()
    .filter((idx) => !isDayRest(normalized[idx]));

  const prioritized: number[] = [];
  const pushUnique = (idx: number) => {
    if (!prioritized.includes(idx)) prioritized.push(idx);
  };

  for (const idx of nonRestIndicesDesc) {
    if (recommended.has(idx) && exerciseCountOf(normalized[idx]) === 0) pushUnique(idx);
  }
  for (const idx of nonRestIndicesDesc) {
    if (exerciseCountOf(normalized[idx]) === 0) pushUnique(idx);
  }
  for (const idx of nonRestIndicesDesc) {
    if (recommended.has(idx)) pushUnique(idx);
  }
  for (const idx of nonRestIndicesDesc) {
    pushUnique(idx);
  }

  for (const idx of prioritized) {
    if (needed <= 0) break;
    normalized[idx] = {
      day: WEEKDAYS[idx],
      type: 'Dinlenme Günü',
      focus: 'Toparlanma ve Dinlenme',
      isRest: true,
      exercises: [],
    };
    needed -= 1;
  }

  return normalized;
}

/**
 * "Kendi Programını Yaz" ekranındaki tek tıkla "Profile Uydur" yardımcısı:
 * - Çok fazla antrenman günü varsa eksik dinlenme günlerini ekler.
 * - Çok az antrenman günü varsa önerilen antrenman slotlarını aktif eder.
 */
export function alignCustomWeekToProfileDays(
  days: readonly CustomDay[],
  daysPerWeek?: number | null
): CustomDay[] {
  const clamped = clampDaysPerWeek(daysPerWeek);
  const normalized = WEEKDAYS.map((day, idx) => ({
    day,
    type: days[idx]?.type ?? 'Dinlenme Günü',
    focus: days[idx]?.focus ?? 'Toparlanma ve Dinlenme',
    isRest: isDayRest(days[idx]),
  }));

  if (clamped === null) return normalized;

  const existingTrainingCount = normalized.filter((d) => !d.isRest).length;
  if (existingTrainingCount > clamped) {
    return applyProfileRestDaysToCustomWeek(normalized, clamped).map(toEditableCustomDay);
  }

  if (existingTrainingCount < clamped) {
    let needed = clamped - existingTrainingCount;
    const recommendedTraining = TRAINING_POSITION_PATTERNS[clamped] ?? TRAINING_POSITION_PATTERNS[4];
    const fallbackTemplate = buildDefaultWeeklySchedule(clamped);
    const orderedCandidates: number[] = [];
    for (const idx of recommendedTraining) {
      if (normalized[idx].isRest) orderedCandidates.push(idx);
    }
    for (let idx = 0; idx < WEEKDAYS.length; idx += 1) {
      if (normalized[idx].isRest && !orderedCandidates.includes(idx)) orderedCandidates.push(idx);
    }

    for (const idx of orderedCandidates) {
      if (needed <= 0) break;
      const tpl = fallbackTemplate[idx];
      normalized[idx] = {
        day: WEEKDAYS[idx],
        type: tpl && !tpl.isRest ? tpl.type : 'Push Day',
        focus: tpl && !tpl.isRest ? tpl.focus : 'Göğüs, Omuz, Triceps',
        isRest: false,
      };
      needed -= 1;
    }
  }

  return normalized;
}

export function cloneDefaultWeeklySchedule(): CustomDay[] {
  return DEFAULT_WEEKLY_SCHEDULE.map((item) => toEditableCustomDay(item));
}

export type ParsedCustomProgram = {
  weeks: CustomDay[][];
  firstWeekDashboardDays: DashboardProgramDay[];
  hasCustomProgram: boolean;
};

/**
 * Kullanıcının `custom_split` verisini (tek haftalık düz liste veya çok haftalık matris)
 * güvenli şekilde 7 günlük düzenlere dönüştürür; kayıt yoksa varsayılan planı döner.
 */
export function parseCustomProgramWeeks(rawSplit: unknown): ParsedCustomProgram {
  let parsed: unknown = rawSplit;

  if (typeof rawSplit === 'string') {
    const trimmed = rawSplit.trim();
    if (!trimmed) {
      const fallback = cloneDefaultWeeklySchedule();
      return { weeks: [fallback], firstWeekDashboardDays: fallback, hasCustomProgram: false };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      const fallback = cloneDefaultWeeklySchedule();
      return { weeks: [fallback], firstWeekDashboardDays: fallback, hasCustomProgram: false };
    }
  }

  if (Array.isArray(parsed) && parsed.length > 0) {
    const rawWeeks: unknown[][] = Array.isArray(parsed[0])
      ? parsed.filter((w): w is unknown[] => Array.isArray(w) && w.length >= WEEKDAYS.length)
      : parsed.length >= WEEKDAYS.length
      ? [parsed]
      : [];

    if (rawWeeks.length > 0) {
      const normalizedDashboardWeeks = rawWeeks.map((week) =>
        WEEKDAYS.map((_, idx) => normalizeCustomDay(week[idx], idx)),
      );
      return {
        weeks: normalizedDashboardWeeks.map((week) => week.map(toEditableCustomDay)),
        firstWeekDashboardDays: normalizedDashboardWeeks[0],
        hasCustomProgram: true,
      };
    }
  }

  const fallback = cloneDefaultWeeklySchedule();
  return {
    weeks: [fallback],
    firstWeekDashboardDays: fallback,
    hasCustomProgram: false,
  };
}
