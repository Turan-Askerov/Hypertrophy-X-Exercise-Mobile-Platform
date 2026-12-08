import assert from 'node:assert/strict';

import {
  addExerciseToDay,
  computeDayTrackingState,
  computeWeekSummary,
  getRecommendationDates,
  getSessionCatalogCandidates,
  hasRequiredExpertPreferences,
  moveDayContentInWeek,
  moveExerciseInDay,
  normalizeRecommendationWeeks,
  removeExerciseFromDay,
  resolveActiveRecommendationWeekIndex,
  resolveSessionTargetMuscles,
  syncDayExercises,
  updateExerciseSetsReps,
} from '../src/lib/expert-recommendation.ts';
import type { Exercise } from '../src/types/exercise.ts';
import type { ExpertDataState, ExpertRecommendation } from '../src/types/expert.ts';
import type { Workout } from '../src/types/workout.ts';

const sampleRecommendation: ExpertRecommendation = {
  name: 'Push / Pull / Legs (Bilimsel Taslak)',
  generated_at: '2026-11-30T10:00:00Z',
  days_per_week: 3,
  duration_weeks: 2,
  priority_muscle_labels: ['Göğüs', 'Yan Omuz'],
  weeks: [
    {
      label: '1. Hafta',
      days: [
        {
          slot_id: 'week-1-day-1',
          day: 'Pazartesi',
          type: 'Push',
          focus: 'Göğüs, Ön Omuz, Triceps',
          isRest: false,
          exercises: [
            { id: 'bench_press', name: 'Barbell Bench Press', sets: 4, reps: '6-8' },
            { id: 'incline_db', name: 'Incline Dumbbell Press', sets: 3, reps: '8-12' },
          ],
        },
        {
          slot_id: 'week-1-day-2',
          day: 'Salı',
          type: 'Rest Day',
          isRest: true,
          exercises: [],
        },
        {
          slot_id: 'week-1-day-3',
          day: 'Çarşamba',
          type: 'Pull',
          focus: 'Sırt, Biceps',
          isRest: false,
          exercises: [{ id: 'lat_pulldown', name: 'Lat Pulldown', sets: 3, reps: '10-12' }],
        },
        {
          slot_id: 'week-1-day-4',
          day: 'Perşembe',
          type: 'Legs',
          focus: 'Bacak',
          isRest: false,
          exercises: [{ id: 'squat', name: 'Back Squat', sets: 4, reps: '6-8' }],
        },
        { slot_id: 'week-1-day-5', day: 'Cuma', isRest: true, exercises: [] },
        { slot_id: 'week-1-day-6', day: 'Cumartesi', isRest: true, exercises: [] },
        { slot_id: 'week-1-day-7', day: 'Pazar', isRest: true, exercises: [] },
      ],
    },
    {
      label: '2. Hafta',
      days: [
        {
          slot_id: 'week-2-day-1',
          day: 'Pazartesi',
          type: 'Upper',
          isRest: false,
          exercises: [{ id: 'ohp', name: 'Overhead Press', sets: 3, reps: '8-10' }],
        },
      ],
    },
  ],
};

// 1. Hafta normalizasyonu ve tarih hizalama
const normalized = normalizeRecommendationWeeks(sampleRecommendation);
assert.equal(normalized.length, 2);
assert.equal(normalized[1].days.length, 7);
assert.equal(normalized[1].days[6].day, 'Pazar');
assert.equal(normalized[1].days[6].isRest, true);

const nowDec2 = new Date('2026-12-02T12:00:00Z'); // Çarşamba (Week 1)
const dates = getRecommendationDates(sampleRecommendation, 0, '2026-11-01T00:00:00Z', nowDec2);
assert.equal(dates.weekMonday.getFullYear(), 2026);
assert.equal(dates.weekMonday.getMonth(), 10); // Kasım = 10
assert.equal(dates.weekMonday.getDate(), 30);

assert.equal(
  resolveActiveRecommendationWeekIndex(sampleRecommendation, '2026-11-01T00:00:00Z', nowDec2),
  0
);
const nowWeek2 = new Date('2026-12-08T12:00:00Z');
assert.equal(
  resolveActiveRecommendationWeekIndex(sampleRecommendation, '2026-11-01T00:00:00Z', nowWeek2),
  1
);

