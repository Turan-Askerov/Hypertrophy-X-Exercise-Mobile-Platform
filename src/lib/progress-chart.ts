import type { ProgressChartResponse, ProgressMetric, ProgressPeriod } from '../types/progress.ts';
import type { Workout } from '../types/workout.ts';
import { formatWeight } from './number.ts';
import { fastLowerTR } from './tr-text.ts';

export const PROGRESS_PERIOD_OPTIONS: readonly {
  value: ProgressPeriod;
  label: string;
}[] = [
  { value: '3months', label: '3 Aylık' },
  { value: 'yearly', label: 'Yıllık' },
  { value: 'all', label: 'Genel' },
] as const;

export const PROGRESS_SINGLE_SCREEN_PERIOD_OPTIONS: readonly {
  value: Exclude<ProgressPeriod, 'all'>;
  label: string;
}[] = [
  { value: '3months', label: '3 Aylık' },
  { value: '6months', label: '6 Aylık' },
  { value: 'yearly', label: 'Yıllık' },
] as const;

export const PROGRESS_CHART_TYPE_OPTIONS: readonly {
  value: ProgressMetric;
  label: string;
}[] = [
  { value: 'weight', label: 'Ağırlık – Zaman' },
  { value: 'weight-reps', label: 'Ağırlık + Tekrar' },
  { value: 'performance', label: 'Performans – Zaman' },
] as const;

export function getProgressChartTypeLabel(metric: ProgressMetric): string {
  if (metric === 'weight-reps') return 'Ağırlık + Tekrar';
  if (metric === 'performance') return 'Performans – Zaman';
  return 'Ağırlık – Zaman';
}

export function getProgressPeriodLabel(period: ProgressPeriod): string {
  if (period === '3months') return '3 Aylık';
  if (period === '6months') return '6 Aylık';
  if (period === 'yearly') return 'Yıllık';
  return 'Genel';
}

export function subtractCalendarMonths(date: Date, months: number): Date {
  const firstOfTargetMonth = new Date(date.getFullYear(), date.getMonth() - months, 1);
  const lastDayOfTargetMonth = new Date(
    firstOfTargetMonth.getFullYear(),
    firstOfTargetMonth.getMonth() + 1,
    0
  ).getDate();
  const clampedDay = Math.min(date.getDate(), lastDayOfTargetMonth);
  return new Date(
    firstOfTargetMonth.getFullYear(),
    firstOfTargetMonth.getMonth(),
    clampedDay,
    0,
    0,
    0,
    0
  );
}

export function filterChartPointsByPeriod<T extends { dateObj: Date }>(
  points: T[],
  period: ProgressPeriod
): T[] {
  if (points.length === 0 || period === 'all') {
    return points;
  }

  const latestDate = points.reduce(
    (latest, p) => (p.dateObj.getTime() > latest.getTime() ? p.dateObj : latest),
    points[0].dateObj
  );

  if (period === '3months') {
    const cutoffTime = subtractCalendarMonths(latestDate, 3).getTime();
    const filtered = points.filter((p) => p.dateObj.getTime() >= cutoffTime);
    return filtered.length > 0 ? filtered : points;
  }

  if (period === '6months') {
    const cutoffTime = subtractCalendarMonths(latestDate, 6).getTime();
    const filtered = points.filter((p) => p.dateObj.getTime() >= cutoffTime);
    return filtered.length > 0 ? filtered : points;
  }

  if (period === 'yearly') {
    const cutoffTime = latestDate.getTime() - 365 * 24 * 60 * 60 * 1000;
    const filtered = points.filter((p) => p.dateObj.getTime() >= cutoffTime);
    return filtered.length > 0 ? filtered : points;
  }

  return points;
}

export type WeightAxisTick = {
  val: number;
  label: string;
  y: number;
};

export type WeightAxisScale = {
  minWeight: number;
  maxWeight: number;
  ticks: WeightAxisTick[];
};

const ROUND_STEPS = [50, 25, 20, 10, 5, 2, 1, 2.5, 0.5];

function roundnessBonus(val: number, span: number): number {
  const scaled = Math.round(val * 100);
  if (scaled % 1000 === 0) return span * 0.1;
  if (scaled % 500 === 0) return span * 0.065;
  if (scaled % 100 === 0) return span * 0.035;
  if (scaled % 50 === 0) return span * 0.015;
  return 0;
}

/**
 * Verilen ağırlığı [plotTop, plotTop + plotHeight] piksel aralığına eşler.
 */
export function weightToChartY(
  weight: number,
  minWeight: number,
  maxWeight: number,
  plotTop: number,
  plotHeight: number
): number {
  if (maxWeight <= minWeight) {
    return plotTop + plotHeight / 2;
  }
  const ratio = (weight - minWeight) / (maxWeight - minWeight);
  const clampedRatio = Math.max(0, Math.min(1, ratio));
  return plotTop + plotHeight - clampedRatio * plotHeight;
}

function findStepMultiplesInGap(
  low: number,
  high: number,
  step: number
): number[] {
  const eps = 1e-6;
  const startIdx = Math.floor((low + eps) / step) + 1;
  const endIdx = Math.ceil((high - eps) / step) - 1;
  const result: number[] = [];
  for (let i = startIdx; i <= endIdx; i++) {
    result.push(Math.round(i * step * 100) / 100);
  }
  return result;
}

