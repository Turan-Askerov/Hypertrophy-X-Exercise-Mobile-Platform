import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildProgramProposalFingerprint,
  normalizeProgramProposalBlock,
  parseCoachMessage,
  parseInlineRuns,
  type ActionPlanBlockData,
  type BarChartBlockData,
  type ComparisonBlockData,
  type KpiRowBlockData,
  type LineChartBlockData,
  type ProgramProposalBlockData,
  type RichTableBlock,
  type VisualPlaceholderBlock,
} from '../src/lib/ai-rich-message.ts';
import type { ExpertRecommendation } from '../src/types/expert.ts';

test('empty and whitespace inputs return empty block array', () => {
  assert.deepEqual(parseCoachMessage(''), []);
  assert.deepEqual(parseCoachMessage('   \n\t\r\n  '), []);
  assert.deepEqual(parseInlineRuns(''), []);
});

test('parseInlineRuns handles bold, inline code, emojis, and unclosed markers gracefully', () => {
  const runs = parseInlineRuns('🔥 Hacim **14 set** ve `RIR 2` ile optimal!');
  assert.deepEqual(runs, [
    { type: 'text', text: '🔥 Hacim ' },
    { type: 'bold', text: '14 set' },
    { type: 'text', text: ' ve ' },
    { type: 'code', text: 'RIR 2' },
    { type: 'text', text: ' ile optimal!' },
  ]);

  // Unclosed markers and empty markers stay plain text
  assert.deepEqual(parseInlineRuns('Kapanmamış **kalın ve `kod'), [
    { type: 'text', text: 'Kapanmamış **kalın ve `kod' },
  ]);
  assert.deepEqual(parseInlineRuns('Boş **** ve `` işaretler'), [
    { type: 'text', text: 'Boş **** ve `` işaretler' },
  ]);
});

test('parses all 5 visual block types across hx-block, hx-chart, and json fences', () => {
  const raw = [
    '# 📊 Haftalık Hipertrofi Özeti',
    '',
    '```hx-block',
    JSON.stringify({
      type: 'kpi_row',
      title: 'Temel Metrikler',
      items: [
        { label: 'Haftalık Set', value: '68 set', delta: '+8%', tone: 'positive' },
        { label: 'Ort. RIR', value: '1.8', sub: 'Hedef: 1-3', tone: 'info' },
      ],
    }),
    '```',
    '',
    '```hx-chart',
    JSON.stringify({
      type: 'bar_chart',
      title: 'Kas Grubu Hacmi',
      subtitle: 'Son 7 gün direkt set',
      unit: 'set',
      targetRange: { min: 10, max: 18, label: 'MAV' },
      items: [
        { label: 'Göğüs', value: 14, tone: 'positive' },
        { label: 'Yan Omuz', value: 7, tone: 'warning' },
      ],
    }),
    '```',
    '',
    '```json',
    JSON.stringify({
      type: 'line_chart',
      title: 'Bench Press e1RM Trendi',
      unit: 'kg',
      tone: 'accent',
      points: [
        { label: 'H1', value: 92.5 },
        { label: 'H2', value: 95 },
        { label: 'H3', value: 97.5 },
      ],
    }),
    '```',
    '',
    '```hx-block',
    JSON.stringify({
      type: 'comparison',
      title: 'Dönem Karşılaştırması',
      leftLabel: 'İlk Ay',
      rightLabel: 'Son Ay',
      rows: [
        { metric: 'Squat e1RM', left: '120 kg', right: '130 kg', delta: '+8.3%', tone: 'positive' },
        { metric: 'Ort. RIR', left: '2.5', right: '1.5', delta: '-1.0', tone: 'warning' },
      ],
    }),
    '```',
    '',
    '```hx-block',
    JSON.stringify({
      type: 'action_plan',
      title: 'Gelecek Hafta Planı',
      items: [
        {
          title: 'Lateral Raise hacmini artır',
          detail: 'Haftaya +3 set ekleyerek 10 sete çık.',
          tag: 'MEV Altı',
          tone: 'warning',
        },
      ],
    }),
    '```',
  ].join('\n');

  const blocks = parseCoachMessage(raw);
  assert.equal(blocks.length, 6);
  assert.equal(blocks[0].type, 'heading');

  const kpi = blocks[1] as KpiRowBlockData;
  assert.equal(kpi.type, 'kpi_row');
  assert.equal(kpi.title, 'Temel Metrikler');
  assert.equal(kpi.items.length, 2);
  assert.equal(kpi.items[0].delta, '+8%');

  const bar = blocks[2] as BarChartBlockData;
  assert.equal(bar.type, 'bar_chart');
  assert.equal(bar.targetRange?.min, 10);
  assert.equal(bar.targetRange?.max, 18);
  assert.equal(bar.items[1].tone, 'warning');

  const line = blocks[3] as LineChartBlockData;
  assert.equal(line.type, 'line_chart');
  assert.equal(line.points.length, 3);
  assert.equal(line.points[2].value, 97.5);

  const comp = blocks[4] as ComparisonBlockData;
  assert.equal(comp.type, 'comparison');
  assert.equal(comp.rows[0].delta, '+8.3%');

  const plan = blocks[5] as ActionPlanBlockData;
  assert.equal(plan.type, 'action_plan');
  assert.equal(plan.items[0].tag, 'MEV Altı');
});

