import assert from "node:assert/strict";
import {
  buildPersonalRecordGroups,
  formatPrDate,
} from "../src/lib/personal-records.ts";
import type { PersonalRecordItem } from "../src/types/progress.ts";

assert.equal(formatPrDate("2026-11-24"), "24.11.2026");
assert.equal(formatPrDate("2026-11-24T18:45:00Z"), "24.11.2026");
assert.equal(formatPrDate(""), "");

const sampleRecords: PersonalRecordItem[] = [
  // Bacak alt kasları (karışık sırada verilir -> Quad -> Gluteus -> Hamstring -> Calf beklenir)
  {
    exercise_id: "standing-calf-raise",
    exercise: "Standing Calf Raise (Barbell)",
    muscle: "Calf",
    primary_muscles: ["calves"],
    record_value: 80,
    metric_type: "weight_kg",
    max_weight: 80,
    max_reps: 15,
    date: "2026-11-18",
  },
  {
    exercise_id: "leg-curl",
    exercise: "Seated Leg Curl",
    muscle: "Hamstring",
    primary_muscles: ["hamstrings"],
    record_value: 65,
    metric_type: "weight_kg",
    max_weight: 65,
    max_reps: 12,
    date: "2026-11-18",
  },
  {
    exercise_id: "hip-thrust",
    exercise: "Hip Thrust",
    muscle: "Gluteus",
    primary_muscles: ["glutes", "hamstrings"],
    record_value: 140,
    metric_type: "weight_kg",
    max_weight: 140,
    max_reps: 10,
    date: "2026-11-19",
  },
  {
    exercise_id: "leg-extension",
    exercise: "Leg Extension",
    muscle: "Quadriceps",
    primary_muscles: ["quads"],
    record_value: 85,
    metric_type: "weight_kg",
    max_weight: 85,
    max_reps: 12,
    date: "2026-11-20",
  },
  {
    exercise_id: "leg-press",
    exercise: "Leg Press",
    muscle: "Legs",
    primary_muscles: ["quads", "glutes"],
    record_value: 180,
    metric_type: "weight_kg",
    max_weight: 180,
    max_reps: 10,
    date: "2026-11-21",
  },
  // Kol alt kasları (karışık sırada verilir -> tüm Biceps -> tüm Triceps beklenir)
  {
    exercise_id: "tricep-pushdown",
    exercise: "Tricep Push Down",
    muscle: "Triceps",
    primary_muscles: ["triceps"],
    record_value: 35,
    metric_type: "weight_kg",
    max_weight: 35,
    max_reps: 12,
    date: "2026-11-19",
  },
  {
    exercise_id: "barbell-curl",
    exercise: "Bicep Curl (Barbell)",
    muscle: "Biceps",
    primary_muscles: ["biceps", "forearms"],
    record_value: 45,
    metric_type: "weight_kg",
    max_weight: 45,
    max_reps: 10,
    date: "2026-11-19",
  },
  {
    exercise_id: "hammer-curl",
    exercise: "Hammer Curl",
    muscle: "Biceps",
    primary_muscles: ["biceps"],
    record_value: 20,
    metric_type: "weight_kg",
    max_weight: 20,
    max_reps: 12,
    date: "2026-11-17",
  },
  // Rotatorlar (hem omuz hem kalça tek başlıkta, önce omuz sonra kalça)
  {
    exercise_id: "hip-external-rotation",
    exercise: "Hip External Rotation",
    muscle: "Adductors",
    primary_muscles: ["hip_external_rotators"],
    record_value: 15,
    metric_type: "weight_kg",
    max_weight: 15,
    max_reps: 12,
    date: "2026-11-14",
  },
  {
    exercise_id: "cable-external-rotation",
    exercise: "Cable External Rotation",
    muscle: "Rotatorlar",
    primary_muscles: ["infraspinatus", "teres_minor"],
    record_value: 10,
    metric_type: "weight_kg",
    max_weight: 10,
    max_reps: 15,
    date: "2026-11-15",
  },
  // Skapula ayrı bölme (vücut ağırlığı kısaltmasız)
  {
    exercise_id: "scapular-pull-ups-bw",
    exercise: "Scapular Pull Ups",
    muscle: "Skapula",
    primary_muscles: ["lower_traps", "rhomboids"],
    record_value: 12,
    metric_type: "reps",
    max_weight: 0,
    max_reps: 12,
    date: "2026-11-12",
  },
  // Bileşik
  {
    exercise_id: "bench-press",
    exercise: "Bench Press",
    muscle: "Göğüs",
    primary_muscles: ["chest", "front_delts", "triceps"],
    record_value: 100,
    metric_type: "weight_kg",
    max_weight: 100,
    max_reps: 8,
    date: "2026-11-24",
  },
  // Göğüs (incline bileşiğe girmez)
  {
    exercise_id: "incline-dumbbell-press",
    exercise: "Incline Dumbbell Press",
    muscle: "Göğüs",
    primary_muscles: ["upper_chest", "front_delts", "triceps"],
    record_value: 40,
    metric_type: "weight_kg",
    max_weight: 40,
    max_reps: 10,
    date: "2026-11-21",
  },
];

const groups = buildPersonalRecordGroups(sampleRecords);
assert.deepEqual(
  groups.map((g) => g.title),
  ["BİLEŞİK HAREKETLER", "GÖĞÜS", "KOL", "BACAK", "ROTATORLAR", "SKAPULA"]
);

// Kısaltma olmamalı + yardımcı yan kaslar yazılmamalı
const bench = groups[0].items[0];
assert.equal(bench.name, "Bench Press");
assert.equal(bench.muscle, "Göğüs");
assert.equal(bench.weight, "100 kg");
assert.equal(bench.reps, "8 tekrar");
assert.equal(bench.date, "24.11.2026");

const incline = groups[1].items[0];
assert.equal(incline.name, "Incline Dumbbell Press"); // "DB" kısaltması olmamalı
assert.equal(incline.muscle, "Göğüs");

// Kol sıralaması: Biceps -> Biceps -> Triceps
const kol = groups[2];
assert.deepEqual(
  kol.items.map((i) => `${i.muscle}:${i.name}`),
  [
    "Biceps:Bicep Curl (Barbell)",
    "Biceps:Hammer Curl",
    "Triceps:Tricep Push Down",
  ]
);

// Bacak sıralaması: Quad -> Quad -> Gluteus -> Hamstring -> Calf
const bacak = groups[3];
assert.deepEqual(
  bacak.items.map((i) => `${i.muscle}:${i.name}`),
  [
    "Quadriceps:Leg Extension",
    "Quadriceps:Leg Press",
    "Gluteus:Hip Thrust",
    "Hamstring:Seated Leg Curl",
    "Calf:Standing Calf Raise (Barbell)",
  ]
);

// Rotatorlar: hem omuz hem kalça tek başlıkta, tarih sığması için kısa etiketle
const rotators = groups[4];
assert.deepEqual(
  rotators.items.map((i) => i.muscle),
  ["Omuz R.", "Kalça R."]
);

// Skapula ayrı bölmede + vücut ağırlığı tam yazılı
const scapula = groups[5];
assert.equal(scapula.items[0].muscle, "Skapula");
assert.equal(scapula.items[0].weight, "Vücut Ağırlığı");
assert.equal(scapula.items[0].reps, "12 tekrar");

console.log("personal-records testleri geçti ✅");