/**
 * Sol Y ekseni değerlerini öncelikle kullanıcının kaldırdığı ve yuvarlak ağırlıklardan seçer.
 * Geniş aralıklar boş kalırsa kullanıcının gerçek alt/üst sınırlarını koruyarak
 * tüm boş aralıkları yuvarlak ara değerlerle eşit ve boşluksuz biçimde doldurur.
 */
export function buildWeightAxisTicks(
  weights: number[],
  plotTop: number,
  plotHeight: number,
  options?: { maxTicks?: number; minGapPx?: number; fillGapPx?: number }
): WeightAxisScale {
  const maxTicks = options?.maxTicks ?? 7;
  const minGapPx = options?.minGapPx ?? 21;
  const fillGapPx = options?.fillGapPx ?? 42;

  const cleaned = weights
    .filter((w) => Number.isFinite(w) && w >= 0)
    .map((w) => Math.round(w * 100) / 100);

  if (cleaned.length === 0) {
    return { minWeight: 0, maxWeight: 0, ticks: [] };
  }

  const unique = Array.from(new Set(cleaned)).sort((a, b) => a - b);

  // Tek ağırlık varsa etrafına simetrik yuvarlak kılavuz değerleri ekle (kullanıcının ağırlığı tam ortada kalır)
  if (unique.length === 1) {
    const only = unique[0];
    const step = only >= 20 ? 5 : only >= 6 ? 2 : only >= 2 ? 1 : 0.5;
    const minWeight = Math.max(0, only - 2 * step);
    const maxWeight = Math.max(minWeight + 4 * step, only + 2 * step);
    const selected: number[] = [];
    for (let v = maxWeight; v >= minWeight - 1e-6; v -= step) {
      selected.push(Math.round(v * 100) / 100);
    }
    if (!selected.includes(only)) {
      selected.push(only);
      selected.sort((a, b) => b - a);
    }
    return {
      minWeight,
      maxWeight,
      ticks: selected.map((val) => ({
        val,
        label: formatWeight(val),
        y: weightToChartY(val, minWeight, maxWeight, plotTop, plotHeight),
      })),
    };
  }

  const minWeight = unique[0];
  const maxWeight = unique[unique.length - 1];
  const span = maxWeight - minWeight || 1;

  const getY = (val: number) =>
    weightToChartY(val, minWeight, maxWeight, plotTop, plotHeight);

  const selected: number[] = [minWeight, maxWeight];
  const chosenSet = new Set<number>(selected);
  const interiors = unique.slice(1, -1);

  const hasRoomFromAll = (candidate: number) => {
    const cy = getY(candidate);
    return selected.every((existing) => Math.abs(cy - getY(existing)) >= minGapPx);
  };

  // 1. Aşama: Öncelikle kullanıcının kaldırdığı ağırlıklar arasından yuvarlak/dengeli ara değerleri ekle
  const preferredUserSlots = Math.min(3, Math.max(0, maxTicks - 2));
  for (let slot = 1; slot <= preferredUserSlots; slot++) {
    if (selected.length >= maxTicks) break;
    const targetVal = minWeight + (slot / (preferredUserSlots + 1)) * span;
    let bestCandidate: number | null = null;
    let bestScore = Infinity;

    for (const candidate of interiors) {
      if (chosenSet.has(candidate) || !hasRoomFromAll(candidate)) continue;
      const score =
        Math.abs(candidate - targetVal) - roundnessBonus(candidate, span);
      if (score < bestScore) {
        bestScore = score;
        bestCandidate = candidate;
      }
    }

    if (bestCandidate !== null) {
      chosenSet.add(bestCandidate);
      selected.push(bestCandidate);
    }
  }

  for (const candidate of interiors) {
    if (selected.length >= maxTicks) break;
    if (!chosenSet.has(candidate) && hasRoomFromAll(candidate)) {
      chosenSet.add(candidate);
      selected.push(candidate);
    }
  }

  // 2. Aşama: Diğer boş aralıklara da yer ayırarak tüm geniş aralıkları yuvarlak değerlerle doldur
  while (selected.length < maxTicks) {
    selected.sort((a, b) => a - b);

    const wideGaps: { low: number; high: number; gapPx: number }[] = [];
    for (let i = 0; i < selected.length - 1; i++) {
      const low = selected[i];
      const high = selected[i + 1];
      const gapPx = Math.abs(getY(high) - getY(low));
      if (gapPx >= fillGapPx) {
        wideGaps.push({ low, high, gapPx });
      }
    }

    if (wideGaps.length === 0) {
      break;
    }

    wideGaps.sort((a, b) => b.gapPx - a.gapPx);
    const { low: lowVal, high: highVal } = wideGaps[0];

    const remainingSlots = maxTicks - selected.length;
    const otherWideGapsCount = wideGaps.length - 1;
    const allowedForThisGap = Math.max(1, remainingSlots - otherWideGapsCount);

    let batchAdded = false;
    for (const step of ROUND_STEPS) {
      const multiples = findStepMultiplesInGap(lowVal, highVal, step);
      if (multiples.length === 0 || multiples.length > allowedForThisGap) continue;

      const allVals = [lowVal, ...multiples, highVal];
      const spacingsOk = allVals.every(
        (v, idx) =>
          idx === 0 || Math.abs(getY(v) - getY(allVals[idx - 1])) >= minGapPx
      );
      if (!spacingsOk) continue;

      const maxSubGapPx = Math.max(
        ...allVals
          .slice(1)
          .map((v, idx) => Math.abs(getY(v) - getY(allVals[idx])))
      );
      if (maxSubGapPx < fillGapPx) {
        for (const m of multiples) {
          chosenSet.add(m);
          selected.push(m);
        }
        batchAdded = true;
        break;
      }
    }

    if (batchAdded) continue;

    const midVal = (lowVal + highVal) / 2;
    const gapSpan = highVal - lowVal || 1;
    let bestFill: number | null = null;
    let bestFillScore = Infinity;

    for (const step of ROUND_STEPS) {
      const multiples = findStepMultiplesInGap(lowVal, highVal, step);
      for (const candidate of multiples) {
        if (chosenSet.has(candidate)) continue;
        const cy = getY(candidate);
        if (
          Math.abs(cy - getY(lowVal)) < minGapPx ||
          Math.abs(cy - getY(highVal)) < minGapPx
        ) {
          continue;
        }
        const score =
          Math.abs(candidate - midVal) - roundnessBonus(candidate, gapSpan);
        if (score < bestFillScore) {
          bestFillScore = score;
          bestFill = candidate;
        }
      }
    }

    if (bestFill === null) {
      break;
    }

    chosenSet.add(bestFill);
    selected.push(bestFill);
  }

  selected.sort((a, b) => b - a);

  return {
    minWeight,
    maxWeight,
    ticks: selected.map((val) => ({
      val,
      label: formatWeight(val),
      y: getY(val),
    })),
  };
}