test('parses Markdown tables, headings, lists, callouts, and paragraphs with emojis', () => {
  const raw = [
    '# Ana Başlık 💪',
    '## Alt Başlık',
    '### Detay',
    '',
    'Bu bir **önemli** paragraf ve `e1RM` hesabıdır. 🎯',
    '',
    '| Hareket | İlk e1RM | Son e1RM | Değişim |',
    '| :--- | ---: | ---: | :---: |',
    '| Bench Press | 90 kg | 97.5 kg | +8.3% |',
    '| Barbell Row | 85 kg | 80 kg | -5.9% |',
    '',
    '- Göğüs hacmi **MAV** içinde',
    '* Arka omuz +2 set ister',
    '• Uyku 7.5+ saat tutulmalı',
    '',
    '1. Isınma setlerini koru',
    '2) İlk çalışma setinde `RIR 2` hedefle',
    '',
    '> ⚠️ Sol omuz hassasiyeti nedeniyle incline açısını 30° ile sınırla.',
  ].join('\n');

  const blocks = parseCoachMessage(raw);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[0].level, 1);
  assert.equal(blocks[1].type, 'heading');
  assert.equal(blocks[1].level, 2);
  assert.equal(blocks[2].type, 'heading');
  assert.equal(blocks[2].level, 3);

  assert.equal(blocks[3].type, 'paragraph');
  assert.match(blocks[3].text, /🎯/);

  const table = blocks[4] as RichTableBlock;
  assert.equal(table.type, 'table');
  assert.deepEqual(table.headers, ['Hareket', 'İlk e1RM', 'Son e1RM', 'Değişim']);
  assert.equal(table.rows.length, 2);
  assert.equal(table.rows[0][3], '+8.3%');
  assert.equal(table.rows[1][3], '-5.9%');

  assert.equal(blocks[5].type, 'bullet_list');
  assert.equal(blocks[5].items.length, 3);

  assert.equal(blocks[6].type, 'ordered_list');
  assert.equal(blocks[6].items.length, 2);
  assert.equal(blocks[6].items[0].index, 1);
  assert.equal(blocks[6].items[1].index, 2);

  assert.equal(blocks[7].type, 'callout');
  assert.equal(blocks[7].tone, 'warning');
});

test('handles malformed, incomplete, unsafe-tone, and invalid visual JSON without throwing or leaking raw JSON', () => {
  const raw = [
    'Başlangıç özeti ✅',
    '',
    '```hx-block',
    '{ "type": "kpi_row", "items": [ { "label": "Kırık" ',
    '```',
    '',
    '```hx-chart',
    JSON.stringify({
      type: 'bar_chart',
      title: 'Geçersiz Sayı',
      items: [{ label: 'Göğüs', value: null }],
    }),
    '```',
    '',
    '```json',
    JSON.stringify({
      type: 'unknown_widget',
      items: [1, 2, 3],
    }),
    '```',
    '',
    '```hx-block',
    JSON.stringify({
      type: 'kpi_row',
      items: [],
    }),
    '```',
    '',
    '```hx-block',
    JSON.stringify({
      type: 'kpi_row',
      items: [{ label: 'Toplam Set', value: '16 set', tone: 'hacker-unsafe-tone' }],
    }),
    '```',
    '',
    '```hx-block',
    '{"type":"line_chart","title":"Yarım Kalan',
  ].join('\n');

  const blocks = parseCoachMessage(raw);
  // Only the initial paragraph and the valid kpi_row (with unsafe tone stripped) should survive
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].type, 'paragraph');
  assert.equal(blocks[0].text, 'Başlangıç özeti ✅');

  const validKpi = blocks[1] as KpiRowBlockData;
  assert.equal(validKpi.type, 'kpi_row');
  assert.equal(validKpi.items[0].value, '16 set');
  assert.equal(validKpi.items[0].tone, undefined);
});

