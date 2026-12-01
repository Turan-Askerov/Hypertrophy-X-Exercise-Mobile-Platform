import assert from 'node:assert/strict';

import {
  addExerciseToDay,
  computeDayTrackingState,
  computeWeekSummary,
  getRecommendationDates,
  moveDayContentInWeek,
  moveExerciseInDay,
  normalizeRecommendationWeeks,
  removeExerciseFromDay,
  resolveActiveRecommendationWeekIndex,
  updateExerciseSetsReps,
} from '../src/lib/expert-recommendation.ts';
import type { ExpertRecommendation } from '../src/types/expert.ts';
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

console.log('expert-recommendation testleri geçti ✅');