// 2. Takip durumu (completed, rest, today, upcoming, missed)
const sampleWorkouts: Workout[] = [
  {
    id: 1,
    user_id: 1,
    date: '2026-11-30',
    session_type: 'Push',
    total_volume: 2000,
    exercises: [
      {
        exercise_id: 'bench_press',
        exercise_name: 'Barbell Bench Press',
        muscle_group: 'Göğüs',
        is_bodyweight: false,
        sets_data: [
          { weight_kg: 80, reps: 8 },
          { weight_kg: 80, reps: 8 },
          { weight_kg: 80, reps: 8 },
        ],
      },
    ],
  },
];

// Now = 2026-12-03 (Perşembe): Mon=completed, Tue=rest, Wed=missed, Thu=today, Sat=rest
const nowThu = new Date('2026-12-03T12:00:00Z');
const monState = computeDayTrackingState(
  normalized[0].days[0],
  0,
  0,
  sampleRecommendation,
  sampleWorkouts,
  'tracking',
  '2026-11-01T00:00:00Z',
  nowThu
);
assert.equal(monState.status, 'completed');
assert.equal(monState.isLocked, true);
assert.equal(monState.totalSets, 3); // Gerçek kayıttaki 3 set

const wedState = computeDayTrackingState(
  normalized[0].days[2],
  2,
  0,
  sampleRecommendation,
  sampleWorkouts,
  'tracking',
  '2026-11-01T00:00:00Z',
  nowThu
);
assert.equal(wedState.status, 'missed');
assert.equal(wedState.isLocked, false);

const thuState = computeDayTrackingState(
  normalized[0].days[3],
  3,
  0,
  sampleRecommendation,
  sampleWorkouts,
  'tracking',
  '2026-11-01T00:00:00Z',
  nowThu
);
assert.equal(thuState.status, 'today');

const weekSummary = computeWeekSummary(
  normalized[0],
  0,
  sampleRecommendation,
  sampleWorkouts,
  'tracking',
  '2026-11-01T00:00:00Z',
  nowThu
);
assert.equal(weekSummary.completedCount, 1);
assert.equal(weekSummary.missedCount, 1);
assert.equal(weekSummary.todayCount, 1);
assert.equal(weekSummary.adherencePct, 50);

// 3. Düzenleme yardımcıları (gün taşıma, egzersiz sıralama, set/tekrar, ekleme, çıkarma)
const movedDays = moveDayContentInWeek(normalized, 0, 0, 1);
assert.equal(movedDays[0].days[0].day, 'Pazartesi');
assert.equal(movedDays[0].days[0].isRest, true);
assert.equal(movedDays[0].days[1].day, 'Salı');
assert.equal(movedDays[0].days[1].type, 'Push');

const reorderedEx = moveExerciseInDay(normalized, 0, 0, 0, 1);
assert.equal(reorderedEx[0].days[0].exercises?.[0]?.id, 'incline_db');

const updatedSets = updateExerciseSetsReps(reorderedEx, 0, 0, 0, 5, '5-8');
assert.equal(updatedSets[0].days[0].exercises?.[0]?.sets, 5);
assert.equal(updatedSets[0].days[0].exercises?.[0]?.reps, '5-8');

const addedEx = addExerciseToDay(updatedSets, 0, 0, {
  id: 'cable_fly',
  name: 'Cable Crossover',
  sets: 3,
  reps: '12-15',
});
assert.equal(addedEx[0].days[0].exercises?.length, 3);

// Aynı hareketi tekrar eklememeli
const dupPrevented = addExerciseToDay(addedEx, 0, 0, {
  id: 'cable_fly',
  name: 'Cable Crossover',
});
assert.equal(dupPrevented[0].days[0].exercises?.length, 3);

const removedEx = removeExerciseFromDay(dupPrevented, 0, 0, 1);
assert.equal(removedEx[0].days[0].exercises?.length, 2);

const dynamicTemplateSummary = computeWeekSummary(
  addedEx[0],
  0,
  sampleRecommendation,
  sampleWorkouts,
  'template',
  '2026-11-01T00:00:00Z',
  nowThu
);
assert.equal(dynamicTemplateSummary.totalDaysCount, 7);
assert.equal(dynamicTemplateSummary.trainingDaysCount, 3);
assert.equal(dynamicTemplateSummary.totalExercises, 5);
assert.equal(dynamicTemplateSummary.totalSets, 19);

