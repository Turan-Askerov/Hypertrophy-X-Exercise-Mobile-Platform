import type { PersonalRecordItem } from '../types/progress';
import { formatWeight } from './number.ts';
import { compareTR, fastLowerTR } from './tr-text.ts';

export type PrRecordRow = {
  key: string;
  name: string;
  muscle: string;
  date: string;
  weight: string;
  reps: string;
  isBodyweight: boolean;
};

export type PrGroupData = {
  id: string;
  title: string;
  dotColor: string;
  items: PrRecordRow[];
};

const COMPOUND_KEYWORDS = [
  'bench',
  'squat',
  'deadlift',
  'overhead press',
  'barbell row',
  'bulgarian',
  'pull ups',
  'chin ups',
];

const ROTATOR_MUSCLE_KEYS = new Set([
  'rotator cuff',
  'rotator',
  'rotatorlar',
  'hip rotators',
  'omuz rotatorları',
  'kalça rotatorları',
  'omuz ve kalça rotatorları',
  'hip_external_rotators',
  'hip_internal_rotators',
  'infraspinatus',
  'supraspinatus',
  'subscapularis',
  'teres_minor',
  'rotator_cuff',
]);

const HIP_ROTATOR_KEYS = new Set([
  'hip rotators',
  'kalça rotatorları',
  'hip_external_rotators',
  'hip_internal_rotators',
]);

const SCAPULA_PRIMARY_KEYS = new Set([
  'serratus_anterior',
  'levator_scapulae',
  'rhomboids',
]);

const PRIMARY_MUSCLE_TR: Record<string, string> = {
  chest: 'Göğüs',
  upper_chest: 'Göğüs',
  'göğüs': 'Göğüs',
  gogus: 'Göğüs',
  'üst göğüs': 'Göğüs',
  back: 'Sırt',
  'sırt': 'Sırt',
  sirt: 'Sırt',
  lats: 'Kanat',
  kanat: 'Kanat',
  upper_back: 'Üst Sırt',
  'üst sırt': 'Üst Sırt',
  traps: 'Trapez',
  upper_traps: 'Trapez',
  mid_traps: 'Trapez',
  middle_traps: 'Trapez',
  lower_traps: 'Trapez',
  trapez: 'Trapez',
  spinal_erectors: 'Bel',
  bel: 'Bel',
  shoulders: 'Omuz',
  shoulder: 'Omuz',
  omuz: 'Omuz',
  front_delts: 'Omuz',
  side_delts: 'Omuz',
  rear_delts: 'Omuz',
  'ön omuz': 'Omuz',
  'yan omuz': 'Omuz',
  'arka omuz': 'Omuz',
  biceps: 'Biceps',
  pazu: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Ön Kol',
  'ön kol': 'Ön Kol',
  arms: 'Kol',
  arm: 'Kol',
  kol: 'Kol',
  quads: 'Quadriceps',
  quadriceps: 'Quadriceps',
  glutes: 'Gluteus',
  gluteus: 'Gluteus',
  glute: 'Gluteus',
  gluteus_maximus: 'Gluteus',
  gluteus_medius: 'Gluteus',
  hamstrings: 'Hamstring',
  hamstring: 'Hamstring',
  calves: 'Calf',
  calf: 'Calf',
  adductors: 'Adductors',
  adductor: 'Adductors',
  legs: 'Bacak',
  leg: 'Bacak',
  bacak: 'Bacak',
  'alt vücut': 'Bacak',
  core: 'Core',
  abs: 'Core',
  obliques: 'Core',
  transverse_abs: 'Core',
  'karın': 'Core',
  oblik: 'Core',
  skapula: 'Skapula',
  scapula: 'Skapula',
};

const GENERIC_MUSCLE_KEYS = new Set([
  '',
  'diğer',
  'diger',
  'legs',
  'leg',
  'bacak',
  'alt vücut',
  'kol',
  'arms',
  'arm',
]);

type GroupMeta = {
  id: string;
  title: string;
  dotColor: string;
};

