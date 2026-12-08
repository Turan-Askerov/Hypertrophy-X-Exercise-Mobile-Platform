import type { CustomDay } from '../types/program';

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

const TR_LOWER_MAP: Record<string, string> = {
  İ: 'i',
  I: 'ı',
  Ü: 'ü',
  Ğ: 'ğ',
  Ş: 'ş',
  Ö: 'ö',
  Ç: 'ç',
};

export function isRestDayLabel(value?: string | null): boolean {
  if (!value) return false;
  const text = value
    .replace(/[İIÜĞŞÖÇ]/g, (ch) => TR_LOWER_MAP[ch] ?? ch)
    .toLowerCase()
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
