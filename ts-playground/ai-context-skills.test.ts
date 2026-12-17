import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildUserTrainingContext,
  formatTrainingContextForPrompt,
  formatTrainingContextJson,
} from '../src/lib/ai-context-builder.ts';
import {
  buildCoachSystemPrompt,
  formatUserMessageWithStyleOverride,
  getDefaultEnabledSkillIds,
} from '../src/lib/ai-skills.ts';
import type { ExpertDataState } from '../src/types/expert.ts';
import type { NutritionHistoryItem, NutritionLog } from '../src/types/nutrition.ts';
import type { BodyMeasurementsResponse, User } from '../src/types/user.ts';
import type { Workout } from '../src/types/workout.ts';

function isoDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function makeWorkout(
  id: number,
  daysAgo: number,
  exercises: Workout['exercises'],
  totalVolume = 0
): Workout {
  return {
    id,
    user_id: 1,
    date: isoDaysAgo(daysAgo),
    session_type: 'Push',
    exercises,
    total_volume: totalVolume,
  };
}

function makeExpertData(overrides: Partial<ExpertDataState> = {}): ExpertDataState {
  return {
    success: true,
    user: { id: 1, username: 'atlet' },
    gyms: [
      {
        id: 'gym-1',
        name: 'Iron Lab',
        equipment: ['barbell', 'dumbbell', 'cable'],
        is_default: true,
      },
    ],
    preferred_equipment: ['barbell', 'dumbbell', 'cable'],
    preferred_exercise_ids: [],
    avoid_exercise_ids: [],
    default_gym_id: 'gym-1',
    default_gym_name: 'Iron Lab',
    equipment_source: 'custom',
    equipment_source_label: 'Özel',
    target_muscles: {
      primary_goal: 'hypertrophy',
      priority_muscles: ['Göğüs', 'Yan Omuz'],
    },
    catalog: {
      primary_goals: { hypertrophy: 'Maksimum Hipertrofi' },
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
        area: 'Sağ Omuz',
        injury_type: 'tendon',
        severity: 3,
        is_active: true,
        notes: 'Baş üstü presste hafif hassasiyet',
      },
      {
        id: 'inj-old',
        area: 'Sol Diz',
        injury_type: 'joint',
        severity: 2,
        is_active: false,
      },
    ],
    doms_daily: {
      [isoDaysAgo(1)]: [{ muscle_group: 'Göğüs', severity: 4 }],
      [isoDaysAgo(3)]: [{ muscle_group: 'Quadriceps', severity: 2 }],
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
    session_time_mins: 60,
    stagnation_detected: 0,
    custom_split: '',
    dashboard_preferences: '{}',
    daily_nutrition: '',
    admin_role_title: null,
    admin_permissions: null,
    ...overrides,
  };
}