export const IMPROVEMENT_GROUP_ORDER = [
  { id: 'chest', title: 'GÖĞÜS', dotColor: '#22D3EE' },
  { id: 'back', title: 'SIRT', dotColor: '#818CF8' },
  { id: 'shoulders', title: 'OMUZ', dotColor: '#C084FC' },
  { id: 'arms', title: 'KOL', dotColor: '#FBBF24' },
  { id: 'legs', title: 'BACAK', dotColor: '#FB7185' },
  { id: 'core', title: 'BEL / CORE', dotColor: '#2DD4BF' },
  { id: 'rotators', title: 'ROTATORLAR', dotColor: '#F472B6' },
  { id: 'scapula', title: 'SKAPULA', dotColor: '#FDA4AF' },
  { id: 'other', title: 'DİĞER', dotColor: '#94A3B8' },
] as const;

export type ImprovementGroupId = (typeof IMPROVEMENT_GROUP_ORDER)[number]['id'];

export type ImprovementGroup<T> = {
  id: ImprovementGroupId;
  title: string;
  dotColor: string;
  items: T[];
};

const CORE_EXERCISE_KEYWORDS = [
  'back extension',
  'hyperextension',
  'plank',
  'crunch',
  'leg raise',
];

export function resolveImprovementGroupId(
  muscle?: string | null,
  exerciseName?: string | null
): ImprovementGroupId {
  const m = fastLowerTR(String(muscle || '').trim());
  const ex = fastLowerTR(String(exerciseName || '').trim());

  // 1. Özelleşmiş gruplar (Rotatorlar, Skapula, Bel / Core)
  if (
    m.includes('rotat') ||
    ex.includes('rotat') ||
    m.includes('subscapular') ||
    ex.includes('subscapular') ||
    m.includes('infraspinatus') ||
    ex.includes('infraspinatus') ||
    m.includes('supraspinatus') ||
    ex.includes('supraspinatus') ||
    m.includes('teres_minor') ||
    ex.includes('teres_minor') ||
    m.includes('90/90') ||
    ex.includes('90/90') ||
    m.includes('omuz r.') ||
    m.includes('kalça r.') ||
    m.includes('kalca r.')
  ) {
    return 'rotators';
  }

  if (
    m.includes('skapula') ||
    ex.includes('skapula') ||
    m.includes('scapula') ||
    ex.includes('scapula') ||
    m.includes('serratus') ||
    ex.includes('serratus')
  ) {
    return 'scapula';
  }

  if (
    m === 'bel' ||
    /(?:^|[\s/,-])bel(?:$|[\s/,-])/.test(m) ||
    m.includes('lower back') ||
    m.includes('lower_back') ||
    m.includes('spinal_erector') ||
    m.includes('erector') ||
    m.includes('core') ||
    m.includes('karın') ||
    m.includes('karin') ||
    m.includes('abs') ||
    m.includes('abdominal') ||
    m.includes('oblik') ||
    m.includes('oblique') ||
    m.includes('transverse') ||
    CORE_EXERCISE_KEYWORDS.some((kw) => ex.includes(kw))
  ) {
    return 'core';
  }

  // 2. Ana kas grupları
  if (m.includes('göğüs') || m.includes('gogus') || m.includes('chest') || m.includes('pec')) {
    return 'chest';
  }

  if (
    m.includes('sırt') ||
    m.includes('sirt') ||
    m.includes('back') ||
    m.includes('kanat') ||
    m.includes('lat') ||
    m.includes('trapez') ||
    m.includes('trap') ||
    m.includes('rhomboid')
  ) {
    return 'back';
  }

  if (m.includes('omuz') || m.includes('shoulder') || m.includes('delt')) {
    return 'shoulders';
  }

  if (
    m.includes('kol') ||
    m.includes('arm') ||
    m.includes('bicep') ||
    m.includes('pazu') ||
    m.includes('tricep') ||
    m.includes('forearm') ||
    m.includes('brachial')
  ) {
    return 'arms';
  }

  if (
    m.includes('bacak') ||
    m.includes('leg') ||
    m.includes('alt vücut') ||
    m.includes('alt vucut') ||
    m.includes('quad') ||
    m.includes('hamstring') ||
    m.includes('glute') ||
    m.includes('kalça') ||
    m.includes('kalca') ||
    m.includes('calf') ||
    m.includes('calves') ||
    m.includes('baldır') ||
    m.includes('baldir') ||
    m.includes('adductor') ||
    m.includes('abductor')
  ) {
    return 'legs';
  }

  return 'other';
}