test('supports single-point and flat-value line_chart payloads cleanly', () => {
  const raw = [
    '```hx-chart',
    JSON.stringify({
      type: 'line_chart',
      title: 'Tek Nokta Ölçümü',
      unit: 'kg',
      points: [{ label: 'Bugün', value: 82.4 }],
    }),
    '```',
    '',
    '```hx-chart',
    JSON.stringify({
      type: 'line_chart',
      title: 'Sabit Seri',
      points: [
        { label: 'H1', value: 100 },
        { label: 'H2', value: 100 },
      ],
    }),
    '```',
  ].join('\n');

  const blocks = parseCoachMessage(raw);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].type, 'line_chart');
  assert.equal((blocks[0] as LineChartBlockData).points.length, 1);
  assert.equal(blocks[1].type, 'line_chart');
  assert.equal((blocks[1] as LineChartBlockData).points.length, 2);
});

test('streaming parser shows visual placeholder during unclosed hx-block and morphs cleanly when closed', () => {
  const partialRaw = [
    '## 📊 Hacim Özeti',
    '',
    '```hx-block',
    '{"type": "bar_chart", "title": "Haftalık Kas Grubu Seti", "items": [{"label": "Göğüs", "value": 14',
  ].join('\n');

  const partialBlocks = parseCoachMessage(partialRaw, { isStreaming: true });
  assert.equal(partialBlocks.length, 2);
  assert.equal(partialBlocks[0].type, 'heading');
  assert.equal(partialBlocks[1].type, 'visual_placeholder');
  const placeholder = partialBlocks[1] as VisualPlaceholderBlock;
  assert.equal(placeholder.kind, 'bar_chart');
  assert.equal(placeholder.title, 'Haftalık Kas Grubu Seti');
  assert.match(placeholder.label, /Hacim grafiği/);

  // Trailing partial backtick opener should not leak as a text paragraph
  const withTrailingFenceOpener = 'Kısa giriş.\n\n```hx';
  const suppressedBlocks = parseCoachMessage(withTrailingFenceOpener, { isStreaming: true });
  assert.equal(suppressedBlocks.length, 1);
  assert.equal(suppressedBlocks[0].type, 'paragraph');

  // Incomplete trailing Markdown table header/separator shows a table placeholder while streaming
  const incompleteTable = 'Giriş yazısı\n\n| Hareket | e1RM |\n| --- | --- |';
  const tablePendingBlocks = parseCoachMessage(incompleteTable, { isStreaming: true });
  assert.equal(tablePendingBlocks.length, 2);
  assert.equal(tablePendingBlocks[1].type, 'visual_placeholder');
  assert.equal((tablePendingBlocks[1] as VisualPlaceholderBlock).kind, 'table');

  // Once the closing fence arrives, the placeholder becomes a real BarChartBlockData
  const completedRaw = [
    '## 📊 Hacim Özeti',
    '',
    '```hx-block',
    JSON.stringify({
      type: 'bar_chart',
      title: 'Haftalık Kas Grubu Seti',
      unit: 'set',
      items: [{ label: 'Göğüs', value: 14, tone: 'positive' }],
    }),
    '```',
  ].join('\n');

  const completedBlocks = parseCoachMessage(completedRaw, { isStreaming: true });
  assert.equal(completedBlocks.length, 2);
  assert.equal(completedBlocks[1].type, 'bar_chart');
});

