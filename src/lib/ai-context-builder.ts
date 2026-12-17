import {
  AI_MEMORY_CATEGORY_LABELS,
  filterMemoriesForPrompt,
  normalizeMemoryLookupKey,
} from './ai-memory.ts';
import { parseCustomProgramWeeks, WEEKDAYS } from './custom-program.ts';
import { fastLowerTR } from './tr-text.ts';
import type {
  AIAthleteProfile,
  AIMemoryItem,
  ExpertDataState,
} from '../types/expert.ts';
import type { Exercise } from '../types/exercise.ts';
import type { NutritionHistoryItem, NutritionLog } from '../types/nutrition.ts';
import type { BodyMeasurementsResponse, User } from '../types/user.ts';
import type { Workout } from '../types/workout.ts';

export type AIAnalysisRange = '3months' | 'yearly' | 'all';

export type VolumeBandLabel = 'MEV Altı' | 'MAV Optimal' | 'MRV Yakını';

export interface MuscleVolumeSummary {
  muscle_group: string;
  sets_last_7_days: number;
  sets_in_period: number;
  avg_weekly_sets: number;
  volume_band: VolumeBandLabel;
}

export interface ExerciseProgressSummary {
  exercise_name: string;
  muscle_group: string;
  sessions_count: number;
  latest_weight_kg: number;
  latest_reps: number;
  first_e1rm_kg: number;
  latest_e1rm_kg: number;
  best_e1rm_kg: number;
  e1rm_delta_pct: number | null;
  avg_rir: number | null;
  form_reset_from?: string | null;
  pre_reset_best_e1rm_kg?: number | null;
}

export interface TrainingTrendBucket {
  label: string;
  sessions: number;
  total_sets: number;
  total_volume_kg: number;
  avg_rir: number | null;
}

export interface NutritionWeeklyTrendPoint {
  label: string;
  calories: number;
  protein: number;
}

export interface NutritionHypertrophySummary {
  hidden_by_user: boolean;
  logged_days: number;
  avg_calories: number | null;
  avg_protein_g: number | null;
  protein_per_kg: number | null;
  avg_carbs_g: number | null;
  avg_fat_g: number | null;
  target_calories: number | null;
  target_protein_g: number | null;
  weekly_trend: NutritionWeeklyTrendPoint[];
}

export interface BodyWeightPoint {
  label: string;
  weight_kg: number;
}

export interface BodyMeasurementsSummary {
  current_weight_kg: number | null;
  height_cm: number | null;
  bmi: number | null;
  target_weight_kg: number | null;
  weight_delta_kg: number | null;
  weight_points: BodyWeightPoint[];
}

export interface ActiveProgramDaySummary {
  day: string;
  session_type: string;
  focus: string;
  exercise_count: number;
  is_rest: boolean;
}

export interface ActiveProgramSummary {
  plan_name: string;
  days: ActiveProgramDaySummary[];
}

export interface CoachMemoryContextEntry {
  id: string;
  category: string;
  exercise_name: string;
  muscle_group: string;
  effective_from: string;
  summary: string;
}

export interface CatalogExerciseCompactItem {
  id: string;
  name: string;
}

export interface CatalogMuscleGroupSummary {
  muscle_group: string;
  exercises: CatalogExerciseCompactItem[];
}

export interface ExerciseCatalogContextSummary {
  total_available: number;
  groups: CatalogMuscleGroupSummary[];
}

export interface ProgramPlanningSplitExercise {
  id: string;
  name: string;
  prescription: string;
}

export interface ProgramPlanningSplitDay {
  day: string;
  session_type: string;
  focus: string;
  is_rest: boolean;
  exercises: ProgramPlanningSplitExercise[];
}

export interface ProgramPlanningContext {
  days_per_week: number | null;
  days_per_week_source: 'profil' | 'uzman_onerisi' | 'ozel_program' | null;
  session_time_mins: number | null;
  fitness_level: string | null;
  custom_program: {
    rest_days: string[];
    training_days: string[];
  } | null;
  expert_split: {
    name: string;
    days_per_week: number | null;
    days: ProgramPlanningSplitDay[];
  } | null;
}

export interface AIUserTrainingContext {
  generated_at: string;
  range: AIAnalysisRange;
  range_label: 'Son 3 Ay' | 'Son 1 Yıl' | 'Tüm Zamanlar';
  memory: {
    enabled: boolean;
    personal_profile_notes: string;
    athlete_profile: AIAthleteProfile;
    active_memories: CoachMemoryContextEntry[];
  };
  profile: {
    primary_goal: string;
    priority_muscles: string[];
    default_gym_name: string | null;
    equipment_count: number;
    available_equipment: string[];
  };
  health: {
    hidden_by_user: boolean;
    active_injuries: {
      area: string;
      injury_type: string;
      severity: number;
      notes?: string;
    }[];
    recent_doms: {
      date: string;
      muscle_group: string;
      severity: number;
    }[];
  };
  training_summary: {
    total_workouts_recorded: number;
    workouts_in_period: number;
    total_volume_in_period_kg: number;
    muscle_volume: MuscleVolumeSummary[];
    top_exercises: ExerciseProgressSummary[];
    trend_series: TrainingTrendBucket[];
  };
  nutrition: NutritionHypertrophySummary;
  body: BodyMeasurementsSummary;
  active_program: ActiveProgramSummary | null;
  exercise_catalog?: ExerciseCatalogContextSummary;
  program_planning?: ProgramPlanningContext;
}

export interface BuildTrainingContextOptions {
  range?: AIAnalysisRange;
  days?: number;
  includeHealth?: boolean;
  includeNutrition?: boolean;
  memoryEnabled?: boolean;
  personalProfileNotes?: string;
  athleteProfile?: AIAthleteProfile | null;
  memories?: AIMemoryItem[];
  user?: User | null;
  nutritionHistory?: NutritionHistoryItem[];
  todayNutrition?: NutritionLog | null;
  bodyMeasurements?: BodyMeasurementsResponse | null;
  exercisesCatalog?: Exercise[];
  includeProgramCatalog?: boolean;
}

const TR_MONTHS = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
] as const;

const RANGE_LABELS: Record<AIAnalysisRange, 'Son 3 Ay' | 'Son 1 Yıl' | 'Tüm Zamanlar'> = {
  '3months': 'Son 3 Ay',
  yearly: 'Son 1 Yıl',
  all: 'Tüm Zamanlar',
};

const SMALL_MUSCLE_TOKENS = [
  'biceps',
  'triceps',
  'ön kol',
  'on kol',
  'forearm',
  'calf',
  'kalf',
  'baldır',
  'baldir',
  'karın',
  'karin',
  'abs',
  'core',
  'yan omuz',
  'arka omuz',
  'lateral',
  'rear delt',
];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function positiveFinite(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  return value;
}