// Pazartesi'ndeki tüm egzersizler silinirse antrenman günü sayısı anlık düşmeli
const emptiedMon = removeExerciseFromDay(removeExerciseFromDay(normalized, 0, 0, 1), 0, 0, 0);
const afterEmptySummary = computeWeekSummary(
  emptiedMon[0],
  0,
  sampleRecommendation,
  sampleWorkouts,
  'template',
  '2026-11-01T00:00:00Z',
  nowThu
);
assert.equal(afterEmptySummary.trainingDaysCount, 2);
assert.equal(afterEmptySummary.totalDaysCount, 7);

// 4. Seans kas eşleştirme ve Sistem Önerisi aday skorlama
assert.deepEqual(resolveSessionTargetMuscles('Push A', '', [], []), ['Göğüs', 'Omuz', 'Triceps']);
assert.deepEqual(resolveSessionTargetMuscles('Legs Day', '', [], []), [
  'Quadriceps',
  'Hamstring',
  'Gluteus',
  'Calf',
  'Adductors',
]);
assert.equal(resolveSessionTargetMuscles('Full Body A', '', [], []), null);

const sampleCatalog: Exercise[] = [
  {
    id: 'bench_press',
    name: 'Barbell Bench Press',
    muscle_group: 'Chest',
    muscle: 'Göğüs',
    display_muscle_groups: ['Göğüs'],
    is_bodyweight: false,
    bw: false,
    weighted: true,
    canonical_exercise_id: 'bench_press',
    analysis: {
      family: 'horizontal_press',
      load_mode: 'compound',
      primary_muscles: ['chest'],
      secondary_muscles: ['triceps', 'front_delts'],
      equipment: ['barbell', 'bench'],
    },
  },
  {
    id: 'incline_db_press',
    name: 'Incline Dumbbell Press',
    muscle_group: 'Chest',
    muscle: 'Göğüs',
    display_muscle_groups: ['Göğüs'],
    is_bodyweight: false,
    bw: false,
    weighted: true,
    canonical_exercise_id: 'incline_db_press',
    analysis: {
      family: 'incline_press',
      load_mode: 'compound',
      primary_muscles: ['chest'],
      secondary_muscles: ['front_delts', 'triceps'],
      equipment: ['dumbbell'],
    },
  },
  {
    id: 'lateral_raise',
    name: 'Dumbbell Lateral Raise',
    muscle_group: 'Shoulders',
    muscle: 'Omuz',
    display_muscle_groups: ['Omuz'],
    is_bodyweight: false,
    bw: false,
    weighted: true,
    canonical_exercise_id: 'lateral_raise',
    analysis: {
      family: 'lateral_raise',
      load_mode: 'isolation',
      primary_muscles: ['side_delts'],
      secondary_muscles: [],
      equipment: ['dumbbell'],
    },
  },
  {
    id: 'triceps_pushdown',
    name: 'Cable Triceps Pushdown',
    muscle_group: 'Triceps',
    muscle: 'Triceps',
    display_muscle_groups: ['Triceps'],
    is_bodyweight: false,
    bw: false,
    weighted: true,
    canonical_exercise_id: 'triceps_pushdown',
    analysis: {
      family: 'triceps_extension',
      load_mode: 'isolation',
      primary_muscles: ['triceps'],
      secondary_muscles: [],
      equipment: ['cable'],
    },
  },
  {
    id: 'back_squat',
    name: 'Back Squat',
    muscle_group: 'Legs',
    muscle: 'Quadriceps',
    display_muscle_groups: ['Quadriceps'],
    is_bodyweight: false,
    bw: false,
    weighted: true,
    canonical_exercise_id: 'back_squat',
    analysis: {
      family: 'squat',
      load_mode: 'compound',
      primary_muscles: ['quadriceps'],
      secondary_muscles: ['glutes'],
      equipment: ['barbell'],
    },
  },
  {
    id: 'rdl_deadlift',
    name: 'Romanian Deadlift',
    muscle_group: 'Back',
    muscle: 'Sırt',
    display_muscle_groups: ['Sırt', 'Hamstring'],
    is_bodyweight: false,
    bw: false,
    weighted: true,
    canonical_exercise_id: 'rdl_deadlift',
    analysis: {
      family: 'hinge',
      load_mode: 'compound',
      primary_muscles: ['hamstrings', 'glutes'],
      secondary_muscles: ['spinal_erectors'],
      equipment: ['barbell'],
    },
  },
];

