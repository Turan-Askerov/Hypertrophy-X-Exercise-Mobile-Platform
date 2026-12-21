import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_EXERCISES_BY_KIND,
  buildMonthOffsetsFromStart,
  estimateSessionTotalReps,
  formatSessionTitle,
  getDefaultIsoForMonth,
  getSessionInfoSentence,
  getSessionKind,
  isFocusCompatibleWithSession,
  resolvePastWeekRestIndices,
  resolveSafeSessionFocus,
  resolveTrackingStartIso,
} from '../src/lib/dashboard-schedule.ts';

test('formatSessionTitle tüm split ve tekil kas seanslarını Day / Body Day biçimine çevirir', () => {
  assert.equal(formatSessionTitle('Push'), 'Push Day');
  assert.equal(formatSessionTitle('Pull'), 'Pull Day');
  assert.equal(formatSessionTitle('Legs'), 'Legs Day');
  assert.equal(formatSessionTitle('Upper'), 'Upper Body Day');
  assert.equal(formatSessionTitle('Üst Vücut'), 'Upper Body Day');
  assert.equal(formatSessionTitle('Lower'), 'Lower Body Day');
  assert.equal(formatSessionTitle('Alt Vücut'), 'Lower Body Day');
  assert.equal(formatSessionTitle('Full Body'), 'Full Body Day');
  assert.equal(formatSessionTitle('Omuz'), 'Omuz Day');
  assert.equal(formatSessionTitle('Kol'), 'Kol Day');
  assert.equal(formatSessionTitle('Arms'), 'Arms Day');
  assert.equal(formatSessionTitle('Kardiyo'), 'Kardiyo Günü');
  assert.equal(formatSessionTitle('Dinlenme'), 'Dinlenme Günü');
  assert.equal(formatSessionTitle('Push Day'), 'Push Day');
});

test('getSessionKind Türkçe karakterli başlıkları doğru sınıflandırır', () => {
  assert.equal(getSessionKind('İTİŞ'), 'push');
  assert.equal(getSessionKind('ÇEKİŞ'), 'pull');
  assert.equal(getSessionKind('ÜST VÜCUT'), 'upper');
  assert.equal(getSessionKind('ALT VÜCUT'), 'lower');
  assert.equal(getSessionKind('OMUZ'), 'shoulders');
  assert.equal(getSessionKind('KARDİYO'), 'cardio');
});

test('isFocusCompatibleWithSession ve resolveSafeSessionFocus bayat/uyumsuz odak metnini temizler', () => {
  assert.equal(isFocusCompatibleWithSession('Push', 'Latissimus, Üst Sırt, Biceps'), false);
  assert.equal(
    resolveSafeSessionFocus('Push', 'Latissimus, Üst Sırt, Biceps'),
    'Göğüs, Omuz, Triceps',
  );
  assert.equal(
    resolveSafeSessionFocus('Omuz Day', 'Latissimus, Üst Sırt, Biceps'),
    'Ön, Yan ve Arka Omuz',
  );
  assert.equal(
    resolveSafeSessionFocus('Push Day', 'Ön Omuz, Göğüs, Triceps'),
    'Omuz, Göğüs, Triceps',
  );
});

test('getSessionInfoSentence her seans için tutarlı tekil bilgi cümlesi üretir', () => {
  const pushSentence = getSessionInfoSentence('Push');
  assert.ok(pushSentence.includes('Göğüs, omuz ve triceps'));
  assert.equal(pushSentence.includes('Latissimus'), false);

  const restSentence = getSessionInfoSentence('Dinlenme', { isRest: true });
  assert.ok(restSentence.includes('aktif dinlenme'));

  const doneSentence = getSessionInfoSentence('Push', { isDone: true });
  assert.ok(doneSentence.includes('tamamlandı'));

  const customSentence = getSessionInfoSentence('Göğüs & Arka Kol', {
    exercises: [{ muscle_group: 'Chest' }, { muscle_group: 'Triceps' }],
  });
  assert.ok(customSentence.includes('Göğüs & Arka Kol Day'));
});

