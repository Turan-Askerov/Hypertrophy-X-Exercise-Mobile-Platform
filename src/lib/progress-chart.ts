import type { ProgressPeriod } from '../types/progress.ts';
import { formatWeight } from './number.ts';

export const PROGRESS_PERIOD_OPTIONS: readonly {
  value: ProgressPeriod;
  label: string;
}[] = [
  { value: '3months', label: '3 Aylık' },
  { value: 'yearly', label: 'Yıllık' },
  { value: 'all', label: 'Genel' },
] as const;

export function getProgressPeriodLabel(period: ProgressPeriod): string {
  if (period === '3months') return '3 Aylık';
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
    // Tek aralık tüm boş slotları tüketip başka bir boş aralığı açıkta bırakmasın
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

    // Adım 2B: Eşit tek seferlik adım uymuyorsa orta noktaya en yakın yuvarlak tek değeri ekle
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
  const m = String(muscle || '').trim().toLocaleLowerCase('tr-TR');
  const ex = String(exerciseName || '').trim().toLocaleLowerCase('tr-TR');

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
