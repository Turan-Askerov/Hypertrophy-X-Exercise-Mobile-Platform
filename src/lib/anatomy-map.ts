/**
 * Pure TypeScript exercise-driven anatomical muscle calculator.
 * Maps backend `primary_muscles` / `secondary_muscles` slugs (and Turkish/English fallback labels)
 * to exact `react-native-body-highlighter` v3.2.0 slugs with zero React Native / Expo imports.
 */

import { formatHeaderMuscleTr, normalizeExerciseKey } from './exercise-info.ts';
import type { HeroExerciseItem } from './dashboard-schedule.ts';
import type { Exercise } from '../types/exercise.ts';

export type BodySlug =
  | 'abs'
  | 'adductors'
  | 'ankles'
  | 'biceps'
  | 'calves'
  | 'chest'
  | 'deltoids'
  | 'feet'
  | 'forearm'
  | 'gluteal'
  | 'hamstring'
  | 'hands'
  | 'hair'
  | 'head'
  | 'knees'
  | 'lower-back'
  | 'neck'
  | 'obliques'
  | 'quadriceps'
  | 'tibialis'
  | 'trapezius'
  | 'triceps'
  | 'upper-back';

export type AnatomyBodyPartEntry = {
  slug: BodySlug;
  intensity: 1 | 2;
};

export type AnatomyMuscleSummaryItem = {
  key: string;
  labelTr: string;
  sets: number;
};

export type SessionAnatomyData = {
  bodyData: AnatomyBodyPartEntry[];
  defaultSide: 'front' | 'back';
  primarySummary: AnatomyMuscleSummaryItem[];
  secondarySummary: AnatomyMuscleSummaryItem[];
  isRest: boolean;
  primaryBadgeLabel: string;
};

const BACKEND_MUSCLE_TO_BODY_SLUG: Record<string, BodySlug> = {
  chest: 'chest',
  upper_chest: 'chest',
  front_delts: 'deltoids',
  side_delts: 'deltoids',
  rear_delts: 'deltoids',
  infraspinatus: 'deltoids',
  subscapularis: 'deltoids',
  teres_minor: 'deltoids',
  rotator_cuff: 'deltoids',
  lats: 'upper-back',
  upper_back: 'upper-back',
  rhomboids: 'upper-back',
  romboids: 'upper-back',
  upper_traps: 'trapezius',
  mid_traps: 'trapezius',
  middle_traps: 'trapezius',
  med_trap: 'trapezius',
  lower_traps: 'trapezius',
  traps: 'trapezius',
  levator_scapulae: 'trapezius',
  spinal_erectors: 'lower-back',
  lower_back: 'lower-back',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'forearm',
  quads: 'quadriceps',
  quadriceps: 'quadriceps',
  hamstrings: 'hamstring',
  glutes: 'gluteal',
  gluteus_maximus: 'gluteal',
  gluteus_medius: 'gluteal',
  calves: 'calves',
  adductors: 'adductors',
  hip_external_rotators: 'adductors',
  hip_internal_rotators: 'adductors',
  abs: 'abs',
  serratus_anterior: 'abs',
  obliques: 'obliques',
};

const ANTERIOR_SLUGS = new Set<BodySlug>([
  'chest',
  'abs',
  'obliques',
  'biceps',
  'quadriceps',
  'adductors',
]);

const POSTERIOR_SLUGS = new Set<BodySlug>([
  'upper-back',
  'trapezius',
  'lower-back',
  'triceps',
  'hamstring',
  'gluteal',
  'calves',
]);

const SLUG_TO_TR_LABEL: Partial<Record<BodySlug, string>> = {
  chest: 'Göğüs',
  deltoids: 'Omuz',
  'upper-back': 'Sırt',
  trapezius: 'Trapez',
  'lower-back': 'Alt Sırt',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearm: 'Ön Kol',
  quadriceps: 'Ön Bacak',
  hamstring: 'Arka Bacak',
  gluteal: 'Kalça',
  calves: 'Baldır',
  adductors: 'İç Bacak',
  abs: 'Karın',
  obliques: 'Yan Karın',
};

