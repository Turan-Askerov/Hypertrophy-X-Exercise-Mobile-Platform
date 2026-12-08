import type { Exercise } from '../types/exercise';
import type { CustomDay } from '../types/program';
import type { User } from '../types/user';
import { parseCustomProgramWeeks } from './custom-program.ts';

/**
 * GELECEK PLANI (Seçenek 2 — Backend Merkezileştirme):
 * Şu an Web (`frontend/index.html` -> `calculateUserRpgState` / `calculateWeeklySplitStreak`)
 * ve Mobil (`src/lib/rpg.ts`) aynı RPG/XP/Seri kurallarını istemci tarafında eşzamanlı
 * hesaplamaktadır (`docs/PORTING_MAP.md` ve `docs/YOL_HARITASI.md` içinde de kayıtlıdır).
 *
 * İleride:
 * 1. RPG puanlama, kalibrasyon, seviye eşikleri veya kırmızı kartlı seri kuralları sık
 *    değişecekse ya da liderlik tablosu / sunucu doğrulaması gerekecekse,
 * 2. FastAPI backend üzerinde ortak bir `/api/rpg` (veya `/api/user` yanıtında `rpg_state`)
 *    endpoint'i açılıp **hem Web hem Mobil** tek merkezden beslenmelidir.
 * 3. Streak ("kırmızı kart") hesabı kullanıcının yerel gece yarısına bağlı olduğu için,
 *    backend hesaplamasında istemciden `tz` / yerel tarih bilgisi gönderilmelidir.
 */

export const RPG_REQUIRED_MUSCLES = [
  'Göğüs',
  'Üst Sırt',
  'Omuz',
  'Alt Sırt',
  'Biceps',
  'Triceps',
  'Quadriceps',
  'Hamstring',
  'Glute',
  'Calf',
] as const;

export const RPG_LEVEL_THRESHOLDS = [0, 500, 1000, 5000, 15000, 35000, 75000] as const;

export const RPG_LEVEL_TITLES = [
  'Yok',
  'Çaylak',
  'Demir Bükücü',
  'Çelik İradesi',
  'Spartalı',
  'Titan',
  'Yarı Tanrı',
  'Olimposlu',
] as const;

const COMPOUND_KEYWORDS = [
  'bench',
  'squat',
  'deadlift',
  'overhead',
  'row',
  'dip',
  'bulgarian',
  'pull ups',
  'chin ups',
] as const;

const PRIMARY_TO_RPG_MUSCLE: Record<string, string> = {
  chest: 'Göğüs',
  gogus: 'Göğüs',
  'göğüs': 'Göğüs',
  upper_chest: 'Göğüs',
  lower_chest: 'Göğüs',
  lats: 'Üst Sırt',
  upper_back: 'Üst Sırt',
  traps: 'Üst Sırt',
  upper_traps: 'Üst Sırt',
  mid_traps: 'Üst Sırt',
  middle_traps: 'Üst Sırt',
  lower_traps: 'Üst Sırt',
  rhomboids: 'Üst Sırt',
  kanat: 'Üst Sırt',
  'üst sırt': 'Üst Sırt',
  'ust sirt': 'Üst Sırt',
  back: 'Üst Sırt',
  sirt: 'Üst Sırt',
  'sırt': 'Üst Sırt',
  spinal_erectors: 'Alt Sırt',
  lower_back: 'Alt Sırt',
  erector_spinae: 'Alt Sırt',
  erectors: 'Alt Sırt',
  bel: 'Alt Sırt',
  'alt sırt': 'Alt Sırt',
  'alt sirt': 'Alt Sırt',
  rear_delts: 'Omuz',
  side_delts: 'Omuz',
  front_delts: 'Omuz',
  shoulders: 'Omuz',
  shoulder: 'Omuz',
  omuz: 'Omuz',
  delts: 'Omuz',
  quadriceps: 'Quadriceps',
  quads: 'Quadriceps',
  bacak: 'Quadriceps',
  'ön bacak': 'Quadriceps',
  'on bacak': 'Quadriceps',
  hamstrings: 'Hamstring',
  hamstring: 'Hamstring',
  'arka bacak': 'Hamstring',
  glutes: 'Glute',
  glute: 'Glute',
  kalca: 'Glute',
  'kalça': 'Glute',
  gluteus: 'Glute',
  gluteus_maximus: 'Glute',
  gluteus_medius: 'Glute',
  calves: 'Calf',
  calf: 'Calf',
  baldir: 'Calf',
  'baldır': 'Calf',
  biceps: 'Biceps',
  pazu: 'Biceps',
  kol: 'Biceps',
  triceps: 'Triceps',
  'arka kol': 'Triceps',
};

