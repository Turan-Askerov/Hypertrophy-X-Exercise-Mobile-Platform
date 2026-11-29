import assert from "node:assert/strict";
import { buildWeightAxisTicks, weightToChartY } from "../src/lib/progress-chart.ts";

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

console.log("progress-chart testleri geçti ✅");