function estimateE1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return round1(weightKg);
  return round1(weightKg * (1 + reps / 30));
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function parseIsoDateUtc(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const iso = dateStr.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatShortTrDate(dateStr: string): string {
  const d = parseIsoDateUtc(dateStr);
  if (!d) return dateStr.slice(0, 10);
  return `${d.getUTCDate()} ${TR_MONTHS[d.getUTCMonth()]}`;
}

function getIsoWeekBucket(dateStr: string): { key: string; label: string } | null {
  const d = parseIsoDateUtc(dateStr);
  if (!d) return null;
  const day = d.getUTCDay();
  const diffToMonday = (day + 6) % 7;
  d.setUTCDate(d.getUTCDate() - diffToMonday);
  const key = d.toISOString().slice(0, 10);
  const label = `${d.getUTCDate()} ${TR_MONTHS[d.getUTCMonth()]}`;
  return { key, label };
}

function getMonthBucket(dateStr: string): { key: string; label: string } | null {
  const d = parseIsoDateUtc(dateStr);
  if (!d) return null;
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth();
  const key = `${year}-${String(month + 1).padStart(2, '0')}`;
  const label = `${TR_MONTHS[month]} ${String(year).slice(-2)}`;
  return { key, label };
}

function classifyVolumeBand(avgWeeklySets: number, muscleGroup: string): VolumeBandLabel {
  const lower = fastLowerTR(muscleGroup);
  const isSmall = SMALL_MUSCLE_TOKENS.some((token) => lower.includes(token));
  const mevThreshold = isSmall ? 6 : 10;
  const mrvThreshold = isSmall ? 16 : 18;
  if (avgWeeklySets < mevThreshold) return 'MEV Altı';
  if (avgWeeklySets > mrvThreshold) return 'MRV Yakını';
  return 'MAV Optimal';
}

function computeWorkoutVolume(workout: Workout): number {
  const recorded = Number(workout.total_volume || 0);
  if (Number.isFinite(recorded) && recorded > 0) return recorded;
  let computed = 0;
  for (const ex of workout.exercises || []) {
    for (const s of ex.sets_data || []) {
      const reps = Math.max(0, Number(s.reps || 0));
      if (ex.is_bodyweight) {
        computed += reps;
      } else {
        computed += reps * Math.max(0, Number(s.weight_kg || 0));
      }
    }
  }
  return computed;
}

function resolveRangeAndCutoff(options: BuildTrainingContextOptions): {
  range: AIAnalysisRange;
  cutoffIso: string | null;
} {
  if (options.range === 'all') {
    return { range: 'all', cutoffIso: null };
  }
  if (options.range === 'yearly') {
    return { range: 'yearly', cutoffIso: daysAgoIso(365) };
  }
  if (options.range === '3months') {
    return { range: '3months', cutoffIso: daysAgoIso(90) };
  }

  if (typeof options.days === 'number' && Number.isFinite(options.days) && options.days > 0) {
    if (options.days >= 1800) {
      return { range: 'all', cutoffIso: null };
    }
    if (options.days >= 180) {
      return { range: 'yearly', cutoffIso: daysAgoIso(options.days) };
    }
    return { range: '3months', cutoffIso: daysAgoIso(options.days) };
  }

  return { range: '3months', cutoffIso: daysAgoIso(90) };
}

function computeActiveWeeksSpan(
  workouts: Workout[],
  range: AIAnalysisRange
): number {
  if (workouts.length === 0) return 1;
  const dates = workouts
    .map((w) => parseIsoDateUtc(w.date)?.getTime() ?? null)
    .filter((ms): ms is number => ms !== null);
  if (dates.length === 0) return 1;

  const earliestMs = Math.min(...dates);
  const latestMs = Math.max(...dates);
  const todayMs = parseIsoDateUtc(daysAgoIso(0))?.getTime() ?? latestMs;
  const endMs = range === 'all' ? latestMs : Math.max(todayMs, latestMs);
  const spanDays = Math.max(1, (endMs - earliestMs) / 86_400_000 + 1);
  return Math.max(1, Math.ceil(spanDays / 7));
}

function parseUserDailyNutritionTargets(
  raw: string | null | undefined
): { targetCalories: number | null; targetProteinG: number | null } {
  if (!raw || typeof raw !== 'string') {
    return { targetCalories: null, targetProteinG: null };
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { targetCalories: null, targetProteinG: null };
    }
    const cal =
      positiveFinite(Number(parsed.calories)) ??
      positiveFinite(Number(parsed.target_calories)) ??
      positiveFinite(Number(parsed.daily_calories));
    const prot =
      positiveFinite(Number(parsed.protein_g)) ??
      positiveFinite(Number(parsed.protein)) ??
      positiveFinite(Number(parsed.target_protein_g)) ??
      positiveFinite(Number(parsed.target_protein));
    return {
      targetCalories: cal !== null ? Math.round(cal) : null,
      targetProteinG: prot !== null ? Math.round(prot) : null,
    };
  } catch {
    return { targetCalories: null, targetProteinG: null };
  }
}

