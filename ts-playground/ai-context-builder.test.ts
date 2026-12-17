import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildUserTrainingContext,
  formatTrainingContextForPrompt,
  isEquipmentSatisfied,
  isProgramRequestIntent,
  resolveEffectiveEquipmentIds,
} from '../src/lib/ai-context-builder.ts';
import { buildCoachSystemPrompt } from '../src/lib/ai-skills.ts';
import type { Exercise } from '../src/types/exercise.ts';
import type { ExpertDataState } from '../src/types/expert.ts';
import type { User } from '../src/types/user.ts';

function isoDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function makeExercise(overrides: Partial<Exercise> & Pick<Exercise, 'id' | 'name' | 'muscle_group'>): Exercise {
  return {
    muscle: overrides.muscle_group,
    display_muscle_groups: [overrides.muscle_group],
    is_bodyweight: false,
    bw: false,
    weighted: true,
    canonical_exercise_id: overrides.id,
    analysis: {
      equipment: ['barbell'],
      primary_muscles: [overrides.muscle_group],
      load_mode: 'compound',
    },
    ...overrides,
  };
}

function makeExpertData(overrides: Partial<ExpertDataState> = {}): ExpertDataState {
  return {
    success: true,
    user: { id: 1, username: 'atlet' },
    gyms: [
      {
        id: 'gym-home',
        name: 'Ev Salonu',
        equipment: ['barbell', 'dumbbell'],
        is_default: true,
      },
    ],
    preferred_equipment: ['barbell', 'dumbbell'],
    preferred_exercise_ids: ['incline_db_press'],
    avoid_exercise_ids: ['behind_neck_press'],
    default_gym_id: 'gym-home',
    default_gym_name: 'Ev Salonu',
    equipment_source: 'custom',
    equipment_source_label: 'Özel',
    target_muscles: {
      primary_goal: 'hypertrophy',
      priority_muscles: ['Göğüs'],
    },
    catalog: {
      primary_goals: { hypertrophy: 'Hipertrofi' },
      detailed_muscles: [],
      gym_equipment: [
        { id: 'barbell', label: 'Halter', group: 'Serbest' },
        { id: 'dumbbell', label: 'Dambıl', group: 'Serbest' },
        { id: 'cable', label: 'Kablo', group: 'Makine' },
      ],
      exercise_preferences: [],
      max_priority_muscles: 3,
    },
    injuries: [
      {
        id: 'inj-1',
        area: 'Omuz',
        injury_type: 'tendon',
        severity: 4,
        is_active: true,
      },
    ],
    doms_daily: {
      [isoDaysAgo(1)]: [{ muscle_group: 'Hamstring', severity: 5 }],
    },
    ...overrides,
  };
}

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    username: 'atlet',
    email: 'atlet@example.com',
    role: 'user',
    is_active: 1,
    is_admin: 0,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    age: 26,
    gender: 'male',
    height: 180,
    weight: 80,
    target_weight: 85,
    fitness_level: 'intermediate',
    goal: 'hypertrophy',
    days_per_week: 4,
    session_time_mins: 65,
    stagnation_detected: 0,
    custom_split: '',
    dashboard_preferences: '{}',
    daily_nutrition: '',
    admin_role_title: null,
    admin_permissions: null,
    ...overrides,
  };
}

test('buildUserTrainingContext keeps backward compatibility when exercisesCatalog is omitted', () => {
  const ctx = buildUserTrainingContext(makeExpertData(), []);
  assert.equal(ctx.exercise_catalog, undefined);

  const promptText = formatTrainingContextForPrompt(ctx);
  assert.doesNotMatch(promptText, /Kullanılabilir Egzersiz Kataloğu/);
});

test('resolveEffectiveEquipmentIds computes gym ∩ preferred intersection and fallbacks cleanly', () => {
  assert.deepEqual(
    resolveEffectiveEquipmentIds(
      ['Barbell', 'dumbbell', 'cable_machine', 'dumbbell'],
      ['DUMBBELL', 'cable-machine', 'leg_press']
    ),
    ['DUMBBELL', 'cable-machine']
  );

  assert.deepEqual(resolveEffectiveEquipmentIds(['barbell', 'cable'], []), ['barbell', 'cable']);
  assert.deepEqual(resolveEffectiveEquipmentIds([], ['dumbbell', 'DUMBBELL']), ['dumbbell']);
  assert.deepEqual(resolveEffectiveEquipmentIds([], []), []);
});

