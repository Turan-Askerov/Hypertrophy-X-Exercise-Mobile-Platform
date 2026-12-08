import assert from 'node:assert/strict';
import test from 'node:test';

import {
  generateAreaPath,
  generateSmoothPath,
  parseChartDataFromApi,
  parseChartDataFromWorkouts,
} from '../src/lib/progress-chart.ts';
import { compareTR, fastLowerTR } from '../src/lib/tr-text.ts';

test('fastLowerTR Türkçe karakterleri doğru küçültür', () => {
  assert.equal(fastLowerTR('İSTANBUL'), 'istanbul');
  assert.equal(fastLowerTR('IĞDIR'), 'ığdır');
  assert.equal(fastLowerTR('ŞĞÜÖÇ'), 'şğüöç');
  assert.equal(fastLowerTR('Bench Press'), 'bench press');
  assert.equal(fastLowerTR(null), '');
  assert.equal(fastLowerTR(undefined), '');
});

test('compareTR Türkçe alfabe sırasına göre sıralar', () => {
  const unsorted = ['Üst Sırt', 'Çene', 'Iğdır', 'İncir', 'Şınav', 'Dumbbell', 'Ön Kol', 'Göğüs'];
  const sorted = [...unsorted].sort(compareTR);
  assert.deepEqual(sorted, [
    'Çene',
    'Dumbbell',
    'Göğüs',
    'Iğdır',
    'İncir',
    'Ön Kol',
    'Şınav',
    'Üst Sırt',
  ]);
  assert.ok(compareTR('Ç', 'D') < 0);
  assert.ok(compareTR('Ğ', 'H') < 0);
  assert.ok(compareTR('I', 'İ') < 0);
  assert.ok(compareTR('Ö', 'P') < 0);
  assert.ok(compareTR('Ş', 'T') < 0);
  assert.ok(compareTR('Ü', 'V') < 0);
});

test('parseChartDataFromWorkouts canonical_exercise_id ve kronolojik sıralama', () => {
  const workouts = [
    {
      id: 2,
      date: '2026-12-08',
      exercises: [
        {
          exercise_id: 'bench-press',
          canonical_exercise_id: 'barbell-bench-press',
          exercise_name: 'Bench Press',
          muscle_group: 'Chest',
          sets_data: [
            { weight_kg: 80, reps: 8 },
            { weight_kg: 90, reps: 5 },
          ],
        },
      ],
    },
    {
      id: 1,
      date: '2026-11-20',
      exercises: [
        {
          exercise_id: 'bench-press',
          canonical_exercise_id: 'barbell-bench-press',
          exercise_name: 'Bench Press',
          muscle_group: 'Chest',
          sets_data: [
            { weight_kg: 85, reps: 6 },
            { weight_kg: 85, reps: 7 },
          ],
        },
      ],
    },
  ];

  const byId = parseChartDataFromWorkouts(
    workouts as never,
    'Farklı İsim',
    'barbell-bench-press'
  );
  assert.equal(byId.length, 2);
  assert.equal(byId[0].rawDateStr, '20.11.2026');
  assert.equal(byId[0].maxWeight, 85);
  assert.equal(byId[0].repsAtMaxWeight, 7);
  assert.equal(byId[1].rawDateStr, '08.12.2026');
  assert.equal(byId[1].maxWeight, 90);
  assert.equal(byId[1].repsAtMaxWeight, 5);
});

test('parseChartDataFromApi ve Bezier path yardımcıları', () => {
  const parsed = parseChartDataFromApi({
    success: true,
    exercise: 'Bench Press',
    labels: ['20.11.2026', '20.11.2026', '08.12.2026'],
    values: [80, 85, 90],
    details: [
      { set: 1, weight_kg: 80, reps: 8, value: 80 },
      { set: 2, weight_kg: 85, reps: 6, value: 85 },
      { set: 1, weight_kg: 90, reps: 5, value: 90 },
    ],
  } as never);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].maxWeight, 85);
  assert.equal(parsed[1].maxWeight, 90);

  assert.equal(generateSmoothPath([]), '');
  assert.equal(generateSmoothPath([{ x: 10, y: 20 }]), 'M 10.0 20.0');
  const multi = generateSmoothPath([
    { x: 0, y: 100 },
    { x: 50, y: 60 },
    { x: 100, y: 40 },
  ]);
  assert.ok(multi.startsWith('M 0.0 100.0 C '));
  assert.equal(generateAreaPath([{ x: 10, y: 20 }], 150), '');
  const area = generateAreaPath(
    [
      { x: 0, y: 100 },
      { x: 100, y: 40 },
    ],
    150
  );
  assert.ok(area.endsWith('L 100.0 150.0 L 0.0 150.0 Z'));
});
