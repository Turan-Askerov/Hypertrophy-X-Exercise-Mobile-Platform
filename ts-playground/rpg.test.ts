import assert from "node:assert/strict";
import {
  RPG_LEVEL_THRESHOLDS,
  RPG_LEVEL_TITLES,
  RPG_REQUIRED_MUSCLES,
  calculateRpgState,
  calculateWeeklySplitStreak,
} from "../src/lib/rpg.ts";

// Helper: 10/10 kas kalibrasyonunu tek ya da çoklu egzersizli bir antrenmanda tamamlar
function makeCalibrationWorkout(id: number, date: string) {
  return {
    id,
    date,
    exercises: [
      {
        exercise_id: "bench-press",
        exercise_name: "Bench Press",
        muscle_group: "Chest",
        sets_data: [{ weight_kg: 80, reps: 8 }],
      },
      {
        exercise_id: "barbell-row",
        exercise_name: "Barbell Row",
        muscle_group: "Back",
        sets_data: [{ weight_kg: 70, reps: 8 }],
      },
      {
        exercise_id: "overhead-press",
        exercise_name: "Overhead Press",
        muscle_group: "Shoulders",
        sets_data: [{ weight_kg: 50, reps: 8 }],
      },
      {
        exercise_id: "deadlift",
        exercise_name: "Deadlift",
        muscle_group: "Back",
        sets_data: [{ weight_kg: 120, reps: 5 }],
      },
      {
        exercise_id: "biceps-curl",
        exercise_name: "Barbell Curl",
        muscle_group: "Biceps",
        sets_data: [{ weight_kg: 30, reps: 10 }],
      },
      {
        exercise_id: "triceps-pushdown",
        exercise_name: "Triceps Pushdown",
        muscle_group: "Triceps",
        sets_data: [{ weight_kg: 25, reps: 12 }],
      },
      {
        exercise_id: "squat",
        exercise_name: "Squat",
        muscle_group: "Quadriceps",
        sets_data: [{ weight_kg: 100, reps: 6 }],
      },
      {
        exercise_id: "leg-curl",
        exercise_name: "Lying Leg Curl",
        muscle_group: "Hamstring",
        sets_data: [{ weight_kg: 45, reps: 10 }],
      },
      {
        exercise_id: "hip-thrust",
        exercise_name: "Hip Thrust",
        muscle_group: "Glute",
        sets_data: [{ weight_kg: 100, reps: 8 }],
      },
      {
        exercise_id: "calf-raise",
        exercise_name: "Standing Calf Raise",
        muscle_group: "Calf",
        sets_data: [{ weight_kg: 40, reps: 15 }],
      },
    ],
  };
}

// 1. Kalibrasyon tamamlanmadan XP verilmez ve KİLİTLİ durumu döner
const partial = calculateRpgState({
  workouts: [
    {
      id: 1,
      date: "2026-11-01",
      exercises: [
        {
          exercise_id: "bench-press",
          exercise_name: "Bench Press",
          muscle_group: "Chest",
          sets_data: [
            { weight_kg: 80, reps: 8 },
            { weight_kg: 80, reps: 8 },
          ],
        },
      ],
    },
  ],
  now: new Date("2026-11-01T12:00:00"),
});
assert.equal(partial.isCalibrationComplete, false);
assert.equal(partial.completedCount, 1);
assert.equal(partial.totalRequired, RPG_REQUIRED_MUSCLES.length);
assert.equal(partial.calibrationPercent, 10);
assert.equal(partial.totalXP, 0);
assert.equal(partial.currentLevel, 1);
assert.equal(partial.levelTitle, "Çaylak");

// 2. Dumbbell içinde "bel" geçse bile Alt Sırt sayılmaz (Web !includes('bell') kuralı)
const bellOnly = calculateRpgState({
  workouts: [
    {
      id: 1,
      date: "2026-11-01",
      exercises: [
        {
          exercise_id: "dumbbell-curl",
          exercise_name: "Dumbbell Curl",
          muscle_group: "",
          sets_data: [{ weight_kg: 12, reps: 10 }],
        },
      ],
    },
  ],
  now: new Date("2026-11-01T12:00:00"),
});
assert.equal(bellOnly.completedCount, 1); // Sadece Biceps, Alt Sırt yok

// 3. Kalibrasyon tamamlandığı seans 0 XP kalır; sonraki seansta compound/izole ve %5 overload hesaplanır
const postCalWorkouts = [
  makeCalibrationWorkout(1, "2026-11-01"),
  {
    id: 2,
    date: "2026-11-03",
    exercises: [
      {
        // Compound (Bench): baseline=80 -> 80*1.05=84 => 84 >= 84 -> 10 * 1.2 = 12 XP, normal set -> 10 XP
        exercise_id: "bench-press",
        exercise_name: "Bench Press",
        muscle_group: "Chest",
        sets_data: [
          { weight_kg: 80, reps: 8 },
          { weight_kg: 84, reps: 6 },
        ],
      },
      {
        // Incline compound dışı kalır (!incline): ilk set baseline=30 -> 5 XP, ikinci 31.5 (>=31.5) -> 5 * 1.5 = 7.5 XP
        exercise_id: "incline-bench-press",
        exercise_name: "Incline Bench Press",
        muscle_group: "Chest",
        sets_data: [
          { weight_kg: 30, reps: 10 },
          { weight_kg: 31.5, reps: 8 },
        ],
      },
      {
        // Katalog üzerinden kas & izolasyon testi (first set baseline=10 -> 5 XP)
        exercise_id: "lateral-raises",
        exercise_name: "Lateral Raises",
        muscle_group: "",
        sets_data: [{ weight_kg: 10, reps: 15 }],
      },
    ],
  },
];