const mockExpertData: ExpertDataState = {
  success: true,
  user: { id: 1 },
  gyms: [{ id: 'gym-1', name: 'Ana Salon', equipment: ['dumbbell', 'cable', 'barbell'], is_default: true }],
  preferred_equipment: ['dumbbell', 'cable', 'barbell'],
  preferred_exercise_ids: ['lateral_raise'],
  avoid_exercise_ids: ['triceps_pushdown'],
  default_gym_id: 'gym-1',
  default_gym_name: 'Ana Salon',
  equipment_source: 'gym',
  equipment_source_label: 'Ana Salon',
  target_muscles: { primary_goal: 'hypertrophy', priority_muscles: ['chest'] },
  catalog: {
    primary_goals: {},
    detailed_muscles: [],
    gym_equipment: [],
    exercise_preferences: [],
    max_priority_muscles: 3,
  },
};

const pushResult = getSessionCatalogCandidates({
  exercisesCatalog: sampleCatalog,
  existingIds: new Set(['bench_press']),
  existingExercises: [{ id: 'bench_press', name: 'Barbell Bench Press', sets: 4, reps: '6-8' }],
  dayType: 'Push',
  dayFocus: 'Göğüs, Ön Omuz, Triceps',
  expertData: mockExpertData,
});

assert.deepEqual(pushResult.targetMuscles, ['Göğüs', 'Omuz', 'Triceps']);
const pushIds = pushResult.candidates.map((c) => c.exercise.id);
assert.equal(pushIds.includes('bench_press'), false, 'Mevcut hareket elenmeli');
assert.equal(pushIds.includes('back_squat'), false, 'Push seansında bacak hareketi gelmemeli');
assert.equal(pushIds.includes('incline_db_press'), true);
assert.equal(pushIds.includes('lateral_raise'), true);

// Tercih edilen veya öncelikli kas adayları üstte ve Sistem Önerisi etiketli, kaçınılan asla önerilmemeli
const topPush = pushResult.candidates[0];
assert.equal(topPush.isSystemRecommended, true);
const avoidedCandidate = pushResult.candidates.find((c) => c.exercise.id === 'triceps_pushdown');
assert.ok(avoidedCandidate);
assert.equal(avoidedCandidate.isSystemRecommended, false);

// Legs seansında deadlift istisnası korunmalı
const legsResult = getSessionCatalogCandidates({
  exercisesCatalog: [
    ...sampleCatalog.filter((e) => e.id !== 'rdl_deadlift'),
    {
      ...sampleCatalog.find((e) => e.id === 'rdl_deadlift')!,
      display_muscle_groups: ['Sırt'],
    },
  ],
  existingIds: new Set(),
  dayType: 'Legs',
});
assert.equal(
  legsResult.candidates.some((c) => c.exercise.id === 'rdl_deadlift'),
  true,
  'Legs seansında Deadlift istisnası korunmalı'
);

// Tüm Hareketler açıldığında Push seansında Back Squat da görülebilmeli
const allMusclesPush = getSessionCatalogCandidates({
  exercisesCatalog: sampleCatalog,
  existingIds: new Set(['bench_press']),
  dayType: 'Push',
  showAllMuscles: true,
});
assert.equal(allMusclesPush.candidates.some((c) => c.exercise.id === 'back_squat'), true);

// 5. Tercihler zorunluluk kontrolü (Salon aletleri + Kişisel Alet seçimleri)
assert.equal(hasRequiredExpertPreferences(null), false);
assert.equal(
  hasRequiredExpertPreferences({ ...mockExpertData, gyms: [] }),
  false,
  'Salon aletleri yoksa engellenmeli'
);
assert.equal(
  hasRequiredExpertPreferences({
    ...mockExpertData,
    gyms: [{ id: 'g1', name: 'Boş Salon', equipment: [], is_default: true }],
  }),
  false,
  'Salonda ekipman seçili değilse engellenmeli'
);
assert.equal(
  hasRequiredExpertPreferences({ ...mockExpertData, preferred_equipment: [] }),
  false,
  'Kişisel alet seçimi yoksa engellenmeli'
);
assert.equal(
  hasRequiredExpertPreferences(mockExpertData),
  true,
  'Her iki tercih de doluysa girişe izin verilmeli'
);

