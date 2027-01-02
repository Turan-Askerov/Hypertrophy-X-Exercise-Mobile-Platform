import { compareTR, fastLowerTR } from './tr-text.ts';
import type { Workout } from '../types/workout.ts';

export const PROGRESS_PICKER_ALL_GROUP = 'Tümü' as const;

export const PROGRESS_PICKER_GROUP_ORDER = [
  'Göğüs',
  'Sırt',
  'Omuz',
  'Kol',
  'Bacak',
  'Rotatorlar',
  'Core',
  'Diğer',
] as const;

export type ProgressExerciseOption = {
  id: string;
  name: string;
  muscle: string;
  group: string;
  bw: boolean;
  weighted: boolean;
  nameLower: string;
  muscleLower: string;
  groupLower: string;
};

export type GroupedProgressExerciseSection = {
  group: string;
  items: ProgressExerciseOption[];
};

export type ProgressPickerFlatRow =
  | { kind: 'header'; key: string; group: string; count: number }
  | { kind: 'item'; key: string; item: ProgressExerciseOption };

function sortGroupNames(groups: string[]): string[] {
  return groups.sort((a, b) => {
    const aOrder = PROGRESS_PICKER_GROUP_ORDER.indexOf(
      a as (typeof PROGRESS_PICKER_GROUP_ORDER)[number]
    );
    const bOrder = PROGRESS_PICKER_GROUP_ORDER.indexOf(
      b as (typeof PROGRESS_PICKER_GROUP_ORDER)[number]
    );
    return (aOrder < 0 ? 99 : aOrder) - (bOrder < 0 ? 99 : bOrder) || compareTR(a, b);
  });
}

/**
 * Egzersiz kataloğunda en az bir hareketi bulunan kas gruplarını
 * kanonik sırada döndürür; başa "Tümü" seçeneğini ekler.
 */
export function getAvailableProgressMuscleGroups(
  exercises: readonly ProgressExerciseOption[]
): string[] {
  const unique = new Set<string>();
  for (const ex of exercises) {
    const g = String(ex.group ?? '').trim();
    if (g.length > 0 && ex.name.trim().length > 0) {
      unique.add(g);
    }
  }
  return [PROGRESS_PICKER_ALL_GROUP, ...sortGroupNames(Array.from(unique))];
}

/**
 * Arama eşleşmesinde Türkçe I/İ/ı/i ve aksanlı karakter farklarını toleranslı kılar
 * (örn. "İNCLİNE" veya "incline" sorgusu "Incline Dumbbell Press" ile eşleşir).
 */
function foldForSearch(value: string): string {
  return fastLowerTR(value)
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}

/**
 * Arama metni (Türkçe duyarsız) ve aktif kas grubu çipine göre egzersizleri filtreler,
 * gruplar ve FlatList sanallaştırması için düz header/item satır dizisine dönüştürür.
 */
export function filterAndGroupProgressExercises(
  exercises: readonly ProgressExerciseOption[],
  query: string,
  activeGroup: string
): {
  sections: GroupedProgressExerciseSection[];
  flatRows: ProgressPickerFlatRow[];
  totalCount: number;
} {
  const search = fastLowerTR(query.trim());
  const searchFolded = search.length > 0 ? foldForSearch(search) : '';
  const filterGroup = activeGroup.trim();
  const shouldFilterByGroup =
    filterGroup.length > 0 && filterGroup !== PROGRESS_PICKER_ALL_GROUP;

  const grouped = new Map<string, ProgressExerciseOption[]>();

  for (const exercise of exercises) {
    if (!exercise.name) continue;
    if (shouldFilterByGroup && exercise.group !== filterGroup) {
      continue;
    }
    if (search.length > 0) {
      const matched =
        exercise.nameLower.includes(search) ||
        exercise.muscleLower.includes(search) ||
        exercise.groupLower.includes(search) ||
        foldForSearch(exercise.nameLower).includes(searchFolded) ||
        foldForSearch(exercise.muscleLower).includes(searchFolded) ||
        foldForSearch(exercise.groupLower).includes(searchFolded);
      if (!matched) continue;
    }

    let bucket = grouped.get(exercise.group);
    if (!bucket) {
      bucket = [];
      grouped.set(exercise.group, bucket);
    }
    bucket.push(exercise);
  }

  const orderedGroups = sortGroupNames(Array.from(grouped.keys()));
  const sections: GroupedProgressExerciseSection[] = [];
  const flatRows: ProgressPickerFlatRow[] = [];
  let totalCount = 0;

  for (const group of orderedGroups) {
    const items = grouped.get(group)!.slice().sort((a, b) => compareTR(a.name, b.name));
    sections.push({ group, items });
    flatRows.push({
      kind: 'header',
      key: `group-${group}`,
      group,
      count: items.length,
    });
    for (let idx = 0; idx < items.length; idx += 1) {
      const item = items[idx];
      flatRows.push({
        kind: 'item',
        key: `item-${group}-${item.id || item.name}-${idx}`,
        item,
      });
    }
    totalCount += items.length;
  }

  return { sections, flatRows, totalCount };
}

/**
 * Son seçilen egzersiz ID listesine yeni bir ID ekler:
 * büyük/küçük harf duyarsız tekilleştirme, başa taşıma ve limit sınırı uygular.
 */