test('isEquipmentSatisfied respects BASIC_EQUIPMENT_TOKENS, _or_ choices, and strict multi-machine requirements', () => {
  const available = new Set(['cable', 'leg_press']);

  assert.equal(isEquipmentSatisfied(['bodyweight', 'dumbbell', 'preacher_bench'], available), true);
  assert.equal(isEquipmentSatisfied(['smith_machine_optional'], available), true);
  assert.equal(isEquipmentSatisfied(['cable_or_machine'], available), true);
  assert.equal(isEquipmentSatisfied(['cable_or_dumbbell'], new Set()), true);
  assert.equal(isEquipmentSatisfied(['cable', 'leg_press'], available), true);
  assert.equal(isEquipmentSatisfied(['cable', 'hack_squat'], available), false);
});

test('buildUserTrainingContext filters exercisesCatalog via set intersection without stripping injuries/DOMS', () => {
  const catalog: Exercise[] = [
    makeExercise({
      id: 'incline_db_press',
      name: 'Incline Dumbbell Press',
      muscle_group: 'Göğüs',
      analysis: { equipment: ['dumbbell'], primary_muscles: ['Göğüs'], load_mode: 'compound' },
    }),
    makeExercise({
      id: 'cable_fly',
      name: 'Cable Fly',
      muscle_group: 'Göğüs',
      analysis: { equipment: ['cable'], primary_muscles: ['Göğüs'], load_mode: 'isolation' },
    }),
    makeExercise({
      id: 'push_up',
      name: 'Push Up',
      muscle_group: 'Göğüs',
      is_bodyweight: true,
      bw: true,
      weighted: false,
      analysis: { equipment: ['bodyweight'], primary_muscles: ['Göğüs'], load_mode: 'compound' },
    }),
    makeExercise({
      id: 'behind_neck_press',
      name: 'Behind The Neck Press',
      muscle_group: 'Sırt',
      analysis: { equipment: ['barbell'], primary_muscles: ['Sırt'], load_mode: 'compound' },
    }),
    makeExercise({
      id: 'ohp_barbell',
      name: 'Barbell Overhead Press',
      muscle_group: 'Yan Omuz',
      analysis: { equipment: ['barbell'], primary_muscles: ['Ön Omuz'], load_mode: 'compound' },
    }),
    makeExercise({
      id: 'rdl_barbell',
      name: 'Romanian Deadlift',
      muscle_group: 'Hamstring',
      analysis: { equipment: ['barbell'], primary_muscles: ['Hamstring'], load_mode: 'compound' },
    }),
    makeExercise({
      id: 'barbell_row',
      name: 'Barbell Row',
      muscle_group: 'Sırt',
      analysis: { equipment: ['barbell'], primary_muscles: ['Sırt'], load_mode: 'compound' },
    }),
  ];

  // Gym has barbell, dumbbell, cable; preferred has barbell, dumbbell => intersection is barbell, dumbbell
  const expertData = makeExpertData({
    gyms: [
      {
        id: 'gym-home',
        name: 'Ev Salonu',
        equipment: ['barbell', 'dumbbell', 'cable'],
        is_default: true,
      },
    ],
    preferred_equipment: ['barbell', 'dumbbell'],
    preferred_exercise_ids: ['incline_db_press'],
    avoid_exercise_ids: ['behind_neck_press'],
  });

  const ctx = buildUserTrainingContext(expertData, [], {
    includeHealth: true,
    exercisesCatalog: catalog,
  });

  assert.deepEqual(ctx.profile.available_equipment, ['Halter', 'Dambıl']);
  assert.ok(ctx.exercise_catalog);
  const includedIds = new Set(
    ctx.exercise_catalog.groups.flatMap((g) => g.exercises.map((e) => e.id))
  );

  // Marked muscle group (Göğüs) keeps ONLY preferred movement; push_up excluded from Göğüs
  assert.ok(includedIds.has('incline_db_press'));
  assert.equal(includedIds.has('push_up'), false);

  // Injuries and DOMS must NOT filter out exercises from the catalog; unmarked groups keep fallback
  assert.ok(includedIds.has('ohp_barbell'));
  assert.ok(includedIds.has('rdl_barbell'));
  assert.ok(includedIds.has('barbell_row'));

  // Excluded by equipment intersection (cable not in preferred_equipment) and avoid_exercise_ids
  assert.equal(includedIds.has('cable_fly'), false);
  assert.equal(includedIds.has('behind_neck_press'), false);

  const formatted = formatTrainingContextForPrompt(ctx);
  assert.match(formatted, /Kullanılabilir Egzersiz Kataloğu \(id\|ad\)/);
  assert.match(formatted, /incline_db_press\|Incline Dumbbell Press/);
  assert.match(formatted, /barbell_row\|Barbell Row/);
  assert.doesNotMatch(formatted, /cable_fly\|/);
  assert.doesNotMatch(formatted, /push_up\|/);
});