test('3months, yearly, and all ranges filter workouts and set range_label + trend bucket granularity', () => {
  const workouts: Workout[] = [
    makeWorkout(1, 500, [
      {
        exercise_id: 'sq',
        exercise_name: 'Squat',
        muscle_group: 'Quadriceps',
        is_bodyweight: false,
        sets_data: [{ weight_kg: 100, reps: 8, rir: 2 }],
      },
    ]),
    makeWorkout(2, 200, [
      {
        exercise_id: 'bp',
        exercise_name: 'Bench Press',
        muscle_group: 'Göğüs',
        is_bodyweight: false,
        sets_data: [{ weight_kg: 80, reps: 8, rir: 2 }],
      },
    ]),
    makeWorkout(3, 21, [
      {
        exercise_id: 'bp',
        exercise_name: 'Bench Press',
        muscle_group: 'Göğüs',
        is_bodyweight: false,
        sets_data: [{ weight_kg: 85, reps: 8, rir: 2 }],
      },
    ]),
    makeWorkout(4, 2, [
      {
        exercise_id: 'bp',
        exercise_name: 'Bench Press',
        muscle_group: 'Göğüs',
        is_bodyweight: false,
        sets_data: [{ weight_kg: 90, reps: 8, rir: 1 }],
      },
    ]),
  ];

  const ctx3m = buildUserTrainingContext(makeExpertData(), workouts, { range: '3months' });
  assert.equal(ctx3m.range, '3months');
  assert.equal(ctx3m.range_label, 'Son 3 Ay');
  assert.equal(ctx3m.training_summary.total_workouts_recorded, 4);
  assert.equal(ctx3m.training_summary.workouts_in_period, 2);
  assert.equal(ctx3m.training_summary.trend_series.length, 2);
  // 3months uses weekly buckets like "5 Ara"
  assert.match(ctx3m.training_summary.trend_series[0].label, /^\d{1,2} [A-ZÇĞİÖŞÜa-zçğıöşü]{3}$/);

  const ctxYearly = buildUserTrainingContext(makeExpertData(), workouts, { range: 'yearly' });
  assert.equal(ctxYearly.range, 'yearly');
  assert.equal(ctxYearly.range_label, 'Son 1 Yıl');
  assert.equal(ctxYearly.training_summary.workouts_in_period, 3);
  // yearly uses monthly buckets like "Ara 26"
  assert.match(ctxYearly.training_summary.trend_series[0].label, /^[A-ZÇĞİÖŞÜa-zçğıöşü]{3} \d{2}$/);

  const ctxAll = buildUserTrainingContext(makeExpertData(), workouts, { range: 'all' });
  assert.equal(ctxAll.range, 'all');
  assert.equal(ctxAll.range_label, 'Tüm Zamanlar');
  assert.equal(ctxAll.training_summary.workouts_in_period, 4);

  // Legacy days fallback
  const ctxLegacyAll = buildUserTrainingContext(makeExpertData(), workouts, { days: 3650 });
  assert.equal(ctxLegacyAll.range_label, 'Tüm Zamanlar');
  assert.equal(ctxLegacyAll.training_summary.workouts_in_period, 4);
});

