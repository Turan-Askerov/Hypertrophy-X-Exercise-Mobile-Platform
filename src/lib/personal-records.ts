import type { PersonalRecordItem } from '../types/progress';
import { formatWeight } from './number.ts';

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

function normLower(value?: string | null): string {
  return String(value || '')
    .trim()
    .toLocaleLowerCase('tr-TR');
}

function isScapulaRecord(record: PersonalRecordItem): boolean {
  const muscle = normLower(record.muscle);
  const exName = normLower(record.exercise);
  const exId = normLower(record.exercise_id);

  // Subscapularis bir rotator kasıdır; skapula hareketleriyle karıştırılmaz.
  if (exName.includes('subscapular') || exId.includes('subscapularis')) return false;
  if (
    Array.isArray(record.primary_muscles) &&
    record.primary_muscles.some((m) => normLower(m) === 'subscapularis')
  ) {
    return false;
  }

  if (muscle === 'skapula' || muscle === 'scapula') return true;
  if (
    exName.includes('scapula') ||
    exName.includes('skapula') ||
    exId.includes('scapula') ||
    exId.includes('skapula')
  ) {
    return true;
  }
  if (exId === 'cable-serratus-punch' || exName.includes('serratus punch')) return true;

  if (
    Array.isArray(record.primary_muscles) &&
    record.primary_muscles.some((m) => SCAPULA_PRIMARY_KEYS.has(normLower(m))) &&
    (exName.includes('scapula') || exName.includes('skapula') || exName.includes('punch'))
  ) {
    return true;
  }

  return false;
}

function isRotatorRecord(record: PersonalRecordItem): boolean {
  const muscle = normLower(record.muscle);
  if (ROTATOR_MUSCLE_KEYS.has(muscle)) return true;

  const exName = normLower(record.exercise);
  const exId = normLower(record.exercise_id);
  if (exName.includes('subscapular') || exId.includes('subscapularis')) return true;
  if (exName.includes('rotat') || exName.includes('90/90')) return true;

  if (
    Array.isArray(record.primary_muscles) &&
    record.primary_muscles.some((m) => {
      const key = normLower(m);
      return ROTATOR_MUSCLE_KEYS.has(key) || key.includes('rotat');
    })
  ) {
    return true;
  }

  return false;
}

function isHipRotatorRecord(record: PersonalRecordItem): boolean {
  const muscle = normLower(record.muscle);
  if (HIP_ROTATOR_KEYS.has(muscle)) return true;

  const exName = normLower(record.exercise);
  const exId = normLower(record.exercise_id);
  if (
    exName.includes('hip') ||
    exId.includes('hip') ||
    exName.includes('kalça') ||
    exName.includes('kalca') ||
    exName.includes('90/90')
  ) {
    return true;
  }

  if (
    Array.isArray(record.primary_muscles) &&
    record.primary_muscles.some((m) => HIP_ROTATOR_KEYS.has(normLower(m)))
  ) {
    return true;
  }

  return false;
}

function isCompoundRecord(record: PersonalRecordItem): boolean {
  if (isScapulaRecord(record) || isRotatorRecord(record)) return false;
  const exNameLower = normLower(record.exercise);
  return (
    COMPOUND_KEYWORDS.some((keyword) => exNameLower.includes(keyword)) &&
    !exNameLower.includes('incline')
  );
}

function translateSingleMuscle(raw?: string | null): string {
  const key = normLower(raw);
  if (!key) return '';
  return PRIMARY_MUSCLE_TR[key] || String(raw || '').trim();
}

function resolvePrimaryMuscleLabel(record: PersonalRecordItem): string {
  if (isScapulaRecord(record)) return 'Skapula';
  if (isRotatorRecord(record)) {
    return isHipRotatorRecord(record) ? 'Kalça R.' : 'Omuz R.';
  }

  const rawMuscle = String(record.muscle || '').trim();
  const rawMuscleKey = normLower(rawMuscle);

  // Eğer ana kas genel bir şemsiye ise (örn. "Bacak", "Legs"), ilk birincil kastan spesifik ana kası al
  if (GENERIC_MUSCLE_KEYS.has(rawMuscleKey) && Array.isArray(record.primary_muscles)) {
    for (const pm of record.primary_muscles) {
      const translatedPm = translateSingleMuscle(pm);
      if (translatedPm) return translatedPm;
    }
  }

  const translatedMain = translateSingleMuscle(rawMuscle);
  if (translatedMain) return translatedMain;

  if (Array.isArray(record.primary_muscles) && record.primary_muscles.length > 0) {
    const firstPm = translateSingleMuscle(record.primary_muscles[0]);
    if (firstPm) return firstPm;
  }

  return 'Diğer';
}

function resolveGroupId(record: PersonalRecordItem, primaryMuscle: string): string {
  if (isScapulaRecord(record)) return 'scapula';
  if (isRotatorRecord(record)) return 'rotators';
  if (isCompoundRecord(record)) return 'compound';

  if (['Göğüs'].includes(primaryMuscle)) return 'chest';
  if (['Sırt', 'Kanat', 'Üst Sırt', 'Trapez', 'Bel'].includes(primaryMuscle)) return 'back';
  if (['Omuz'].includes(primaryMuscle)) return 'shoulders';
  if (['Biceps', 'Triceps', 'Ön Kol', 'Kol'].includes(primaryMuscle)) return 'arms';
  if (
    ['Quadriceps', 'Gluteus', 'Hamstring', 'Calf', 'Adductors', 'Bacak'].includes(
      primaryMuscle
    )
  ) {
    return 'legs';
  }
  if (['Core'].includes(primaryMuscle)) return 'core';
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
    const primaryMuscle = resolvePrimaryMuscleLabel(record);
    const groupId = resolveGroupId(record, primaryMuscle);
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
      const muscleDiff = a.muscle.localeCompare(b.muscle, 'tr-TR');
      if (muscleDiff !== 0) return muscleDiff;
      return a.name.localeCompare(b.name, 'tr-TR');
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