const GROUP_ORDER: GroupMeta[] = [
  { id: 'compound', title: 'BİLEŞİK HAREKETLER', dotColor: '#A78BFA' },
  { id: 'chest', title: 'GÖĞÜS', dotColor: '#22D3EE' },
  { id: 'back', title: 'SIRT', dotColor: '#818CF8' },
  { id: 'shoulders', title: 'OMUZ', dotColor: '#C084FC' },
  { id: 'arms', title: 'KOL', dotColor: '#FBBF24' },
  { id: 'legs', title: 'BACAK', dotColor: '#FB7185' },
  { id: 'rotators', title: 'ROTATORLAR', dotColor: '#F472B6' },
  { id: 'scapula', title: 'SKAPULA', dotColor: '#FDA4AF' },
  { id: 'core', title: 'CORE', dotColor: '#2DD4BF' },
  { id: 'other', title: 'DİĞER', dotColor: '#94A3B8' },
];

const ARM_SUBMUSCLE_ORDER: Record<string, number> = {
  Biceps: 1,
  Triceps: 2,
  'Ön Kol': 3,
  Kol: 4,
};

const LEG_SUBMUSCLE_ORDER: Record<string, number> = {
  Quadriceps: 1,
  Gluteus: 2,
  Hamstring: 3,
  Calf: 4,
  Adductors: 5,
  Bacak: 6,
};

const ROTATOR_SUBMUSCLE_ORDER: Record<string, number> = {
  'Omuz R.': 1,
  'Kalça R.': 2,
};

const BACK_SUBMUSCLE_ORDER: Record<string, number> = {
  Kanat: 1,
  Sırt: 2,
  'Üst Sırt': 3,
  Trapez: 4,
  Bel: 5,
};

const COMPOUND_MUSCLE_ORDER: Record<string, number> = {
  Göğüs: 1,
  Sırt: 2,
  Kanat: 3,
  'Üst Sırt': 4,
  Omuz: 5,
  Quadriceps: 6,
  Gluteus: 7,
  Hamstring: 8,
  Calf: 9,
  Biceps: 10,
  Triceps: 11,
};

type NormalizedPrMeta = {
  rawMuscle: string;
  muscleLower: string;
  exNameLower: string;
  exIdLower: string;
  rawPrimaryMuscles: string[];
  primaryLower: string[];
};

function buildNormalizedPrMeta(record: PersonalRecordItem): NormalizedPrMeta {
  const rawMuscle = String(record.muscle || '').trim();
  const rawPrimaryMuscles = Array.isArray(record.primary_muscles)
    ? record.primary_muscles
    : [];
  return {
    rawMuscle,
    muscleLower: fastLowerTR(rawMuscle),
    exNameLower: fastLowerTR(String(record.exercise || '').trim()),
    exIdLower: fastLowerTR(String(record.exercise_id || '').trim()),
    rawPrimaryMuscles,
    primaryLower: rawPrimaryMuscles.map((m) => fastLowerTR(String(m || '').trim())),
  };
}

function isScapulaMeta(meta: NormalizedPrMeta): boolean {
  // Subscapularis bir rotator kasıdır; skapula hareketleriyle karıştırılmaz.
  if (meta.exNameLower.includes('subscapular') || meta.exIdLower.includes('subscapularis')) {
    return false;
  }
  if (meta.primaryLower.includes('subscapularis')) {
    return false;
  }

  if (meta.muscleLower === 'skapula' || meta.muscleLower === 'scapula') return true;
  if (
    meta.exNameLower.includes('scapula') ||
    meta.exNameLower.includes('skapula') ||
    meta.exIdLower.includes('scapula') ||
    meta.exIdLower.includes('skapula')
  ) {
    return true;
  }
  if (
    meta.exIdLower === 'cable-serratus-punch' ||
    meta.exNameLower.includes('serratus punch')
  ) {
    return true;
  }

  if (
    meta.primaryLower.some((key) => SCAPULA_PRIMARY_KEYS.has(key)) &&
    (meta.exNameLower.includes('scapula') ||
      meta.exNameLower.includes('skapula') ||
      meta.exNameLower.includes('punch'))
  ) {
    return true;
  }

  return false;
}

