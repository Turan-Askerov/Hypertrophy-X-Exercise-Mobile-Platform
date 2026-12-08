import assert from 'node:assert/strict';

import { createExpertApi } from '../src/api/create-expert-api.ts';
import type { ApiCaller } from '../src/api/create-auth-api.ts';
import {
  buildChangedDomsBatch,
  clampSeverity,
  computeHealthCounts,
  flattenDomsHistory,
  formatHealthDate,
  getBoardSeverityMeta,
  getInjuryTypeMeta,
  getLocalTodayIso,
} from '../src/lib/expert-health.ts';
import type {
  DetailedMuscleCatalogItem,
  ExpertDataState,
  InjuryRecord,
} from '../src/types/expert.ts';

function runUnitTests() {
  // 1. Severity sınırları (0..5 integer)
  assert.equal(clampSeverity(-3), 0);
  assert.equal(clampSeverity(2.4), 2);
  assert.equal(clampSeverity(3.6), 4);
  assert.equal(clampSeverity(99), 5);
  assert.equal(clampSeverity('geçersiz'), 0);

  // 2. Pano renk & etiket eşleşmeleri
  assert.equal(getBoardSeverityMeta(0).short, 'Yok');
  assert.equal(getBoardSeverityMeta(5).short, 'Şiddetli');
  assert.equal(getBoardSeverityMeta(3).injuryShort, 'Orta');

  // 3. Sakatlık türü metadata & fallback
  assert.equal(getInjuryTypeMeta('tendon').label, 'Tendon');
  assert.equal(
    getInjuryTypeMeta('tendon', { tendon: 'Tendon Zorlanması' }).label,
    'Tendon Zorlanması'
  );
  assert.equal(getInjuryTypeMeta('unknown_type').id, 'unknown_type');

  // 4. Yerel tarih ve TR formatlama
  const fixedDate = new Date(2026, 10, 29, 1, 15, 0);
  assert.equal(getLocalTodayIso(fixedDate), '2026-11-29');
  assert.equal(formatHealthDate('2026-11-29'), '29.11.2026');
  assert.equal(formatHealthDate(null), '—');

  // 5. DOMS geçmiş düzleştirme (en yeni gün önce, geçersiz/boş satırlar hariç)
  const history = flattenDomsHistory({
    '2026-11-27': [
      { muscle_group: 'chest', severity: 3, notes: '' },
      { muscle_group: '', severity: 2 },
    ],
    '2026-11-29': [{ muscle_group: 'quadriceps', severity: 0, notes: '' }],
  });
  assert.equal(history.length, 2);
  assert.equal(history[0].report_date, '2026-11-29');
  assert.equal(history[0].muscle_group, 'quadriceps');
  assert.equal(history[1].report_date, '2026-11-27');

  // 6. Bugünkü değişen/mevcut DOMS batch filtresi (web paritesi)
  const catalogMuscles: DetailedMuscleCatalogItem[] = [
    { id: 'chest', label: 'Göğüs', ui_group: 'Göğüs' },
    { id: 'lats', label: 'Latissimus', ui_group: 'Sırt' },
    { id: 'biceps', label: 'Biceps', ui_group: 'Biceps' },
  ];
  const gridOverrides: Record<string, number> = {
    chest: 0, // Bugün zaten vardı -> 0'a çekilse bile kaydedilmeli
    lats: 4, // Bugün yoktu ama > 0 -> kaydedilmeli
    biceps: 0, // Ne bugünde var ne > 0 -> atlanmalı
  };
  const batch = buildChangedDomsBatch(
    catalogMuscles,
    (id) => gridOverrides[id] ?? 0,
    [{ muscle_group: 'chest', severity: 3 }]
  );
  assert.deepEqual(batch, [
    { muscle_group: 'chest', severity: 0, notes: '' },
    { muscle_group: 'lats', severity: 4, notes: '' },
  ]);

  // 7. Sayaç hesaplamaları
  const injuries: InjuryRecord[] = [
    { id: 'inj_1', area: 'Omuz', injury_type: 'tendon', severity: 4, is_active: true },
    { id: 'inj_2', area: 'Diz', injury_type: 'joint', severity: 2, is_active: false },
  ];
  const counts = computeHealthCounts(history, injuries);
  assert.deepEqual(counts, {
    activeDomsCount: 1,
    recoveredDomsCount: 1,
    activeInjuryCount: 1,
    recoveredInjuryCount: 1,
  });
}

async function runApiContractTests() {
  const calls: Array<{ path: string; method?: string; body?: unknown; auth?: boolean }> = [];
  const stubState = { success: true } as ExpertDataState;
  const mockClient = {
    call: async <T>(
      path: string,
      options: { method?: string; body?: unknown; auth?: boolean } = {}
    ): Promise<T> => {
      calls.push({ path, method: options.method, body: options.body, auth: options.auth });
      return stubState as T;
    },
  } as unknown as ApiCaller;

  const expertApi = createExpertApi(mockClient);

  await expertApi.upsertDoms({ muscle_group: 'chest', severity: 3, notes: '' });
  await expertApi.upsertDomsBatch([{ muscle_group: 'quads', severity: 2, notes: '' }]);
  await expertApi.updateDomsEntry('2026-11-29', 'upper back', { severity: 1, notes: '' });
  await expertApi.deleteDomsEntry('2026-11-29', 'upper back');
  await expertApi.createInjury({
    area: 'Omuz',
    injury_type: 'tendon',
    severity: 4,
    is_active: true,
    notes: 'Press ağrısı',
  });
  await expertApi.updateInjury('inj_123', {
    area: 'Omuz',
    injury_type: 'tendon',
    severity: 2,
    is_active: false,
    notes: '',
  });
  await expertApi.deleteInjury('inj_123');

  assert.equal(calls.length, 7);
  assert.equal(calls[0].path, '/api/expert-data/doms?include_sessions=false');
  assert.equal(calls[0].method, 'PUT');
  assert.equal(calls[1].path, '/api/expert-data/doms/batch?include_sessions=false');
  assert.equal(calls[1].method, 'PUT');
  assert.equal(calls[2].path, '/api/expert-data/doms/2026-11-29/upper%20back?include_sessions=false');
  assert.equal(calls[2].method, 'PUT');
  assert.equal(calls[3].path, '/api/expert-data/doms/2026-11-29/upper%20back?include_sessions=false');
  assert.equal(calls[3].method, 'DELETE');
  assert.equal(calls[4].path, '/api/expert-data/injuries?include_sessions=false');
  assert.equal(calls[4].method, 'POST');
  assert.equal(calls[5].path, '/api/expert-data/injuries/inj_123?include_sessions=false');
  assert.equal(calls[5].method, 'PUT');
  assert.equal(calls[6].path, '/api/expert-data/injuries/inj_123?include_sessions=false');
  assert.equal(calls[6].method, 'DELETE');
  assert.ok(calls.every((c) => c.auth === true));
}

runUnitTests();
await runApiContractTests();
console.log('expert-health testleri geçti ✅');