test('pre-computes e1RM progression delta, muscle volume bands, and caps trend/top_exercises', () => {
  const workouts: Workout[] = [
    // Week 1 (14 days ago): Bench 80x10 -> e1RM 106.7, 3 sets chest, 20 sets back (high)
    makeWorkout(1, 14, [
      {
        exercise_id: 'bp',
        exercise_name: 'Bench Press',
        muscle_group: 'Göğüs',
        is_bodyweight: false,
        sets_data: [
          { weight_kg: 80, reps: 10, rir: 2 },
          { weight_kg: 80, reps: 10, rir: 2 },
          { weight_kg: 80, reps: 9, rir: 1 },
        ],
      },
      {
        exercise_id: 'row',
        exercise_name: 'Barbell Row',
        muscle_group: 'Sırt',
        is_bodyweight: false,
        sets_data: Array.from({ length: 30 }, () => ({ weight_kg: 70, reps: 10, rir: 2 })),
      },
      {
        exercise_id: 'curl',
        exercise_name: 'Dumbbell Curl',
        muscle_group: 'Biceps',
        is_bodyweight: false,
        sets_data: Array.from({ length: 12 }, () => ({ weight_kg: 14, reps: 12, rir: 2 })),
      },
    ]),
    // Week 3 (2 days ago): Bench 90x10 -> e1RM 120.0 (+12.5%)
    makeWorkout(2, 2, [
      {
        exercise_id: 'bp',
        exercise_name: 'Bench Press',
        muscle_group: 'Göğüs',
        is_bodyweight: false,
        sets_data: [
          { weight_kg: 90, reps: 10, rir: 1 },
          { weight_kg: 90, reps: 9, rir: 1 },
          { weight_kg: 85, reps: 10, rir: 2 },
        ],
      },
      {
        exercise_id: 'row',
        exercise_name: 'Barbell Row',
        muscle_group: 'Sırt',
        is_bodyweight: false,
        sets_data: Array.from({ length: 30 }, () => ({ weight_kg: 75, reps: 10, rir: 1 })),
      },
      {
        exercise_id: 'curl',
        exercise_name: 'Dumbbell Curl',
        muscle_group: 'Biceps',
        is_bodyweight: false,
        sets_data: Array.from({ length: 12 }, () => ({ weight_kg: 14, reps: 12, rir: 2 })),
      },
    ]),
  ];

  const ctx = buildUserTrainingContext(makeExpertData(), workouts, { range: '3months' });
  const bench = ctx.training_summary.top_exercises.find((e) => e.exercise_name === 'Bench Press');
  assert.ok(bench);
  assert.equal(bench.sessions_count, 2);
  assert.equal(bench.first_e1rm_kg, 106.7);
  assert.equal(bench.latest_e1rm_kg, 120);
  assert.equal(bench.best_e1rm_kg, 120);
  assert.equal(bench.e1rm_delta_pct, 12.5);
  assert.equal(bench.latest_weight_kg, 90);
  assert.equal(bench.latest_reps, 10);
  assert.equal(bench.avg_rir, 1.5);

  const chest = ctx.training_summary.muscle_volume.find((m) => m.muscle_group === 'Göğüs');
  const back = ctx.training_summary.muscle_volume.find((m) => m.muscle_group === 'Sırt');
  const biceps = ctx.training_summary.muscle_volume.find((m) => m.muscle_group === 'Biceps');
  assert.equal(chest?.volume_band, 'MEV Altı');
  assert.equal(back?.volume_band, 'MRV Yakını');
  assert.equal(biceps?.volume_band, 'MAV Optimal');
  assert.equal(chest?.sets_last_7_days, 3);
  assert.equal(chest?.sets_in_period, 6);

  // Cap checks: up to 12 trend buckets and up to 20 top_exercises
  const manyWorkouts: Workout[] = Array.from({ length: 16 }, (_, wIdx) =>
    makeWorkout(
      100 + wIdx,
      wIdx * 7,
      Array.from({ length: 24 }, (__, eIdx) => ({
        exercise_id: `ex-${eIdx}`,
        exercise_name: `Exercise ${eIdx + 1}`,
        muscle_group: 'Göğüs',
        is_bodyweight: false,
        sets_data: [{ weight_kg: 50, reps: 10, rir: 2 }],
      }))
    )
  );
  const cappedCtx = buildUserTrainingContext(makeExpertData(), manyWorkouts, { range: 'all' });
  assert.ok(cappedCtx.training_summary.top_exercises.length <= 20);
  assert.equal(cappedCtx.training_summary.top_exercises.length, 20);
  assert.ok(cappedCtx.training_summary.trend_series.length <= 12);
});