function mapFallbackTargetToMuscles(rawTarget?: string | null): string[] {
  const t = normalizeExerciseKey(rawTarget);
  if (!t) return [];
  const out = new Set<string>();

  if (/göğüs|gogus|chest|pec/.test(t)) out.add('chest');
  if (/sırt|sirt|kanat|back|lat|romboid|skapula/.test(t)) out.add('lats');
  if (/trapez|trap/.test(t)) out.add('traps');
  if (/alt sırt|alt sirt|bel|erector|lower back/.test(t)) out.add('lower_back');
  if (/omuz|shoulder|delt|rotator/.test(t)) out.add('side_delts');
  if (/biceps|pazu/.test(t)) out.add('biceps');
  if (/triceps|arka kol/.test(t)) out.add('triceps');
  if (/ön kol|on kol|forearm|bilek/.test(t)) out.add('forearms');
  if (/\bkol\b|arm/.test(t) && !out.has('biceps') && !out.has('triceps')) {
    out.add('biceps');
    out.add('triceps');
  }
  if (/quad|ön bacak|on bacak/.test(t)) out.add('quads');
  if (/hamstring|arka bacak/.test(t)) out.add('hamstrings');
  if (/glute|kalça|kalca/.test(t)) out.add('glutes');
  if (/calf|kalf|baldır|baldir/.test(t)) out.add('calves');
  if (/adductor|iç bacak|ic bacak/.test(t)) out.add('adductors');
  if (/bacak|leg|alt vücut|alt vucut/.test(t)) {
    if (!out.has('quads') && !out.has('hamstrings') && !out.has('glutes') && !out.has('calves')) {
      out.add('quads');
      out.add('hamstrings');
      out.add('glutes');
      out.add('calves');
    }
  }
  if (/karın|karin|core|abs|merkez/.test(t)) out.add('abs');
  if (/oblik|oblique/.test(t)) out.add('obliques');

  return Array.from(out);
}

function resolveCatalogExercise(
  item: HeroExerciseItem,
  byId: Map<string, Exercise>,
  byName: Map<string, Exercise>
): Exercise | null {
  const idKey = (item.exerciseId ?? '').trim().toLowerCase();
  if (idKey && byId.has(idKey)) {
    return byId.get(idKey) ?? null;
  }
  const nameKey = normalizeExerciseKey(item.name);
  if (nameKey && byName.has(nameKey)) {
    return byName.get(nameKey) ?? null;
  }
  return null;
}

export function resolveBodyGender(rawGender?: string | null): 'male' | 'female' {
  const g = String(rawGender ?? '').trim().toLowerCase();
  if (g === 'female' || g === 'kadın' || g === 'kadin' || g === 'f') {
    return 'female';
  }
  return 'male';
}

