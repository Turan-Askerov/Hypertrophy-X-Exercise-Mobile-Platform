import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildLogsByDateMap,
  buildPeriodChartSeries,
  calculateNutritionStreak,
  calculateNutritionTargets,
  calculatePeriodMacroAverages,
  formatNumberTR,
  parseDailyNutritionToHistory,
} from '../src/lib/nutrition.ts';
import type { NutritionLog } from '../src/types/nutrition.ts';

function makeLog(calories: number, protein = 150, carbs = 200, fat = 60, notes = ''): NutritionLog {
  return { calories, protein, carbs, fat, notes };
}

test('formatNumberTR sıfır-JNI Türkçe sayı biçimlemesi', () => {
  assert.equal(formatNumberTR(0), '0');
  assert.equal(formatNumberTR(999), '999');
  assert.equal(formatNumberTR(1000), '1.000');
  assert.equal(formatNumberTR(2450), '2.450');
  assert.equal(formatNumberTR(1234567), '1.234.567');
  assert.equal(formatNumberTR(-1250), '-1.250');
  assert.equal(formatNumberTR(1250.5), '1.250,5');
  assert.equal(formatNumberTR(Number.NaN), '0');
});

test('calculateNutritionStreak ardışık beslenme günlerini doğru sayar', () => {
  const empty = new Map<string, NutritionLog>();
  assert.equal(calculateNutritionStreak(empty, '2026-12-08'), 0);

  // Bugün + dün + önceki gün dolu => 3
  const threeDays = new Map<string, NutritionLog>([
    ['2026-12-08', makeLog(2400)],
    ['2026-12-07', makeLog(2500)],
    ['2026-12-06', makeLog(2300)],
    ['2026-12-04', makeLog(2200)],
  ]);
  assert.equal(calculateNutritionStreak(threeDays, '2026-12-08'), 3);

  // Bugün henüz girilmemiş ama dün + önceki gün dolu => aktif seri 2 korunur
  const pendingToday = new Map<string, NutritionLog>([
    ['2026-12-07', makeLog(2500)],
    ['2026-12-06', makeLog(2300)],
  ]);
  assert.equal(calculateNutritionStreak(pendingToday, '2026-12-08'), 2);

  // Bugün ve dün boş, 2 gün önce dolu => seri sıfırlanır (0)
  const broken = new Map<string, NutritionLog>([['2026-12-06', makeLog(2300)]]);
  assert.equal(calculateNutritionStreak(broken, '2026-12-08'), 0);

  // Sadece not içeren 0 makrolu kayıt seriye dahil edilmez
  const notesOnly = new Map<string, NutritionLog>([
    ['2026-12-08', { calories: 0, protein: 0, carbs: 0, fat: 0, notes: 'dinlenme' }],
  ]);
  assert.equal(calculateNutritionStreak(notesOnly, '2026-12-08'), 0);
});

test('parseDailyNutritionToHistory JSON ayrıştırma ve sıralama', () => {
  const raw = JSON.stringify({
    '2026-12-01': { calories: 2100, protein: 150, carbs: 200, fat: 70, notes: 'ilk' },
    '2026-12-08': { calories: 2600, protein: 180, carbs: 260, fat: 80 },
  });
  const history = parseDailyNutritionToHistory(raw);
  assert.equal(history.length, 2);
  assert.equal(history[0].date, '2026-12-08');
  assert.equal(history[1].date, '2026-12-01');
  assert.equal(history[1].notes, 'ilk');

  assert.deepEqual(parseDailyNutritionToHistory('{bozuk'), []);
  assert.deepEqual(parseDailyNutritionToHistory(null), []);
  assert.deepEqual(parseDailyNutritionToHistory(undefined), []);
});

test('buildPeriodChartSeries haftalık, aylık ve O(N) yıllık serileri doğru üretir', () => {
  const history = parseDailyNutritionToHistory({
    '2026-01-10': { calories: 2000, protein: 140, carbs: 200, fat: 60 },
    '2026-01-20': { calories: 2400, protein: 180, carbs: 240, fat: 80 },
    '2026-12-07': { calories: 2600, protein: 190, carbs: 280, fat: 80 },
    '2026-12-08': { calories: 2800, protein: 210, carbs: 300, fat: 80 },
    // Farklı yıl verisi 2026 yıllık ortalamasına karışmamalı
    '2025-01-10': { calories: 5000, protein: 300, carbs: 500, fat: 150 },
  });
  const logMap = buildLogsByDateMap(history);

  const weekly = buildPeriodChartSeries({
    period: 'weekly',
    todayIso: '2026-12-08',
    activeWeekOffset: 0,
    activeMonth: '2026-12',
    activeYear: 2026,
    logMap,
  });
  assert.equal(weekly.length, 7);
  assert.equal(weekly[6].date, '2026-12-08');
  assert.equal(weekly[6].calories, 2800);

  const monthly = buildPeriodChartSeries({
    period: 'monthly',
    todayIso: '2026-12-08',
    activeWeekOffset: 0,
    activeMonth: '2026-12',
    activeYear: 2026,
    logMap,
  });
  assert.equal(monthly.length, 31);
  assert.equal(monthly[7].calories, 2800);

  const yearly = buildPeriodChartSeries({
    period: 'yearly',
    todayIso: '2026-12-08',
    activeWeekOffset: 0,
    activeMonth: '2026-12',
    activeYear: 2026,
    logMap,
  });
  assert.equal(yearly.length, 12);
  // Ocak (index 0): (2000 + 2400) / 2 = 2200
  assert.equal(yearly[0].hasData, true);
  assert.equal(yearly[0].calories, 2200);
  assert.equal(yearly[0].protein, 160);
  // Şubat (index 1): boş
  assert.equal(yearly[1].hasData, false);
  assert.equal(yearly[1].calories, 0);
  // Aralık (index 11): (2600 + 2800) / 2 = 2700
  assert.equal(yearly[11].calories, 2700);
  assert.equal(yearly[11].protein, 200);

  const yearlyStats = calculatePeriodMacroAverages(yearly);
  // Sadece dolu 2 ay (Ocak 2200 + Aralık 2700) -> 2450
  assert.equal(yearlyStats.avgCal, 2450);
  assert.equal(yearlyStats.avgProt, 180);
});

test('calculateNutritionTargets hedefleri ve 1200 kcal alt sınırını korur', () => {
  const bulkTargets = calculateNutritionTargets({
    weight: 80,
    height: 180,
    age: 25,
    gender: 'male',
    fitness_level: 'Intermediate',
    goal: 'bulk',
  });
  assert.ok(bulkTargets.calories > 2500);
  assert.equal(bulkTargets.protein, 160);
  assert.equal(bulkTargets.fat, 72);

  const cutTargets = calculateNutritionTargets({
    weight: 45,
    height: 150,
    age: 40,
    gender: 'female',
    fitness_level: 'Beginner',
    goal: 'cut',
  });
  // Cut 1200 kcal altına düşerse güvenli varsayılan 2500'e sabitlenir
  assert.equal(cutTargets.calories, 2500);
  assert.equal(cutTargets.protein, Math.round(45 * 2.2));
});