// 6. Döngüsel hafta yenileme (1 haftalık ve çok haftalık programlar Pazar bitiminde otomatik döner)
const oneWeekRec: ExpertRecommendation = {
  ...sampleRecommendation,
  generated_at: '2026-12-01T10:00:00Z', // Salı -> genMonday = 2026-11-30
  duration_weeks: 1,
  weeks: [sampleRecommendation.weeks![0]],
};
const wedNextCycle = new Date('2026-12-09T12:00:00Z'); // Çarşamba -> 2. döngü (todayMonday = 2026-12-07)
assert.equal(
  resolveActiveRecommendationWeekIndex(oneWeekRec, '2026-11-01T00:00:00Z', wedNextCycle),
  0
);
const cycle1Dates = getRecommendationDates(oneWeekRec, 0, '2026-11-01T00:00:00Z', wedNextCycle);
assert.equal(cycle1Dates.currentCycleIndex, 1);
assert.equal(cycle1Dates.weekMonday.getFullYear(), 2026);
assert.equal(cycle1Dates.weekMonday.getMonth(), 11);
assert.equal(cycle1Dates.weekMonday.getDate(), 7);

const wedStateNextCycle = computeDayTrackingState(
  oneWeekRec.weeks![0].days![2],
  2,
  0,
  oneWeekRec,
  [],
  'tracking',
  '2026-11-01T00:00:00Z',
  wedNextCycle
);
assert.equal(wedStateNextCycle.dateIso, '2026-12-09');
assert.equal(wedStateNextCycle.status, 'today');

const thuStateNextCycle = computeDayTrackingState(
  oneWeekRec.weeks![0].days![3],
  3,
  0,
  oneWeekRec,
  [],
  'tracking',
  '2026-11-01T00:00:00Z',
  wedNextCycle
);
assert.equal(thuStateNextCycle.dateIso, '2026-12-10');
assert.equal(thuStateNextCycle.status, 'upcoming');

const sunStateNextCycle = computeDayTrackingState(
  oneWeekRec.weeks![0].days![6],
  6,
  0,
  oneWeekRec,
  [],
  'tracking',
  '2026-11-01T00:00:00Z',
  wedNextCycle
);
assert.equal(sunStateNextCycle.dateIso, '2026-12-13');
assert.equal(sunStateNextCycle.status, 'rest');

// 2 haftalık programda 3. haftanın Pazartesi günü (2026-12-14) otomatik 1. haftaya döner
const monTwoWeekRollover = new Date('2026-12-14T12:00:00Z');
assert.equal(
  resolveActiveRecommendationWeekIndex(sampleRecommendation, '2026-11-01T00:00:00Z', monTwoWeekRollover),
  0
);
const twoWeekCycleDates0 = getRecommendationDates(
  sampleRecommendation,
  0,
  '2026-11-01T00:00:00Z',
  monTwoWeekRollover
);
const twoWeekCycleDates1 = getRecommendationDates(
  sampleRecommendation,
  1,
  '2026-11-01T00:00:00Z',
  monTwoWeekRollover
);
assert.equal(twoWeekCycleDates0.currentCycleIndex, 1);
assert.equal(twoWeekCycleDates0.weekMonday.getDate(), 14);
assert.equal(twoWeekCycleDates1.weekMonday.getDate(), 21);

// 7. syncDayExercises mevcut set/tekrarları koruyup toplu ekleme & çıkarma yapar
const synced = syncDayExercises(updatedSets, 0, 0, [
  { id: 'incline_db', name: 'Incline Dumbbell Press' }, // özel 5x5-8 korunmalı
  { id: 'cable_fly', canonical_exercise_id: 'cable_fly', name: 'Cable Fly' },
  { id: 'cable_fly_alias', canonical_exercise_id: 'cable_fly', name: 'Cable Fly' }, // duplicate eklenmemeli
]);
assert.equal(synced[0].days[0].exercises?.length, 2);
assert.equal(synced[0].days[0].exercises?.[0]?.id, 'incline_db');
assert.equal(synced[0].days[0].exercises?.[0]?.sets, 5);
assert.equal(synced[0].days[0].exercises?.[0]?.reps, '5-8');
assert.equal(synced[0].days[0].exercises?.[1]?.id, 'cable_fly');
assert.equal(synced[0].days[0].exercises?.[1]?.sets, 3);
assert.equal(synced[0].days[0].exercises?.[1]?.reps, '8-12');

console.log('expert-recommendation testleri geçti ✅');
