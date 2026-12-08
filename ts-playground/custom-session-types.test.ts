import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addCustomSessionTypeToList,
  findBuiltInSessionType,
  removeCustomSessionTypeFromList,
  renameCustomSessionTypeInList,
  sanitizeCustomSessionTypes,
} from '../src/lib/custom-session-types.ts';
import { formatDotDate, getSessionInfo } from '../src/lib/workout-session-meta.ts';

test('findBuiltInSessionType Türkçe büyük/küçük harf duyarlı eşleştirir', () => {
  assert.equal(findBuiltInSessionType('DİĞER'), 'Diğer');
  assert.equal(findBuiltInSessionType('  üst vücut '), 'Upper');
  assert.equal(findBuiltInSessionType('Biceps'), null);
});

test('özel seans ekleme, temizleme, yeniden adlandırma ve silme Türkçe anahtarları tekilleştirir', () => {
  const initial = sanitizeCustomSessionTypes(['Ön Kol İdmanı', 'ön kol idmanı', 'DİĞER', 'Sırt Günü']);
  assert.deepEqual(initial, ['Ön Kol İdmanı', 'Sırt Günü']);

  const dupResult = addCustomSessionTypeToList(initial, 'ön kol idmanı');
  assert.equal(dupResult.didAdd, false);
  assert.equal(dupResult.selectedType, 'Ön Kol İdmanı');

  const renameResult = renameCustomSessionTypeInList(initial, 'ön kol idmanı', 'İzole Biceps');
  assert.equal(renameResult.error, undefined);
  assert.deepEqual(renameResult.nextTypes, ['İzole Biceps', 'Sırt Günü']);

  const afterRemove = removeCustomSessionTypeFromList(renameResult.nextTypes, 'SIRT GÜNÜ');
  assert.deepEqual(afterRemove, ['İzole Biceps']);
});

test('getSessionInfo ve formatDotDate beklenen değerleri döndürür', () => {
  assert.equal(getSessionInfo('Push').name, 'Push (İtiş)');
  assert.equal(getSessionInfo('Özel Şablon').tag, 'Özel');
  assert.equal(formatDotDate('2026-12-08'), '08.12.2026');
});