function isRotatorMeta(meta: NormalizedPrMeta): boolean {
  if (ROTATOR_MUSCLE_KEYS.has(meta.muscleLower)) return true;
  if (meta.exNameLower.includes('subscapular') || meta.exIdLower.includes('subscapularis')) {
    return true;
  }
  if (meta.exNameLower.includes('rotat') || meta.exNameLower.includes('90/90')) {
    return true;
  }
  return meta.primaryLower.some(
    (key) => ROTATOR_MUSCLE_KEYS.has(key) || key.includes('rotat')
  );
}

function isHipRotatorMeta(meta: NormalizedPrMeta): boolean {
  if (HIP_ROTATOR_KEYS.has(meta.muscleLower)) return true;
  if (
    meta.exNameLower.includes('hip') ||
    meta.exIdLower.includes('hip') ||
    meta.exNameLower.includes('kalça') ||
    meta.exNameLower.includes('kalca') ||
    meta.exNameLower.includes('90/90')
  ) {
    return true;
  }
  return meta.primaryLower.some((key) => HIP_ROTATOR_KEYS.has(key));
}

function isCompoundMeta(
  meta: NormalizedPrMeta,
  isScapula: boolean,
  isRotator: boolean
): boolean {
  if (isScapula || isRotator) return false;
  return (
    COMPOUND_KEYWORDS.some((keyword) => meta.exNameLower.includes(keyword)) &&
    !meta.exNameLower.includes('incline')
  );
}

function translateSingleMuscle(raw?: string | null, lowerKey?: string): string {
  const key = lowerKey ?? fastLowerTR(String(raw || '').trim());
  if (!key) return '';
  return PRIMARY_MUSCLE_TR[key] || String(raw || '').trim();
}

function resolvePrimaryMuscleLabel(
  meta: NormalizedPrMeta,
  isScapula: boolean,
  isRotator: boolean
): string {
  if (isScapula) return 'Skapula';
  if (isRotator) {
    return isHipRotatorMeta(meta) ? 'Kalça R.' : 'Omuz R.';
  }

  // Eğer ana kas genel bir şemsiye ise (örn. "Bacak", "Legs"), ilk birincil kastan spesifik ana kası al
  if (GENERIC_MUSCLE_KEYS.has(meta.muscleLower) && meta.rawPrimaryMuscles.length > 0) {
    for (let i = 0; i < meta.rawPrimaryMuscles.length; i += 1) {
      const translatedPm = translateSingleMuscle(
        meta.rawPrimaryMuscles[i],
        meta.primaryLower[i]
      );
      if (translatedPm) return translatedPm;
    }
  }

  const translatedMain = translateSingleMuscle(meta.rawMuscle, meta.muscleLower);
  if (translatedMain) return translatedMain;

  if (meta.rawPrimaryMuscles.length > 0) {
    const firstPm = translateSingleMuscle(
      meta.rawPrimaryMuscles[0],
      meta.primaryLower[0]
    );
    if (firstPm) return firstPm;
  }

  return 'Diğer';
}

function resolveGroupId(
  meta: NormalizedPrMeta,
  primaryMuscle: string,
  isScapula: boolean,
  isRotator: boolean
): string {
  if (isScapula) return 'scapula';
  if (isRotator) return 'rotators';
  if (isCompoundMeta(meta, isScapula, isRotator)) return 'compound';

  if (primaryMuscle === 'Göğüs') return 'chest';
  if (
    primaryMuscle === 'Sırt' ||
    primaryMuscle === 'Kanat' ||
    primaryMuscle === 'Üst Sırt' ||
    primaryMuscle === 'Trapez' ||
    primaryMuscle === 'Bel'
  ) {
    return 'back';
  }
  if (primaryMuscle === 'Omuz') return 'shoulders';
  if (
    primaryMuscle === 'Biceps' ||
    primaryMuscle === 'Triceps' ||
    primaryMuscle === 'Ön Kol' ||
    primaryMuscle === 'Kol'
  ) {
    return 'arms';
  }
  if (
    primaryMuscle === 'Quadriceps' ||
    primaryMuscle === 'Gluteus' ||
    primaryMuscle === 'Hamstring' ||
    primaryMuscle === 'Calf' ||
    primaryMuscle === 'Adductors' ||
    primaryMuscle === 'Bacak'
  ) {
    return 'legs';
  }
  if (primaryMuscle === 'Core') return 'core';
  return 'other';
}