test('buildUserTrainingContext caps unmarked muscle groups to fallback size of 4 when preferred selections exist', () => {
  const catalog: Exercise[] = [
    makeExercise({
      id: 'bench_press',
      name: 'Bench Press',
      muscle_group: 'Göğüs',
    }),
    ...Array.from({ length: 7 }, (_, i) =>
      makeExercise({
        id: `row_${i + 1}`,
        name: `Row ${i + 1}`,
        muscle_group: 'Sırt',
      })
    ),
  ];

  const ctx = buildUserTrainingContext(
    makeExpertData({ preferred_exercise_ids: ['bench_press'] }),
    [],
    { exercisesCatalog: catalog }
  );

  const chestGroup = ctx.exercise_catalog?.groups.find((g) => g.muscle_group === 'Göğüs');
  const backGroup = ctx.exercise_catalog?.groups.find((g) => g.muscle_group === 'Sırt');
  assert.equal(chestGroup?.exercises.length, 1);
  assert.equal(backGroup?.exercises.length, 4);
});

test('buildUserTrainingContext caps large exercisesCatalog around ~100 balanced representative exercises', () => {
  const muscleGroups = ['Göğüs', 'Sırt', 'Quadriceps', 'Biceps', 'Triceps'];
  const largeCatalog: Exercise[] = Array.from({ length: 160 }, (_, idx) => {
    const mg = muscleGroups[idx % muscleGroups.length];
    return makeExercise({
      id: `ex_${idx + 1}`,
      name: `Exercise ${idx + 1}`,
      muscle_group: mg,
      analysis: { equipment: ['barbell'], primary_muscles: [mg], load_mode: 'compound' },
    });
  });

  const ctx = buildUserTrainingContext(
    makeExpertData({ injuries: [], doms_daily: {}, preferred_exercise_ids: [] }),
    [],
    { exercisesCatalog: largeCatalog }
  );

  assert.ok(ctx.exercise_catalog);
  assert.equal(ctx.exercise_catalog.total_available, 160);
  const selectedCount = ctx.exercise_catalog.groups.reduce(
    (sum, g) => sum + g.exercises.length,
    0
  );
  assert.ok(selectedCount >= 80 && selectedCount <= 120);
  assert.equal(ctx.exercise_catalog.groups.length, muscleGroups.length);
});