test('parses and normalizes program_proposal blocks with compact rest days, weekday mapping, and clamping', () => {
  const raw = [
    'İşte sana özel 2 haftalık program:',
    '',
    '```hx-block',
    JSON.stringify({
      type: 'program_proposal',
      name: '  Üst / Alt Hipertrofi  ',
      duration_weeks: 9,
      summary: 'Öncelikli göğüs ve sırt hacmi.',
      weeks: [
        {
          label: '1. Hafta',
          days: [
            {
              day: 'Pazartesi',
              type: 'Upper A',
              focus: 'Göğüs & Sırt',
              isRest: false,
              exercises: [
                { id: 'incline_db_press', name: 'Incline Dumbbell Press', sets: 25, reps: ' 8-10 ' },
                { name: 'Barbell Row', sets: 0, reps: '' },
                { name: 'Lat Pulldown' },
              ],
            },
            { day: 'Salı', isRest: true },
            {
              day: 'Perşembe',
              type: 'Lower A',
              focus: 'Quadriceps & Hamstring',
              exercises: [{ id: 'back_squat', name: 'Back Squat', sets: 4, reps: 6 }],
            },
          ],
        },
        {
          days: [
            {
              day: 'Friday',
              type: 'Full Body',
              exercises: [{ id: 'rdl', name: 'Romanian Deadlift', sets: 3, reps: '8-12' }],
            },
          ],
        },
      ],
    }),
    '```',
  ].join('\n');

  const blocks = parseCoachMessage(raw);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[1].type, 'program_proposal');

  const proposal = blocks[1] as ProgramProposalBlockData;
  assert.equal(proposal.name, 'Üst / Alt Hipertrofi');
  assert.equal(proposal.duration_weeks, 2);
  assert.equal(proposal.summary, 'Öncelikli göğüs ve sırt hacmi.');
  assert.equal(proposal.weeks.length, 2);

  // Week 1: 7 fixed Turkish weekdays, omitted days filled as rest days
  assert.equal(proposal.weeks[0].days.length, 7);
  assert.deepEqual(
    proposal.weeks[0].days.map((d) => d.day),
    ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
  );

  // Monday exercises clamped & normalized
  const monday = proposal.weeks[0].days[0];
  assert.equal(monday.isRest, false);
  assert.equal(monday.exercises.length, 3);
  assert.deepEqual(monday.exercises[0], {
    id: 'incline_db_press',
    name: 'Incline Dumbbell Press',
    sets: 20,
    reps: '8-10',
  });
  assert.deepEqual(monday.exercises[1], {
    name: 'Barbell Row',
    sets: 1,
    reps: '8-12',
  });
  assert.deepEqual(monday.exercises[2], {
    name: 'Lat Pulldown',
    sets: 3,
    reps: '8-12',
  });

  // Compact Tuesday rest day normalized cleanly + Wednesday auto-filled rest day
  assert.equal(proposal.weeks[0].days[1].isRest, true);
  assert.equal(proposal.weeks[0].days[1].type, 'Dinlenme');
  assert.deepEqual(proposal.weeks[0].days[1].exercises, []);
  assert.equal(proposal.weeks[0].days[2].isRest, true);
  assert.equal(proposal.weeks[0].days[2].day, 'Çarşamba');

  // Week 2: fallback label + English weekday "Friday" mapped to Cuma (index 4)
  assert.equal(proposal.weeks[1].label, '2. Hafta');
  assert.equal(proposal.weeks[1].days[4].day, 'Cuma');
  assert.equal(proposal.weeks[1].days[4].isRest, false);
  assert.equal(proposal.weeks[1].days[4].exercises[0].id, 'rdl');
});

test('streaming parser emits program_proposal placeholder while unclosed', () => {
  const partialRaw = [
    'Program taslağın hazır:',
    '',
    '```hx-block',
    '{"type":"program_proposal","name":"4 Günlük Upper Lower","duration_weeks":2,"weeks":[{"label":"1. Hafta"',
  ].join('\n');

  const blocks = parseCoachMessage(partialRaw, { isStreaming: true });
  assert.equal(blocks.length, 2);
  assert.equal(blocks[1].type, 'visual_placeholder');
  const placeholder = blocks[1] as VisualPlaceholderBlock;
  assert.equal(placeholder.kind, 'program_proposal');
  assert.equal(placeholder.title, '4 Günlük Upper Lower');
  assert.match(placeholder.label, /programı hazırlanıyor/i);
});

test('rejects invalid program_proposal blocks including 0 total exercises', () => {
  assert.equal(normalizeProgramProposalBlock(null), null);
  assert.equal(normalizeProgramProposalBlock({ type: 'program_proposal', name: 'Boş', weeks: [] }), null);

  const zeroExerciseRaw = [
    '```hx-block',
    JSON.stringify({
      type: 'program_proposal',
      name: 'Sadece Dinlenme',
      duration_weeks: 1,
      weeks: [
        {
          label: '1. Hafta',
          days: [
            { day: 'Pazartesi', isRest: true },
            { day: 'Salı', isRest: false, exercises: [{ name: '   ' }] },
          ],
        },
      ],
    }),
    '```',
  ].join('\n');

  const blocks = parseCoachMessage(zeroExerciseRaw);
  assert.equal(blocks.length, 0);
});