function getSubMuscleRank(groupId: string, primaryMuscle: string): number {
  if (groupId === 'legs') return LEG_SUBMUSCLE_ORDER[primaryMuscle] ?? 99;
  if (groupId === 'arms') return ARM_SUBMUSCLE_ORDER[primaryMuscle] ?? 99;
  if (groupId === 'rotators') return ROTATOR_SUBMUSCLE_ORDER[primaryMuscle] ?? 99;
  if (groupId === 'back') return BACK_SUBMUSCLE_ORDER[primaryMuscle] ?? 99;
  if (groupId === 'compound') return COMPOUND_MUSCLE_ORDER[primaryMuscle] ?? 99;
  return 0;
}

export function formatPrDate(rawDate?: string | null): string {
  const clean = String(rawDate || '').trim();
  if (!clean) return '';
  const datePart = clean.split('T')[0].split(' ')[0];
  if (datePart.includes('-')) {
    const parts = datePart.split('-');
    if (parts.length === 3 && parts[0].length === 4) {
      return `${parts[2]}.${parts[1]}.${parts[0]}`;
    }
  }
  return datePart;
}

/**
 * Kişisel rekorları Web mantığıyla kas gruplarına ayırır, her grup içinde
 * bir alt kas grubunu tamamen bitirip sonrakine geçecek şekilde sıralar
 * ve kısaltmasız temiz tablo satırlarına dönüştürür.
 */
export function buildPersonalRecordGroups(prs: PersonalRecordItem[]): PrGroupData[] {
  if (!prs || prs.length === 0) return [];

  const buckets: Record<string, PrRecordRow[]> = {};

  prs.forEach((record, index) => {
    const meta = buildNormalizedPrMeta(record);
    const isScapula = isScapulaMeta(meta);
    const isRotator = !isScapula && isRotatorMeta(meta);
    const primaryMuscle = resolvePrimaryMuscleLabel(meta, isScapula, isRotator);
    const groupId = resolveGroupId(meta, primaryMuscle, isScapula, isRotator);
    const isBodyweight = record.metric_type === 'reps' || Boolean(record.is_bodyweight);
    const weightNumber = Number(record.max_weight || record.record_value || 0);

    const row: PrRecordRow = {
      key: `${record.exercise_id || record.exercise}-${index}`,
      name: String(record.exercise || 'Bilinmeyen Hareket').trim(),
      muscle: primaryMuscle,
      date: formatPrDate(record.date),
      weight: isBodyweight ? 'Vücut Ağırlığı' : `${formatWeight(weightNumber)} kg`,
      reps: `${record.max_reps || 0} tekrar`,
      isBodyweight,
    };

    if (!buckets[groupId]) buckets[groupId] = [];
    buckets[groupId].push(row);
  });

  const groups: PrGroupData[] = [];
  for (const meta of GROUP_ORDER) {
    const items = buckets[meta.id];
    if (!items || items.length === 0) continue;

    items.sort((a, b) => {
      const rankDiff =
        getSubMuscleRank(meta.id, a.muscle) - getSubMuscleRank(meta.id, b.muscle);
      if (rankDiff !== 0) return rankDiff;
      const muscleDiff = compareTR(a.muscle, b.muscle);
      if (muscleDiff !== 0) return muscleDiff;
      return compareTR(a.name, b.name);
    });

    groups.push({
      id: meta.id,
      title: meta.title,
      dotColor: meta.dotColor,
      items,
    });
  }

  return groups;
}