const LOWER_BACK_NAME_KEYWORDS = [
  'deadlift',
  'hyperextension',
  'back extension',
  'good morning',
  'erector',
] as const;

const FALLBACK_NAME_MUSCLE_RULES: readonly {
  keywords: readonly string[];
  muscles: readonly string[];
  extraMatch?: (exName: string) => boolean;
}[] = [
  { keywords: ['deadlift'], muscles: ['Alt Sırt', 'Hamstring', 'Glute'] },
  {
    keywords: ['hyperextension', 'back extension', 'good morning', 'erector', 'alt sirt'],
    muscles: ['Alt Sırt'],
    extraMatch: (exName) => exName.includes('bel') && !exName.includes('bell'),
  },
  { keywords: ['squat'], muscles: ['Quadriceps', 'Glute', 'Alt Sırt'] },
  { keywords: ['leg press', 'leg extension'], muscles: ['Quadriceps'] },
  { keywords: ['hamstring', 'leg curl', 'romanian', 'rdl'], muscles: ['Hamstring'] },
  {
    keywords: ['glute', 'hip thrust', 'kickback', 'abduction', 'bulgarian', 'lunge'],
    muscles: ['Glute'],
  },
  { keywords: ['calf', 'calves', 'baldir'], muscles: ['Calf'] },
  { keywords: ['chest', 'bench', 'fly', 'gogus'], muscles: ['Göğüs'] },
  {
    keywords: [
      'lat',
      'row',
      'pulldown',
      'pull up',
      'chin up',
      'shrug',
      'face pull',
      'ust sirt',
      'back',
      'sirt',
    ],
    muscles: ['Üst Sırt'],
  },
  { keywords: ['shoulder', 'lateral raise', 'overhead', 'military', 'omuz'], muscles: ['Omuz'] },
  { keywords: ['triceps', 'pushdown', 'skull crusher', 'dips', 'arka kol'], muscles: ['Triceps'] },
  { keywords: ['biceps', 'curl', 'pazu'], muscles: ['Biceps'] },
];

export type RpgTimelinePoint = {
  date: string;
  sessionPoints: number;
  cumulativeXP: number;
};

export type RpgState = {
  isCalibrationComplete: boolean;
  completedCount: number;
  totalRequired: number;
  calibrationPercent: number;
  totalXP: number;
  currentLevel: number;
  levelTitle: string;
  nextLevelTitle: string;
  prevTarget: number;
  nextTarget: number;
  xpInCurrentLevel: number;
  levelSize: number;
  progressPercent: number;
  xpLeft: number;
  streakWeeks: number;
  lastWorkoutGain: number;
  timeline: RpgTimelinePoint[];
};

export type RpgUserLike = Pick<
  User,
  'created_at' | 'updated_at' | 'custom_split' | 'dashboard_preferences'
> & {
  custom_program_updated_at?: string | null;
};

export type CalculateRpgStateInput = {
  workouts: readonly unknown[];
  exercises?: readonly Partial<Exercise>[];
  user?: RpgUserLike | null;
  expertRecommendation?: unknown;
  splitMode?: 'custom' | 'expert';
  now?: Date;
};