export function pushRecentExerciseId(
  recentIds: readonly string[],
  nextId: string,
  limit = 6
): string[] {
  const safeLimit = Math.max(0, Math.floor(limit));
  if (safeLimit === 0) return [];

  const cleanNext = String(nextId ?? '').trim();
  const seen = new Set<string>();
  const result: string[] = [];

  if (cleanNext.length > 0) {
    const key = foldForSearch(cleanNext);
    seen.add(key);
    result.push(cleanNext);
  }

  for (const raw of recentIds) {
    if (result.length >= safeLimit) break;
    const clean = String(raw ?? '').trim();
    if (clean.length === 0) continue;
    const key = foldForSearch(clean);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }

  return result;
}

/**
 * "Son Seçilenler" şeridinde gösterilecek egzersizleri çözer:
 * 1) Öncelik: cihazda kayıtlı `recentIds`
 * 2) Eksik slot varsa: en güncel `workouts` kayıtlarındaki benzersiz egzersizler
 */
export function resolveRecentProgressExercises(
  recentIds: readonly string[],
  selectableExercises: readonly ProgressExerciseOption[],
  workouts: readonly Workout[] | null | undefined,
  limit = 6
): ProgressExerciseOption[] {
  const safeLimit = Math.max(0, Math.floor(limit));
  if (safeLimit === 0 || selectableExercises.length === 0) return [];

  const byId = new Map<string, ProgressExerciseOption>();
  const byName = new Map<string, ProgressExerciseOption>();
  for (const ex of selectableExercises) {
    const idKey = foldForSearch(ex.id);
    if (idKey.length > 0 && !byId.has(idKey)) {
      byId.set(idKey, ex);
    }
    const nameKey = foldForSearch(ex.nameLower);
    if (nameKey.length > 0 && !byName.has(nameKey)) {
      byName.set(nameKey, ex);
    }
  }

  const resolved: ProgressExerciseOption[] = [];
  const usedKeys = new Set<string>();

  const tryAdd = (option: ProgressExerciseOption | undefined) => {
    if (!option || resolved.length >= safeLimit) return;
    const dedupeKey = `${foldForSearch(option.id)}|${foldForSearch(option.nameLower)}`;
    if (usedKeys.has(dedupeKey)) return;
    usedKeys.add(dedupeKey);
    resolved.push(option);
  };

  for (const rawId of recentIds) {
    if (resolved.length >= safeLimit) break;
    const key = foldForSearch(String(rawId ?? '').trim());
    if (key.length === 0) continue;
    tryAdd(byId.get(key) ?? byName.get(key));
  }

  if (resolved.length < safeLimit && Array.isArray(workouts) && workouts.length > 0) {
    const sortedWorkouts = workouts
      .slice()
      .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')));

    for (const workout of sortedWorkouts) {
      if (resolved.length >= safeLimit) break;
      const exercises = workout.exercises;
      if (!Array.isArray(exercises)) continue;
      for (const entry of exercises) {
        if (resolved.length >= safeLimit) break;
        const candId = foldForSearch(
          String(entry.canonical_exercise_id ?? entry.exercise_id ?? '').trim()
        );
        const candName = foldForSearch(String(entry.exercise_name ?? '').trim());
        const matched =
          (candId.length > 0 ? byId.get(candId) : undefined) ??
          (candName.length > 0 ? byName.get(candName) : undefined);
        tryAdd(matched);
      }
    }
  }

  return resolved;
}

export type ExerciseSheetKeyboardLayoutParams = {
  baseScreenHeight: number;
  rootHeight: number;
  keyboardHeight: number;
  topInset: number;
  closedHeightRatio?: number;
};

export type ExerciseSheetKeyboardLayout = {
  topSafeMargin: number;
  bottomKeyboardOffset: number;
  sheetHeight: number;
  isKeyboardOpen: boolean;
};

/**
 * Alt panonun (Bottom Sheet) klavye açık/kapalı ve işletim sistemi yeniden
 * boyutlandırma (Android adjustResize vs iOS/adjustPan) durumlarında:
 * - Başlık ve arama çubuğunun ekranın üstüne taşmasını engeller,
 * - Klavye ile panonun üst üste binmesini önler.
 */
export function computeExerciseSheetKeyboardLayout(
  params: ExerciseSheetKeyboardLayoutParams
): ExerciseSheetKeyboardLayout {
  const {
    baseScreenHeight,
    rootHeight,
    keyboardHeight,
    topInset,
    closedHeightRatio = 0.78,
  } = params;

  const topSafeMargin = Math.max(Math.round(topInset) + 12, 44);
  const effectiveBase = Math.max(baseScreenHeight, rootHeight, 1);
  const effectiveRoot = rootHeight > 0 ? rootHeight : effectiveBase;
  const kb = Math.max(0, Math.round(keyboardHeight));
  const isKeyboardOpen = kb > 0;

  const isSystemResized =
    isKeyboardOpen && rootHeight > 0 && rootHeight <= effectiveBase - kb * 0.6;
  const bottomKeyboardOffset = isKeyboardOpen && !isSystemResized ? kb : 0;
  const availableHeight = Math.max(
    220,
    effectiveRoot - topSafeMargin - bottomKeyboardOffset
  );

  if (isKeyboardOpen) {
    return {
      topSafeMargin,
      bottomKeyboardOffset,
      sheetHeight: availableHeight,
      isKeyboardOpen: true,
    };
  }

  const desiredClosed = Math.max(460, Math.round(effectiveBase * closedHeightRatio));
  return {
    topSafeMargin,
    bottomKeyboardOffset: 0,
    sheetHeight: Math.min(desiredClosed, availableHeight),
    isKeyboardOpen: false,
  };
}
