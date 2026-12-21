import {
  WEEKDAYS,
  clampDaysPerWeek,
  getRecommendedRestIndices,
  isRestDayLabel,
  type DashboardProgramDay,
} from './custom-program.ts';
import { fastLowerTR } from './tr-text.ts';
import type { RecommendationDay } from '../types/expert';

export type SessionKind =
  | 'push'
  | 'pull'
  | 'legs'
  | 'upper'
  | 'lower'
  | 'full_body'
  | 'shoulders'
  | 'arms'
  | 'core'
  | 'rotator'
  | 'cardio'
  | 'chest'
  | 'back'
  | 'rest'
  | 'other';

export type HeroExerciseItem = {
  index: number;
  exerciseId?: string;
  name: string;
  target: string;
  setsCount: number;
  sets: string;
  reps: string;
};

export type WeekScheduleItem = {
  dayNum: string;
  dayName: string;
  fullDayName: string;
  dateIso: string;
  title: string;
  subtitle: string;
  plannedFocus: string;
  isRest: boolean;
  exercises: any[];
  status: 'done' | 'today' | 'missed' | 'rest' | 'planned' | 'neutral';
  badgeText: string;
  actualWorkout?: any;
};

export type MonthDayCellData = {
  kind: 'day';
  key: string;
  day: number;
  cellIso: string;
  isToday: boolean;
  isDone: boolean;
  isMissed: boolean;
  isRest: boolean;
};

export type MonthCellEntry = { kind: 'empty'; key: string } | MonthDayCellData;