test('buildProgramProposalFingerprint matches identically between ProgramProposalBlockData and ExpertRecommendation', () => {
  const proposal = normalizeProgramProposalBlock({
    type: 'program_proposal',
    name: '  İtiş Çekiş Bacak (PPL)  ',
    duration_weeks: 2,
    weeks: [
      {
        label: '1. Hafta',
        days: [
          {
            day: 'Pazartesi',
            type: 'Push',
            focus: 'Göğüs, Omuz',
            isRest: false,
            exercises: [
              { id: 'bench_press', name: 'Bench Press', sets: 4, reps: '6-8' },
              { name: 'Lateral Raise', sets: 3, reps: '12-15' },
            ],
          },
          { day: 'Salı', isRest: true },
        ],
      },
      {
        label: '2. Hafta',
        days: [
          {
            day: 'Çarşamba',
            type: 'Pull',
            exercises: [{ id: 'pull_up', name: 'Pull Up', sets: 3, reps: '8-10' }],
          },
        ],
      },
    ],
  });
  assert.ok(proposal);

  const persistedRecommendation: ExpertRecommendation = {
    name: 'İtiş Çekiş Bacak (PPL)',
    duration_weeks: 2,
    days_per_week: 2,
    generated_at: '2026-12-09T00:00:00Z',
    weeks: [
      {
        label: '1. Hafta',
        days: [
          {
            day_id: 'week-1-day-1',
            slot_id: 'week-1-day-1',
            content_id: 'week-1-content-1',
            day: 'Pazartesi',
            type: 'Push',
            focus: 'Göğüs, Omuz',
            isRest: false,
            exercises: [
              {
                id: 'bench_press',
                exercise_id: 'bench_press',
                name: 'Bench Press',
                exercise_name: 'Bench Press',
                sets: '4' as unknown as number,
                reps: '6-8',
              },
              {
                id: 'lateral_raise',
                exercise_id: 'lateral_raise',
                name: 'Lateral Raise',
                sets: 3,
                reps: '12-15',
              },
            ],
          },
          { day: 'Salı', type: 'Rest Day', focus: 'Toparlanma', isRest: true, exercises: [] },
          { day: 'Çarşamba', type: 'Rest Day', isRest: true, exercises: [] },
          { day: 'Perşembe', type: 'Rest Day', isRest: true, exercises: [] },
          { day: 'Cuma', type: 'Rest Day', isRest: true, exercises: [] },
          { day: 'Cumartesi', type: 'Rest Day', isRest: true, exercises: [] },
          { day: 'Pazar', type: 'Rest Day', isRest: true, exercises: [] },
        ],
      },
      {
        label: '2. Hafta',
        days: [
          { day: 'Pazartesi', type: 'Rest Day', isRest: true, exercises: [] },
          { day: 'Salı', type: 'Rest Day', isRest: true, exercises: [] },
          {
            day: 'Çarşamba',
            type: 'Pull',
            isRest: false,
            exercises: [{ id: 'pull_up', name: 'Pull Up', sets: 3, reps: '8-10' }],
          },
          { day: 'Perşembe', type: 'Rest Day', isRest: true, exercises: [] },
          { day: 'Cuma', type: 'Rest Day', isRest: true, exercises: [] },
          { day: 'Cumartesi', type: 'Rest Day', isRest: true, exercises: [] },
          { day: 'Pazar', type: 'Rest Day', isRest: true, exercises: [] },
        ],
      },
    ],
  };

  const fpProposal = buildProgramProposalFingerprint(proposal);
  const fpPersisted = buildProgramProposalFingerprint(persistedRecommendation);
  assert.ok(fpProposal.length > 0);
  assert.equal(fpProposal, fpPersisted);

  // Modifying sets, reps, or exercise changes the fingerprint
  const modifiedRec: ExpertRecommendation = {
    ...persistedRecommendation,
    weeks: [
      {
        ...persistedRecommendation.weeks[0],
        days: persistedRecommendation.weeks[0].days.map((d, idx) =>
          idx === 0
            ? {
                ...d,
                exercises: [
                  { id: 'bench_press', name: 'Bench Press', sets: 5, reps: '6-8' },
                  { id: 'lateral_raise', name: 'Lateral Raise', sets: 3, reps: '12-15' },
                ],
              }
            : d
        ),
      },
      persistedRecommendation.weeks[1],
    ],
  };
  assert.notEqual(buildProgramProposalFingerprint(modifiedRec), fpProposal);
  assert.equal(buildProgramProposalFingerprint(null), '');
  assert.equal(buildProgramProposalFingerprint(undefined), '');
});