export function computeSessionAnatomyMap(
  exercisesList: HeroExerciseItem[],
  catalogExercises: Exercise[],
  isRest: boolean
): SessionAnatomyData {
  if (isRest) {
    return {
      bodyData: [],
      defaultSide: 'front',
      primarySummary: [],
      secondarySummary: [],
      isRest: true,
      primaryBadgeLabel: 'DİNLENME',
    };
  }

  const byId = new Map<string, Exercise>();
  const byName = new Map<string, Exercise>();
  for (const ex of catalogExercises) {
    if (ex.id) byId.set(ex.id.toLowerCase(), ex);
    if (ex.canonical_exercise_id) byId.set(ex.canonical_exercise_id.toLowerCase(), ex);
    const normName = normalizeExerciseKey(ex.name);
    if (normName && !byName.has(normName)) {
      byName.set(normName, ex);
    }
  }

  const primarySlugSets = new Map<BodySlug, number>();
  const secondarySlugSets = new Map<BodySlug, number>();
  const primaryLabelSets = new Map<string, number>();
  const secondaryLabelSets = new Map<string, number>();

  for (const item of exercisesList) {
    const sets = Math.max(0, Number(item.setsCount) || 0) || 1;
    const matched = resolveCatalogExercise(item, byId, byName);

    const primMuscles =
      matched?.analysis?.primary_muscles && matched.analysis.primary_muscles.length > 0
        ? matched.analysis.primary_muscles
        : mapFallbackTargetToMuscles(matched?.muscle_group || item.target);

    const secMuscles = matched?.analysis?.secondary_muscles ?? [];

    const seenPrimSlugs = new Set<BodySlug>();
    const seenPrimLabels = new Set<string>();
    for (const m of primMuscles) {
      const mKey = m.trim().toLowerCase();
      const slug = BACKEND_MUSCLE_TO_BODY_SLUG[mKey];
      if (slug && !seenPrimSlugs.has(slug)) {
        seenPrimSlugs.add(slug);
        primarySlugSets.set(slug, (primarySlugSets.get(slug) ?? 0) + sets);
      }
      const label =
        formatHeaderMuscleTr([m], slug ? SLUG_TO_TR_LABEL[slug] : null) ??
        (slug ? SLUG_TO_TR_LABEL[slug] : null);
      if (label && !seenPrimLabels.has(label)) {
        seenPrimLabels.add(label);
        primaryLabelSets.set(label, (primaryLabelSets.get(label) ?? 0) + sets);
      }
    }

    const seenSecSlugs = new Set<BodySlug>();
    const seenSecLabels = new Set<string>();
    for (const m of secMuscles) {
      const mKey = m.trim().toLowerCase();
      const slug = BACKEND_MUSCLE_TO_BODY_SLUG[mKey];
      if (slug && !seenSecSlugs.has(slug)) {
        seenSecSlugs.add(slug);
        secondarySlugSets.set(slug, (secondarySlugSets.get(slug) ?? 0) + sets);
      }
      const label =
        formatHeaderMuscleTr([m], slug ? SLUG_TO_TR_LABEL[slug] : null) ??
        (slug ? SLUG_TO_TR_LABEL[slug] : null);
      if (label && !seenSecLabels.has(label)) {
        seenSecLabels.add(label);
        secondaryLabelSets.set(label, (secondaryLabelSets.get(label) ?? 0) + sets);
      }
    }
  }

  // Primary takes priority over secondary (vivid coral-red #E64532 vs warm amber #E8833A)
  const bodyData: AnatomyBodyPartEntry[] = [];
  for (const [slug] of primarySlugSets) {
    bodyData.push({ slug, intensity: 2 });
  }
  for (const [slug] of secondarySlugSets) {
    if (!primarySlugSets.has(slug)) {
      bodyData.push({ slug, intensity: 1 });
    }
  }

  // Determine natural starting side (Anterior vs Posterior) from weighted primary sets
  let anteriorWeight = 0;
  let posteriorWeight = 0;
  for (const [slug, sets] of primarySlugSets) {
    if (ANTERIOR_SLUGS.has(slug)) anteriorWeight += sets;
    if (POSTERIOR_SLUGS.has(slug)) posteriorWeight += sets;
  }
  const defaultSide: 'front' | 'back' =
    posteriorWeight > anteriorWeight ? 'back' : 'front';

  const primarySummary: AnatomyMuscleSummaryItem[] = Array.from(primaryLabelSets.entries())
    .map(([labelTr, sets]) => ({ key: `p-${labelTr}`, labelTr, sets }))
    .sort((a, b) => b.sets - a.sets || a.labelTr.localeCompare(b.labelTr, 'tr'));

  const secondarySummary: AnatomyMuscleSummaryItem[] = Array.from(secondaryLabelSets.entries())
    .filter(([labelTr]) => !primaryLabelSets.has(labelTr))
    .map(([labelTr, sets]) => ({ key: `s-${labelTr}`, labelTr, sets }))
    .sort((a, b) => b.sets - a.sets || a.labelTr.localeCompare(b.labelTr, 'tr'));

  const primaryBadgeLabel =
    primarySummary[0]?.labelTr?.toLocaleUpperCase('tr-TR') || 'ANTRENMAN';

  return {
    bodyData,
    defaultSide,
    primarySummary,
    secondarySummary,
    isRest: false,
    primaryBadgeLabel,
  };
}