const rpgPost = calculateRpgState({
  workouts: postCalWorkouts,
  exercises: [
    {
      id: "lateral-raises",
      name: "Lateral Raises",
      analysis: { primary_muscles: ["side_delts"] },
    },
  ],
  now: new Date("2026-11-03T12:00:00"),
});
// 10 + 12 + 5 + 7.5 + 5 = 39.5 -> Math.round = 40 XP
assert.equal(rpgPost.isCalibrationComplete, true);
assert.equal(rpgPost.totalXP, 40);
assert.equal(rpgPost.lastWorkoutGain, 40);
assert.equal(rpgPost.timeline.length, 2);
assert.deepEqual(rpgPost.timeline[0], { date: "2026-11-01", sessionPoints: 0, cumulativeXP: 0 });
assert.deepEqual(rpgPost.timeline[1], { date: "2026-11-03", sessionPoints: 40, cumulativeXP: 40 });

// 4. Unvan indeksleri Web ile birebir eşleşir (LVL 1 Çaylak, LVL 2 Demir Bükücü, LVL 3 Çelik İradesi, LVL 4 Spartalı)
assert.equal(RPG_LEVEL_TITLES[1], "Çaylak");
assert.equal(RPG_LEVEL_TITLES[2], "Demir Bükücü");
assert.equal(RPG_LEVEL_TITLES[3], "Çelik İradesi");
assert.equal(RPG_LEVEL_TITLES[4], "Spartalı");
assert.equal(RPG_LEVEL_THRESHOLDS.length, 7);

// 1000+ XP (ör. 1050 XP -> LVL 3 Çelik İradesi)
const lvl3Workouts = [
  makeCalibrationWorkout(1, "2026-10-01"),
  {
    id: 2,
    date: "2026-10-05",
    exercises: [
      {
        exercise_id: "bench-press",
        exercise_name: "Bench Press",
        muscle_group: "Chest",
        // 105 set * 10 XP = 1050 XP (ilk set baseline 80 -> tümü 80 = 10 XP)
        sets_data: Array.from({ length: 105 }, () => ({ weight_kg: 80, reps: 5 })),
      },
    ],
  },
];
const rpgLvl3 = calculateRpgState({
  workouts: lvl3Workouts,
  now: new Date("2026-10-05T12:00:00"),
});
assert.equal(rpgLvl3.totalXP, 1050);
assert.equal(rpgLvl3.currentLevel, 3);
assert.equal(rpgLvl3.levelTitle, "Çelik İradesi");
assert.equal(rpgLvl3.nextLevelTitle, "Spartalı");
assert.equal(rpgLvl3.xpInCurrentLevel, 50);
assert.equal(rpgLvl3.levelSize, 4000);

// 5. Kırmızı kartlı seri hesabı: önceki hafta planlı günde boşluk varsa seri kesilir; içinde bulunulan haftada kırmızı kart varsa 0 olur
const sampleSplit = JSON.stringify([
  [
    { day: "Pazartesi", type: "Push", isRest: false },
    { day: "Salı", type: "Dinlenme", isRest: true },
    { day: "Çarşamba", type: "Pull", isRest: false },
    { day: "Perşembe", type: "Dinlenme", isRest: true },
    { day: "Cuma", type: "Legs", isRest: false },
    { day: "Cumartesi", type: "Dinlenme", isRest: true },
    { day: "Pazar", type: "Dinlenme", isRest: true },
  ],
]);
const userWithSplit = {
  created_at: "2026-11-01T00:00:00",
  updated_at: "2026-11-02T00:00:00",
  custom_split: sampleSplit,
  dashboard_preferences: JSON.stringify({ custom_program_updated_at: "2026-11-02T00:00:00" }),
};

// Bugün Çarşamba 2026-11-25: bu hafta Pzt+Çarşamba dolu (temiz, henüz Perş/Cuma gelmedi).
// Geçen hafta (16-22 Kas): Pzt, Çar, Cum tamamı dolu (temiz).
// 2 hafta önce (9-15 Kas): Cuma 2026-11-13 kaçırılmış (kırmızı kart) -> seri = 2 hafta!
const streakTwoWeeks = calculateWeeklySplitStreak({
  user: userWithSplit,
  now: new Date("2026-11-25T15:00:00"),
  workouts: [
    { id: 1, date: "2026-11-09" },
    { id: 2, date: "2026-11-11" },
    // 2026-11-13 Cuma eksik -> KIRMIZI KART
    { id: 3, date: "2026-11-16" },
    { id: 4, date: "2026-11-18" },
    { id: 5, date: "2026-11-20" },
    { id: 6, date: "2026-11-23" },
    { id: 7, date: "2026-11-25" },
  ],
});
assert.equal(streakTwoWeeks, 2);

// Bu hafta Pazartesi 2026-11-23 eksikse -> içinde bulunulan haftada kırmızı kart => seri 0
const streakResetCurrentWeek = calculateWeeklySplitStreak({
  user: userWithSplit,
  now: new Date("2026-11-25T15:00:00"),
  workouts: [
    { id: 1, date: "2026-11-16" },
    { id: 2, date: "2026-11-18" },
    { id: 3, date: "2026-11-20" },
    // 2026-11-23 Pazartesi eksik -> bu hafta kırmızı kart
    { id: 4, date: "2026-11-25" },
  ],
});
assert.equal(streakResetCurrentWeek, 0);

console.log("rpg testleri geçti ✅");
