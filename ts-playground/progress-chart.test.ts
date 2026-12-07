import assert from "node:assert/strict";
import {
  buildImprovementGroups,
  buildWeightAxisTicks,
  filterChartPointsByPeriod,
  getProgressPeriodLabel,
  PROGRESS_PERIOD_OPTIONS,
  resolveImprovementGroupId,
  subtractCalendarMonths,
  weightToChartY,
} from "../src/lib/progress-chart.ts";

const TOP = 18;
const HEIGHT = 136; // plotBottom = 154

// 1. Squat [80, 80, 85] -> ara boş kalmaz, tam sayılarla doldurulur: [85, 84, 83, 82, 81, 80]
const squatScale = buildWeightAxisTicks([80, 80, 85], TOP, HEIGHT);
assert.equal(squatScale.minWeight, 80);
assert.equal(squatScale.maxWeight, 85);
assert.deepEqual(
  squatScale.ticks.map((t) => t.val),
  [85, 84, 83, 82, 81, 80]
);
assert.equal(weightToChartY(85, 80, 85, TOP, HEIGHT), TOP);
assert.equal(weightToChartY(80, 80, 85, TOP, HEIGHT), TOP + HEIGHT);

// 2. Skull Crushers [35, 45, 30, 35] -> 32.5 atlanmadan tam dizi [45, 42.5, 40, 37.5, 35, 32.5, 30]
const skullScale = buildWeightAxisTicks([35, 45, 30, 35], TOP, HEIGHT);
assert.deepEqual(
  skullScale.ticks.map((t) => t.val),
  [45, 42.5, 40, 37.5, 35, 32.5, 30]
);

// 3. Kullanıcı 50-60-70 ilerlemesi yapmış -> 50, 60, 70 korunur; aralar yuvarlak 55 ve 65 ile dolar
const progScale = buildWeightAxisTicks([50, 60, 70], TOP, HEIGHT);
assert.deepEqual(
  progScale.ticks.map((t) => t.val),
  [70, 65, 60, 55, 50]
);

// 4. Tek ağırlık girilmiş [65, 65] -> etrafına simetrik yuvarlak kılavuzlar konur, 65 tam ortadadır
const singleScale = buildWeightAxisTicks([65, 65], TOP, HEIGHT);
assert.deepEqual(
  singleScale.ticks.map((t) => t.val),
  [75, 70, 65, 60, 55]
);
assert.equal(
  weightToChartY(65, singleScale.minWeight, singleScale.maxWeight, TOP, HEIGHT),
  TOP + HEIGHT / 2
);

// 5. Çok fazla kilo değişimi -> en alt ve en üst korunur, kullanıcının yuvarlak değerleri seçilir
const denseWeights = [40, 42.5, 45, 47.5, 50, 52.5, 55, 60, 62.5, 65, 70, 75, 80];
const denseScale = buildWeightAxisTicks(denseWeights, TOP, HEIGHT);
assert.equal(denseScale.ticks[0].val, 80);
assert.equal(denseScale.ticks[denseScale.ticks.length - 1].val, 40);
assert.deepEqual(
  denseScale.ticks.map((t) => t.val),
  [80, 70, 60, 50, 40]
);

// 6. Ondalık dahil karışık aralıkta [27.5, 30, 35] kullanıcının değerleri korunur ve orta boş kalmaz
const halfKgScale = buildWeightAxisTicks([27.5, 30, 35], TOP, HEIGHT);
assert.equal(halfKgScale.ticks[0].val, 35);
assert.ok(halfKgScale.ticks.some((t) => t.val === 30));
assert.equal(halfKgScale.ticks[halfKgScale.ticks.length - 1].val, 27.5);
assert.ok(halfKgScale.ticks.length >= 4);
for (let i = 1; i < halfKgScale.ticks.length; i++) {
  assert.ok(halfKgScale.ticks[i].y - halfKgScale.ticks[i - 1].y >= 21);
}

// 7. Dönem seçenekleri: "3 Aylık", "Yıllık", "Genel" (Aylık kaldırıldı)
assert.deepEqual(PROGRESS_PERIOD_OPTIONS, [
  { value: "3months", label: "3 Aylık" },
  { value: "yearly", label: "Yıllık" },
  { value: "all", label: "Genel" },
]);
assert.equal(getProgressPeriodLabel("3months"), "3 Aylık");
assert.equal(getProgressPeriodLabel("yearly"), "Yıllık");
assert.equal(getProgressPeriodLabel("all"), "Genel");

// 8. Takvim ayı çıkarma: yıl geçişi ve ay sonu sıkıştırma (artık yıl dahil)
const normalCutoff = subtractCalendarMonths(new Date(2026, 11, 7), 3);
assert.equal(normalCutoff.getFullYear(), 2026);
assert.equal(normalCutoff.getMonth(), 8); // Eylül (0-tabanlı)
assert.equal(normalCutoff.getDate(), 7);

const yearCrossCutoff = subtractCalendarMonths(new Date(2026, 1, 15), 3);
assert.equal(yearCrossCutoff.getFullYear(), 2025);
assert.equal(yearCrossCutoff.getMonth(), 10); // Kasım
assert.equal(yearCrossCutoff.getDate(), 15);

