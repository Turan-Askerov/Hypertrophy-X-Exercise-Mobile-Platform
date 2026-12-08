import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildUserTrainingContext,
  formatTrainingContextForPrompt,
} from '../src/lib/ai-context-builder.ts';
import { buildCoachSystemPrompt } from '../src/lib/ai-skills.ts';
import type { Exercise } from '../src/types/exercise.ts';
import type { ExpertDataState } from '../src/types/expert.ts';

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

test('buildUserTrainingContext keeps backward compatibility when exercisesCatalog is omitted', () => {
  const ctx = buildUserTrainingContext(makeExpertData(), []);
  assert.equal(ctx.exercise_catalog, undefined);

  const promptText = formatTrainingContextForPrompt(ctx);
  assert.doesNotMatch(promptText, /Kullanılabilir Egzersiz Kataloğu/);
});

test('buildUserTrainingContext filters exercisesCatalog by equipment, avoid_exercise_ids, injuries/DOMS and serializes id|name', () => {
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

  const ctx = buildUserTrainingContext(makeExpertData(), [], {
    includeHealth: true,
    exercisesCatalog: catalog,
  });

  assert.ok(ctx.exercise_catalog);
  const includedIds = new Set(
    ctx.exercise_catalog.groups.flatMap((g) => g.exercises.map((e) => e.id))
  );

  // Compatible equipment & bodyweight kept
  assert.ok(includedIds.has('incline_db_press'));
  assert.ok(includedIds.has('push_up'));
  assert.ok(includedIds.has('barbell_row'));

  // Incompatible cable equipment, avoided ID, severe shoulder injury, and severe hamstring DOMS excluded
  assert.equal(includedIds.has('cable_fly'), false);
  assert.equal(includedIds.has('behind_neck_press'), false);
  assert.equal(includedIds.has('ohp_barbell'), false);
  assert.equal(includedIds.has('rdl_barbell'), false);

  const formatted = formatTrainingContextForPrompt(ctx);
  assert.match(formatted, /Kullanılabilir Egzersiz Kataloğu \(id\|ad\)/);
  assert.match(formatted, /incline_db_press\|Incline Dumbbell Press/);
  assert.match(formatted, /barbell_row\|Barbell Row/);
  assert.doesNotMatch(formatted, /cable_fly\|/);

  // When includeHealth=false, health-based filtering does not strip exercises or leak health state
  const ctxHiddenHealth = buildUserTrainingContext(makeExpertData(), [], {
    includeHealth: false,
    exercisesCatalog: catalog,
  });
  const hiddenHealthIds = new Set(
    ctxHiddenHealth.exercise_catalog?.groups.flatMap((g) => g.exercises.map((e) => e.id)) ?? []
  );
  assert.ok(hiddenHealthIds.has('ohp_barbell'));
  assert.ok(hiddenHealthIds.has('rdl_barbell'));
  assert.equal(hiddenHealthIds.has('cable_fly'), false);
  assert.equal(hiddenHealthIds.has('behind_neck_press'), false);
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
    makeExpertData({ injuries: [], doms_daily: {} }),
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