test('buildProgramPlanningContext captures days_per_week, custom rest days, and filtered expert split exercises', () => {
  const catalog: Exercise[] = [
    makeExercise({
      id: 'incline_db_press',
      name: 'Incline Dumbbell Press',
      muscle_group: 'Göğüs',
      analysis: { equipment: ['dumbbell'], primary_muscles: ['Göğüs'], load_mode: 'compound' },
    }),
    makeExercise({
      id: 'cable_fly',
      name: 'Cable Fly',
      muscle_group: 'Göğüs',
      analysis: { equipment: ['cable'], primary_muscles: ['Göğüs'], load_mode: 'isolation' },
    }),
    makeExercise({
      id: 'barbell_row',
      name: 'Barbell Row',
      muscle_group: 'Sırt',
      analysis: { equipment: ['barbell'], primary_muscles: ['Sırt'], load_mode: 'compound' },
    }),
  ];

  const user = makeUser({
    days_per_week: 4,
    session_time_mins: 60,
    fitness_level: 'intermediate',
    custom_split: JSON.stringify([
      { day: 'Pazartesi', type: 'Push', focus: 'Göğüs', isRest: false, exercises: [{ name: 'Bench' }] },
      { day: 'Salı', type: 'Dinlenme', focus: '', isRest: true, exercises: [] },
      { day: 'Çarşamba', type: 'Pull', focus: 'Sırt', isRest: false, exercises: [{ name: 'Row' }] },
      { day: 'Perşembe', type: 'Dinlenme', focus: '', isRest: true, exercises: [] },
      { day: 'Cuma', type: 'Upper', focus: 'Üst Vücut', isRest: false, exercises: [{ name: 'Press' }] },
      { day: 'Cumartesi', type: 'Lower', focus: 'Bacak', isRest: false, exercises: [{ name: 'Squat' }] },
      { day: 'Pazar', type: 'Dinlenme', focus: '', isRest: true, exercises: [] },
    ]),
  });

  const expertData = makeExpertData({
    preferred_exercise_ids: ['incline_db_press'],
    recommendation: {
      name: '4 Gün Upper/Lower',
      days_per_week: 4,
      weeks: [
        {
          label: '1. Hafta',
          days: [
            {
              day: 'Pazartesi',
              session_type: 'Upper A',
              focus: 'Göğüs & Sırt',
              isRest: false,
              exercises: [
                { id: 'incline_db_press', name: 'Incline Dumbbell Press', sets: 3, reps: '8-12' },
                { id: 'cable_fly', name: 'Cable Fly', sets: 3, reps: '12-15' },
                { id: 'barbell_row', name: 'Barbell Row', sets: 4, reps: '6-10' },
              ],
            },
            { day: 'Salı', isRest: true, session_type: 'Dinlenme', focus: '', exercises: [] },
          ],
        },
      ],
    },
  });

  const ctx = buildUserTrainingContext(expertData, [], {
    user,
    exercisesCatalog: catalog,
    includeProgramCatalog: true,
  });

  assert.ok(ctx.program_planning);
  assert.equal(ctx.program_planning.days_per_week, 4);
  assert.equal(ctx.program_planning.days_per_week_source, 'profil');
  assert.deepEqual(ctx.program_planning.custom_program?.rest_days, ['Salı', 'Perşembe', 'Pazar']);
  assert.equal(ctx.program_planning.expert_split?.name, '4 Gün Upper/Lower');
  assert.deepEqual(
    ctx.program_planning.expert_split?.days[0].exercises.map((e) => e.id),
    ['incline_db_press', 'barbell_row']
  );

  const formatted = formatTrainingContextForPrompt(ctx);
  assert.match(formatted, /Program Planlama & Split Bağlamı/);
  assert.match(formatted, /Haftalık Antrenman Günü: 4 gün \(Profil\)/);
  assert.match(formatted, /Özel Program Dinlenme Günleri: Salı, Perşembe, Pazar/);
  assert.match(formatted, /incline_db_press\|Incline Dumbbell Press \(3x8-12\)/);
  assert.doesNotMatch(formatted, /cable_fly\|Cable Fly/);
});

test('includeProgramCatalog=false omits catalog and planning sections while isProgramRequestIntent detects program prompts', () => {
  const ctx = buildUserTrainingContext(
    makeExpertData({
      recommendation: {
        name: 'PPL',
        days_per_week: 3,
        weeks: [{ days: [{ day: 'Pazartesi', session_type: 'Push', isRest: false, exercises: [] }] }],
      },
    }),
    [],
    {
      user: makeUser(),
      exercisesCatalog: [makeExercise({ id: 'bench', name: 'Bench Press', muscle_group: 'Göğüs' })],
      includeProgramCatalog: false,
    }
  );

  assert.equal(ctx.exercise_catalog, undefined);
  assert.equal(ctx.program_planning, undefined);

  assert.equal(isProgramRequestIntent(['Bana 4 günlük hipertrofi programı hazırla']), true);
  assert.equal(isProgramRequestIntent(['Build me an upper/lower split']), true);
  assert.equal(isProgramRequestIntent(['```hx-block\n{"type":"program_proposal"}\n```', 'Cumayı dinlenme yap']), true);
  assert.equal(isProgramRequestIntent(['Son göğüs antrenmanında e1RM artışım nasıl?']), false);
});

test('buildCoachSystemPrompt documents program_proposal schema and strict Turkish creation rules', () => {
  const prompt = buildCoachSystemPrompt({
    appLanguage: 'tr',
  });

  assert.match(prompt, /program_proposal/);
  assert.match(prompt, /duration_weeks/);
  assert.match(prompt, /"isRest":true/);
  assert.match(prompt, /YALNIZCA kullanıcı açıkça antrenman programı/);
  assert.match(prompt, /Kullanılabilir Egzersiz Kataloğu/);
  assert.match(prompt, /1, 2, 3 veya 4/);
});