const nonLeapClamp = subtractCalendarMonths(new Date(2026, 4, 31), 3);
assert.equal(nonLeapClamp.getFullYear(), 2026);
assert.equal(nonLeapClamp.getMonth(), 1); // Şubat
assert.equal(nonLeapClamp.getDate(), 28);

const leapClamp = subtractCalendarMonths(new Date(2024, 4, 31), 3);
assert.equal(leapClamp.getFullYear(), 2024);
assert.equal(leapClamp.getMonth(), 1); // Şubat
assert.equal(leapClamp.getDate(), 29);

// 9. Grafik verisini döneme göre filtreleme (3 Aylık / Yıllık / Genel)
const makePoint = (year: number, monthIndex: number, day: number) => ({
  id: `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
  dateObj: new Date(year, monthIndex, day),
});

const timeline = [
  makePoint(2025, 10, 1),  // > 1 yıl önce
  makePoint(2026, 2, 10),  // Yıllık içinde, 3 aylık dışında
  makePoint(2026, 8, 6),   // 3 ay sınırından 1 gün önce (hariç)
  makePoint(2026, 8, 7),   // Tam 3 ay sınırı (dahil)
  makePoint(2026, 10, 15), // 3 aylık içinde
  makePoint(2026, 11, 7),  // En son seans
];

assert.deepEqual(
  filterChartPointsByPeriod(timeline, "3months").map((p) => p.id),
  ["2026-09-07", "2026-11-15", "2026-12-07"]
);
assert.deepEqual(
  filterChartPointsByPeriod(timeline, "yearly").map((p) => p.id),
  ["2026-03-10", "2026-09-06", "2026-09-07", "2026-11-15", "2026-12-07"]
);
assert.deepEqual(
  filterChartPointsByPeriod(timeline, "all").map((p) => p.id),
  ["2025-11-01", "2026-03-10", "2026-09-06", "2026-09-07", "2026-11-15", "2026-12-07"]
);
assert.deepEqual(filterChartPointsByPeriod([], "3months"), []);

// 10. Tüm güç artışlarını kas grubuna göre ayırma & gruplama
assert.equal(resolveImprovementGroupId("Göğüs", "Barbell Bench Press"), "chest");
assert.equal(resolveImprovementGroupId("Kanat", "Pull Ups"), "back");
assert.equal(resolveImprovementGroupId("Trapez", "Barbell Shrug"), "back");
assert.equal(resolveImprovementGroupId("Omuz", "Overhead Press"), "shoulders");
assert.equal(resolveImprovementGroupId("Biceps", "Incline Dumbbell Curl"), "arms");
assert.equal(resolveImprovementGroupId("Triceps", "Skull Crushers"), "arms");
assert.equal(resolveImprovementGroupId("Ön Kol", "Hammer Curl"), "arms");
assert.equal(resolveImprovementGroupId("Quadriceps", "Barbell Squat"), "legs");
assert.equal(resolveImprovementGroupId("Hamstring", "Romanian Deadlift"), "legs");
assert.equal(resolveImprovementGroupId("Bel", "Back Extension"), "core");
assert.equal(resolveImprovementGroupId("Core", "Hanging Leg Raise"), "core");
assert.equal(resolveImprovementGroupId("Karın", "Cable Crunch"), "core");
assert.equal(resolveImprovementGroupId("Omuz Rotatorları", "External Rotation"), "rotators");
assert.equal(resolveImprovementGroupId("Kalça Rotatorları", "90/90 Hip Switch"), "rotators");
assert.equal(resolveImprovementGroupId("Omuz", "Subscapularis Press"), "rotators");
assert.equal(resolveImprovementGroupId("Skapula", "Scapula Pull-Up"), "scapula");
assert.equal(resolveImprovementGroupId("Diğer", "Custom Stretch"), "other");
// Barbell Bench Press içinde "bel" geçse bile "Göğüs" olarak kalmalı
assert.equal(resolveImprovementGroupId("Göğüs", "Dumbbell Barbell Combo"), "chest");

const groupedSample = buildImprovementGroups([
  { name: "Cable Crunch", muscle: "Core" },
  { name: "Barbell Bench Press", muscle: "Göğüs" },
  { name: "Incline Dumbbell Curl", muscle: "Biceps" },
  { name: "Back Extension", muscle: "Bel" },
  { name: "Romanian Deadlift", muscle: "Hamstring" },
  { name: "Pull Ups", muscle: "Kanat" },
  { name: "Lateral Raise", muscle: "Omuz" },
  { name: "External Rotation", muscle: "Omuz Rotatorları" },
  { name: "Triceps Pushdown", muscle: "Triceps" },
]);

assert.deepEqual(
  groupedSample.map((g) => ({ title: g.title, names: g.items.map((i) => i.name) })),
  [
    { title: "GÖĞÜS", names: ["Barbell Bench Press"] },
    { title: "SIRT", names: ["Pull Ups"] },
    { title: "OMUZ", names: ["Lateral Raise"] },
    { title: "KOL", names: ["Incline Dumbbell Curl", "Triceps Pushdown"] },
    { title: "BACAK", names: ["Romanian Deadlift"] },
    { title: "BEL / CORE", names: ["Cable Crunch", "Back Extension"] },
    { title: "ROTATORLAR", names: ["External Rotation"] },
  ]
);
assert.deepEqual(buildImprovementGroups([]), []);

console.log("progress-chart testleri geçti ✅");
