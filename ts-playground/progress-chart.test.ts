import assert from "node:assert/strict";
import {
  buildImprovementGroups,
  buildIntegerAxisTicks,
  buildPerformanceSeries,
  buildSessionDetailTable,
  buildWeightAxisTicks,
  calculateSessionPerformance,
  calculateSetEstimated1RM,
  enrichChartSummariesWithWorkoutRir,
  filterChartPointsByPeriod,
  getProgressChartTypeLabel,
  getProgressPeriodLabel,
  pickChartXAxisIndices,
  PROGRESS_CHART_TYPE_OPTIONS,
  PROGRESS_PERIOD_OPTIONS,
  PROGRESS_SINGLE_SCREEN_PERIOD_OPTIONS,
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

// 11. Tek ekran grafik yeni seçenekler & 6 Aylık filtreleme
assert.deepEqual(PROGRESS_SINGLE_SCREEN_PERIOD_OPTIONS, [
  { value: "3months", label: "3 Aylık" },
  { value: "6months", label: "6 Aylık" },
  { value: "yearly", label: "Yıllık" },
]);
assert.deepEqual(PROGRESS_CHART_TYPE_OPTIONS, [
  { value: "weight", label: "Ağırlık – Zaman" },
  { value: "weight-reps", label: "Ağırlık + Tekrar" },
  { value: "performance", label: "Performans – Zaman" },
]);
assert.equal(getProgressPeriodLabel("6months"), "6 Aylık");
assert.equal(getProgressChartTypeLabel("weight"), "Ağırlık – Zaman");
assert.equal(getProgressChartTypeLabel("weight-reps"), "Ağırlık + Tekrar");
assert.equal(getProgressChartTypeLabel("performance"), "Performans – Zaman");

const timeline6m = [
  makePoint(2026, 4, 15),  // 6 ay sınırından önce (15 May)
  makePoint(2026, 5, 7),   // Tam 6 ay sınırı (7 Haz)
  makePoint(2026, 8, 10),
  makePoint(2026, 11, 7),  // En son seans (7 Ara)
];
assert.deepEqual(
  filterChartPointsByPeriod(timeline6m, "6months").map((p) => p.id),
  ["2026-06-07", "2026-09-10", "2026-12-07"]
);

// 12. Tam sayı Y ekseni ölçeği (sıfır ondalık, min/max kapsayıcı)
const intWeightScale = buildIntegerAxisTicks([70, 82.5, 92.5], 20, 84, {
  maxTicks: 4,
  minGapPx: 22,
  minFloor: 0,
});
assert.ok(intWeightScale.minVal <= 70);
assert.ok(intWeightScale.maxVal >= 93);
for (const tick of intWeightScale.ticks) {
  assert.ok(Number.isInteger(tick.val), `Tick tam sayı olmalı: ${tick.val}`);
  assert.ok(!tick.label.includes(".") && !tick.label.includes(","));
}

const intLightScale = buildIntegerAxisTicks([6, 7.5, 10.5], 20, 84, {
  maxTicks: 4,
  minGapPx: 22,
  minFloor: 0,
});
assert.ok(intLightScale.minVal <= 6);
assert.ok(intLightScale.maxVal >= 11);
for (const tick of intLightScale.ticks) {
  assert.ok(Number.isInteger(tick.val));
}

const intRepsScale = buildIntegerAxisTicks([8, 10, 12], 128, 66, {
  maxTicks: 4,
  minGapPx: 20,
  minFloor: 0,
});
assert.ok(intRepsScale.minVal <= 8);
assert.ok(intRepsScale.maxVal >= 12);
for (const tick of intRepsScale.ticks) {
  assert.ok(Number.isInteger(tick.val));
}

const intRepsWideScale = buildIntegerAxisTicks([6, 15], 128, 66, {
  maxTicks: 4,
  minGapPx: 20,
  minFloor: 0,
});
assert.ok(intRepsWideScale.minVal <= 6);
assert.ok(intRepsWideScale.maxVal >= 15);
for (const tick of intRepsWideScale.ticks) {
  assert.ok(Number.isInteger(tick.val));
}

const intSingleScale = buildIntegerAxisTicks([65], 18, 152, {
  maxTicks: 5,
  minGapPx: 24,
  minFloor: 0,
});
assert.deepEqual(
  intSingleScale.ticks.map((t) => t.val),
  [70, 65, 60]
);

// 13. X ekseni çakışmasız tarih indeksleri
assert.deepEqual(pickChartXAxisIndices(0, 4), []);
assert.deepEqual(pickChartXAxisIndices(1, 4), [0]);
assert.deepEqual(pickChartXAxisIndices(3, 4), [0, 1, 2]);
assert.deepEqual(pickChartXAxisIndices(4, 4), [0, 1, 2, 3]);
assert.deepEqual(pickChartXAxisIndices(7, 4), [0, 2, 4, 6]);
assert.deepEqual(pickChartXAxisIndices(16, 4), [0, 5, 10, 15]);
assert.deepEqual(pickChartXAxisIndices(30, 4), [0, 10, 19, 29]);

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

// 14. Performans – Zaman algoritması (Epley e1RM + vücut ağırlığı fallback)
assert.equal(calculateSetEstimated1RM(0, 10), 0);
assert.equal(calculateSetEstimated1RM(80, 0), 0);
assert.equal(calculateSetEstimated1RM(-10, 5), 0);
assert.equal(calculateSetEstimated1RM(100, 1), 100);
assert.ok(Math.abs(calculateSetEstimated1RM(80, 8) - 101.33333333333333) < 1e-6);
assert.ok(Math.abs(calculateSetEstimated1RM(80, 10) - 106.66666666666667) < 1e-6);
assert.equal(calculateSetEstimated1RM(60, 35), calculateSetEstimated1RM(60, 30));

const perf80x8 = calculateSessionPerformance({
  maxWeight: 80,
  repsAtMaxWeight: 8,
  sets: [{ set: 1, weight: 80, reps: 8 }],
});
const perf80x10 = calculateSessionPerformance({
  maxWeight: 80,
  repsAtMaxWeight: 10,
  sets: [{ set: 1, weight: 80, reps: 10 }],
});
assert.equal(perf80x8.mode, "e1rm");
assert.equal(perf80x8.score, 101);
assert.equal(perf80x10.score, 107);
assert.ok(perf80x10.score > perf80x8.score);

const perfWarmup = calculateSessionPerformance({
  maxWeight: 80,
  repsAtMaxWeight: 8,
  sets: [
    { set: 1, weight: 40, reps: 12 },
    { set: 2, weight: 80, reps: 8 },
  ],
});
assert.equal(perfWarmup.score, 101);
assert.equal(perfWarmup.bestSetIndex, 1);
assert.equal(perfWarmup.totalVolume, 1120);

const perfDecimal = calculateSessionPerformance({
  maxWeight: 82.5,
  repsAtMaxWeight: 7,
  sets: [{ set: 1, weight: 82.5, reps: 7 }],
});
assert.ok(Number.isInteger(perfDecimal.score));
assert.equal(perfDecimal.score, 102);

const weightedSeries = buildPerformanceSeries([
  { maxWeight: 80, repsAtMaxWeight: 8, sets: [{ set: 1, weight: 80, reps: 8 }] },
  { maxWeight: 80, repsAtMaxWeight: 10, sets: [{ set: 1, weight: 80, reps: 10 }] },
]);
assert.equal(weightedSeries.mode, "e1rm");
assert.equal(weightedSeries.unitLabel, "kg");
assert.deepEqual(
  weightedSeries.metrics.map((m) => m.score),
  [101, 107]
);

const bodyweightSeries = buildPerformanceSeries([
  {
    maxWeight: 0,
    repsAtMaxWeight: 12,
    sets: [
      { set: 1, weight: 0, reps: 12 },
      { set: 2, weight: 0, reps: 10 },
      { set: 3, weight: 0, reps: 9 },
    ],
  },
]);
assert.equal(bodyweightSeries.mode, "bodyweight-reps");
assert.equal(bodyweightSeries.unitLabel, "tekrar");
assert.equal(bodyweightSeries.metrics[0].score, 31);
assert.equal(bodyweightSeries.metrics[0].bestSetIndex, 0);

const mixedSeries = buildPerformanceSeries([
  { maxWeight: 0, repsAtMaxWeight: 12, sets: [{ set: 1, weight: 0, reps: 12 }] },
  { maxWeight: 10, repsAtMaxWeight: 8, sets: [{ set: 1, weight: 10, reps: 8 }] },
]);
assert.equal(mixedSeries.mode, "e1rm");
assert.equal(mixedSeries.unitLabel, "kg");

// buildSessionDetailTable — Alternatif 4 İnce Tablo + Yoğunluk Çubuğu (SET | AĞIRLIK | TEKRAR | RIR, e1RM / ~... kg yok)
const weightedDay = {
  dateStr: "28 Aralık 2026",
  rawDateStr: "2026-12-28",
  dateObj: new Date(2026, 11, 28),
  label: "2026-12-28",
  maxWeight: 90,
  repsAtMaxWeight: 5,
  sets: [
    { set: 1, weight: 90, reps: 5, rir: 0 },
    { set: 2, weight: 90, reps: 4, rir: 2 },
    { set: 3, weight: 80, reps: 6, rir: 3 },
  ],
};
const weightedPerf = calculateSessionPerformance(weightedDay);

for (const mode of ["weight", "weight-reps", "performance"] as const) {
  const table = buildSessionDetailTable(weightedDay, mode, weightedPerf);
  assert.equal(table.isBodyweight, false);
  assert.equal(table.summaryLabel, "En ağır 90 kg");
  assert.equal(table.fourthColumnHeader, "RIR");
  assert.deepEqual(
    table.rows.map((r) => r.barPercent),
    [94, 75, 100]
  );
  assert.deepEqual(
    table.rows.map((r) => r.isBest),
    [true, false, false]
  );
  assert.deepEqual(
    table.rows.map((r) => r.weightLabel),
    ["90 kg", "90 kg", "80 kg"]
  );
  assert.deepEqual(
    table.rows.map((r) => r.repsLabel),
    ["5 tek", "4 tek", "6 tek"]
  );
  assert.deepEqual(
    table.rows.map((r) => r.metricValueLabel),
    ["0", "2", "3"]
  );
  assert.deepEqual(
    table.rows.map((r) => r.rirTone),
    ["hard", "moderate", "easy"]
  );
  const serialized = JSON.stringify(table);
  assert.equal(serialized.includes("e1RM"), false);
  assert.equal(serialized.includes("~"), false);
}

// Ondalıklı ağırlık formatlama ve RIR girilmemiş set ("—")
const decimalDay = {
  ...weightedDay,
  maxWeight: 82.5,
  sets: [{ set: 1, weight: 82.5, reps: 6, rir: null }],
};
const decimalTable = buildSessionDetailTable(decimalDay, "weight", null);
assert.equal(decimalTable.summaryLabel, "En ağır 82.5 kg");
assert.equal(decimalTable.rows[0].weightLabel, "82.5 kg");
assert.equal(decimalTable.rows[0].metricValueLabel, "—");
assert.equal(decimalTable.rows[0].rirTone, "none");

// Vücut ağırlığı seansı — normal 4 sütunlu düzen korunur, ağırlık ve özette yeşil "V.A.", sağda RIR gösterilir
const bwDay = {
  dateStr: "12 Aralık 2026",
  rawDateStr: "2026-12-12",
  dateObj: new Date(2026, 11, 12),
  label: "2026-12-12",
  maxWeight: 0,
  repsAtMaxWeight: 14,
  sets: [
    { set: 1, weight: 0, reps: 14, rir: 1 },
    { set: 2, weight: 0, reps: 12, rir: 0 },
    { set: 3, weight: 0, reps: 11, rir: null },
  ],
};
const bwTableWeight = buildSessionDetailTable(bwDay, "weight", null);
assert.equal(bwTableWeight.isBodyweight, true);
assert.equal(bwTableWeight.summaryLabel, "V.A.");
assert.equal(bwTableWeight.fourthColumnHeader, "RIR");
assert.deepEqual(
  bwTableWeight.rows.map((r) => r.weightLabel),
  ["V.A.", "V.A.", "V.A."]
);
assert.deepEqual(
  bwTableWeight.rows.map((r) => r.isBodyweightRow),
  [true, true, true]
);
assert.deepEqual(
  bwTableWeight.rows.map((r) => r.repsLabel),
  ["14 tek", "12 tek", "11 tek"]
);
assert.deepEqual(
  bwTableWeight.rows.map((r) => r.metricValueLabel),
  ["1", "0", "—"]
);
assert.deepEqual(
  bwTableWeight.rows.map((r) => r.rirTone),
  ["hard", "hard", "none"]
);
assert.deepEqual(
  bwTableWeight.rows.map((r) => r.barPercent),
  [100, 86, 79]
);
const serializedBwWeight = JSON.stringify(bwTableWeight);
assert.equal(serializedBwWeight.includes("0 kg"), false);
assert.equal(serializedBwWeight.includes("%"), false);
assert.equal(serializedBwWeight.includes("PAY"), false);
assert.equal(serializedBwWeight.includes("e1RM"), false);

const bwPerf = calculateSessionPerformance(bwDay, true);
const bwTablePerf = buildSessionDetailTable(bwDay, "performance", bwPerf);
assert.equal(bwTablePerf.summaryLabel, "V.A.");
assert.equal(bwTablePerf.fourthColumnHeader, "RIR");
assert.equal(bwTablePerf.rows[0].isBest, true);
assert.equal(JSON.stringify(bwTablePerf).includes("e1RM"), false);

// enrichChartSummariesWithWorkoutRir — API'de eksik RIR değerlerini workouts üzerinden tamamlar, mevcut RIR'ı ezmez
const apiOnlyDay = {
  ...weightedDay,
  sets: [
    { set: 1, weight: 90, reps: 5, rir: null },
    { set: 2, weight: 90, reps: 4, rir: 1 },
    { set: 3, weight: 80, reps: 6, rir: null },
  ],
};
const workoutSourceDay = {
  ...weightedDay,
  sets: [
    { set: 1, weight: 90, reps: 5, rir: 0 },
    { set: 2, weight: 90, reps: 4, rir: 4 },
    { set: 3, weight: 80, reps: 6, rir: 2 },
  ],
};
const enriched = enrichChartSummariesWithWorkoutRir([apiOnlyDay], [workoutSourceDay]);
assert.deepEqual(
  enriched[0].sets.map((s) => s.rir),
  [0, 1, 2]
);

// Boş set dizisi güvenli dönmeli
const emptyTable = buildSessionDetailTable({ ...weightedDay, sets: [] }, "weight", null);
assert.deepEqual(emptyTable.rows, []);
assert.equal(emptyTable.summaryLabel, "En ağır 90 kg");
assert.equal(emptyTable.fourthColumnHeader, "RIR");

console.log("progress-chart testleri geçti ✅");