test('computes nutrition hypertrophy summary (daily_nutrition + heuristic), body summary, and active_program fallback', () => {
  const customSplit = JSON.stringify([
    { day: 'Pazartesi', type: 'Push A', focus: 'Göğüs, Omuz', isRest: false, exercises: [{ name: 'Bench' }, { name: 'OHP' }] },
    { day: 'Salı', type: 'Pull A', focus: 'Sırt, Biceps', isRest: false, exercises: [{ name: 'Row' }] },
    { day: 'Çarşamba', type: 'Dinlenme', focus: 'Toparlanma', isRest: true },
    { day: 'Perşembe', type: 'Legs A', focus: 'Quads, Hamstring', isRest: false },
    { day: 'Cuma', type: 'Push B', focus: 'Üst Göğüs', isRest: false },
    { day: 'Cumartesi', type: 'Pull B', focus: 'Latissimus', isRest: false },
    { day: 'Pazar', type: 'Dinlenme', focus: 'Toparlanma', isRest: true },
  ]);

  const userWithTargets = makeUser({
    custom_split: customSplit,
    daily_nutrition: JSON.stringify({ calories: 3100, protein_g: 175 }),
  });

  const nutritionHistory: NutritionHistoryItem[] = Array.from({ length: 10 }, (_, idx) => ({
    date: isoDaysAgo(14 - idx),
    calories: 2900,
    protein: 160,
    carbs: 350,
    fat: 80,
  }));

  const todayNutrition: NutritionLog = {
    calories: 3100,
    protein: 171,
    carbs: 380,
    fat: 85,
  };

  const bodyMeasurements: BodyMeasurementsResponse = {
    logs: Array.from({ length: 12 }, (_, idx) => ({
      id: idx + 1,
      recorded_date: isoDaysAgo(60 - idx * 5),
      weight_kg: 78 + idx * 0.2,
      height_cm: 180,
      bmi: 24.5,
      updated_at: new Date().toISOString(),
    })),
    last_recorded_at: isoDaysAgo(5),
    current_weight: 80.2,
    current_height: 180,
    current_bmi: 24.8,
  };

  const ctx = buildUserTrainingContext(makeExpertData(), [], {
    range: '3months',
    user: userWithTargets,
    nutritionHistory,
    todayNutrition,
    bodyMeasurements,
  });

  assert.equal(ctx.nutrition.logged_days, 11);
  assert.equal(ctx.nutrition.target_calories, 3100);
  assert.equal(ctx.nutrition.target_protein_g, 175);
  assert.equal(ctx.nutrition.avg_protein_g, 161);
  assert.equal(ctx.nutrition.protein_per_kg, 2.01);
  assert.ok(ctx.nutrition.weekly_trend.length >= 1 && ctx.nutrition.weekly_trend.length <= 8);

  assert.equal(ctx.body.current_weight_kg, 80.2);
  assert.equal(ctx.body.height_cm, 180);
  assert.equal(ctx.body.bmi, 24.8);
  assert.equal(ctx.body.target_weight_kg, 85);
  assert.equal(ctx.body.weight_points.length, 10);
  assert.equal(ctx.body.weight_delta_kg, 1.8);

  assert.ok(ctx.active_program);
  assert.equal(ctx.active_program.plan_name, 'Özel Program');
  assert.equal(ctx.active_program.days.length, 7);
  assert.equal(ctx.active_program.days[0].exercise_count, 2);
  assert.equal(ctx.active_program.days[2].is_rest, true);

  // Heuristic target calories/protein & recommendation fallback when user has no daily_nutrition / custom_split
  const fallbackUser = makeUser({ custom_split: '', daily_nutrition: '' });
  const expertWithRec = makeExpertData({
    recommendation: {
      name: 'Hipertrofi PPL',
      weeks: [
        {
          days: [
            { day: 'Pazartesi', session_type: 'Push', focus: 'Göğüs', exercises: [{ name: 'Bench' }] },
          ],
        },
      ],
    },
  });
  const ctxFallback = buildUserTrainingContext(expertWithRec, [], {
    user: fallbackUser,
    nutritionHistory,
  });
  assert.ok((ctxFallback.nutrition.target_calories ?? 0) > 2500);
  assert.equal(ctxFallback.nutrition.target_protein_g, 160);
  assert.equal(ctxFallback.active_program?.plan_name, 'Hipertrofi PPL');
  assert.equal(ctxFallback.active_program?.days[0].exercise_count, 1);
});

test('includeHealth=false strips injuries and DOMS and injects privacy directive in system prompt', () => {
  const expert = makeExpertData();

  const ctxVisible = buildUserTrainingContext(expert, [], { includeHealth: true });
  assert.equal(ctxVisible.health.hidden_by_user, false);
  assert.equal(ctxVisible.health.active_injuries.length, 1);
  assert.equal(ctxVisible.health.recent_doms.length, 2);

  const ctxHidden = buildUserTrainingContext(expert, [], { includeHealth: false });
  assert.equal(ctxHidden.health.hidden_by_user, true);
  assert.deepEqual(ctxHidden.health.active_injuries, []);
  assert.deepEqual(ctxHidden.health.recent_doms, []);

  const compactText = formatTrainingContextForPrompt(ctxHidden);
  assert.match(compactText, /hidden_by_user: true/);
  assert.doesNotMatch(compactText, /Sağ Omuz/);

  const promptHidden = buildCoachSystemPrompt({
    userContextText: compactText,
    includeHealth: false,
  });
  assert.match(promptHidden, /includeHealth=false/);
  assert.match(promptHidden, /ASLA varsayma/);
});