type SplitDayLike = {
  type?: unknown;
  session_type?: unknown;
  isRest?: unknown;
  is_rest?: unknown;
};

type ExpertRecommendationLike = {
  generated_at?: unknown;
  weeks?: { days?: SplitDayLike[] }[];
};

const TR_TO_ASCII_LOWER: Record<string, string> = {
  İ: 'i',
  I: 'i',
  ı: 'i',
  Ü: 'u',
  ü: 'u',
  Ğ: 'g',
  ğ: 'g',
  Ş: 's',
  ş: 's',
  Ö: 'o',
  ö: 'o',
  Ç: 'c',
  ç: 'c',
};

/** Türkçe karakterleri normalize ederek büyük/küçük harf duyarsız karşılaştırma anahtarı üretir. */
export function normalizeRpgText(value: unknown): string {
  return String(value ?? '')
    .replace(/[İIıÜüĞğŞşÖöÇç]/g, (ch) => TR_TO_ASCII_LOWER[ch] ?? ch)
    .toLowerCase();
}

const RPG_REQUIRED_MUSCLES_NORMALIZED = RPG_REQUIRED_MUSCLES.map((label) => ({
  label,
  norm: normalizeRpgText(label),
}));

/** ISO tarih metnini veya yerel Date nesnesini `YYYY-MM-DD` biçimine normalize eder. */
export function normalizeRpgDateStr(rawDate: unknown): string {
  if (rawDate === null || rawDate === undefined || rawDate === '') return '';
  if (!(rawDate instanceof Date)) {
    const trimmed = String(rawDate).trim();
    if (trimmed.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      return trimmed.slice(0, 10);
    }
  }
  const parsed = rawDate instanceof Date ? rawDate : new Date(String(rawDate));
  if (Number.isNaN(parsed.getTime())) {
    return typeof rawDate === 'string' ? rawDate.trim() : '';
  }
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toLocalMidnight(rawDate: unknown): Date | null {
  if (!rawDate) return null;
  const d = rawDate instanceof Date ? new Date(rawDate.getTime()) : new Date(String(rawDate));
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(0, 0, 0, 0);
  return d;
}

function getMondayOfWeek(localMidnight: Date): Date {
  const dayOffset = localMidnight.getDay() === 0 ? 6 : localMidnight.getDay() - 1;
  const monday = new Date(localMidnight);
  monday.setDate(localMidnight.getDate() - dayOffset);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function weeksBetweenMondays(laterMonday: Date, earlierMonday: Date): number {
  const laterUtc = Date.UTC(laterMonday.getFullYear(), laterMonday.getMonth(), laterMonday.getDate());
  const earlierUtc = Date.UTC(
    earlierMonday.getFullYear(),
    earlierMonday.getMonth(),
    earlierMonday.getDate(),
  );
  return Math.floor(Math.round((laterUtc - earlierUtc) / 86_400_000) / 7);
}

function parseDashboardPreferences(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }
  return {};
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function parseWorkoutExercises(rawExercises: unknown): Record<string, unknown>[] {
  let list: unknown = rawExercises;
  if (typeof rawExercises === 'string') {
    try {
      list = JSON.parse(rawExercises);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object');
}

interface CatalogLookupMaps {
  byId: Map<string | number, Partial<Exercise>>;
  byName: Map<string, Partial<Exercise>>;
}

function buildCatalogLookupMaps(catalog: readonly Partial<Exercise>[]): CatalogLookupMaps {
  const byId = new Map<string | number, Partial<Exercise>>();
  const byName = new Map<string, Partial<Exercise>>();
  for (const item of catalog) {
    if (item.id !== undefined && item.id !== null) {
      byId.set(item.id, item);
    }
    if (typeof item.name === 'string' && item.name.length > 0 && !byName.has(item.name)) {
      byName.set(item.name, item);
    }
  }
  return { byId, byName };
}

function findCatalogExercise(
  maps: CatalogLookupMaps,
  ex: Record<string, unknown>,
): Partial<Exercise> | undefined {
  if (ex.canonical_exercise_id !== undefined && ex.canonical_exercise_id !== null) {
    const match = maps.byId.get(ex.canonical_exercise_id as string | number);
    if (match) return match;
  }
  if (ex.exercise_id !== undefined && ex.exercise_id !== null) {
    const match = maps.byId.get(ex.exercise_id as string | number);
    if (match) return match;
  }
  if (typeof ex.exercise_name === 'string') {
    const match = maps.byName.get(ex.exercise_name);
    if (match) return match;
  }
  if (typeof ex.name === 'string') {
    const match = maps.byName.get(ex.name);
    if (match) return match;
  }
  return undefined;
}

function extractMuscleArray(
  ex: Record<string, unknown>,
  catalogExercise: Partial<Exercise> | undefined,
  key: 'primary_muscles' | 'secondary_muscles',
): unknown[] {
  const exAnalysis = asRecord(ex.analysis);
  const direct = exAnalysis[key] ?? ex[key] ?? catalogExercise?.analysis?.[key];
  if (Array.isArray(direct)) return direct;
  if (key === 'primary_muscles' && Array.isArray((catalogExercise as Record<string, unknown> | undefined)?.primary_muscles)) {
    return (catalogExercise as Record<string, unknown>).primary_muscles as unknown[];
  }
  if (key === 'secondary_muscles' && Array.isArray((catalogExercise as Record<string, unknown> | undefined)?.secondary_muscles)) {
    return (catalogExercise as Record<string, unknown>).secondary_muscles as unknown[];
  }
  return [];
}

function resolveExerciseMuscles(
  ex: Record<string, unknown>,
  catalogExercise: Partial<Exercise> | undefined,
  preNormalizedName?: string,
): Set<string> {
  const matched = new Set<string>();
  const muscle = String(ex.muscle_group ?? ex.muscle ?? '');
  const exName = preNormalizedName ?? normalizeRpgText(ex.exercise_name ?? ex.name ?? '');

  for (const primary of extractMuscleArray(ex, catalogExercise, 'primary_muscles')) {
    const mapped = PRIMARY_TO_RPG_MUSCLE[String(primary ?? '').toLowerCase()];
    if (mapped) matched.add(mapped);
  }

  for (const secondary of extractMuscleArray(ex, catalogExercise, 'secondary_muscles')) {
    const secKey = String(secondary ?? '').toLowerCase();
    if (secKey === 'spinal_erectors' || secKey === 'lower_back' || secKey === 'erector_spinae') {
      matched.add('Alt Sırt');
    }
  }

  const normMuscle = normalizeRpgText(muscle);
  for (const required of RPG_REQUIRED_MUSCLES_NORMALIZED) {
    if (normMuscle === required.norm || normMuscle.includes(required.norm)) {
      matched.add(required.label);
    }
  }

  const isBelKeyword = exName.includes('bel') && !exName.includes('bell');
  if (
    (normMuscle === 'sirt' || normMuscle === 'back' || normMuscle.includes('sirt')) &&
    !matched.has('Üst Sırt') &&
    !matched.has('Alt Sırt')
  ) {
    const isLowerBack =
      isBelKeyword || LOWER_BACK_NAME_KEYWORDS.some((kw) => exName.includes(kw));
    matched.add(isLowerBack ? 'Alt Sırt' : 'Üst Sırt');
  }

  if (matched.size === 0) {
    for (const rule of FALLBACK_NAME_MUSCLE_RULES) {
      if (rule.keywords.some((kw) => exName.includes(kw)) || rule.extraMatch?.(exName)) {
        for (const target of rule.muscles) matched.add(target);
        break;
      }
    }
  }

  return matched;
}

function parseFiniteFloat(value: unknown): number {
  const n = Number.parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : 0;
}

function parsePositiveInt(value: unknown, fallback: number): number {
  const n = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(n) && n !== 0 ? n : fallback;
}

function extractExerciseSets(ex: Record<string, unknown>): { weight_kg: number; reps: number }[] {
  const rawSetsData = Array.isArray(ex.sets_data) && ex.sets_data.length > 0
    ? ex.sets_data
    : Array.isArray(ex.sets) && ex.sets.length > 0
    ? ex.sets
    : null;

  if (rawSetsData) {
    return rawSetsData.map((raw) => {
      const s = asRecord(raw);
      return {
        weight_kg: parseFiniteFloat(s.weight_kg ?? s.weight),
        reps: parseFiniteFloat(s.reps),
      };
    });
  }

  const count = Math.max(1, parsePositiveInt(ex.sets, 1));
  const fallbackWeight = parseFiniteFloat(ex.weight ?? ex.weight_kg);
  const fallbackReps = parsePositiveInt(ex.reps, 10);
  return Array.from({ length: count }, () => ({
    weight_kg: fallbackWeight,
    reps: fallbackReps,
  }));
}

function getSplitDaysForWeekMonday(
  weekMonday: Date,
  mode: 'custom' | 'expert',
  customWeeks: CustomDay[][] | null,
  customAnchorMonday: Date | null,
  expertRec: ExpertRecommendationLike | null,
  expertGenMonday: Date | null,
  todayMonday: Date,
): SplitDayLike[] {
  const getCustomDays = (): SplitDayLike[] => {
    if (!customWeeks || customWeeks.length === 0) return [];
    const elapsed = weeksBetweenMondays(weekMonday, customAnchorMonday ?? todayMonday);
    const idx = elapsed >= 0 ? elapsed % customWeeks.length : 0;
    return Array.isArray(customWeeks[idx]) ? customWeeks[idx] : [];
  };

  const getExpertDays = (): SplitDayLike[] => {
    if (!expertRec || !Array.isArray(expertRec.weeks) || expertRec.weeks.length === 0) return [];
    const elapsed = weeksBetweenMondays(weekMonday, expertGenMonday ?? todayMonday);
    const idx = Math.max(0, Math.min(expertRec.weeks.length - 1, elapsed >= 0 ? elapsed : 0));
    return Array.isArray(expertRec.weeks[idx]?.days) ? expertRec.weeks[idx].days : [];
  };

  if (mode === 'custom') {
    const custom = getCustomDays();
    return custom.length > 0 ? custom : getExpertDays();
  }
  const expert = getExpertDays();
  return expert.length > 0 ? expert : getCustomDays();
}

function evaluateWeekRedCards(
  weekMonday: Date,
  daysList: readonly SplitDayLike[],
  sessionDates: ReadonlySet<string>,
  userRegDate: Date | null,
  programGenDate: Date | null,
  today: Date,
  isCurrentWeek: boolean,
): {
  hasMissed: boolean;
  completedWorkoutsCount: number;
  allDaysBeforeProgram: boolean;
} {
  let hasMissed = false;
  let completedWorkoutsCount = 0;
  let allDaysBeforeProgram = true;

  for (let i = 0; i < 7; i++) {
    const d = new Date(weekMonday);
    d.setDate(weekMonday.getDate() + i);
    d.setHours(0, 0, 0, 0);

    const isPast = d.getTime() < today.getTime();
    const dateStr = normalizeRpgDateStr(d);

    const dayData = daysList[i] ?? { type: 'Rest Day', isRest: true };
    const rawWorkoutType = String(dayData.type ?? dayData.session_type ?? 'Dinlenme');
    const isRest =
      Boolean(dayData.isRest ?? dayData.is_rest) ||
      rawWorkoutType.toLowerCase().includes('rest') ||
      rawWorkoutType.toLowerCase().includes('dinlenme');

    const hasWorkout = sessionDates.has(dateStr);
    const isBeforeProgram = isCurrentWeek
      ? Boolean(programGenDate && d.getTime() < programGenDate.getTime())
      : Boolean(
          (programGenDate && d.getTime() < programGenDate.getTime()) ||
            (userRegDate && d.getTime() < userRegDate.getTime()),
        );

    if (!isBeforeProgram) {
      allDaysBeforeProgram = false;
    }
    if (hasWorkout) {
      completedWorkoutsCount++;
    }
    if (!isRest && !hasWorkout && !isBeforeProgram && isPast) {
      hasMissed = true;
    }
  }

  return { hasMissed, completedWorkoutsCount, allDaysBeforeProgram };
}

/**
 * Web'deki `calculateWeeklySplitStreak` + `evaluateWeekRedCards` ile birebir uyumlu
 * haftalık split devamlılık ("kırmızı kart") serisini hesaplar.
 */
export function calculateWeeklySplitStreak(input: {
  workouts: readonly unknown[];
  user?: RpgUserLike | null;
  expertRecommendation?: unknown;
  splitMode?: 'custom' | 'expert';
  now?: Date;
}): number {
  const workouts = Array.isArray(input.workouts) ? input.workouts : [];
  if (workouts.length === 0) return 0;

  const today = toLocalMidnight(input.now ?? new Date()) ?? new Date();
  today.setHours(0, 0, 0, 0);
  const currentMonday = getMondayOfWeek(today);

  const sessionDates = new Set<string>();
  for (const w of workouts) {
    const dateStr = normalizeRpgDateStr(asRecord(w).date);
    if (dateStr) sessionDates.add(dateStr);
  }

  const prefs = parseDashboardPreferences(input.user?.dashboard_preferences);
  const mode: 'custom' | 'expert' =
    input.splitMode ??
    (prefs.selectedSplitMode === 'expert' || prefs.selected_split_mode === 'expert'
      ? 'expert'
      : 'custom');

  const parsedCustom = parseCustomProgramWeeks(input.user?.custom_split);
  const customWeeks = parsedCustom.hasCustomProgram ? parsedCustom.weeks : null;
  const customAnchorDate =
    toLocalMidnight(prefs.custom_program_updated_at) ??
    toLocalMidnight(input.user?.custom_program_updated_at) ??
    toLocalMidnight(input.user?.updated_at) ??
    toLocalMidnight(input.user?.created_at);

  const rawExpertRec = input.expertRecommendation ?? prefs.expert_recommendation;
  const expertRec =
    rawExpertRec && typeof rawExpertRec === 'object' && Array.isArray((rawExpertRec as ExpertRecommendationLike).weeks)
      ? (rawExpertRec as ExpertRecommendationLike)
      : null;

  const userRegDate = toLocalMidnight(input.user?.created_at);
  const programGenDate =
    mode === 'expert' && expertRec?.generated_at ? toLocalMidnight(expertRec.generated_at) : null;
  const customAnchorMonday = customAnchorDate ? getMondayOfWeek(customAnchorDate) : currentMonday;
  const expertGenMonday = expertRec
    ? getMondayOfWeek(toLocalMidnight(expertRec.generated_at) ?? userRegDate ?? today)
    : null;

  const curDays = getSplitDaysForWeekMonday(
    currentMonday,
    mode,
    customWeeks,
    customAnchorMonday,
    expertRec,
    expertGenMonday,
    currentMonday,
  );
  const curWeekResult = evaluateWeekRedCards(
    currentMonday,
    curDays,
    sessionDates,
    userRegDate,
    programGenDate,
    today,
    true,
  );

  // KULLANICI KURALI: İçinde bulunulan haftada tek bir kırmızı kart bile varsa seri sıfırlanır.
  if (curWeekResult.hasMissed) {
    return 0;
  }

  let pastCleanWeeks = 0;
  for (let w = 1; w <= 52; w++) {
    const pastMonday = new Date(currentMonday);
    pastMonday.setDate(currentMonday.getDate() - w * 7);

    const pastDays = getSplitDaysForWeekMonday(
      pastMonday,
      mode,
      customWeeks,
      customAnchorMonday,
      expertRec,
      expertGenMonday,
      currentMonday,
    );
    const pastResult = evaluateWeekRedCards(
      pastMonday,
      pastDays,
      sessionDates,
      userRegDate,
      programGenDate,
      today,
      false,
    );

    if (pastResult.allDaysBeforeProgram || pastResult.hasMissed || pastResult.completedWorkoutsCount === 0) {
      break;
    }
    pastCleanWeeks++;
  }

  return curWeekResult.completedWorkoutsCount > 0 ? pastCleanWeeks + 1 : pastCleanWeeks;
}

/**
 * Web'deki `calculateUserRpgState` algoritması ile birebir uyumlu RPG seviye,
 * 10 ana kas grubu kalibrasyonu, XP ilerlemesi ve haftalık split serisini hesaplar.
 */
export function calculateRpgState(input: CalculateRpgStateInput): RpgState {
  const workouts = Array.isArray(input.workouts) ? input.workouts : [];
  const catalog = Array.isArray(input.exercises) ? input.exercises : [];
  const catalogMaps = buildCatalogLookupMaps(catalog);

  const sorted = workouts
    .map((w) => {
      const rec = asRecord(w);
      const t = new Date(String(rec.date ?? '')).getTime();
      return {
        workout: rec,
        time: Number.isNaN(t) ? 0 : t,
        id: Number(rec.id) || 0,
      };
    })
    .sort((a, b) => (a.time !== b.time ? a.time - b.time : a.id - b.id));

  const completedMusclesSet = new Set<string>();
  const baselines: Record<string, number> = {};
  const timeline: RpgTimelinePoint[] = [];
  const muscleCache = new Map<string, Set<string>>();
  let runningTotalXP = 0;
  let lastWorkoutGain = 0;
  let calibrationUnlocked = false;

  for (const item of sorted) {
    const workout = item.workout;
    let sessionPoints = 0;
    const exercises = parseWorkoutExercises(workout.exercises);
    const wasCalibrationCompleteBeforeThisWorkout =
      calibrationUnlocked || completedMusclesSet.size >= RPG_REQUIRED_MUSCLES.length;

    for (const ex of exercises) {
      const exName = normalizeRpgText(ex.exercise_name ?? ex.name ?? '');
      const catalogExercise = findCatalogExercise(catalogMaps, ex);
      const hasInlineMuscles =
        ex.analysis !== undefined ||
        ex.primary_muscles !== undefined ||
        ex.secondary_muscles !== undefined;
      let matchedMuscles: Set<string>;
      if (hasInlineMuscles) {
        matchedMuscles = resolveExerciseMuscles(ex, catalogExercise, exName);
      } else {
        const muscleKey = `${exName}\0${String(ex.muscle_group ?? ex.muscle ?? '')}\0${String(catalogExercise?.id ?? '')}`;
        const cached = muscleCache.get(muscleKey);
        if (cached) {
          matchedMuscles = cached;
        } else {
          matchedMuscles = resolveExerciseMuscles(ex, catalogExercise, exName);
          muscleCache.set(muscleKey, matchedMuscles);
        }
      }
      const isCompound =
        COMPOUND_KEYWORDS.some((kw) => exName.includes(kw)) && !exName.includes('incline');
      const basePoints = isCompound ? 10 : 5;
      const multiplier = isCompound ? 1.2 : 1.5;
      const setsList = extractExerciseSets(ex);

      let hasValidSet = false;
      for (const s of setsList) {
        if (s.reps > 0 || s.weight_kg > 0) {
          hasValidSet = true;
          if (s.weight_kg > 0 && baselines[exName] === undefined) {
            baselines[exName] = s.weight_kg;
          }

          let pointsForSet = basePoints;
          if (
            s.weight_kg > 0 &&
            baselines[exName] > 0 &&
            s.weight_kg >= baselines[exName] * 1.05
          ) {
            pointsForSet = basePoints * multiplier;
          }
          sessionPoints += pointsForSet;
        }
      }

      if (!hasValidSet && setsList.length > 0) {
        hasValidSet = true;
        sessionPoints += 5;
      }

      if (hasValidSet) {
        for (const muscleName of matchedMuscles) {
          completedMusclesSet.add(muscleName);
        }
      }
    }

    if (completedMusclesSet.size >= RPG_REQUIRED_MUSCLES.length) {
      calibrationUnlocked = true;
    }

    if (wasCalibrationCompleteBeforeThisWorkout) {
      runningTotalXP += sessionPoints;
      const roundedSession = Math.round(sessionPoints);
      timeline.push({
        date: String(workout.date ?? ''),
        sessionPoints: roundedSession,
        cumulativeXP: Math.round(runningTotalXP),
      });
      lastWorkoutGain = roundedSession;
    } else if (completedMusclesSet.size >= RPG_REQUIRED_MUSCLES.length) {
      timeline.push({
        date: String(workout.date ?? ''),
        sessionPoints: 0,
        cumulativeXP: 0,
      });
    }
  }

  const totalXP = Math.round(runningTotalXP);
  const completedCount = completedMusclesSet.size;
  const totalRequired = RPG_REQUIRED_MUSCLES.length;
  const isCalibrationComplete = completedCount >= totalRequired;
  const calibrationPercent = Math.min(
    100,
    Math.max(0, Math.round((completedCount / totalRequired) * 100)),
  );

  let currentLevel = 1;
  let prevTarget: number = RPG_LEVEL_THRESHOLDS[0];
  let nextTarget: number = RPG_LEVEL_THRESHOLDS[1];

  for (let i = 0; i < RPG_LEVEL_THRESHOLDS.length; i++) {
    if (totalXP >= RPG_LEVEL_THRESHOLDS[i]) {
      currentLevel = i + 1;
      prevTarget = RPG_LEVEL_THRESHOLDS[i];
      nextTarget = RPG_LEVEL_THRESHOLDS[i + 1] ?? RPG_LEVEL_THRESHOLDS[i];
    } else {
      break;
    }
  }

  const xpInCurrentLevel = Math.max(0, totalXP - prevTarget);
  const levelSize = Math.max(1, nextTarget - prevTarget);
  let rawProgressPercent = 100;
  let xpLeft = 0;

  if (nextTarget > prevTarget) {
    rawProgressPercent = Math.min(100, Math.max(0, (xpInCurrentLevel / levelSize) * 100));
    xpLeft = Math.max(0, nextTarget - totalXP);
  }

  const progressPercent = Math.round(rawProgressPercent);
  const levelTitle = RPG_LEVEL_TITLES[currentLevel] ?? 'Efsanevi Sporcu';
  const nextLevelTitle = RPG_LEVEL_TITLES[currentLevel + 1] ?? 'Olimposlu';

  const streakWeeks = calculateWeeklySplitStreak({
    workouts,
    user: input.user,
    expertRecommendation: input.expertRecommendation,
    splitMode: input.splitMode,
    now: input.now,
  });

  return {
    isCalibrationComplete,
    completedCount,
    totalRequired,
    calibrationPercent,
    totalXP,
    currentLevel,
    levelTitle,
    nextLevelTitle,
    prevTarget,
    nextTarget,
    xpInCurrentLevel,
    levelSize,
    progressPercent,
    xpLeft,
    streakWeeks,
    lastWorkoutGain,
    timeline,
  };
}