export function buildImprovementGroups<
  T extends { muscle?: string | null; name?: string | null },
>(items: T[]): ImprovementGroup<T>[] {
  if (!items || items.length === 0) return [];

  const buckets = new Map<ImprovementGroupId, T[]>();
  for (const item of items) {
    const groupId = resolveImprovementGroupId(item.muscle, item.name);
    const list = buckets.get(groupId);
    if (list) {
      list.push(item);
    } else {
      buckets.set(groupId, [item]);
    }
  }

  const groups: ImprovementGroup<T>[] = [];
  for (const meta of IMPROVEMENT_GROUP_ORDER) {
    const groupItems = buckets.get(meta.id);
    if (!groupItems || groupItems.length === 0) continue;
    groups.push({
      id: meta.id,
      title: meta.title,
      dotColor: meta.dotColor,
      items: groupItems,
    });
  }

  return groups;
}

// ─── Grafik & Tarih Yardımcıları ───

export type ImprovementCardData = {
  name: string;
  muscle: string;
  from: string;
  to: string;
  valueRange: string;
  change: string;
  startDate: string;
  endDate: string;
  dateRange: string;
};

export type SetDetailItem = {
  set: number;
  weight: number;
  reps: number;
  rir?: number | null;
};

/**
 * RIR değerini [0, 5] aralığına sıkıştırıp en fazla 1 ondalık basamağa yuvarlar.
 * Geçersiz veya girilmemiş değerlerde null döndürür (0 geçerli bir değerdir).
 */
export function normalizeSetRir(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  const clamped = Math.min(5, Math.max(0, num));
  return Math.round(clamped * 10) / 10;
}

export type DayChartSummary = {
  dateStr: string;
  rawDateStr: string;
  dateObj: Date;
  label: string;
  maxWeight: number;
  repsAtMaxWeight: number;
  sets: SetDetailItem[];
};