test('buildCoachSystemPrompt covers all 3 tones, hx-block schemas, hypertrophy-only rules, and compact Markdown formatting', () => {
  const defaultSkills = getDefaultEnabledSkillIds();
  assert.ok(defaultSkills.includes('nutrition-recovery-hypertrophy'));
  assert.ok(defaultSkills.includes('program-design-splits'));
  assert.ok(defaultSkills.includes('coach-response-format'));

  const ctx = buildUserTrainingContext(makeExpertData(), [
    makeWorkout(1, 3, [
      {
        exercise_id: 'bp',
        exercise_name: 'Incline Dumbbell Press',
        muscle_group: 'Göğüs',
        is_bodyweight: false,
        sets_data: [{ weight_kg: 32, reps: 10, rir: 2 }],
      },
    ]),
  ]);

  const compactPromptText = formatTrainingContextForPrompt(ctx);
  assert.match(compactPromptText, /### KULLANICI ANTRENMAN BAĞLAMI \(Son 3 Ay\)/);
  assert.match(compactPromptText, /\| Kas Grubu \| Son 7 Gün \| Dönem Set \| Haftalık Ort\. \| Hacim Bandı \|/);
  assert.match(compactPromptText, /\| Incline Dumbbell Press \|/);

  // Backwards compatibility JSON formatter still works
  const jsonText = formatTrainingContextJson(ctx);
  assert.equal(JSON.parse(jsonText).range_label, 'Son 3 Ay');

  const simpleSupportivePrompt = buildCoachSystemPrompt({
    userContextText: compactPromptText,
    explanationLevel: 'simple',
    coachTone: 'supportive',
    appLanguage: 'tr',
  });
  const balancedConcisePrompt = buildCoachSystemPrompt({
    userContextText: compactPromptText,
    explanationLevel: 'balanced',
    coachTone: 'concise',
  });
  const technicalDisciplinedPrompt = buildCoachSystemPrompt({
    userContextText: compactPromptText,
    explanationLevel: 'technical',
    coachTone: 'disciplined',
  });

  assert.match(simpleSupportivePrompt, /ANLATIM DİLİ \(SADE/);
  assert.match(simpleSupportivePrompt, /KOÇ TAVRI \(DESTEKLEYİCİ\)/);
  assert.match(simpleSupportivePrompt, /UYGULAMA DİLİ KURALI:.*"Türkçe"/);
  assert.match(balancedConcisePrompt, /ANLATIM DİLİ \(DENGELİ/);
  assert.match(balancedConcisePrompt, /KOÇ TAVRI \(KISA & NET\)/);
  assert.match(technicalDisciplinedPrompt, /ANLATIM DİLİ \(TEKNİK/);
  assert.match(technicalDisciplinedPrompt, /KOÇ TAVRI \(DİSİPLİNLİ\)/);

  // Legacy coachTone identifiers still map cleanly
  const legacySci = buildCoachSystemPrompt({ coachTone: 'scientific' });
  assert.match(legacySci, /KOÇ TAVRI \(DESTEKLEYİCİ\)/);

  for (const blockType of ['kpi_row', 'bar_chart', 'line_chart', 'comparison', 'action_plan', 'program_proposal']) {
    assert.ok(simpleSupportivePrompt.includes(blockType), `Expected schema for ${blockType}`);
  }
  assert.match(simpleSupportivePrompt, /```hx-block```/);
  assert.match(simpleSupportivePrompt, /1\.6–2\.2 g\/kg/);
  assert.match(simpleSupportivePrompt, /definisyon \(cut\)/);
  assert.match(simpleSupportivePrompt, /PROGRAM TASARIMI VE KANITLANMIŞ SPLİT SEÇİMİ/);
  for (const splitToken of [
    'Full Body',
    'Upper / Lower',
    'ULPPL',
    'Push / Pull / Legs',
    'Arnold Split',
    'Torso / Limbs',
    'Özel Program Dinlenme Günleri',
    'Kullanılabilir Egzersiz Kataloğu',
  ]) {
    assert.ok(
      simpleSupportivePrompt.includes(splitToken),
      `Expected program-design-splits directive to include ${splitToken}`
    );
  }
});

test('includeNutrition=false strips nutrition logs/targets and injects nutrition privacy directive', () => {
  const userWithTargets = makeUser({
    daily_nutrition: JSON.stringify({ calories: 3200, protein_g: 185 }),
  });
  const nutritionHistory: NutritionHistoryItem[] = [
    { date: isoDaysAgo(2), calories: 3050, protein: 172, carbs: 360, fat: 85 },
  ];
  const todayNutrition: NutritionLog = { calories: 3150, protein: 180, carbs: 375, fat: 88 };

  const ctxHidden = buildUserTrainingContext(makeExpertData(), [], {
    includeNutrition: false,
    user: userWithTargets,
    nutritionHistory,
    todayNutrition,
  });
  assert.equal(ctxHidden.nutrition.hidden_by_user, true);
  assert.equal(ctxHidden.nutrition.logged_days, 0);
  assert.equal(ctxHidden.nutrition.avg_calories, null);
  assert.equal(ctxHidden.nutrition.avg_protein_g, null);
  assert.equal(ctxHidden.nutrition.target_calories, null);
  assert.equal(ctxHidden.nutrition.target_protein_g, null);
  assert.deepEqual(ctxHidden.nutrition.weekly_trend, []);

  const compactText = formatTrainingContextForPrompt(ctxHidden);
  assert.match(compactText, /hidden_by_user: true/);
  assert.doesNotMatch(compactText, /3150 kcal|3200 kcal|185 g/);

  const promptHidden = buildCoachSystemPrompt({
    userContextText: compactText,
    includeNutrition: false,
  });
  assert.match(promptHidden, /includeNutrition=false/);
  assert.doesNotMatch(promptHidden, /HİPERTROFİ BESLENME VE KİLO YORUMU/);
});

test('mid-chat style switch places active style at end of system prompt and appends override tag on follow-up messages', () => {
  const sys = buildCoachSystemPrompt({
    userContextText: '### BAĞLAM\nDeneme',
    explanationLevel: 'technical',
    coachTone: 'concise',
  });

  // Style override block appears AFTER user context block so LLM recency prioritizes it
  const ctxIdx = sys.indexOf('KULLANICI ANTRENMAN VE PERFORMANS BAĞLAMI');
  const styleIdx = sys.indexOf('AKTİF KOÇ ÜSLUBU VE ANLATIM SEÇİMİ');
  assert.ok(ctxIdx !== -1 && styleIdx > ctxIdx);
  assert.match(sys, /SOHBET İÇİ ANLIK ÜSLUP ÖNCELİĞİ/);

  // First message has no override suffix; follow-up message injects exact active style reminder
  const firstMsg = formatUserMessageWithStyleOverride('Göğüs hacmim nasıl?', {
    explanationLevel: 'simple',
    coachTone: 'supportive',
    hasPreviousHistory: false,
  });
  assert.equal(firstMsg, 'Göğüs hacmim nasıl?');

  const followUpMsg = formatUserMessageWithStyleOverride('Şimdi teknik ve kısa özetle açıkla.', {
    explanationLevel: 'technical',
    coachTone: 'concise',
    hasPreviousHistory: true,
  });
  assert.match(followUpMsg, /^Şimdi teknik ve kısa özetle açıkla\./);
  assert.match(followUpMsg, /Anlatım Dili="Teknik"/);
  assert.match(followUpMsg, /Koç Tavrı="Kısa & Net"/);
});