function foldAsciiTR(value: string): string {
  return fastLowerTR(value)
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function getSessionKind(value?: string | null): SessionKind | null {
  if (!value) return null;
  const text = foldAsciiTR(value);
  if (!text || text === 'workout' || text === 'antrenman' || text === 'training') return null;

  const tokens = new Set(text.split(/\s+/));
  if (
    tokens.has('dinlenme') ||
    tokens.has('rest') ||
    tokens.has('off') ||
    tokens.has('tatil') ||
    tokens.has('toparlanma') ||
    tokens.has('recovery')
  ) {
    return 'rest';
  }
  if ((tokens.has('full') && tokens.has('body')) || text.includes('tam vucut') || text.includes('tum vucut')) {
    return 'full_body';
  }
  if (tokens.has('upper') || text.includes('ust vucut') || tokens.has('ust')) {
    return 'upper';
  }
  if (tokens.has('lower') || text.includes('alt vucut')) {
    return 'lower';
  }
  if (tokens.has('push') || tokens.has('itis') || tokens.has('itme')) {
    return 'push';
  }
  if (tokens.has('pull') || tokens.has('cekis') || tokens.has('ceki')) {
    return 'pull';
  }
  if (tokens.has('leg') || tokens.has('legs') || tokens.has('bacak')) {
    return 'legs';
  }
  if (tokens.has('kardiyo') || tokens.has('cardio') || tokens.has('kondisyon')) {
    return 'cardio';
  }
  for (const t of tokens) {
    if (t.startsWith('rotator')) return 'rotator';
  }

  const hasCore = tokens.has('core') || tokens.has('karin') || tokens.has('abs') || tokens.has('oblik');
  const hasShoulders = tokens.has('omuz') || tokens.has('shoulder') || tokens.has('shoulders') || tokens.has('deltoid');
  const hasArms = tokens.has('arms') || tokens.has('arm') || tokens.has('kol') || tokens.has('kollar');
  const hasChest = tokens.has('gogus') || tokens.has('chest');
  const hasBack = tokens.has('sirt') || tokens.has('back');

  const distinctSingleGroups =
    Number(hasCore) + Number(hasShoulders) + Number(hasArms) + Number(hasChest) + Number(hasBack);
  if (distinctSingleGroups >= 2) {
    return 'other';
  }
  if (hasCore) return 'core';
  if (hasShoulders) return 'shoulders';
  if (hasArms) return 'arms';
  if (hasChest) return 'chest';
  if (hasBack) return 'back';
  return 'other';
}

export function formatSessionTitle(rawType?: string | null): string {
  const trimmed = rawType?.trim() || '';
  if (!trimmed) return 'Antrenman Day';

  const kind = getSessionKind(trimmed);
  if (kind === 'push') return 'Push Day';
  if (kind === 'pull') return 'Pull Day';
  if (kind === 'legs') return 'Legs Day';
  if (kind === 'upper') return 'Upper Body Day';
  if (kind === 'lower') return 'Lower Body Day';
  if (kind === 'full_body') return 'Full Body Day';
  if (kind === 'shoulders') return 'Omuz Day';
  if (kind === 'arms') {
    const plain = foldAsciiTR(trimmed);
    return plain.split(/\s+/).includes('kol') || plain.split(/\s+/).includes('kollar')
      ? 'Kol Day'
      : 'Arms Day';
  }
  if (kind === 'core') return 'Core Day';
  if (kind === 'rotator') return 'Rotatorlar Day';
  if (kind === 'cardio') return 'Kardiyo Günü';
  if (kind === 'chest') return 'Göğüs Day';
  if (kind === 'back') return 'Sırt Day';
  if (kind === 'rest') return 'Dinlenme Günü';

  const lower = fastLowerTR(trimmed);
  if (/(?:\bday|\bgünü|\bgunu)\s*$/i.test(lower)) {
    return trimmed;
  }
  return `${trimmed} Day`;
}

export const SESSION_DEFAULT_FOCUS: Record<SessionKind, string> = {
  push: 'Göğüs, Omuz, Triceps',
  pull: 'Latissimus, Üst Sırt, Biceps',
  legs: 'Quadriceps, Hamstring, Gluteus, Calf',
  upper: 'Göğüs, Sırt, Omuz, Kollar',
  lower: 'Quadriceps, Hamstring, Gluteus, Calf',
  full_body: 'Tüm Vücut Bileşik Egzersizler',
  shoulders: 'Ön, Yan ve Arka Omuz',
  arms: 'Biceps, Triceps, Ön Kol',
  core: 'Karın, Oblikler, Stabilite',
  rotator: 'Omuz & Kalça Stabilizasyonu',
  cardio: 'Kardiyovasküler Dayanıklılık',
  chest: 'Üst, Orta ve Alt Göğüs',
  back: 'Latissimus, Orta Sırt, Trapez',
  rest: 'Toparlanma ve Dinlenme',
  other: 'Genel Kuvvet & Hipertrofi',
};

const SESSION_INFO_SENTENCES: Record<Exclude<SessionKind, 'rest' | 'other'>, string> = {
  push: 'Göğüs, omuz ve triceps itiş hareketleriyle üst gövde güç ve hacim seansı.',
  pull: 'Sırt genişliği, kalınlığı ve biceps çekiş hareketlerine odaklanan çekiş seansı.',
  legs: 'Ön/arka bacak, kalça ve kalf için yüksek gerilimli alt vücut seansı.',
  upper: 'Üst vücudun itiş ve çekiş kas gruplarını dengeli çalıştıran bütünsel seans.',
  lower: 'Bacak kuvveti, kalça aktivasyonu ve alt gövde dengesi odaklı seans.',
  full_body: 'Tüm ana kas gruplarını bileşik hareketlerle tek seansta hedefleyen plan.',
  shoulders: 'Ön, yan ve arka deltoid dengesini geliştiren kontrollü omuz seansı.',
  arms: 'Biceps ve triceps için izole hipertrofi ve kas hacmi odaklı kol seansı.',
  core: 'Karın, oblikler ve gövde stabilitesini güçlendiren merkez bölge seansı.',
  rotator: 'Omuz ve kalça eklem stabilitesini koruyan mobilite ve kuvvet seansı.',
  cardio: 'Kardiyovasküler dayanıklılık, kondisyon ve aktif toparlanma seansı.',
  chest: 'Üst, orta ve alt göğüs liflerini dengeli çalıştıran itiş odaklı seans.',
  back: 'Latissimus genişliği ve orta sırt derinliğine odaklanan kontrollü çekiş seansı.',
};

export function isFocusCompatibleWithSession(rawType?: string | null, rawFocus?: string | null): boolean {
  if (!rawType || !rawFocus) return true;
  const kind = getSessionKind(rawType);
  if (!kind) return true;
  const f = foldAsciiTR(rawFocus);
  if (!f) return true;

  if (kind !== 'rest' && /\b(dinlenme|rest|toparlanma|recovery)\b/.test(f)) {
    return false;
  }

  const hasChest = /\b(gogus|chest)\b/.test(f);
  const hasPullMuscles = /\b(latissimus|lat|biceps|ust sirt)\b/.test(f);
  const hasLegsMuscles = /\b(quadriceps|quad|hamstring|gluteus|glute|calf|kalf|bacak)\b/.test(f);
  const hasShoulder = /\b(omuz|deltoid|shoulder)\b/.test(f);
  const hasArm = /\b(biceps|triceps|on kol|kol)\b/.test(f);
  const hasCore = /\b(karin|core|abs|oblik)\b/.test(f);

  if (kind === 'push') {
    if ((hasPullMuscles || hasLegsMuscles) && !hasChest && !/\btriceps\b/.test(f)) return false;
  } else if (kind === 'pull') {
    if ((hasChest || hasLegsMuscles || /\btriceps\b/.test(f)) && !hasPullMuscles && !/\bsirt\b/.test(f)) {
      return false;
    }
  } else if (kind === 'legs' || kind === 'lower') {
    if ((hasChest || hasPullMuscles || /\btriceps\b/.test(f)) && !hasLegsMuscles) return false;
  } else if (kind === 'shoulders') {
    if ((hasPullMuscles || hasLegsMuscles || hasChest) && !hasShoulder) return false;
  } else if (kind === 'arms') {
    if ((hasPullMuscles || hasLegsMuscles || hasChest) && !hasArm) return false;
  } else if (kind === 'core') {
    if ((hasPullMuscles || hasLegsMuscles || hasChest) && !hasCore) return false;
  } else if (kind === 'chest') {
    if ((hasPullMuscles || hasLegsMuscles) && !hasChest) return false;
  } else if (kind === 'back') {
    if ((hasChest || hasLegsMuscles) && !hasPullMuscles && !/\bsirt\b/.test(f)) return false;
  }
  return true;
}

export function resolveSafeSessionFocus(
  rawType?: string | null,
  rawFocus?: string | null,
  actualMuscles?: readonly string[]
): string {
  if (Array.isArray(actualMuscles) && actualMuscles.length > 0) {
    const compacted = formatCompactTargetFocus(actualMuscles.join(', '));
    if (compacted) return compacted;
  }
  const trimmed = String(rawFocus || '').trim();
  const kind = getSessionKind(rawType) || 'other';
  const isGeneric =
    !trimmed ||
    trimmed.startsWith('Antrenman yapıldı') ||
    trimmed.startsWith('Gerçek antrenman kaydı') ||
    trimmed.startsWith('Genel antrenman');

  if (!isGeneric && isFocusCompatibleWithSession(rawType, trimmed)) {
    return formatCompactTargetFocus(trimmed);
  }
  return SESSION_DEFAULT_FOCUS[kind];
}

export function getSessionInfoSentence(
  rawType?: string | null,
  options?: { isRest?: boolean; isDone?: boolean; exercises?: readonly any[] }
): string {
  if (options?.isRest) {
    return 'Kas onarımı ve sinir sistemi yenilenmesi için ayrılmış aktif dinlenme günü.';
  }
  if (options?.isDone) {
    return 'Bugünkü seans tamamlandı — kas onarımı ve toparlanma için protein ve dinlenmeye odaklan.';
  }
  const kind = getSessionKind(rawType) || 'other';
  if (kind !== 'rest' && kind !== 'other') {
    return SESSION_INFO_SENTENCES[kind];
  }
  const muscleList = Array.isArray(options?.exercises)
    ? Array.from(
        new Set(
          options.exercises
            .map((ex: any) => String(ex?.muscle_group || '').trim())
            .filter(Boolean)
        )
      )
    : [];
  if (muscleList.length > 0) {
    const compact = formatCompactTargetFocus(muscleList.slice(0, 3).join(', '));
    if (compact) {
      return `${formatSessionTitle(rawType)} için ${compact} odaklı hipertrofi ve kuvvet seansı.`;
    }
  }
  const cleanTitle = formatSessionTitle(rawType);
  return `${cleanTitle} için planlanan hareket ve set düzeniyle kontrollü hipertrofi seansı.`;
}

export function formatCompactTargetFocus(rawFocus: string): string {
  const normalized = rawFocus.replace(
    /(^|[\s,&/·])(?:Ön|Yan|Arka)\s+Omuz(?=$|[\s,&/·])/gi,
    '$1Omuz',
  );
  const parts = normalized
    .split(/[,·]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  return Array.from(new Set(parts)).join(', ');
}

export function formatExerciseRepsRange(setsData: unknown, rawReps?: unknown): string {
  let setsList = setsData;
  if (typeof setsData === 'string' && setsData.trim()) {
    try {
      setsList = JSON.parse(setsData);
    } catch {
      setsList = [];
    }
  }

  if (Array.isArray(setsList) && setsList.length > 0) {
    const repValues = setsList
      .map((s: any) => Number(s?.reps))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (repValues.length > 0) {
      const minReps = Math.min(...repValues);
      const maxReps = Math.max(...repValues);
      return minReps === maxReps
        ? `${minReps} tekrar`
        : `${minReps}–${maxReps} tekrar`;
    }
  }

  if (typeof rawReps === 'string' && rawReps.trim()) {
    return rawReps.includes('tekrar') ? rawReps.trim() : `${rawReps.trim()} tekrar`;
  }
  if (typeof rawReps === 'number' && Number.isFinite(rawReps) && rawReps > 0) {
    return `${rawReps} tekrar`;
  }
  return '8–12 tekrar';
}

export type SessionTotalRepsEstimate = {
  totalReps: number;
  isApproximate: boolean;
  label: string;
};

const DURATION_UNIT_REGEX = /(?:\d|\b)(?:dk|sn|min|sec)\b/i;
const REP_RANGE_REGEX = /(\d+(?:[.,]\d+)?)\s*[-–—]\s*(\d+(?:[.,]\d+)?)/;
const SINGLE_REP_REGEX = /(\d+(?:[.,]\d+)?)/;

export function estimateSessionTotalReps(
  exercises: readonly any[],
  isRest: boolean
): SessionTotalRepsEstimate {
  if (isRest || !Array.isArray(exercises) || exercises.length === 0) {
    return { totalReps: 0, isApproximate: false, label: '0 Tekrar' };
  }

  let sum = 0;
  let isApproximate = false;

  for (const ex of exercises) {
    if (!ex || typeof ex !== 'object') continue;

    let setsList: unknown = ex.sets_data;
    if (typeof setsList === 'string' && setsList.trim()) {
      try {
        setsList = JSON.parse(setsList);
      } catch {
        setsList = [];
      }
    }

    if (Array.isArray(setsList) && setsList.length > 0) {
      const repValues = setsList
        .map((s: any) => Number(s?.reps))
        .filter((n) => Number.isFinite(n) && n > 0);
      if (repValues.length > 0) {
        for (const r of repValues) {
          sum += r;
        }
        continue;
      }
    }

    const rawSets =
      ex.setsCount ??
      (Array.isArray(setsList) && setsList.length > 0 ? setsList.length : undefined) ??
      ex.sets;
    const parsedSets = Number(rawSets);
    const setsCount =
      rawSets !== undefined && rawSets !== null && rawSets !== '' && Number.isFinite(parsedSets)
        ? Math.max(0, parsedSets)
        : 3;

    if (setsCount <= 0) continue;

    const rawReps = ex.reps;
    if (typeof rawReps === 'string') {
      const trimmed = rawReps.trim();
      if (trimmed) {
        if (DURATION_UNIT_REGEX.test(trimmed)) {
          continue;
        }
        const rangeMatch = REP_RANGE_REGEX.exec(trimmed);
        if (rangeMatch) {
          const minVal = Number(rangeMatch[1].replace(',', '.'));
          const maxVal = Number(rangeMatch[2].replace(',', '.'));
          if (Number.isFinite(minVal) && Number.isFinite(maxVal) && (minVal > 0 || maxVal > 0)) {
            const midpoint = (minVal + maxVal) / 2;
            sum += setsCount * midpoint;
            if (minVal !== maxVal) {
              isApproximate = true;
            }
            continue;
          }
        }
        const singleMatch = SINGLE_REP_REGEX.exec(trimmed);
        if (singleMatch) {
          const singleVal = Number(singleMatch[1].replace(',', '.'));
          if (Number.isFinite(singleVal) && singleVal > 0) {
            sum += setsCount * singleVal;
            continue;
          }
        }
      }
    } else if (typeof rawReps === 'number' && Number.isFinite(rawReps) && rawReps > 0) {
      sum += setsCount * rawReps;
      continue;
    }

    sum += setsCount * 10;
    isApproximate = true;
  }

  const totalReps = Math.round(sum);
  if (totalReps <= 0) {
    return { totalReps: 0, isApproximate: false, label: '0 Tekrar' };
  }

  return {
    totalReps,
    isApproximate,
    label: `${isApproximate ? '~' : ''}${totalReps} Tekrar`,
  };
}

export function formatMonthTR(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const months = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
  ];
  return `${months[m - 1]} ${y}`;
}

export const DEFAULT_EXERCISES_BY_KIND: Record<string, HeroExerciseItem[]> = {
  legs: [
    { index: 1, name: 'Squat', target: 'Ön Bacak & Kalça Çömelmesi', setsCount: 4, sets: '4 set', reps: '6–8 tekrar' },
    { index: 2, name: 'Romanian Deadlift', target: 'Arka Bacak & Bel Çekişi', setsCount: 3, sets: '3 set', reps: '8–10 tekrar' },
    { index: 3, name: 'Bulgarian Split Squat', target: 'Tek Bacak Çömelme (Kalça & Denge)', setsCount: 3, sets: '3 set', reps: '10–12 tekrar' },
    { index: 4, name: 'Standing Calf Raise', target: 'Baldır Yükselişi (Alt Bacak)', setsCount: 4, sets: '4 set', reps: '12–15 tekrar' },
  ],
  lower: [
    { index: 1, name: 'Squat', target: 'Ön Bacak & Kalça', setsCount: 4, sets: '4 set', reps: '6–8 tekrar' },
    { index: 2, name: 'Romanian Deadlift', target: 'Arka Bacak & Kalça', setsCount: 3, sets: '3 set', reps: '8–10 tekrar' },
    { index: 3, name: 'Leg Press / Split Squat', target: 'Quadriceps & Denge', setsCount: 3, sets: '3 set', reps: '10–12 tekrar' },
    { index: 4, name: 'Standing Calf Raise', target: 'Baldır (Alt Bacak)', setsCount: 4, sets: '4 set', reps: '12–15 tekrar' },
  ],
  push: [
    { index: 1, name: 'Incline Dumbbell Press', target: 'Üst Göğüs İtişi', setsCount: 4, sets: '4 set', reps: '6–8 tekrar' },
    { index: 2, name: 'Overhead Press', target: 'Omuz & Üst İtiş', setsCount: 3, sets: '3 set', reps: '6–10 tekrar' },
    { index: 3, name: 'Lateral Raises', target: 'Yan Omuz Yana Açış', setsCount: 4, sets: '4 set', reps: '12–15 tekrar' },
    { index: 4, name: 'Dips / Skull Crushers', target: 'Arka Kol / Triceps', setsCount: 3, sets: '3 set', reps: '8–12 tekrar' },
  ],
  pull: [
    { index: 1, name: 'Lat Pulldown / Chin Ups', target: 'Geniş Sırt & Kanat', setsCount: 4, sets: '4 set', reps: '6–10 tekrar' },
    { index: 2, name: 'Dumbbell Row', target: 'Orta Sırt Çekişi', setsCount: 3, sets: '3 set', reps: '8–12 tekrar' },
    { index: 3, name: 'Face Pull', target: 'Arka Omuz & Postür', setsCount: 3, sets: '3 set', reps: '12–15 tekrar' },
    { index: 4, name: 'Incline Biceps Curl', target: 'Pazu & Kol Büküşü', setsCount: 3, sets: '3 set', reps: '10–12 tekrar' },
  ],
  upper: [
    { index: 1, name: 'Bench / Incline Press', target: 'Göğüs & Ön Omuz', setsCount: 4, sets: '4 set', reps: '6–10 tekrar' },
    { index: 2, name: 'Barbell / Lat Row', target: 'Sırt & Kanat', setsCount: 4, sets: '4 set', reps: '8–12 tekrar' },
    { index: 3, name: 'Overhead Press & Lateral', target: 'Omuz Kompleksi', setsCount: 3, sets: '3 set', reps: '8–15 tekrar' },
    { index: 4, name: 'Biceps & Triceps', target: 'Kollar', setsCount: 3, sets: '3 set', reps: '10–12 tekrar' },
  ],
  other: [
    { index: 1, name: 'Bileşik İtiş (Press)', target: 'Göğüs & Omuz', setsCount: 4, sets: '4 set', reps: '6–10 tekrar' },
    { index: 2, name: 'Bileşik Çekiş (Row / Pull)', target: 'Sırt & Kol', setsCount: 4, sets: '4 set', reps: '8–12 tekrar' },
    { index: 3, name: 'Squat / Hinge', target: 'Bacak & Kalça', setsCount: 3, sets: '3 set', reps: '8–10 tekrar' },
    { index: 4, name: 'Core & İzolasyon', target: 'Merkez & Denge', setsCount: 3, sets: '3 set', reps: '12–15 tekrar' },
  ],
  rest: [
    { index: 1, name: 'Hafif Yürüyüş', target: 'Aktif Toparlanma', setsCount: 0, sets: 'Dinlenme', reps: '20–30 dk' },
    { index: 2, name: 'Mobilite & Esneme', target: 'Kas Gevşetme', setsCount: 0, sets: 'Dinlenme', reps: '10–15 dk' },
  ],
};

export function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMondayOfDate(d: Date): Date {
  const clean = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const distToMon = (clean.getDay() + 6) % 7;
  clean.setDate(clean.getDate() - distToMon);
  return clean;
}

export function parseExpertStartDate(rawGeneratedAt?: string | null): Date | null {
  if (!rawGeneratedAt) return null;
  const trimmed = String(rawGeneratedAt).trim();
  if (!trimmed) return null;
  const isoDateOnly = /^\d{4}-\d{2}-\d{2}$/.exec(trimmed);
  if (isoDateOnly) {
    const [y, m, day] = trimmed.split('-').map(Number);
    return new Date(y, m - 1, day);
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    const prefix = trimmed.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(prefix)) {
      const [y, m, day] = prefix.split('-').map(Number);
      return new Date(y, m - 1, day);
    }
    return null;
  }
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

export function recommendationDaysToScheduleDays(
  days?: RecommendationDay[] | null
): DashboardProgramDay[] {
  return Array.from({ length: 7 }, (_, idx) => {
    const raw = Array.isArray(days) ? days[idx] : undefined;
    const weekday = WEEKDAYS[idx % WEEKDAYS.length];
    if (!raw || typeof raw !== 'object') {
      return {
        day: weekday,
        type: 'Dinlenme Günü',
        focus: 'Aktif Toparlanma',
        isRest: true,
        exercises: [],
      };
    }
    const rawType = String(raw.type || raw.session_type || '').trim();
    const isRest =
      raw.isRest !== undefined
        ? Boolean(raw.isRest)
        : rawType
          ? isRestDayLabel(rawType)
          : !(Array.isArray(raw.exercises) && raw.exercises.length > 0);
    const title = isRest ? rawType || 'Dinlenme Günü' : formatSessionTitle(rawType || 'Antrenman');
    const focus = isRest
      ? 'Toparlanma ve Dinlenme'
      : resolveSafeSessionFocus(title, String(raw.focus || raw.content_reason || '').trim());
    const exercises = Array.isArray(raw.exercises)
      ? raw.exercises.map((ex, exIdx) => {
          const setsCount = Number(ex.sets || (Array.isArray(ex.sets_data) ? ex.sets_data.length : 0) || 3);
          const repsVal = ex.reps ?? ex.sets_data?.[0]?.reps ?? '8-12';
          return {
            index: exIdx + 1,
            name: String(ex.name || ex.exercise_name || ex.title || `Egzersiz ${exIdx + 1}`),
            target: focus,
            setsCount,
            sets: `${setsCount} set`,
            reps: `${repsVal} tekrar`,
          };
        })
      : [];
    return {
      day: weekday,
      type: title,
      focus,
      isRest,
      exercises,
    };
  });
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function resolveTrackingStartIso(
  workouts: readonly { date?: string | null }[],
  userCreatedAt?: string | null,
  todayIso?: string
): string {
  const effectiveTodayIso =
    todayIso && ISO_DATE_PATTERN.test(todayIso) ? todayIso : toLocalIsoDate(new Date());

  let earliestWorkoutIso: string | null = null;
  for (const w of workouts) {
    const raw = typeof w?.date === 'string' ? w.date.trim() : '';
    if (!ISO_DATE_PATTERN.test(raw)) continue;
    if (earliestWorkoutIso === null || raw < earliestWorkoutIso) {
      earliestWorkoutIso = raw;
    }
  }

  if (earliestWorkoutIso !== null) {
    return earliestWorkoutIso > effectiveTodayIso ? effectiveTodayIso : earliestWorkoutIso;
  }

  const parsedCreated = parseExpertStartDate(userCreatedAt);
  if (parsedCreated) {
    const createdIso = toLocalIsoDate(parsedCreated);
    return createdIso > effectiveTodayIso ? effectiveTodayIso : createdIso;
  }

  return effectiveTodayIso;
}

export function buildMonthOffsetsFromStart(startIso: string, todayIso: string): number[] {
  if (!ISO_DATE_PATTERN.test(startIso) || !ISO_DATE_PATTERN.test(todayIso)) {
    return [0];
  }
  const [startY, startM] = startIso.split('-').map(Number);
  const [todayY, todayM] = todayIso.split('-').map(Number);
  if (
    !Number.isFinite(startY) ||
    !Number.isFinite(startM) ||
    !Number.isFinite(todayY) ||
    !Number.isFinite(todayM)
  ) {
    return [0];
  }
  const monthsDiff = (todayY - startY) * 12 + (todayM - startM);
  if (!Number.isFinite(monthsDiff) || monthsDiff <= 0) {
    return [0];
  }
  const clamped = Math.min(120, monthsDiff);
  return Array.from({ length: clamped + 1 }, (_, i) => i - clamped);
}

export function getDefaultIsoForMonth(
  monthIso: string,
  todayIso: string,
  currentSelectedIso: string,
  minDateIso?: string
): string {
  let resultIso: string;
  if (monthIso === todayIso.slice(0, 7)) {
    resultIso = todayIso;
  } else {
    const [y, m] = monthIso.split('-').map(Number);
    const maxDays = new Date(y, m, 0).getDate();
    const preferredDay = Number(currentSelectedIso.slice(8, 10)) || 1;
    const clampedDay = Math.min(preferredDay, maxDays);
    resultIso = `${monthIso}-${String(clampedDay).padStart(2, '0')}`;
  }
  if (
    minDateIso &&
    ISO_DATE_PATTERN.test(minDateIso) &&
    monthIso === minDateIso.slice(0, 7) &&
    resultIso < minDateIso
  ) {
    return minDateIso;
  }
  return resultIso;
}

/**
 * Geçmiş bir haftada (offset < 0 veya tamamlanmış ISO haftası) antrenman kaydı
 * olmayan günlerden hangilerinin "Dinlenme ☾" sayılacağını belirler.
 *
 * Haftalık dinlenme bütçesi = max(programdaki dinlenme sayısı, 7 - daysPerWeek).
 * Örn. profilde 5 gün/hafta hedefi varsa bütçe 2 gündür: kullanıcı 5 gün antrenman
 * yaptığında kayan günlerdeki 2 boş gün kırmızı "Kaçırıldı !" değil "Dinlenme ☾" olur.
 */
export function resolvePastWeekRestIndices(
  weekDays: readonly DashboardProgramDay[],
  loggedIndices: ReadonlySet<number>,
  daysPerWeek?: number | null
): Set<number> {
  const restIndices = new Set<number>();
  let plannedRestCount = 0;
  for (let i = 0; i < 7; i += 1) {
    const day = weekDays[i];
    if (day?.isRest || isRestDayLabel(day?.type)) {
      plannedRestCount += 1;
    }
  }

  const clamped = clampDaysPerWeek(daysPerWeek);
  const profileRestCount = clamped !== null ? 7 - clamped : 0;
  const weeklyRestBudget = Math.min(7, Math.max(plannedRestCount, profileRestCount));

  if (weeklyRestBudget <= 0) {
    return restIndices;
  }

  for (let i = 0; i < 7; i += 1) {
    if (loggedIndices.has(i)) continue;
    const day = weekDays[i];
    if (day?.isRest || isRestDayLabel(day?.type)) {
      restIndices.add(i);
    }
  }

  if (restIndices.size >= weeklyRestBudget) {
    return restIndices;
  }

  const recommended = getRecommendedRestIndices(clamped ?? Math.max(1, 7 - weeklyRestBudget));
  const candidates: number[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    if (!loggedIndices.has(i) && !restIndices.has(i) && recommended.has(i)) {
      candidates.push(i);
    }
  }
  for (let i = 6; i >= 0; i -= 1) {
    if (!loggedIndices.has(i) && !restIndices.has(i) && !recommended.has(i)) {
      candidates.push(i);
    }
  }

  for (const idx of candidates) {
    if (restIndices.size >= weeklyRestBudget) break;
    restIndices.add(idx);
  }

  return restIndices;
}