const TURKISH_MONTHS = [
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

const TURKISH_SHORT_MONTHS = [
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

export function parseDateStrToDate(dStr: string): Date | null {
  if (!dStr) return null;
  const trimmed = dStr.trim();
  const dotParts = trimmed.split('.');
  if (dotParts.length === 3) {
    const d = parseInt(dotParts[0], 10);
    const m = parseInt(dotParts[1], 10) - 1;
    const y = parseInt(dotParts[2], 10);
    return new Date(y, m, d);
  }
  const dashParts = trimmed.slice(0, 10).split('-');
  if (dashParts.length === 3) {
    const y = parseInt(dashParts[0], 10);
    const m = parseInt(dashParts[1], 10) - 1;
    const d = parseInt(dashParts[2], 10);
    return new Date(y, m, d);
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatTurkishDate(d: Date): string {
  const day = d.getDate();
  const month = TURKISH_MONTHS[d.getMonth()] || '';
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatFullDateStr(rawStr?: string | null, fallback = ''): string {
  if (!rawStr) return fallback;
  const d = parseDateStrToDate(rawStr);
  if (!d) return rawStr;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

export function formatCompactDateRange(startRaw?: string | null, endRaw?: string | null): string {
  const s = startRaw ? parseDateStrToDate(startRaw) : null;
  const e = endRaw ? parseDateStrToDate(endRaw) : null;

  const formatSingle = (d: Date, includeYear: boolean) => {
    const day = String(d.getDate()).padStart(2, '0');
    const month = TURKISH_SHORT_MONTHS[d.getMonth()] || '';
    if (!includeYear) return `${day} ${month}`;
    return `${day} ${month} ${String(d.getFullYear()).slice(-2)}`;
  };

  if (s && e) {
    const differentYear = s.getFullYear() !== e.getFullYear();
    return `${formatSingle(s, differentYear)} → ${formatSingle(e, differentYear)}`;
  }
  if (e) return formatSingle(e, true);
  if (s) return formatSingle(s, true);
  return '';
}

export function normalizeExerciseName(name: string): string {
  return fastLowerTR(name)
    .trim()
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseChartDataFromApi(
  rawChartData: ProgressChartResponse | undefined
): DayChartSummary[] {
  if (!rawChartData || !rawChartData.labels || rawChartData.labels.length === 0) {
    return [];
  }

  const groups = new Map<string, { dateStr: string; sets: SetDetailItem[] }>();

  rawChartData.labels.forEach((dateLabel, idx) => {
    const detail = rawChartData.details && rawChartData.details[idx];
    const weightVal = detail
      ? Number(detail.weight_kg ?? detail.value ?? 0)
      : Number(rawChartData.values?.[idx] || 0);
    const repsVal = detail ? Number(detail.reps ?? 0) : 0;
    const setNum = detail ? Number(detail.set || 1) : 1;

    if (!groups.has(dateLabel)) {
      groups.set(dateLabel, { dateStr: dateLabel, sets: [] });
    }
    groups.get(dateLabel)!.sets.push({
      set: setNum,
      weight: weightVal,
      reps: repsVal,
      rir: normalizeSetRir(detail?.rir),
    });
  });

  const list: DayChartSummary[] = [];
  groups.forEach((group, dateLabel) => {
    const dateObj = parseDateStrToDate(dateLabel) || new Date();
    const maxW = Math.max(...group.sets.map((s) => s.weight), 0);
    const maxR = Math.max(
      ...group.sets.filter((s) => s.weight === maxW).map((s) => s.reps),
      0
    );
    list.push({
      dateStr: formatTurkishDate(dateObj),
      rawDateStr: dateLabel,
      dateObj,
      label: dateLabel,
      maxWeight: maxW,
      repsAtMaxWeight: maxR > 0 ? maxR : 8,
      sets: group.sets.sort((a, b) => a.set - b.set),
    });
  });

  list.sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
  return list;
}

export function parseChartDataFromWorkouts(
  workouts: Workout[] | undefined,
  targetExercise: string,
  targetExerciseId?: string
): DayChartSummary[] {
  if (!workouts || workouts.length === 0 || (!targetExercise && !targetExerciseId)) {
    return [];
  }

  const normalizedTarget = normalizeExerciseName(targetExercise);
  const normalizedTargetId = fastLowerTR(String(targetExerciseId || '').trim());
  const groups = new Map<
    string,
    { dateObj: Date; dateStr: string; rawDateStr: string; sets: SetDetailItem[] }
  >();

  for (const workout of workouts) {
    if (!workout.exercises || !workout.date) continue;
    const wDate = parseDateStrToDate(workout.date);
    if (!wDate) continue;

    const parts = workout.date.slice(0, 10).split('-');
    const rawDateStr =
      parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : workout.date;

    for (const ex of workout.exercises) {
      if (!ex.sets_data || ex.sets_data.length === 0) continue;

      const entryId = fastLowerTR(
        String(ex.canonical_exercise_id || ex.exercise_id || '').trim()
      );
      let isMatch = Boolean(normalizedTargetId && entryId && entryId === normalizedTargetId);

      if (!isMatch && normalizedTarget) {
        const exName = ex.exercise_name || ex.canonical_exercise_id || '';
        const normEx = normalizeExerciseName(exName);
        if (normEx) {
          isMatch =
            normEx === normalizedTarget ||
            normEx.includes(normalizedTarget) ||
            normalizedTarget.includes(normEx);
        }
      }

      if (!isMatch) continue;

      let existingGroup = groups.get(rawDateStr);
      if (!existingGroup) {
        existingGroup = {
          dateObj: wDate,
          dateStr: formatTurkishDate(wDate),
          rawDateStr,
          sets: [],
        };
        groups.set(rawDateStr, existingGroup);
      }

      for (const s of ex.sets_data) {
        existingGroup.sets.push({
          set: existingGroup.sets.length + 1,
          weight: Number(s.weight_kg ?? 0),
          reps: Number(s.reps ?? 0),
          rir: normalizeSetRir(s.rir),
        });
      }
    }
  }

  const list: DayChartSummary[] = [];
  groups.forEach((group) => {
    if (group.sets.length === 0) return;
    const maxW = Math.max(...group.sets.map((s) => s.weight), 0);
    const maxR = Math.max(
      ...group.sets.filter((s) => s.weight === maxW).map((s) => s.reps),
      0
    );
    list.push({
      dateStr: group.dateStr,
      rawDateStr: group.rawDateStr,
      dateObj: group.dateObj,
      label: group.rawDateStr,
      maxWeight: maxW,
      repsAtMaxWeight: maxR > 0 ? maxR : 8,
      sets: group.sets.sort((a, b) => a.set - b.set),
    });
  });

  list.sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
  return list;
}

export function generateSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const tension = 0.22;
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const segMinY = Math.min(p1.y, p2.y);
    const segMaxY = Math.max(p1.y, p2.y);
    const rawCp1y = p1.y === p2.y ? p1.y : p1.y + (p2.y - p0.y) * tension;
    const rawCp2y = p1.y === p2.y ? p2.y : p2.y - (p3.y - p1.y) * tension;
    const cp1y = Math.max(segMinY, Math.min(segMaxY, rawCp1y));
    const cp2y = Math.max(segMinY, Math.min(segMaxY, rawCp2y));

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return d;
}

export function generateAreaPath(points: { x: number; y: number }[], bottomY: number): string {
  if (points.length < 2) return '';
  const curve = generateSmoothPath(points);
  const first = points[0];
  const last = points[points.length - 1];
  return `${curve} L ${last.x.toFixed(1)} ${bottomY.toFixed(1)} L ${first.x.toFixed(1)} ${bottomY.toFixed(1)} Z`;
}

export type IntegerAxisTick = {
  val: number;
  label: string;
  y: number;
};

export type IntegerAxisScale = {
  minVal: number;
  maxVal: number;
  ticks: IntegerAxisTick[];
};

const INTEGER_AXIS_STEPS = [1, 2, 5, 10, 15, 20, 25, 50, 100, 200, 500, 1000] as const;

/**
 * Tek ekranlı grafikler için en yüksek ve en düşük değerleri kapsayan,
 * yalnızca tam sayılardan oluşan Y ekseni ölçeği üretir (virgüllü değer üretmez).
 */
export function buildIntegerAxisTicks(
  values: readonly number[],
  plotTop: number,
  plotHeight: number,
  options?: { maxTicks?: number; minGapPx?: number; minFloor?: number }
): IntegerAxisScale {
  const maxTicks = Math.max(2, options?.maxTicks ?? 5);
  const minGapPx = Math.max(12, options?.minGapPx ?? 22);
  const minFloor = options?.minFloor ?? 0;

  const cleaned = values.filter((v) => Number.isFinite(v) && v >= 0);
  if (cleaned.length === 0) {
    return { minVal: 0, maxVal: 0, ticks: [] };
  }

  const rawMin = Math.min(...cleaned);
  const rawMax = Math.max(...cleaned);
  const floorMin = Math.max(minFloor, Math.floor(rawMin));
  const ceilMax = Math.ceil(rawMax);

  if (ceilMax <= floorMin) {
    const center = ceilMax;
    const step = center >= 30 ? 5 : center >= 10 ? 2 : 1;
    const axisMin = Math.max(minFloor, center - step);
    const axisMax = axisMin + step * 2;
    const vals = [axisMax, Math.round((axisMax + axisMin) / 2), axisMin];
    return {
      minVal: axisMin,
      maxVal: axisMax,
      ticks: vals.map((val) => ({
        val,
        label: String(val),
        y: weightToChartY(val, axisMin, axisMax, plotTop, plotHeight),
      })),
    };
  }

  const gapCap = Math.max(2, Math.floor(plotHeight / minGapPx) + 1);
  const effectiveMaxTicks = Math.min(maxTicks, gapCap);
  const maxIntervals = Math.max(1, effectiveMaxTicks - 1);

  for (const step of INTEGER_AXIS_STEPS) {
    const axisMin = Math.max(minFloor, Math.floor(floorMin / step) * step);
    const axisMax = Math.ceil(ceilMax / step) * step;
    if (axisMax <= axisMin) continue;

    const intervals = Math.round((axisMax - axisMin) / step);
    if (intervals >= 1 && intervals <= maxIntervals) {
      const ticks: IntegerAxisTick[] = [];
      for (let v = axisMax; v >= axisMin; v -= step) {
        ticks.push({
          val: v,
          label: String(v),
          y: weightToChartY(v, axisMin, axisMax, plotTop, plotHeight),
        });
      }
      return { minVal: axisMin, maxVal: axisMax, ticks };
    }
  }

  const span = ceilMax - floorMin;
  const fallbackStep = Math.ceil(span / maxIntervals);
  const axisMin = floorMin;
  const axisMax = axisMin + fallbackStep * maxIntervals;
  const ticks: IntegerAxisTick[] = [];
  for (let i = maxIntervals; i >= 0; i--) {
    const v = axisMin + i * fallbackStep;
    ticks.push({
      val: v,
      label: String(v),
      y: weightToChartY(v, axisMin, axisMax, plotTop, plotHeight),
    });
  }
  return { minVal: axisMin, maxVal: axisMax, ticks };
}

/**
 * X ekseni tarih etiketlerinin birbirine binmeden dağılması için indeksleri seçer.
 */
export function pickChartXAxisIndices(count: number, maxTicks = 4): number[] {
  if (count <= 0) return [];
  const cap = Math.max(1, maxTicks);
  if (count <= cap) {
    return Array.from({ length: count }, (_, i) => i);
  }
  if (cap === 1) return [0];
  const picked = new Set<number>([0, count - 1]);
  for (let k = 1; k < cap - 1; k++) {
    picked.add(Math.round((k / (cap - 1)) * (count - 1)));
  }
  return Array.from(picked).sort((a, b) => a - b);
}

/**
 * Bir set için Epley formülü ile tahmini 1RM değerini hesaplar (tekrar üst sınırı: 30).
 */
export function calculateSetEstimated1RM(weight: number, reps: number): number {
  if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0 || reps <= 0) {
    return 0;
  }
  if (reps <= 1) {
    return weight;
  }
  return weight * (1 + Math.min(reps, 30) / 30);
}

export type PerformanceSeriesMode = 'e1rm' | 'bodyweight-reps';

export type SessionPerformanceMetrics = {
  score: number;
  bestE1rm: number;
  totalVolume: number;
  totalReps: number;
  bestSetIndex: number;
  mode: PerformanceSeriesMode;
};

export type PerformanceSeriesResult = {
  mode: PerformanceSeriesMode;
  unitLabel: 'kg' | 'tekrar';
  metrics: SessionPerformanceMetrics[];
};

export function calculateSessionPerformance(
  point: {
    maxWeight: number;
    repsAtMaxWeight: number;
    sets?: readonly SetDetailItem[];
  },
  forceBodyweight = false
): SessionPerformanceMetrics {
  const effectiveSets: readonly SetDetailItem[] =
    point.sets && point.sets.length > 0
      ? point.sets
      : [{ set: 1, weight: point.maxWeight, reps: point.repsAtMaxWeight }];

  let totalVolumeRaw = 0;
  let totalRepsRaw = 0;
  let hasWeightedSet = false;

  for (const s of effectiveSets) {
    const w = Number.isFinite(s.weight) && s.weight > 0 ? s.weight : 0;
    const r = Number.isFinite(s.reps) && s.reps > 0 ? s.reps : 0;
    totalVolumeRaw += w * r;
    totalRepsRaw += r;
    if (w > 0 && r > 0) {
      hasWeightedSet = true;
    }
  }

  const totalVolume = Math.round(totalVolumeRaw);
  const totalReps = Math.round(totalRepsRaw);
  const hasMaxWeight = Number.isFinite(point.maxWeight) && point.maxWeight > 0;

  if (!forceBodyweight && (hasWeightedSet || hasMaxWeight)) {
    let bestE1rm = 0;
    let bestSetIndex = 0;

    if (hasWeightedSet) {
      for (let i = 0; i < effectiveSets.length; i++) {
        const s = effectiveSets[i];
        const e1rm = calculateSetEstimated1RM(s.weight, s.reps);
        if (e1rm > bestE1rm) {
          bestE1rm = e1rm;
          bestSetIndex = i;
        }
      }
    } else {
      bestE1rm = calculateSetEstimated1RM(point.maxWeight, point.repsAtMaxWeight);
      bestSetIndex = 0;
    }

    return {
      score: Math.round(bestE1rm),
      bestE1rm,
      totalVolume,
      totalReps,
      bestSetIndex,
      mode: 'e1rm',
    };
  }

  let bestReps = -1;
  let bestSetIndex = 0;
  for (let i = 0; i < effectiveSets.length; i++) {
    const r = Number.isFinite(effectiveSets[i].reps) ? effectiveSets[i].reps : 0;
    if (r > bestReps) {
      bestReps = r;
      bestSetIndex = i;
    }
  }

  const fallbackReps =
    Number.isFinite(point.repsAtMaxWeight) && point.repsAtMaxWeight > 0
      ? Math.round(point.repsAtMaxWeight)
      : 0;

  return {
    score: totalReps > 0 ? totalReps : fallbackReps,
    bestE1rm: 0,
    totalVolume,
    totalReps,
    bestSetIndex,
    mode: 'bodyweight-reps',
  };
}

export function buildPerformanceSeries(
  points: readonly {
    maxWeight: number;
    repsAtMaxWeight: number;
    sets?: readonly SetDetailItem[];
  }[]
): PerformanceSeriesResult {
  const hasAnyWeight = points.some((p) => {
    if (Number.isFinite(p.maxWeight) && p.maxWeight > 0) return true;
    return Boolean(p.sets?.some((s) => Number.isFinite(s.weight) && s.weight > 0));
  });

  const mode: PerformanceSeriesMode = hasAnyWeight ? 'e1rm' : 'bodyweight-reps';
  return {
    mode,
    unitLabel: mode === 'e1rm' ? 'kg' : 'tekrar',
    metrics: points.map((p) => calculateSessionPerformance(p, mode === 'bodyweight-reps')),
  };
}

export type SessionDetailRirTone = 'hard' | 'moderate' | 'easy' | 'none';

export type SessionDetailTableRow = {
  setNumber: number;
  weightLabel: string;
  repsLabel: string;
  metricValueLabel: string;
  rirTone: SessionDetailRirTone;
  barPercent: number; // 0..100
  isBest: boolean;
  isBodyweightRow: boolean;
};

export type SessionDetailTableModel = {
  isBodyweight: boolean;
  summaryLabel: string;
  fourthColumnHeader: 'RIR';
  rows: SessionDetailTableRow[];
};

function dateToLocalIsoKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * API'den gelen grafik özetlerinde eksik olan set bazlı RIR değerlerini
 * bellekteki workouts özetlerinden tarih + (ağırlık, tekrar) eşleşmesiyle tamamlar.
 * API'de zaten geçerli RIR varsa üzerine yazmaz.
 */
export function enrichChartSummariesWithWorkoutRir(
  apiSummaries: DayChartSummary[],
  workoutSummaries: DayChartSummary[]
): DayChartSummary[] {
  if (apiSummaries.length === 0 || workoutSummaries.length === 0) {
    return apiSummaries;
  }

  const byDate = new Map<string, DayChartSummary>();
  for (const wDay of workoutSummaries) {
    if (!Number.isNaN(wDay.dateObj.getTime())) {
      byDate.set(dateToLocalIsoKey(wDay.dateObj), wDay);
    }
  }

  return apiSummaries.map((apiDay) => {
    if (Number.isNaN(apiDay.dateObj.getTime())) return apiDay;
    const wDay = byDate.get(dateToLocalIsoKey(apiDay.dateObj));
    if (!wDay || wDay.sets.length === 0) return apiDay;

    const used = new Set<number>();
    let changed = false;

    const nextSets = apiDay.sets.map((s, idx) => {
      const existingRir = normalizeSetRir(s.rir);
      if (existingRir !== null) {
        return s.rir === existingRir ? s : { ...s, rir: existingRir };
      }

      let matchIdx = -1;
      const sameIdxSet = wDay.sets[idx];
      if (
        sameIdxSet &&
        !used.has(idx) &&
        Math.abs(sameIdxSet.weight - s.weight) < 0.01 &&
        sameIdxSet.reps === s.reps
      ) {
        matchIdx = idx;
      } else {
        matchIdx = wDay.sets.findIndex(
          (w, wIdx) =>
            !used.has(wIdx) &&
            Math.abs(w.weight - s.weight) < 0.01 &&
            w.reps === s.reps
        );
      }

      if (matchIdx === -1 && apiDay.sets.length === wDay.sets.length && !used.has(idx)) {
        matchIdx = idx;
      }

      if (matchIdx === -1) return s;
      used.add(matchIdx);
      const matchedRir = normalizeSetRir(wDay.sets[matchIdx].rir);
      if (matchedRir === null) return s;
      changed = true;
      return { ...s, rir: matchedRir };
    });

    return changed ? { ...apiDay, sets: nextSets } : apiDay;
  });
}

/**
 * Grafik alt detay panosu (İnce Tablo + Yoğunluk Çubuğu) için
 * e1RM / tahmini tekrar maks. metni içermeyen sade 4 sütunlu (SET | AĞIRLIK | TEKRAR | RIR)
 * tablo modelini üretir. Vücut ağırlığı hareketlerinde ağırlık sütununda ve özette yeşil "V.A." gösterilir.
 */
export function buildSessionDetailTable(
  point: DayChartSummary,
  metric: ProgressMetric,
  performance: SessionPerformanceMetrics | null
): SessionDetailTableModel {
  const sets = point.sets ?? [];
  const hasAnyWeight =
    sets.some((s) => Number.isFinite(s.weight) && s.weight > 0) ||
    (Number.isFinite(point.maxWeight) && point.maxWeight > 0);
  const isBodyweight = !hasAnyWeight;

  if (sets.length === 0) {
    return {
      isBodyweight,
      summaryLabel: isBodyweight
        ? 'V.A.'
        : `En ağır ${formatWeight(Math.max(0, point.maxWeight || 0))} kg`,
      fourthColumnHeader: 'RIR',
      rows: [],
    };
  }

  let bestIndex = 0;
  if (
    metric === 'performance' &&
    performance !== null &&
    performance.bestSetIndex >= 0 &&
    performance.bestSetIndex < sets.length
  ) {
    bestIndex = performance.bestSetIndex;
  } else if (isBodyweight) {
    for (let i = 1; i < sets.length; i++) {
      const curReps = Number.isFinite(sets[i].reps) ? sets[i].reps : 0;
      const bestReps = Number.isFinite(sets[bestIndex].reps) ? sets[bestIndex].reps : 0;
      if (curReps > bestReps) {
        bestIndex = i;
      }
    }
  } else {
    for (let i = 1; i < sets.length; i++) {
      const curW = Number.isFinite(sets[i].weight) ? sets[i].weight : 0;
      const bestW = Number.isFinite(sets[bestIndex].weight) ? sets[bestIndex].weight : 0;
      const curR = Number.isFinite(sets[i].reps) ? sets[i].reps : 0;
      const bestR = Number.isFinite(sets[bestIndex].reps) ? sets[bestIndex].reps : 0;
      if (curW > bestW || (curW === bestW && curR > bestR)) {
        bestIndex = i;
      }
    }
  }

  const summaryLabel = isBodyweight
    ? 'V.A.'
    : `En ağır ${formatWeight(Math.max(0, point.maxWeight || 0))} kg`;

  const maxMetric = isBodyweight
    ? Math.max(...sets.map((s) => Math.max(0, Number.isFinite(s.reps) ? s.reps : 0)), 1)
    : Math.max(
        ...sets.map((s) => {
          const w = Number.isFinite(s.weight) && s.weight > 0 ? s.weight : 0;
          const r = Number.isFinite(s.reps) && s.reps > 0 ? s.reps : 0;
          return w * r;
        }),
        1
      );

  const rows: SessionDetailTableRow[] = sets.map((s, idx) => {
    const safeWeight = Number.isFinite(s.weight) && s.weight > 0 ? s.weight : 0;
    const safeReps = Number.isFinite(s.reps) && s.reps > 0 ? Math.round(s.reps) : 0;
    const isBodyweightRow = isBodyweight || safeWeight <= 0;
    const rawMetric = isBodyweight ? safeReps : safeWeight * safeReps;
    const rawPct = maxMetric > 0 ? Math.round((rawMetric / maxMetric) * 100) : 0;
    const barPercent = rawMetric > 0 ? Math.max(8, Math.min(100, rawPct)) : 0;
    const rir = normalizeSetRir(s.rir);
    const rirTone: SessionDetailRirTone =
      rir === null ? 'none' : rir <= 1 ? 'hard' : rir <= 2.5 ? 'moderate' : 'easy';

    return {
      setNumber: s.set,
      weightLabel: isBodyweightRow ? 'V.A.' : `${formatWeight(safeWeight)} kg`,
      repsLabel: `${safeReps} tek`,
      metricValueLabel: rir === null ? '—' : String(rir),
      rirTone,
      barPercent,
      isBest: idx === bestIndex,
      isBodyweightRow,
    };
  });

  return {
    isBodyweight,
    summaryLabel,
    fourthColumnHeader: 'RIR',
    rows,
  };
}
