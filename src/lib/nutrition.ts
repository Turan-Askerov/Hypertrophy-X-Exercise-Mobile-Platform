import type { NutritionHistoryItem, NutritionLog } from '../types/nutrition';
import type { User } from '../types/user';

export const MAX_MACRO_LIMITS = {
  fat: 500, // Maksimum 500g Yağ (~4.500 kcal)
  carbs: 1500, // Maksimum 1.500g Karbonhidrat (~6.000 kcal)
  protein: 600, // Maksimum 600g Protein (~2.400 kcal)
  calories: 20000, // Maksimum 20.000 kcal
} as const;

export const EMPTY_NUTRITION_LOG: NutritionLog = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  notes: '',
};

export const MONTH_NAMES_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;

export const MONTH_SHORT_TR = [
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

export const WEEK_DAY_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'] as const;

const Y_AXIS_CANDIDATE_STEPS = [
  10, 20, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000,
] as const;

export type NutritionPeriod = 'weekly' | 'monthly' | 'yearly';

export type PeriodChartEntry = {
  key: string;
  date: string;
  displayDate: string;
  shortLabel: string;
  hasData: boolean;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type NutritionTargetsSummary = {
  calories: number;
  minCalories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export function hasNutritionLogData(log?: Partial<NutritionLog> | null): boolean {
  if (!log) return false;
  return (
    Number(log.calories || 0) > 0 ||
    Number(log.protein || 0) > 0 ||
    Number(log.carbs || 0) > 0 ||
    Number(log.fat || 0) > 0
  );
}

/**
 * Android Hermes JNI/ICU köprüsünü aşmadan Türkçe binlik (.) ve ondalık (,) biçimlemesi yapar.
 */
export function formatNumberTR(num: number): string {
  if (!Number.isFinite(num)) return '0';

  const normalized = Math.abs(num) < 1e-9 ? 0 : num;
  const sign = normalized < 0 ? '-' : '';
  const abs = Math.abs(normalized);

  if (abs % 1 === 0) {
    const intStr = String(Math.trunc(abs)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${sign}${intStr}`;
  }

  const fixed = abs.toFixed(1);
  const dotIdx = fixed.indexOf('.');
  const intPart = dotIdx >= 0 ? fixed.slice(0, dotIdx) : fixed;
  const fracPart = dotIdx >= 0 ? fixed.slice(dotIdx + 1) : '0';
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}${groupedInt},${fracPart}`;
}

export function getTodayIsoString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetIsoDate(dateIso: string, offsetDays: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  dateObj.setDate(dateObj.getDate() + offsetDays);
  const rY = dateObj.getFullYear();
  const rM = String(dateObj.getMonth() + 1).padStart(2, '0');
  const rD = String(dateObj.getDate()).padStart(2, '0');
  return `${rY}-${rM}-${rD}`;
}

export function formatHeaderDate(dateIso: string, todayIso: string): string {
  if (dateIso === todayIso) return 'Bugün';
  const [, m, d] = dateIso.split('-').map(Number);
  return `${d} ${MONTH_NAMES_TR[(m || 1) - 1] ?? ''}`;
}

export function formatShortDateTR(dateIso: string): string {
  const [, m, d] = dateIso.split('-').map(Number);
  return `${d} ${MONTH_SHORT_TR[(m || 1) - 1] ?? ''}`;
}

export function formatMonthTR(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  return `${MONTH_NAMES_TR[(m || 1) - 1] ?? ''} ${y}`;
}

export function offsetMonth(yearMonth: string, offset: number): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const d = new Date(y, m - 1 + offset, 1);
  const rY = d.getFullYear();
  const rM = String(d.getMonth() + 1).padStart(2, '0');
  return `${rY}-${rM}`;
}

export function getMonthShortNameTR(monthNum: number): string {
  return MONTH_SHORT_TR[(monthNum || 1) - 1] || '';
}

export function getMondayIso(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  let dayOfWeek = dateObj.getDay() - 1;
  if (dayOfWeek < 0) dayOfWeek = 6;
  const monday = new Date(y, m - 1, d - dayOfWeek);
  const cY = monday.getFullYear();
  const cM = String(monday.getMonth() + 1).padStart(2, '0');
  const cD = String(monday.getDate()).padStart(2, '0');
  return `${cY}-${cM}-${cD}`;
}

export function getMondayWeekdayIndex(dateIso: string): number {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay() - 1;
  return dayOfWeek < 0 ? 6 : dayOfWeek;
}

export function getWeekDaysFromMonday(
  mondayIso: string,
  selectedDateIso: string,
  todayIso: string
) {
  const [y, m, d] = mondayIso.split('-').map(Number);
  const result = [];

  for (let i = 0; i < 7; i++) {
    const cur = new Date(y, m - 1, d + i);
    const cY = cur.getFullYear();
    const cM = String(cur.getMonth() + 1).padStart(2, '0');
    const cD = String(cur.getDate()).padStart(2, '0');
    const iso = `${cY}-${cM}-${cD}`;
    result.push({
      label: WEEK_DAY_LABELS[i],
      date: iso,
      dayNum: cur.getDate(),
      isToday: iso === todayIso,
      isSelected: iso === selectedDateIso,
    });
  }
  return result;
}

export function calculateYAxisSteps(maxValue: number): number[] {
  const safeMax = Math.max(maxValue, 10);

  let bestStep = 100;
  let bestIntervals = 3;
  let minDiff = Infinity;

  for (const step of Y_AXIS_CANDIDATE_STEPS) {
    for (const intervals of [3, 4, 5]) {
      const top = step * intervals;
      if (top >= safeMax) {
        const diff = top - safeMax;
        if (diff < minDiff) {
          minDiff = diff;
          bestStep = step;
          bestIntervals = intervals;
        }
      }
    }
  }

  const steps: number[] = [];
  for (let i = bestIntervals; i >= 0; i--) {
    steps.push(bestStep * i);
  }
  return steps;
}

export function parseDailyNutritionToHistory(
  raw: string | Record<string, Partial<NutritionLog>> | null | undefined
): NutritionHistoryItem[] {
  if (!raw) return [];

  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '{}') return [];
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return [];
  }

  const items: NutritionHistoryItem[] = [];
  for (const [dateStr, entry] of Object.entries(parsed as Record<string, unknown>)) {
    if (!dateStr || !entry || typeof entry !== 'object') continue;
    const rec = entry as Partial<NutritionLog>;
    items.push({
      date: dateStr,
      calories: Number(rec.calories || 0),
      protein: Number(rec.protein || 0),
      carbs: Number(rec.carbs || 0),
      fat: Number(rec.fat || 0),
      notes: typeof rec.notes === 'string' ? rec.notes : '',
      updated_at: typeof rec.updated_at === 'string' ? rec.updated_at : undefined,
    });
  }

  items.sort((a, b) => b.date.localeCompare(a.date));
  return items;
}

export function buildLogsByDateMap(history: NutritionHistoryItem[]): Map<string, NutritionLog> {
  const map = new Map<string, NutritionLog>();
  for (const item of history) {
    if (!item?.date) continue;
    map.set(item.date, {
      calories: Number(item.calories || 0),
      protein: Number(item.protein || 0),
      carbs: Number(item.carbs || 0),
      fat: Number(item.fat || 0),
      notes: item.notes ?? '',
      updated_at: item.updated_at,
    });
  }
  return map;
}

/**
 * Gerçek ardışık beslenme gün serisini O(k) sürede hesaplar.
 * Bugün henüz kayıt girilmediyse dünden geriye sayarak aktif seriyi korur.
 */
export function calculateNutritionStreak(
  logMap: Map<string, NutritionLog>,
  todayIso: string
): number {
  let cursor = hasNutritionLogData(logMap.get(todayIso))
    ? todayIso
    : offsetIsoDate(todayIso, -1);

  if (!hasNutritionLogData(logMap.get(cursor))) {
    return 0;
  }

  let streak = 0;
  while (hasNutritionLogData(logMap.get(cursor))) {
    streak += 1;
    cursor = offsetIsoDate(cursor, -1);
  }
  return streak;
}

export function calculateNutritionTargets(
  user?: Pick<
    User,
    'weight' | 'height' | 'age' | 'gender' | 'fitness_level' | 'goal'
  > | null
): NutritionTargetsSummary {
  const weight = user?.weight || 80;
  const height = user?.height || 178;
  const age = user?.age || 25;
  const gender = user?.gender || 'male';
  const level = user?.fitness_level || 'Beginner';
  const goal = user?.goal || 'bulk';

  const bmr =
    gender === 'female'
      ? 447.593 + 9.247 * weight + 3.098 * height - 4.33 * age
      : 88.362 + 13.397 * weight + 4.799 * height - 5.677 * age;

  const multipliers: Record<string, number> = {
    Beginner: 1.2,
    Intermediate: 1.375,
    Advanced: 1.55,
  };
  const mult = multipliers[level] || 1.2;
  const tdee = Math.round(bmr * mult);

  let targetCal = tdee;
  if (goal === 'bulk') {
    targetCal += 300;
  } else if (goal === 'cut') {
    targetCal -= 500;
  }
  if (!targetCal || targetCal < 1200) {
    targetCal = 2500;
  }

  const minCalories = targetCal;
  const targetProt = Math.round(weight * (goal === 'cut' ? 2.2 : 2.0)) || 160;
  const targetFat = Math.round(weight * 0.9) || 72;
  const targetCarbs =
    Math.round(Math.max(0, targetCal - targetProt * 4 - targetFat * 9) / 4) || 280;

  return {
    calories: targetCal,
    minCalories,
    protein: targetProt,
    carbs: targetCarbs,
    fat: targetFat,
  };
}

export function buildPeriodChartSeries({
  period,
  todayIso,
  activeWeekOffset,
  activeMonth,
  activeYear,
  logMap,
}: {
  period: NutritionPeriod;
  todayIso: string;
  activeWeekOffset: number;
  activeMonth: string;
  activeYear: number;
  logMap: Map<string, NutritionLog>;
}): PeriodChartEntry[] {
  if (period === 'weekly') {
    const items: PeriodChartEntry[] = [];
    for (let i = 6; i >= 0; i--) {
      const dStr = offsetIsoDate(todayIso, activeWeekOffset * 7 - i);
      const log = logMap.get(dStr);
      const short = formatShortDateTR(dStr);
      items.push({
        key: dStr,
        date: dStr,
        displayDate: short,
        shortLabel: short,
        hasData: hasNutritionLogData(log),
        calories: log?.calories || 0,
        protein: log?.protein || 0,
        carbs: log?.carbs || 0,
        fat: log?.fat || 0,
      });
    }
    return items;
  }

  if (period === 'monthly') {
    const [y, m] = activeMonth.split('-').map(Number);
    const daysCount = new Date(y, m, 0).getDate();
    const mStr = String(m).padStart(2, '0');
    const items: PeriodChartEntry[] = [];
    for (let d = 1; d <= daysCount; d++) {
      const dayStr = String(d).padStart(2, '0');
      const dStr = `${y}-${mStr}-${dayStr}`;
      const log = logMap.get(dStr);
      items.push({
        key: dStr,
        date: dStr,
        displayDate: formatShortDateTR(dStr),
        shortLabel: `${d}`,
        hasData: hasNutritionLogData(log),
        calories: log?.calories || 0,
        protein: log?.protein || 0,
        carbs: log?.carbs || 0,
        fat: log?.fat || 0,
      });
    }
    return items;
  }

  // Yıllık görünüm: tüm logMap üzerinde tek O(N) geçiş
  const buckets = Array.from({ length: 12 }, () => ({
    count: 0,
    cal: 0,
    prot: 0,
    carb: 0,
    fat: 0,
  }));
  const yearPrefix = `${activeYear}-`;

  for (const [dateKey, log] of logMap.entries()) {
    if (!dateKey.startsWith(yearPrefix) || dateKey.length < 7) continue;
    if (!hasNutritionLogData(log)) continue;

    const monthIdx = Number(dateKey.slice(5, 7)) - 1;
    if (monthIdx < 0 || monthIdx > 11) continue;

    const bucket = buckets[monthIdx];
    bucket.count += 1;
    bucket.cal += log.calories || 0;
    bucket.prot += log.protein || 0;
    bucket.carb += log.carbs || 0;
    bucket.fat += log.fat || 0;
  }

  return buckets.map((bucket, idx) => {
    const m = idx + 1;
    const mStr = String(m).padStart(2, '0');
    const prefix = `${activeYear}-${mStr}`;
    const hasData = bucket.count > 0;
    const shortLabel = getMonthShortNameTR(m);
    return {
      key: prefix,
      date: prefix,
      displayDate: `${shortLabel} ${activeYear}`,
      shortLabel,
      hasData,
      calories: hasData ? Math.round(bucket.cal / bucket.count) : 0,
      protein: hasData ? Math.round(bucket.prot / bucket.count) : 0,
      carbs: hasData ? Math.round(bucket.carb / bucket.count) : 0,
      fat: hasData ? Math.round(bucket.fat / bucket.count) : 0,
    };
  });
}

export function calculatePeriodMacroAverages(entries: PeriodChartEntry[]): {
  avgCal: number;
  avgProt: number;
  avgCarb: number;
  avgFat: number;
} {
  let count = 0;
  let totalCal = 0;
  let totalProt = 0;
  let totalCarb = 0;
  let totalFat = 0;

  for (const entry of entries) {
    if (!entry.hasData) continue;
    count += 1;
    totalCal += entry.calories;
    totalProt += entry.protein;
    totalCarb += entry.carbs;
    totalFat += entry.fat;
  }

  if (count === 0) {
    return { avgCal: 0, avgProt: 0, avgCarb: 0, avgFat: 0 };
  }

  return {
    avgCal: Math.round(totalCal / count),
    avgProt: Math.round(totalProt / count),
    avgCarb: Math.round(totalCarb / count),
    avgFat: Math.round(totalFat / count),
  };
}