test('resolveTrackingStartIso ve buildMonthOffsetsFromStart başlangıç tarihine göre ayları sınırlar', () => {
  // İlk antrenman mevcut ayın 23'ünde ise sadece o ay [0] döner
  const startSameMonth = resolveTrackingStartIso(
    [{ date: '2026-04-23' }, { date: '2026-04-25' }],
    '2026-04-23T10:00:00Z',
    '2026-04-26',
  );
  assert.equal(startSameMonth, '2026-04-23');
  assert.deepEqual(buildMonthOffsetsFromStart(startSameMonth, '2026-04-26'), [0]);

  // Yıl sınırını aşan çoklu ay geçmişi (Kasım 2025 -> Nisan 2026)
  const startMultiMonth = resolveTrackingStartIso(
    [{ date: '2026-01-10' }, { date: '2025-11-15' }],
    '2025-10-01',
    '2026-04-26',
  );
  assert.equal(startMultiMonth, '2025-11-15');
  assert.deepEqual(
    buildMonthOffsetsFromStart(startMultiMonth, '2026-04-26'),
    [-5, -4, -3, -2, -1, 0],
  );

  // Antrenman yoksa userCreatedAt fallback (ve bugünden büyükse todayIso ile kırpılır)
  assert.equal(
    resolveTrackingStartIso([], '2026-03-18T08:30:00', '2026-04-26'),
    '2026-03-18',
  );
  assert.equal(
    resolveTrackingStartIso([], '2099-01-01', '2026-04-26'),
    '2026-04-26',
  );
  assert.equal(resolveTrackingStartIso([], null, '2026-04-26'), '2026-04-26');
});

test('getDefaultIsoForMonth başlangıç ayında ilk kayıt tarihinden öncesini minDateIso değerine sabitler', () => {
  assert.equal(
    getDefaultIsoForMonth('2026-02', '2026-04-26', '2026-04-05', '2026-02-23'),
    '2026-02-23',
  );
  assert.equal(
    getDefaultIsoForMonth('2026-02', '2026-04-26', '2026-04-25', '2026-02-23'),
    '2026-02-25',
  );
  assert.equal(
    getDefaultIsoForMonth('2026-04', '2026-04-26', '2026-04-10', '2026-02-23'),
    '2026-04-26',
  );
});

test('estimateSessionTotalReps set ve hedef tekrar ortalamasından beklenen tekrar sayısını hesaplar', () => {
  assert.deepEqual(
    estimateSessionTotalReps(DEFAULT_EXERCISES_BY_KIND.push, true),
    { totalReps: 0, isApproximate: false, label: '0 Tekrar' },
  );

  assert.deepEqual(
    estimateSessionTotalReps(DEFAULT_EXERCISES_BY_KIND.push, false),
    { totalReps: 136, isApproximate: true, label: '~136 Tekrar' },
  );

  assert.deepEqual(
    estimateSessionTotalReps(
      [
        {
          name: 'Bench Press',
          sets_data: [{ reps: 10 }, { reps: 10 }, { reps: 8 }],
        },
      ],
      false,
    ),
    { totalReps: 28, isApproximate: false, label: '28 Tekrar' },
  );

  assert.deepEqual(
    estimateSessionTotalReps(
      [
        { name: 'Hafif Yürüyüş', setsCount: 1, reps: '20–30 dk' },
        { name: 'Plank', setsCount: 3, reps: '45 sn' },
      ],
      false,
    ),
    { totalReps: 0, isApproximate: false, label: '0 Tekrar' },
  );
});

test('resolvePastWeekRestIndices kayan günlerde 5/5 tamamlanan haftayı kaçırıldı saymaz', () => {
  const noRestDays = [
    { day: 'Pazartesi', type: 'Omuz Day', focus: 'Omuz', isRest: false },
    { day: 'Salı', type: 'Pull Day', focus: 'Sırt', isRest: false },
    { day: 'Çarşamba', type: 'Push Day', focus: 'Göğüs', isRest: false },
    { day: 'Perşembe', type: 'Legs Day', focus: 'Bacak', isRest: false },
    { day: 'Cuma', type: 'Pull Day', focus: 'Sırt', isRest: false },
    { day: 'Cumartesi', type: 'Push Day', focus: 'Göğüs', isRest: false },
    { day: 'Pazar', type: 'Pull Day', focus: 'Sırt', isRest: false },
  ];

  // Ekran görüntüsü 1: 7, 8, 10, 12, 13 (index 0,1,3,5,6) yapıldı -> kalan 2 gün (ÇAR=2, CUM=4) dinlenme!
  const full5 = resolvePastWeekRestIndices(noRestDays, new Set([0, 1, 3, 5, 6]), 5);
  assert.deepEqual(Array.from(full5).sort(), [2, 4]);

  // Eksik hafta: sadece 3 antrenman yapıldı -> 4 boş günden 2'si dinlenme, 2'si kaçırıldı
  const partial3 = resolvePastWeekRestIndices(noRestDays, new Set([0, 1, 3]), 5);
  assert.equal(partial3.size, 2);
});