function buildNutritionSummary(
  options: BuildTrainingContextOptions,
  cutoffIso: string | null,
  currentWeightKg: number | null
): NutritionHypertrophySummary {
  const byDate = new Map<
    string,
    { date: string; calories: number; protein: number; carbs: number; fat: number }
  >();

  for (const item of options.nutritionHistory || []) {
    const dateKey = (item.date || '').slice(0, 10);
    if (!dateKey) continue;
    if (cutoffIso && dateKey < cutoffIso) continue;
    const cal = Math.max(0, Number(item.calories || 0));
    const pro = Math.max(0, Number(item.protein || 0));
    const carb = Math.max(0, Number(item.carbs || 0));
    const fat = Math.max(0, Number(item.fat || 0));
    if (cal <= 0 && pro <= 0 && carb <= 0 && fat <= 0) continue;
    byDate.set(dateKey, { date: dateKey, calories: cal, protein: pro, carbs: carb, fat });
  }

  const todayLog = options.todayNutrition;
  if (todayLog) {
    const cal = Math.max(0, Number(todayLog.calories || 0));
    const pro = Math.max(0, Number(todayLog.protein || 0));
    const carb = Math.max(0, Number(todayLog.carbs || 0));
    const fat = Math.max(0, Number(todayLog.fat || 0));
    if (cal > 0 || pro > 0 || carb > 0 || fat > 0) {
      const todayKey =
        todayLog.updated_at && parseIsoDateUtc(todayLog.updated_at)
          ? todayLog.updated_at.slice(0, 10)
          : daysAgoIso(0);
      if (!cutoffIso || todayKey >= cutoffIso) {
        byDate.set(todayKey, {
          date: todayKey,
          calories: cal,
          protein: pro,
          carbs: carb,
          fat,
        });
      }
    }
  }

  const entries = Array.from(byDate.values()).sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : 0
  );
  const loggedDays = entries.length;

  let avgCalories: number | null = null;
  let avgProteinG: number | null = null;
  let avgCarbsG: number | null = null;
  let avgFatG: number | null = null;

  if (loggedDays > 0) {
    const sums = entries.reduce(
      (acc, cur) => ({
        calories: acc.calories + cur.calories,
        protein: acc.protein + cur.protein,
        carbs: acc.carbs + cur.carbs,
        fat: acc.fat + cur.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
    avgCalories = Math.round(sums.calories / loggedDays);
    avgProteinG = Math.round(sums.protein / loggedDays);
    avgCarbsG = Math.round(sums.carbs / loggedDays);
    avgFatG = Math.round(sums.fat / loggedDays);
  }

  const proteinPerKg =
    avgProteinG !== null && currentWeightKg !== null && currentWeightKg > 0
      ? round2(avgProteinG / currentWeightKg)
      : null;

  const parsedTargets = parseUserDailyNutritionTargets(options.user?.daily_nutrition);
  let targetCalories = parsedTargets.targetCalories;
  let targetProteinG = parsedTargets.targetProteinG;

  // Yalın hipertrofi (lean bulk) sezgisel hedef hesabı: yalnızca kas kazanımı ve toparlanma odaklı
  if (currentWeightKg !== null && currentWeightKg > 0) {
    if (targetProteinG === null) {
      targetProteinG = Math.round(currentWeightKg * 2.0);
    }
    if (targetCalories === null) {
      const heightCm = positiveFinite(options.user?.height);
      const age = positiveFinite(options.user?.age) ?? 25;
      const genderLower = fastLowerTR(options.user?.gender);
      const isFemale =
        genderLower.includes('kadın') ||
        genderLower.includes('kadin') ||
        genderLower === 'female' ||
        genderLower === 'f';

      if (heightCm !== null) {
        const bmr = 10 * currentWeightKg + 6.25 * heightCm - 5 * age + (isFemale ? -161 : 5);
        const daysPerWeek = Number(options.user?.days_per_week || 4);
        const activityFactor = daysPerWeek >= 5 ? 1.65 : daysPerWeek >= 3 ? 1.55 : 1.45;
        targetCalories = Math.round((bmr * activityFactor + 250) / 10) * 10;
      } else {
        targetCalories = Math.round((currentWeightKg * 35 + 250) / 10) * 10;
      }
    }
  }

  const weekMap = new Map<
    string,
    { label: string; caloriesSum: number; proteinSum: number; count: number }
  >();
  for (const entry of entries) {
    const bucket = getIsoWeekBucket(entry.date);
    if (!bucket) continue;
    const existing = weekMap.get(bucket.key) ?? {
      label: bucket.label,
      caloriesSum: 0,
      proteinSum: 0,
      count: 0,
    };
    existing.caloriesSum += entry.calories;
    existing.proteinSum += entry.protein;
    existing.count += 1;
    weekMap.set(bucket.key, existing);
  }

  const weeklyTrend: NutritionWeeklyTrendPoint[] = Array.from(weekMap.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .slice(-8)
    .map(([, v]) => ({
      label: v.label,
      calories: Math.round(v.caloriesSum / v.count),
      protein: Math.round(v.proteinSum / v.count),
    }));

  return {
    hidden_by_user: false,
    logged_days: loggedDays,
    avg_calories: avgCalories,
    avg_protein_g: avgProteinG,
    protein_per_kg: proteinPerKg,
    avg_carbs_g: avgCarbsG,
    avg_fat_g: avgFatG,
    target_calories: targetCalories,
    target_protein_g: targetProteinG,
    weekly_trend: weeklyTrend,
  };
}

function buildBodyMeasurementsSummary(
  options: BuildTrainingContextOptions,
  cutoffIso: string | null
): BodyMeasurementsSummary {
  const bm = options.bodyMeasurements;
  const user = options.user;

  const allLogs = [...(bm?.logs || [])]
    .filter((log) => Number(log.weight_kg) > 0 && Boolean(log.recorded_date))
    .sort((a, b) =>
      a.recorded_date < b.recorded_date ? -1 : a.recorded_date > b.recorded_date ? 1 : 0
    );

  const periodLogs = cutoffIso
    ? allLogs.filter((log) => log.recorded_date.slice(0, 10) >= cutoffIso)
    : allLogs;

  const weightPoints: BodyWeightPoint[] = periodLogs.slice(-10).map((log) => ({
    label: formatShortTrDate(log.recorded_date),
    weight_kg: round1(Number(log.weight_kg)),
  }));

  const latestLog = allLogs[allLogs.length - 1];
  const currentWeightKg =
    positiveFinite(bm?.current_weight) ??
    positiveFinite(latestLog?.weight_kg) ??
    positiveFinite(user?.weight) ??
    null;

  const heightCm =
    positiveFinite(bm?.current_height) ??
    positiveFinite(latestLog?.height_cm) ??
    positiveFinite(user?.height) ??
    null;

  const computedBmi =
    currentWeightKg !== null && heightCm !== null
      ? round1(currentWeightKg / (heightCm / 100) ** 2)
      : null;

  const bmi =
    positiveFinite(bm?.current_bmi) ??
    positiveFinite(latestLog?.bmi) ??
    computedBmi;

  const targetWeightKg = positiveFinite(user?.target_weight) ?? null;

  const weightDeltaKg =
    weightPoints.length >= 2
      ? round1(weightPoints[weightPoints.length - 1].weight_kg - weightPoints[0].weight_kg)
      : null;

  return {
    current_weight_kg: currentWeightKg !== null ? round1(currentWeightKg) : null,
    height_cm: heightCm !== null ? Math.round(heightCm) : null,
    bmi: bmi !== null ? round1(bmi) : null,
    target_weight_kg: targetWeightKg !== null ? round1(targetWeightKg) : null,
    weight_delta_kg: weightDeltaKg,
    weight_points: weightPoints,
  };
}

const MAX_CATALOG_EXERCISES_FOR_PROMPT = 100;
/** Kullanıcının tercih ettiği hareket işaretlemediği kas grupları için verilen küçük yedek havuz boyutu. */
const FALLBACK_EXERCISES_PER_EMPTY_GROUP = 4;

/**
 * Uzman sistemin (backend `_is_equipment_satisfied`) kullanıcıdan ayrıca istemediği temel imkânlar.
 * Bu ekipmanlar her hareket için sağlanmış kabul edilir.
 */
const BASIC_EQUIPMENT_TOKENS = new Set([
  'floor',
  'bodyweight',
  'bench_optional',
  'step_optional',
  'weight_plate_or_vest',
  'dip_belt_or_vest',
  'bench',
  'flat_bench',
  'incline_bench',
  'decline_bench',
  'adjustable_bench',
  'preacher_bench',
  'preacher_curl_bench',
  'dumbbell',
  'barbell',
  'ez_bar',
  'kettlebell',
  'weight_plates',
  'free_weight',
  'landmine',
  'bar',
  'bar_or_suspension_trainer',
  'rope',
  'single_handle',
  'ankle_strap',
  'rope_or_handles',
  'handles',
]);

function normalizeEquipmentToken(value: unknown): string {
  return fastLowerTR(String(value ?? '').trim()).replace(/[\s-]+/g, '_');
}

export function isEquipmentSatisfied(required: readonly string[], available: ReadonlySet<string>): boolean {
  for (const item of required) {
    if (!item) continue;
    if (BASIC_EQUIPMENT_TOKENS.has(item) || item.endsWith('_optional')) continue;
    if (item.includes('_or_')) {
      const choices = item.split('_or_');
      if (
        available.has(item) ||
        choices.some((choice) => BASIC_EQUIPMENT_TOKENS.has(choice) || available.has(choice))
      ) {
        continue;
      }
      return false;
    }
    if (!available.has(item)) return false;
  }
  return true;
}

/**
 * Salon ekipmanları ile kullanıcının kişisel (tercih ettiği/hâkim olduğu) ekipmanlarının KESİŞİMİ.
 * - İkisi de doluysa: yalnızca salonda bulunan VE kullanıcının tercih ettiği ekipmanlar.
 * - Yalnızca biri doluysa: o küme kullanılır.
 * - İkisi de boşsa: boş küme (yalnızca temel imkânlar / vücut ağırlığı hareketleri geçer).
 */
export function resolveEffectiveEquipmentIds(
  gymEquipmentIds: readonly string[],
  preferredEquipmentIds: readonly string[]
): string[] {
  const dedupe = (ids: readonly string[]): string[] => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const id of ids) {
      const token = normalizeEquipmentToken(id);
      if (!token || seen.has(token)) continue;
      seen.add(token);
      out.push(String(id).trim());
    }
    return out;
  };

  const gym = dedupe(gymEquipmentIds);
  const preferred = dedupe(preferredEquipmentIds);

  if (gym.length > 0 && preferred.length > 0) {
    const gymSet = new Set(gym.map(normalizeEquipmentToken));
    return preferred.filter((id) => gymSet.has(normalizeEquipmentToken(id)));
  }
  if (gym.length > 0) return gym;
  return preferred;
}

interface SelectedCatalogItem {
  id: string;
  canonicalId: string;
  name: string;
}

interface FilteredExerciseCatalog {
  summary: ExerciseCatalogContextSummary;
  selectedItems: SelectedCatalogItem[];
}

/**
 * Egzersiz kataloğunu AI'a vermeden önce küme kesişimiyle süzer:
 *   (salon ekipmanı ∩ kişisel ekipman ile yapılabilen hareketler)
 *   ∩ (tercih edilen hareketler — kullanıcı o kas grubunda işaretleme yaptıysa)
 *   \ ("Önerilmesin" listesindeki hareketler)
 * Kullanıcının hiç hareket işaretlemediği kas grupları için küçük bir yedek havuz verilir.
 */
function buildFilteredExerciseCatalog(params: {
  exercisesCatalog?: Exercise[];
  effectiveEquipmentIds: string[];
  expertData?: ExpertDataState;
  trainedExerciseNames: Set<string>;
}): FilteredExerciseCatalog | undefined {
  const { exercisesCatalog, effectiveEquipmentIds, expertData, trainedExerciseNames } = params;

  if (!Array.isArray(exercisesCatalog) || exercisesCatalog.length === 0) {
    return undefined;
  }

  const availableEquipmentSet = new Set(
    effectiveEquipmentIds.map(normalizeEquipmentToken).filter(Boolean)
  );
  const avoidIds = new Set(
    (expertData?.avoid_exercise_ids ?? []).map((id) => String(id).trim()).filter(Boolean)
  );
  const preferredIds = new Set(
    (expertData?.preferred_exercise_ids ?? []).map((id) => String(id).trim()).filter(Boolean)
  );
  const hasPreferredSelection = preferredIds.size > 0;

  type Candidate = { ex: Exercise; order: number; score: number; isPreferred: boolean };

  const seenIds = new Set<string>();
  const candidates: Candidate[] = [];

  for (let idx = 0; idx < exercisesCatalog.length; idx += 1) {
    const ex = exercisesCatalog[idx];
    if (!ex) continue;
    const exId = String(ex.id ?? '').trim();
    const exName = String(ex.name ?? '').trim();
    if (!exId || !exName || seenIds.has(exId)) continue;
    seenIds.add(exId);

    const canonicalId = String(ex.canonical_exercise_id ?? '').trim();

    if (avoidIds.has(exId) || (canonicalId && avoidIds.has(canonicalId))) continue;

    const reqEquipment = Array.isArray(ex.analysis?.equipment)
      ? ex.analysis.equipment.map(normalizeEquipmentToken).filter(Boolean)
      : [];
    if (!isEquipmentSatisfied(reqEquipment, availableEquipmentSet)) continue;

    const isPreferred =
      hasPreferredSelection &&
      (preferredIds.has(exId) || (canonicalId.length > 0 && preferredIds.has(canonicalId)));

    let score = 0;
    if (isPreferred) score += 100;
    if (trainedExerciseNames.has(fastLowerTR(exName))) score += 40;
    const loadMode = fastLowerTR(String(ex.analysis?.load_mode ?? ''));
    const category = fastLowerTR(
      String((ex.analysis as Record<string, unknown> | undefined)?.category ?? '')
    );
    if (loadMode === 'compound' || category === 'compound') score += 20;

    candidates.push({ ex, order: idx, score, isPreferred });
  }

  const groupBuckets = new Map<string, Candidate[]>();
  for (const item of candidates) {
    const groupName = String(item.ex.muscle_group || 'Diğer').trim() || 'Diğer';
    const bucket = groupBuckets.get(groupName);
    if (bucket) {
      bucket.push(item);
    } else {
      groupBuckets.set(groupName, [item]);
    }
  }

  const groupOrder: string[] = [];
  for (const [groupName, items] of Array.from(groupBuckets.entries())) {
    items.sort((a, b) => b.score - a.score || a.order - b.order);
    if (hasPreferredSelection) {
      const preferredItems = items.filter((item) => item.isPreferred);
      groupBuckets.set(
        groupName,
        preferredItems.length > 0 ? preferredItems : items.slice(0, FALLBACK_EXERCISES_PER_EMPTY_GROUP)
      );
    }
    groupOrder.push(groupName);
  }

  let totalAvailable = 0;
  for (const items of groupBuckets.values()) {
    totalAvailable += items.length;
  }

  const selectedByGroup = new Map<string, CatalogExerciseCompactItem[]>();
  for (const groupName of groupOrder) {
    selectedByGroup.set(groupName, []);
  }
  const selectedItems: SelectedCatalogItem[] = [];

  // Tüm kas grupları temsil edilsin diye grup bazında round-robin seçim (MAX_CATALOG_EXERCISES_FOR_PROMPT sınırına kadar).
  let totalSelected = 0;
  let roundIdx = 0;
  while (totalSelected < MAX_CATALOG_EXERCISES_FOR_PROMPT) {
    let addedInRound = false;
    for (const groupName of groupOrder) {
      if (totalSelected >= MAX_CATALOG_EXERCISES_FOR_PROMPT) break;
      const items = groupBuckets.get(groupName);
      if (!items || roundIdx >= items.length) continue;
      const picked = items[roundIdx].ex;
      const pickedId = String(picked.id).trim();
      const pickedName = String(picked.name).trim();
      selectedByGroup.get(groupName)?.push({ id: pickedId, name: pickedName });
      selectedItems.push({
        id: pickedId,
        canonicalId: String(picked.canonical_exercise_id ?? '').trim(),
        name: pickedName,
      });
      totalSelected += 1;
      addedInRound = true;
    }
    if (!addedInRound) break;
    roundIdx += 1;
  }

  const groups: CatalogMuscleGroupSummary[] = [];
  for (const groupName of groupOrder) {
    const exercises = selectedByGroup.get(groupName) ?? [];
    if (exercises.length > 0) {
      groups.push({ muscle_group: groupName, exercises });
    }
  }

  return {
    summary: { total_available: totalAvailable, groups },
    selectedItems,
  };
}

const WEEKDAY_ALIASES: Record<string, string> = {
  pazartesi: 'Pazartesi',
  monday: 'Pazartesi',
  salı: 'Salı',
  sali: 'Salı',
  tuesday: 'Salı',
  çarşamba: 'Çarşamba',
  carsamba: 'Çarşamba',
  wednesday: 'Çarşamba',
  perşembe: 'Perşembe',
  persembe: 'Perşembe',
  thursday: 'Perşembe',
  cuma: 'Cuma',
  friday: 'Cuma',
  cumartesi: 'Cumartesi',
  saturday: 'Cumartesi',
  pazar: 'Pazar',
  sunday: 'Pazar',
};

function canonicalWeekdayLabel(raw: unknown, fallbackIndex: number): string {
  const key = fastLowerTR(String(raw ?? '').trim());
  return WEEKDAY_ALIASES[key] ?? WEEKDAYS[fallbackIndex % WEEKDAYS.length];
}

function parseRecommendationExerciseSets(ex: unknown): string {
  const raw = ex as { sets?: unknown; reps?: unknown } | null | undefined;
  const sets = Number(raw?.sets);
  const reps = String(raw?.reps ?? '').trim();
  if (Number.isFinite(sets) && sets > 0 && reps) return `${Math.round(sets)}x${reps}`;
  if (Number.isFinite(sets) && sets > 0) return `${Math.round(sets)} set`;
  return '';
}

/**
 * Program üretimi için zamanlama bağlamı:
 * kullanıcının seçtiği haftalık gün sayısı, (varsa) özel programındaki dinlenme günleri ve
 * uzman sistemin bu gün sayısı için ürettiği split taslağı (hareketleri kesişim kataloğuyla süzülmüş).
 */
function buildProgramPlanningContext(params: {
  user?: User | null;
  expertData?: ExpertDataState;
  selectedItems?: SelectedCatalogItem[];
}): ProgramPlanningContext {
  const { user, expertData, selectedItems } = params;
  const rec = expertData?.recommendation;

  const profileDays = Number(user?.days_per_week);
  const recDays = Number(rec?.days_per_week);
  let daysPerWeek: number | null = null;
  let daysSource: ProgramPlanningContext['days_per_week_source'] = null;
  if (Number.isFinite(profileDays) && profileDays >= 1 && profileDays <= 7) {
    daysPerWeek = Math.round(profileDays);
    daysSource = 'profil';
  } else if (Number.isFinite(recDays) && recDays >= 1 && recDays <= 7) {
    daysPerWeek = Math.round(recDays);
    daysSource = 'uzman_onerisi';
  }

  let customProgram: ProgramPlanningContext['custom_program'] = null;
  if (user?.custom_split) {
    const parsed = parseCustomProgramWeeks(user.custom_split);
    if (parsed.hasCustomProgram && parsed.firstWeekDashboardDays.length > 0) {
      const restDays: string[] = [];
      const trainingDays: string[] = [];
      parsed.firstWeekDashboardDays.forEach((d, idx) => {
        const label = canonicalWeekdayLabel(d.day, idx);
        (d.isRest ? restDays : trainingDays).push(label);
      });
      customProgram = { rest_days: restDays, training_days: trainingDays };
      if (daysPerWeek === null && trainingDays.length > 0) {
        daysPerWeek = trainingDays.length;
        daysSource = 'ozel_program';
      }
    }
  }

  const selectedLookup = new Map<string, SelectedCatalogItem>();
  const selectedByName = new Map<string, SelectedCatalogItem>();
  for (const item of selectedItems ?? []) {
    selectedLookup.set(item.id, item);
    if (item.canonicalId) selectedLookup.set(item.canonicalId, item);
    const nameKey = fastLowerTR(item.name.trim());
    if (nameKey && !selectedByName.has(nameKey)) {
      selectedByName.set(nameKey, item);
    }
  }

  let expertSplit: ProgramPlanningContext['expert_split'] = null;
  const firstWeek = rec?.weeks?.[0];
  if (firstWeek && Array.isArray(firstWeek.days) && firstWeek.days.length > 0) {
    expertSplit = {
      name: rec?.name?.trim() || 'Uzman Programı',
      days_per_week: Number.isFinite(recDays) && recDays > 0 ? Math.round(recDays) : null,
      days: firstWeek.days.slice(0, 7).map((d, idx) => {
        const seen = new Set<string>();
        const exercises: ProgramPlanningSplitExercise[] = [];
        if (
          !d.isRest &&
          Array.isArray(d.exercises) &&
          (selectedLookup.size > 0 || selectedByName.size > 0)
        ) {
          for (const ex of d.exercises) {
            const loose = ex as unknown as {
              id?: unknown;
              exercise_id?: unknown;
              name?: unknown;
              exercise_name?: unknown;
              title?: unknown;
            };
            const rawId = String(loose.id ?? loose.exercise_id ?? '').trim();
            const rawName = String(loose.name ?? loose.exercise_name ?? loose.title ?? '').trim();
            const match =
              (rawId ? selectedLookup.get(rawId) : undefined) ??
              (rawName ? selectedByName.get(fastLowerTR(rawName)) : undefined);
            if (!match || seen.has(match.id)) continue;
            seen.add(match.id);
            exercises.push({
              id: match.id,
              name: match.name,
              prescription: parseRecommendationExerciseSets(ex),
            });
          }
        }
        return {
          day: canonicalWeekdayLabel(d.day, idx),
          session_type: d.session_type || d.type || (d.isRest ? 'Dinlenme' : 'Antrenman'),
          focus: d.focus || '',
          is_rest: Boolean(d.isRest),
          exercises,
        };
      }),
    };
  }

  const sessionMins = Number(user?.session_time_mins);

  return {
    days_per_week: daysPerWeek,
    days_per_week_source: daysSource,
    session_time_mins: Number.isFinite(sessionMins) && sessionMins > 0 ? Math.round(sessionMins) : null,
    fitness_level: String(user?.fitness_level ?? '').trim() || null,
    custom_program: customProgram,
    expert_split: expertSplit,
  };
}

const PROGRAM_INTENT_NOUNS = [
  'program',
  'split',
  'antrenman plan',
  'haftalık plan',
  'haftalik plan',
  'rutin',
  'routine',
  'workout plan',
  'ppl',
  'full body',
  'upper lower',
  'upper/lower',
  'arnold',
  'torso',
  'ulppl',
  'bro split',
];
const PROGRAM_INTENT_VERBS = [
  'hazırla',
  'hazirla',
  'oluştur',
  'olustur',
  'yap',
  'yaz',
  'öner',
  'oner',
  'çıkar',
  'cikar',
  'ver',
  'tasarla',
  'üret',
  'uret',
  'istiyorum',
  'lazım',
  'lazim',
  'kur',
  'planla',
  'haftalık',
  'haftalik',
  'güncelle',
  'guncelle',
  'değiştir',
  'degistir',
  'revize',
  'yenile',
  'düzenle',
  'duzenle',
  'uyarla',
  'build',
  'create',
  'design',
  'make',
  'generate',
  'give',
];

/**
 * Kullanıcı mesajlarında program/split isteği var mı? (Yalnızca program istendiğinde katalog + planlama
 * bağlamı prompt'a eklenir; normal sohbetlerde token harcanmaz.)
 */
export function isProgramRequestIntent(messages: readonly string[]): boolean {
  for (const message of messages) {
    const text = fastLowerTR(String(message ?? ''));
    if (!text) continue;
    if (text.includes('program_proposal')) return true;
    const hasNoun = PROGRAM_INTENT_NOUNS.some((noun) => text.includes(noun));
    if (!hasNoun) continue;
    if (PROGRAM_INTENT_VERBS.some((verb) => text.includes(verb))) return true;
  }
  return false;
}

function buildActiveProgramSummary(
  user: User | null | undefined,
  expertData: ExpertDataState | undefined
): ActiveProgramSummary | null {
  if (user?.custom_split) {
    const parsed = parseCustomProgramWeeks(user.custom_split);
    if (parsed.hasCustomProgram && parsed.firstWeekDashboardDays.length > 0) {
      const planName =
        parsed.weeks.length > 1
          ? `Özel Program (${parsed.weeks.length} Haftalık)`
          : 'Özel Program';
      return {
        plan_name: planName,
        days: parsed.firstWeekDashboardDays.map((d) => ({
          day: d.day,
          session_type: d.type || (d.isRest ? 'Dinlenme' : 'Antrenman'),
          focus: d.focus || '',
          exercise_count: Array.isArray(d.exercises) ? d.exercises.length : 0,
          is_rest: Boolean(d.isRest),
        })),
      };
    }
  }

  const rec = expertData?.recommendation;
  const firstWeek = rec?.weeks?.[0];
  if (firstWeek && Array.isArray(firstWeek.days) && firstWeek.days.length > 0) {
    return {
      plan_name: rec?.name?.trim() || 'Uzman Programı',
      days: firstWeek.days.map((d, idx) => ({
        day: d.day || WEEKDAYS[idx % WEEKDAYS.length],
        session_type: d.session_type || d.type || (d.isRest ? 'Dinlenme' : 'Antrenman'),
        focus: d.focus || '',
        exercise_count: Array.isArray(d.exercises) ? d.exercises.length : 0,
        is_rest: Boolean(d.isRest),
      })),
    };
  }

  return null;
}

/**
 * Kullanıcının antrenman geçmişi, beslenme, vücut ölçümü, aktif programı ve sağlık kayıtlarını
 * AI koçunun hızlı ve doğru yorumlayacağı ön-hesaplanmış bağlama dönüştürür.
 */
export function buildUserTrainingContext(
  expertData: ExpertDataState | undefined,
  workouts: Workout[],
  options: BuildTrainingContextOptions = {}
): AIUserTrainingContext {
  const { range, cutoffIso } = resolveRangeAndCutoff(options);
  const rangeLabel = RANGE_LABELS[range];
  const includeHealth = options.includeHealth ?? true;
  const memoryEnabled = options.memoryEnabled ?? true;
  const personalProfileNotes = memoryEnabled
    ? String(options.personalProfileNotes ?? '').trim()
    : '';
  const athleteProfile: AIAthleteProfile = memoryEnabled && options.athleteProfile
    ? {
        training_time: String(options.athleteProfile.training_time ?? '').trim(),
        session_duration: String(options.athleteProfile.session_duration ?? '').trim(),
        sleep_tempo: String(options.athleteProfile.sleep_tempo ?? '').trim(),
        training_styles: Array.isArray(options.athleteProfile.training_styles)
          ? options.athleteProfile.training_styles.filter((s) => typeof s === 'string' && s.trim().length > 0)
          : [],
      }
    : {
        training_time: '',
        session_duration: '',
        sleep_tempo: '',
        training_styles: [],
      };
  const activeMemories = filterMemoriesForPrompt(options.memories ?? [], {
    memoryEnabled,
    includeHealth,
  });

  const formResetByExercise = new Map<string, string>();
  for (const mem of activeMemories) {
    if (mem.category !== 'form_reset' || !mem.exercise_name || !mem.effective_from) continue;
    const normEx = normalizeMemoryLookupKey(mem.exercise_name);
    if (!normEx) continue;
    const existingDate = formResetByExercise.get(normEx);
    if (!existingDate || mem.effective_from > existingDate) {
      formResetByExercise.set(normEx, mem.effective_from);
    }
  }

  const cutoff7 = daysAgoIso(7);

  const periodWorkouts = [...workouts]
    .filter((w) => !cutoffIso || (w.date || '') >= cutoffIso)
    .sort((a, b) => {
      const da = a.date || '';
      const db = b.date || '';
      return (da < db ? -1 : da > db ? 1 : 0) || (a.id ?? 0) - (b.id ?? 0);
    });

  const last7Workouts = workouts.filter((w) => (w.date || '') >= cutoff7);
  const activeWeeks = computeActiveWeeksSpan(periodWorkouts, range);

  const muscleInPeriod = new Map<string, number>();
  const muscle7 = new Map<string, number>();

  const exerciseMap = new Map<
    string,
    {
      exercise_name: string;
      muscle_group: string;
      sessions_count: number;
      first_e1rm_kg: number;
      latest_e1rm_kg: number;
      best_e1rm_kg: number;
      latest_weight_kg: number;
      latest_reps: number;
      rirSum: number;
      rirCount: number;
      reset_from: string | null;
      pre_reset_best_e1rm: number;
      post_sessions_count: number;
      post_first_e1rm_kg: number;
      post_latest_e1rm_kg: number;
      post_best_e1rm_kg: number;
      post_latest_weight_kg: number;
      post_latest_reps: number;
      post_rir_sum: number;
      post_rir_count: number;
    }
  >();

  const trendMap = new Map<
    string,
    {
      label: string;
      sessions: number;
      total_sets: number;
      total_volume_kg: number;
      rirSum: number;
      rirCount: number;
    }
  >();

  let totalVolumeInPeriod = 0;

  for (const w of periodWorkouts) {
    const workoutVol = computeWorkoutVolume(w);
    totalVolumeInPeriod += workoutVol;

    const bucket =
      range === '3months'
        ? getIsoWeekBucket(w.date || '')
        : getMonthBucket(w.date || '');

    let workoutSets = 0;
    let workoutRirSum = 0;
    let workoutRirCount = 0;

    for (const ex of w.exercises || []) {
      const sets = Array.isArray(ex.sets_data) ? ex.sets_data : [];
      const setCount = sets.length;
      if (setCount === 0) continue;

      workoutSets += setCount;
      const mg = ex.muscle_group || 'Diğer';
      muscleInPeriod.set(mg, (muscleInPeriod.get(mg) || 0) + setCount);

      let sessionBestE1rm = 0;
      let sessionTopWeight = 0;
      let sessionTopReps = 0;
      let sessionTopE1rmForSet = -1;

      for (const s of sets) {
        const wKg = Number(s.weight_kg || 0);
        const reps = Number(s.reps || 0);
        const e1rm = estimateE1RM(wKg, reps);
        if (e1rm > sessionBestE1rm) {
          sessionBestE1rm = e1rm;
        }
        if (
          e1rm > sessionTopE1rmForSet ||
          (e1rm === sessionTopE1rmForSet && wKg > sessionTopWeight)
        ) {
          sessionTopE1rmForSet = e1rm;
          sessionTopWeight = wKg;
          sessionTopReps = reps;
        }
        if (typeof s.rir === 'number' && Number.isFinite(s.rir)) {
          workoutRirSum += s.rir;
          workoutRirCount += 1;
        }
      }

      const exDisplayName = ex.exercise_name || ex.exercise_id;
      const key = exDisplayName;
      const resetFrom = formResetByExercise.get(normalizeMemoryLookupKey(exDisplayName)) ?? null;
      const workoutDateIso = String(w.date || '').slice(0, 10);
      const isPostReset = Boolean(resetFrom && workoutDateIso >= resetFrom);

      let sessionRirSum = 0;
      let sessionRirCount = 0;
      for (const s of sets) {
        if (typeof s.rir === 'number' && Number.isFinite(s.rir)) {
          sessionRirSum += s.rir;
          sessionRirCount += 1;
        }
      }

      const existing = exerciseMap.get(key);
      if (!existing) {
        exerciseMap.set(key, {
          exercise_name: exDisplayName,
          muscle_group: mg,
          sessions_count: 1,
          first_e1rm_kg: sessionBestE1rm,
          latest_e1rm_kg: sessionBestE1rm,
          best_e1rm_kg: sessionBestE1rm,
          latest_weight_kg: sessionTopWeight,
          latest_reps: sessionTopReps,
          rirSum: sessionRirSum,
          rirCount: sessionRirCount,
          reset_from: resetFrom,
          pre_reset_best_e1rm: !isPostReset && resetFrom ? sessionBestE1rm : 0,
          post_sessions_count: isPostReset ? 1 : 0,
          post_first_e1rm_kg: isPostReset ? sessionBestE1rm : 0,
          post_latest_e1rm_kg: isPostReset ? sessionBestE1rm : 0,
          post_best_e1rm_kg: isPostReset ? sessionBestE1rm : 0,
          post_latest_weight_kg: isPostReset ? sessionTopWeight : 0,
          post_latest_reps: isPostReset ? sessionTopReps : 0,
          post_rir_sum: isPostReset ? sessionRirSum : 0,
          post_rir_count: isPostReset ? sessionRirCount : 0,
        });
      } else {
        existing.sessions_count += 1;
        existing.latest_e1rm_kg = sessionBestE1rm;
        existing.latest_weight_kg = sessionTopWeight;
        existing.latest_reps = sessionTopReps;
        if (sessionBestE1rm > existing.best_e1rm_kg) {
          existing.best_e1rm_kg = sessionBestE1rm;
        }
        existing.rirSum += sessionRirSum;
        existing.rirCount += sessionRirCount;

        if (resetFrom) {
          if (isPostReset) {
            if (existing.post_sessions_count === 0) {
              existing.post_first_e1rm_kg = sessionBestE1rm;
            }
            existing.post_sessions_count += 1;
            existing.post_latest_e1rm_kg = sessionBestE1rm;
            existing.post_latest_weight_kg = sessionTopWeight;
            existing.post_latest_reps = sessionTopReps;
            if (sessionBestE1rm > existing.post_best_e1rm_kg) {
              existing.post_best_e1rm_kg = sessionBestE1rm;
            }
            existing.post_rir_sum += sessionRirSum;
            existing.post_rir_count += sessionRirCount;
          } else if (sessionBestE1rm > existing.pre_reset_best_e1rm) {
            existing.pre_reset_best_e1rm = sessionBestE1rm;
          }
        }
      }
    }

    if (bucket) {
      const existingBucket = trendMap.get(bucket.key) ?? {
        label: bucket.label,
        sessions: 0,
        total_sets: 0,
        total_volume_kg: 0,
        rirSum: 0,
        rirCount: 0,
      };
      existingBucket.sessions += 1;
      existingBucket.total_sets += workoutSets;
      existingBucket.total_volume_kg += workoutVol;
      existingBucket.rirSum += workoutRirSum;
      existingBucket.rirCount += workoutRirCount;
      trendMap.set(bucket.key, existingBucket);
    }
  }

  for (const w of last7Workouts) {
    for (const ex of w.exercises || []) {
      const setCount = Array.isArray(ex.sets_data) ? ex.sets_data.length : 0;
      if (setCount === 0) continue;
      const mg = ex.muscle_group || 'Diğer';
      muscle7.set(mg, (muscle7.get(mg) || 0) + setCount);
    }
  }

  const muscleVolume: MuscleVolumeSummary[] = Array.from(muscleInPeriod.entries())
    .map(([muscle_group, setsInPeriod]) => {
      const avgWeeklySets = round1(setsInPeriod / activeWeeks);
      return {
        muscle_group,
        sets_last_7_days: muscle7.get(muscle_group) || 0,
        sets_in_period: setsInPeriod,
        avg_weekly_sets: avgWeeklySets,
        volume_band: classifyVolumeBand(avgWeeklySets, muscle_group),
      };
    })
    .sort((a, b) => b.sets_in_period - a.sets_in_period);

  const topExercises: ExerciseProgressSummary[] = Array.from(exerciseMap.values())
    .sort((a, b) => b.sessions_count - a.sessions_count || b.best_e1rm_kg - a.best_e1rm_kg)
    .slice(0, 20)
    .map((item) => {
      const usePostReset = Boolean(item.reset_from && item.post_sessions_count > 0);
      const effectiveSessions = usePostReset ? item.post_sessions_count : item.sessions_count;
      const firstE1rm = usePostReset ? item.post_first_e1rm_kg : item.first_e1rm_kg;
      const latestE1rm = usePostReset ? item.post_latest_e1rm_kg : item.latest_e1rm_kg;
      const bestE1rm = usePostReset ? item.post_best_e1rm_kg : item.best_e1rm_kg;
      const latestWeight = usePostReset ? item.post_latest_weight_kg : item.latest_weight_kg;
      const latestReps = usePostReset ? item.post_latest_reps : item.latest_reps;
      const rirSum = usePostReset ? item.post_rir_sum : item.rirSum;
      const rirCount = usePostReset ? item.post_rir_count : item.rirCount;

      const deltaPct =
        effectiveSessions >= 2 && firstE1rm > 0
          ? round1(((latestE1rm - firstE1rm) / firstE1rm) * 100)
          : null;

      const entry: ExerciseProgressSummary = {
        exercise_name: item.exercise_name,
        muscle_group: item.muscle_group,
        sessions_count: effectiveSessions,
        latest_weight_kg: latestWeight,
        latest_reps: latestReps,
        first_e1rm_kg: firstE1rm,
        latest_e1rm_kg: latestE1rm,
        best_e1rm_kg: bestE1rm,
        e1rm_delta_pct: deltaPct,
        avg_rir: rirCount > 0 ? round1(rirSum / rirCount) : null,
      };
      if (item.reset_from) {
        entry.form_reset_from = item.reset_from;
        entry.pre_reset_best_e1rm_kg =
          item.pre_reset_best_e1rm > 0
            ? item.pre_reset_best_e1rm
            : item.best_e1rm_kg > 0
              ? item.best_e1rm_kg
              : null;
      }
      return entry;
    });

  const trendSeries: TrainingTrendBucket[] = Array.from(trendMap.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .slice(-12)
    .map(([, b]) => ({
      label: b.label,
      sessions: b.sessions,
      total_sets: b.total_sets,
      total_volume_kg: Math.round(b.total_volume_kg),
      avg_rir: b.rirCount > 0 ? round1(b.rirSum / b.rirCount) : null,
    }));

  const primaryGoalKey = expertData?.target_muscles?.primary_goal;
  const primaryGoalLabel =
    (primaryGoalKey && expertData?.catalog?.primary_goals?.[primaryGoalKey]) ||
    primaryGoalKey ||
    'Hipertrofi';

  const equipmentLabelMap = new Map<string, string>();
  for (const eq of expertData?.catalog?.gym_equipment || []) {
    equipmentLabelMap.set(eq.id, eq.label);
  }

  const preferredEq = expertData?.preferred_equipment || [];
  const defaultGym =
    (expertData?.default_gym_id
      ? expertData.gyms?.find((g) => g.id === expertData.default_gym_id)
      : undefined) ||
    expertData?.gyms?.find((g) => g.is_default) ||
    expertData?.gyms?.[0];
  const effectiveEquipmentIds = resolveEffectiveEquipmentIds(
    defaultGym?.equipment || [],
    preferredEq
  );
  const availableEquipment = effectiveEquipmentIds.map(
    (id) => equipmentLabelMap.get(id) || id
  );

  const activeInjuries = includeHealth
    ? (expertData?.injuries || [])
        .filter((inj) => inj.is_active !== false)
        .map((inj) => ({
          area: inj.area,
          injury_type: String(inj.injury_type),
          severity: inj.severity,
          notes: inj.notes || undefined,
        }))
    : [];

  const recentDoms: { date: string; muscle_group: string; severity: number }[] = [];
  if (includeHealth) {
    const domsDaily = expertData?.doms_daily || {};
    for (const dateKey of Object.keys(domsDaily).sort().reverse()) {
      const entries = domsDaily[dateKey] || [];
      for (const d of entries) {
        recentDoms.push({
          date: dateKey,
          muscle_group: d.muscle_group,
          severity: d.severity,
        });
        if (recentDoms.length >= 12) break;
      }
      if (recentDoms.length >= 12) break;
    }
  }

  const includeNutrition = options.includeNutrition ?? true;
  const body = buildBodyMeasurementsSummary(options, cutoffIso);
  const nutrition: NutritionHypertrophySummary = includeNutrition
    ? buildNutritionSummary(options, cutoffIso, body.current_weight_kg)
    : {
        hidden_by_user: true,
        logged_days: 0,
        avg_calories: null,
        avg_protein_g: null,
        protein_per_kg: null,
        avg_carbs_g: null,
        avg_fat_g: null,
        target_calories: null,
        target_protein_g: null,
        weekly_trend: [],
      };
  const activeProgram = buildActiveProgramSummary(options.user, expertData);
  const trainedExerciseNames = new Set(
    Array.from(exerciseMap.values()).map((item) => fastLowerTR(item.exercise_name.trim()))
  );
  const shouldIncludeProgramCatalog =
    options.includeProgramCatalog ?? Boolean(options.exercisesCatalog?.length);
  const filteredCatalog = shouldIncludeProgramCatalog
    ? buildFilteredExerciseCatalog({
        exercisesCatalog: options.exercisesCatalog,
        effectiveEquipmentIds,
        expertData,
        trainedExerciseNames,
      })
    : undefined;
  const programPlanning = shouldIncludeProgramCatalog
    ? buildProgramPlanningContext({
        user: options.user,
        expertData,
        selectedItems: filteredCatalog?.selectedItems,
      })
    : undefined;

  const contextResult: AIUserTrainingContext = {
    generated_at: new Date().toISOString(),
    range,
    range_label: rangeLabel,
    memory: {
      enabled: memoryEnabled,
      personal_profile_notes: personalProfileNotes,
      athlete_profile: athleteProfile,
      active_memories: activeMemories.map((m) => ({
        id: m.id,
        category: m.category,
        exercise_name: m.exercise_name,
        muscle_group: m.muscle_group,
        effective_from: m.effective_from,
        summary: m.summary,
      })),
    },
    profile: {
      primary_goal: primaryGoalLabel,
      priority_muscles: expertData?.target_muscles?.priority_muscles || [],
      default_gym_name: expertData?.default_gym_name || defaultGym?.name || null,
      equipment_count: availableEquipment.length,
      available_equipment: availableEquipment,
    },
    health: {
      hidden_by_user: !includeHealth,
      active_injuries: activeInjuries,
      recent_doms: recentDoms,
    },
    training_summary: {
      total_workouts_recorded: workouts.length,
      workouts_in_period: periodWorkouts.length,
      total_volume_in_period_kg: Math.round(totalVolumeInPeriod),
      muscle_volume: muscleVolume,
      top_exercises: topExercises,
      trend_series: trendSeries,
    },
    nutrition,
    body,
    active_program: activeProgram,
  };
  if (filteredCatalog) {
    contextResult.exercise_catalog = filteredCatalog.summary;
  }
  if (
    programPlanning &&
    (programPlanning.days_per_week !== null ||
      programPlanning.session_time_mins !== null ||
      programPlanning.fitness_level !== null ||
      programPlanning.custom_program !== null ||
      programPlanning.expert_split !== null)
  ) {
    contextResult.program_planning = programPlanning;
  }
  return contextResult;
}

function formatDeltaPct(delta: number | null): string {
  if (delta === null) return '—';
  const prefix = delta > 0 ? '+' : '';
  return `${prefix}${delta}%`;
}

function formatSignedKg(delta: number | null): string {
  if (delta === null) return '—';
  const prefix = delta > 0 ? '+' : '';
  return `${prefix}${delta} kg`;
}

/**
 * Ön-hesaplanmış antrenman, beslenme, ölçüm ve program bağlamını
 * yapay zekanın hızlı ve düşük token maliyetiyle okuyacağı kompakt Markdown + pipe tablolara dönüştürür.
 */
export function formatTrainingContextForPrompt(context: AIUserTrainingContext): string {
  const lines: string[] = [];
  const { profile, training_summary, nutrition, body, active_program, health, memory } = context;

  const hasStructuredAthleteProfile =
    memory.athlete_profile.training_time.length > 0 ||
    memory.athlete_profile.session_duration.length > 0 ||
    memory.athlete_profile.sleep_tempo.length > 0 ||
    memory.athlete_profile.training_styles.length > 0;

  lines.push(`### KULLANICI ANTRENMAN BAĞLAMI (${context.range_label})`);
  if (
    memory.enabled &&
    (hasStructuredAthleteProfile ||
      memory.personal_profile_notes.length > 0 ||
      memory.active_memories.length > 0)
  ) {
    lines.push('');
    lines.push('#### Kalıcı Koç Hafızası & Kişisel Sporcu Notları (ÖNCELİKLİ)');
    if (memory.athlete_profile.training_time) {
      lines.push(`- Tercih Edilen Antrenman Saati: ${memory.athlete_profile.training_time}`);
    }
    if (memory.athlete_profile.session_duration) {
      lines.push(`- Hedef Seans Süresi: ${memory.athlete_profile.session_duration}`);
    }
    if (memory.athlete_profile.sleep_tempo) {
      lines.push(`- Uyku ve Günlük Tempo: ${memory.athlete_profile.sleep_tempo}`);
    }
    if (memory.athlete_profile.training_styles.length > 0) {
      lines.push(`- Antrenman Tarzı: ${memory.athlete_profile.training_styles.join(', ')}`);
    }
    if (memory.personal_profile_notes.length > 0) {
      lines.push(`- Kişisel Sporcu Notu: ${memory.personal_profile_notes}`);
    }
    for (const m of memory.active_memories) {
      const catLabel =
        AI_MEMORY_CATEGORY_LABELS[m.category as keyof typeof AI_MEMORY_CATEGORY_LABELS] ??
        m.category;
      const scopeParts = [m.exercise_name, m.muscle_group, m.effective_from]
        .filter((part) => part && part.trim().length > 0)
        .join(' · ');
      const scopeTag = scopeParts ? ` (${scopeParts})` : '';
      lines.push(`- [${m.id}] ${catLabel}${scopeTag}: ${m.summary}`);
    }
    lines.push('');
  }
  lines.push(
    `- Hedef: ${profile.primary_goal} | Öncelikli Kaslar: ${
      profile.priority_muscles.length > 0 ? profile.priority_muscles.join(', ') : 'Belirtilmedi'
    }`
  );
  lines.push(
    `- Salon: ${profile.default_gym_name || 'Belirtilmedi'} | Ekipman (${profile.equipment_count}): ${
      profile.available_equipment.length > 0
        ? profile.available_equipment.join(', ')
        : 'Kayıtlı ekipman yok'
    }`
  );
  lines.push(
    `- Antrenman Özeti: Toplam ${training_summary.total_workouts_recorded} kayıt | Dönem İçi: ${training_summary.workouts_in_period} seans | Dönem Hacmi: ${training_summary.total_volume_in_period_kg} kg`
  );

  lines.push('');
  lines.push('#### Kas Grubu Hacmi');
  if (training_summary.muscle_volume.length > 0) {
    lines.push('| Kas Grubu | Son 7 Gün | Dönem Set | Haftalık Ort. | Hacim Bandı |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const m of training_summary.muscle_volume) {
      lines.push(
        `| ${m.muscle_group} | ${m.sets_last_7_days} | ${m.sets_in_period} | ${m.avg_weekly_sets} | ${m.volume_band} |`
      );
    }
  } else {
    lines.push('Dönem içinde kayıtlı kas grubu set verisi yok.');
  }

  lines.push('');
  lines.push('#### Egzersiz Progresyonu (e1RM)');
  if (training_summary.top_exercises.length > 0) {
    lines.push('| Egzersiz | Kas | Seans | İlk e1RM | Son e1RM | Değişim | En İyi e1RM | Son Set | Ort. RIR |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const ex of training_summary.top_exercises) {
      const rirStr = ex.avg_rir !== null ? String(ex.avg_rir) : '—';
      const exLabel = ex.form_reset_from
        ? `${ex.exercise_name} [Form Reset: ${ex.form_reset_from}]`
        : ex.exercise_name;
      lines.push(
        `| ${exLabel} | ${ex.muscle_group} | ${ex.sessions_count} | ${ex.first_e1rm_kg} kg | ${ex.latest_e1rm_kg} kg | ${formatDeltaPct(ex.e1rm_delta_pct)} | ${ex.best_e1rm_kg} kg | ${ex.latest_weight_kg} kg x ${ex.latest_reps} | ${rirStr} |`
      );
    }
    if (training_summary.top_exercises.some((ex) => Boolean(ex.form_reset_from))) {
      lines.push(
        '_Not: [Form Reset] işaretli hareketlerde İlk/Son e1RM ve Değişim % yalnızca form düzeltme tarihinden sonraki seanslara göre yeniden hesaplanmıştır._'
      );
    }
  } else {
    lines.push('Dönem içinde egzersiz progresyon verisi yok.');
  }

  lines.push('');
  lines.push('#### Dönemsel Antrenman Trendi');
  if (training_summary.trend_series.length > 0) {
    lines.push('| Dönem | Seans | Toplam Set | Hacim (kg) | Ort. RIR |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const t of training_summary.trend_series) {
      lines.push(
        `| ${t.label} | ${t.sessions} | ${t.total_sets} | ${t.total_volume_kg} | ${t.avg_rir !== null ? t.avg_rir : '—'} |`
      );
    }
  } else {
    lines.push('Dönemsel trend verisi yok.');
  }

  lines.push('');
  lines.push('#### Beslenme (Hipertrofi & Toparlanma)');
  if (nutrition.hidden_by_user) {
    lines.push(
      'Kullanıcı beslenme verilerini gizledi (hidden_by_user: true). Kalori, protein veya makro geçmişi varsayma.'
    );
  } else if (
    nutrition.logged_days > 0 ||
    nutrition.target_calories !== null ||
    nutrition.target_protein_g !== null
  ) {
    lines.push(
      `- Kayıtlı Gün: ${nutrition.logged_days} | Ort. Kalori: ${
        nutrition.avg_calories !== null ? `${nutrition.avg_calories} kcal` : '—'
      } (Hedef: ${nutrition.target_calories !== null ? `${nutrition.target_calories} kcal` : '—'})`
    );
    lines.push(
      `- Ort. Protein: ${
        nutrition.avg_protein_g !== null ? `${nutrition.avg_protein_g} g` : '—'
      } (${nutrition.protein_per_kg !== null ? `${nutrition.protein_per_kg} g/kg` : 'g/kg —'}, Hedef: ${
        nutrition.target_protein_g !== null ? `${nutrition.target_protein_g} g` : '—'
      }) | Karb: ${nutrition.avg_carbs_g !== null ? `${nutrition.avg_carbs_g} g` : '—'} | Yağ: ${
        nutrition.avg_fat_g !== null ? `${nutrition.avg_fat_g} g` : '—'
      }`
    );
    if (nutrition.weekly_trend.length > 0) {
      lines.push('| Hafta | Ort. Kalori | Ort. Protein |');
      lines.push('| --- | --- | --- |');
      for (const w of nutrition.weekly_trend) {
        lines.push(`| ${w.label} | ${w.calories} kcal | ${w.protein} g |`);
      }
    }
  } else {
    lines.push('Kayıtlı beslenme verisi yok.');
  }

  lines.push('');
  lines.push('#### Vücut Ölçümleri');
  if (body.current_weight_kg !== null || body.weight_points.length > 0) {
    lines.push(
      `- Güncel Kilo: ${body.current_weight_kg !== null ? `${body.current_weight_kg} kg` : '—'} | Boy: ${
        body.height_cm !== null ? `${body.height_cm} cm` : '—'
      } | BMI: ${body.bmi !== null ? body.bmi : '—'} | Hedef Kilo: ${
        body.target_weight_kg !== null ? `${body.target_weight_kg} kg` : '—'
      } | Dönem Değişimi: ${formatSignedKg(body.weight_delta_kg)}`
    );
    if (body.weight_points.length > 0) {
      lines.push('| Tarih | Kilo |');
      lines.push('| --- | --- |');
      for (const wp of body.weight_points) {
        lines.push(`| ${wp.label} | ${wp.weight_kg} kg |`);
      }
    }
  } else {
    lines.push('Kayıtlı vücut ölçüm verisi yok.');
  }

  lines.push('');
  lines.push('#### Aktif Program');
  if (active_program && active_program.days.length > 0) {
    lines.push(`- Plan: ${active_program.plan_name}`);
    lines.push('| Gün | Seans Tipi | Odak | Egzersiz Sayısı |');
    lines.push('| --- | --- | --- | --- |');
    for (const d of active_program.days) {
      lines.push(
        `| ${d.day} | ${d.session_type}${d.is_rest ? ' (Dinlenme)' : ''} | ${d.focus || '—'} | ${d.exercise_count} |`
      );
    }
  } else {
    lines.push('Kayıtlı aktif program bulunmuyor.');
  }

  lines.push('');
  lines.push('#### Sağlık, Sakatlık & DOMS');
  if (health.hidden_by_user) {
    lines.push(
      'Kullanıcı sakatlık ve DOMS verilerini gizledi (hidden_by_user: true). Sakatlık veya kas ağrısı varsayma.'
    );
  } else {
    if (health.active_injuries.length > 0) {
      lines.push('| Bölge | Tip | Şiddet | Not |');
      lines.push('| --- | --- | --- | --- |');
      for (const inj of health.active_injuries) {
        lines.push(
          `| ${inj.area} | ${inj.injury_type} | ${inj.severity}/5 | ${inj.notes || '—'} |`
        );
      }
    } else {
      lines.push('- Aktif sakatlık kaydı yok.');
    }

    if (health.recent_doms.length > 0) {
      lines.push('| Tarih | Kas Grubu | DOMS Şiddeti |');
      lines.push('| --- | --- | --- |');
      for (const d of health.recent_doms) {
        lines.push(`| ${d.date} | ${d.muscle_group} | ${d.severity}/5 |`);
      }
    } else {
      lines.push('- Son DOMS kaydı yok.');
    }
  }

  if (context.program_planning) {
    const pp = context.program_planning;
    const sourceLabels: Record<NonNullable<ProgramPlanningContext['days_per_week_source']>, string> = {
      profil: 'Profil',
      uzman_onerisi: 'Uzman Önerisi',
      ozel_program: 'Özel Program',
    };
    const daysText =
      pp.days_per_week !== null
        ? `${pp.days_per_week} gün${pp.days_per_week_source ? ` (${sourceLabels[pp.days_per_week_source]})` : ''}`
        : 'Belirtilmedi';
    const metaParts = [`Haftalık Antrenman Günü: ${daysText}`];
    if (pp.session_time_mins !== null) {
      metaParts.push(`Seans Süresi: ${pp.session_time_mins} dk`);
    }
    if (pp.fitness_level) {
      metaParts.push(`Seviye: ${pp.fitness_level}`);
    }

    lines.push('');
    lines.push('#### Program Planlama & Split Bağlamı');
    lines.push(`- ${metaParts.join(' | ')}`);
    if (pp.custom_program) {
      const restText =
        pp.custom_program.rest_days.length > 0
          ? pp.custom_program.rest_days.join(', ')
          : 'Yok';
      const trainText =
        pp.custom_program.training_days.length > 0
          ? pp.custom_program.training_days.join(', ')
          : 'Yok';
      lines.push(
        `- Özel Program Dinlenme Günleri: ${restText} | Antrenman Günleri: ${trainText}`
      );
    }
    if (pp.expert_split) {
      const splitDaysLabel = pp.expert_split.days_per_week
        ? `, ${pp.expert_split.days_per_week} gün/hafta`
        : '';
      lines.push(
        `- Uzman Sistem Referans Spliti (${pp.expert_split.name}${splitDaysLabel} — yalnızca kesişim kataloğundan geçen hareketlerle):`
      );
      for (const d of pp.expert_split.days) {
        if (d.is_rest) {
          lines.push(`  • ${d.day}: Dinlenme`);
        } else {
          const exText =
            d.exercises.length > 0
              ? d.exercises
                  .map((e) =>
                    e.prescription ? `${e.id}|${e.name} (${e.prescription})` : `${e.id}|${e.name}`
                  )
                  .join(', ')
              : 'Kesişim kataloğundan uygun hareket seç';
          lines.push(
            `  • ${d.day} (${d.session_type}${d.focus ? ` — ${d.focus}` : ''}): ${exText}`
          );
        }
      }
    }
  }

  if (context.exercise_catalog && context.exercise_catalog.groups.length > 0) {
    lines.push('');
    lines.push('#### Kullanılabilir Egzersiz Kataloğu (id|ad)');
    lines.push(
      '_Salon ekipmanları, kişisel ekipman tercihleri ve tercih edilen hareketlerin kesişimiyle süzülmüş havuz (önerilmesin listesi hariç). Program önerisinde (`program_proposal`) yalnızca aşağıdaki gerçek `id|ad` çiftlerini kullan:_'
    );
    for (const group of context.exercise_catalog.groups) {
      const serialized = group.exercises.map((ex) => `${ex.id}|${ex.name}`).join(', ');
      lines.push(`- **${group.muscle_group}**: ${serialized}`);
    }
  }

  return lines.join('\n');
}

export function formatTrainingContextJson(context: AIUserTrainingContext): string {
  return JSON.stringify(context, null, 2);
}
