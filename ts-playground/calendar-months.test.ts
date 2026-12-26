import assert from 'node:assert/strict';

import {
  addMonths,
  buildMonthRange,
  buildMonthSlots42,
  buildWeekRange,
  chunkIntoWeeks,
  parseRegistrationDateIso,
  resolveNutritionMinDateIso,
  resolveStatsMinBounds,
} from '../src/lib/calendar-months.ts';

assert.equal(addMonths('2026-01', -1), '2025-12');
assert.equal(addMonths('2026-12', 1), '2027-01');
assert.equal(addMonths('2026-06', 0), '2026-06');

assert.deepEqual(buildMonthRange('2026-10', '2026-12'), [
  '2026-10',
  '2026-11',
  '2026-12',
]);
assert.deepEqual(buildMonthRange('2027-01', '2026-12'), ['2026-12']);

const dec2026 = buildMonthSlots42('2026-12');
assert.equal(dec2026.length, 42);
assert.equal(dec2026[0], null); // Monday empty
assert.equal(dec2026[1], 1); // Dec 1, 2026 is Tuesday
assert.equal(dec2026[31], 31);
assert.equal(dec2026[41], null);

const nov2026 = buildMonthSlots42('2026-11');
assert.equal(nov2026.length, 42);
assert.equal(nov2026[5], null);
assert.equal(nov2026[6], 1); // Nov 1, 2026 is Sunday
assert.equal(nov2026[35], 30);
assert.equal(nov2026[41], null);

const decWeeks = chunkIntoWeeks(dec2026);
assert.equal(decWeeks.length, 6);
for (const w of decWeeks) {
  assert.equal(w.length, 7);
}

// buildWeekRange: year boundary, leap year, reversed range, single week
assert.deepEqual(buildWeekRange('2026-12-21', '2027-01-11'), [
  '2026-12-21',
  '2026-12-28',
  '2027-01-04',
  '2027-01-11',
]);
assert.deepEqual(buildWeekRange('2024-02-19', '2024-03-04'), [
  '2024-02-19',
  '2024-02-26',
  '2024-03-04',
]);
assert.deepEqual(buildWeekRange('2027-01-11', '2026-12-21'), ['2026-12-21']);
assert.deepEqual(buildWeekRange('2026-12-21', '2026-12-21'), ['2026-12-21']);

// parseRegistrationDateIso
assert.equal(parseRegistrationDateIso('2026-07-24'), '2026-07-24');
assert.equal(parseRegistrationDateIso('2026-07-24 14:30:00'), '2026-07-24');
assert.equal(parseRegistrationDateIso('2026-07-24T12:00:00Z'), '2026-07-24');
assert.equal(parseRegistrationDateIso(null), null);
assert.equal(parseRegistrationDateIso('invalid-date'), null);

// resolveNutritionMinDateIso
assert.equal(
  resolveNutritionMinDateIso('2026-06-15 10:00:00', ['2026-08-01', '2026-09-10'], '2026-12-26'),
  '2026-06-15'
);
assert.equal(
  resolveNutritionMinDateIso('2026-08-10', ['2026-07-20', '2026-09-01'], '2026-12-26'),
  '2026-07-20'
);
assert.equal(resolveNutritionMinDateIso('2026-11-05', [], '2026-12-26'), '2026-11-05');
assert.equal(resolveNutritionMinDateIso(null, [], '2026-12-26'), '2026-12-26');
assert.equal(resolveNutritionMinDateIso('2027-01-10', [], '2026-12-26'), '2026-12-26');

// resolveStatsMinBounds
assert.deepEqual(resolveStatsMinBounds('2026-12-26', '2026-12-26'), {
  minWeekOffset: 0,
  minMonth: '2026-12',
  minYear: 2026,
});
assert.deepEqual(resolveStatsMinBounds('2026-12-20', '2026-12-26'), {
  minWeekOffset: 0,
  minMonth: '2026-12',
  minYear: 2026,
});
assert.deepEqual(resolveStatsMinBounds('2026-12-19', '2026-12-26'), {
  minWeekOffset: -1,
  minMonth: '2026-12',
  minYear: 2026,
});
assert.deepEqual(resolveStatsMinBounds('2026-12-12', '2026-12-26'), {
  minWeekOffset: -2,
  minMonth: '2026-12',
  minYear: 2026,
});
assert.deepEqual(resolveStatsMinBounds('2025-11-10', '2026-12-26'), {
  minWeekOffset: -58,
  minMonth: '2025-11',
  minYear: 2025,
});
assert.deepEqual(resolveStatsMinBounds(null, '2026-12-26'), {
  minWeekOffset: 0,
  minMonth: '2026-12',
  minYear: 2026,
});
assert.deepEqual(resolveStatsMinBounds('2027-02-01', '2026-12-26'), {
  minWeekOffset: 0,
  minMonth: '2026-12',
  minYear: 2026,
});

console.log('calendar-months testleri geçti ✅');
