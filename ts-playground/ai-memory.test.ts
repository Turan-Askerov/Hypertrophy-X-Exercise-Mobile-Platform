import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildUserTrainingContext,
  formatTrainingContextForPrompt,
} from '../src/lib/ai-context-builder.ts';
import {
  extractCoachMemoryOperations,
  filterMemoriesForPrompt,
} from '../src/lib/ai-memory.ts';
import { parseCoachMessage } from '../src/lib/ai-rich-message.ts';
import { buildCoachSystemPrompt } from '../src/lib/ai-skills.ts';
import type { AIMemoryItem, ExpertDataState } from '../src/types/expert.ts';
import type { Workout } from '../src/types/workout.ts';

function isoDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function makeMinimalExpertData(): ExpertDataState {
  return {
    success: true,
    user: { id: 1, username: 'atlet' },
    gyms: [{ id: 'g1', name: 'Lab', equipment: ['cable', 'dumbbell'], is_default: true }],
    preferred_equipment: ['cable', 'dumbbell'],
    preferred_exercise_ids: [],
    avoid_exercise_ids: [],
    default_gym_id: 'g1',
    default_gym_name: 'Lab',
    equipment_source: 'custom',
    equipment_source_label: 'Özel',
    target_muscles: { primary_goal: 'hypertrophy', priority_muscles: ['Sırt'] },
    catalog: {
      primary_goals: { hypertrophy: 'Maksimum Hipertrofi' },
      detailed_muscles: [],
      gym_equipment: [
        { id: 'cable', label: 'Kablo', group: 'Makine' },
        { id: 'dumbbell', label: 'Dambıl', group: 'Serbest' },
      ],
      exercise_preferences: [],
      max_priority_muscles: 3,
    },
    injuries: [],
    doms_daily: {},
  };
}

test('extractCoachMemoryOperations extracts valid ops, strips hx-memory fences, and handles malformed JSON', () => {
  const raw = [
    '## ✅ Teknik Düzeltme Kaydedildi',
    '',
    'Lat Pulldown ağırlığını kontrollü forma geçmek için 30 kg seviyesine çekmen çok doğru bir adım.',
    '',
    '```hx-block',
    JSON.stringify({
      type: 'kpi_row',
      items: [{ label: 'Yeni Baz', value: '30 kg x 10', tone: 'positive' }],
    }),
    '```',
    '',
    '```hx-memory',
    JSON.stringify({
      operations: [
        {
          action: 'upsert',
          category: 'form_reset',
          exercise_name: 'Lat Pulldown',
          muscle_group: 'Sırt',
          effective_from: '2026-12-01',
          summary: 'Form düzeltildi: 50 kg yerine 30 kg yeni baz alındı.',
        },
        {
          action: 'archive',
          category: 'preference',
          target_id: 'mem-old123',
        },
      ],
    }),
    '```',
  ].join('\n');

  const extracted = extractCoachMemoryOperations(raw);
  assert.doesNotMatch(extracted.cleanedContent, /hx-memory/);
  assert.doesNotMatch(extracted.cleanedContent, /mem-old123/);
  assert.match(extracted.cleanedContent, /hx-block/);
  assert.match(extracted.cleanedContent, /Teknik Düzeltme Kaydedildi/);
  assert.equal(extracted.operations.length, 2);
  assert.equal(extracted.operations[0].action, 'upsert');
  assert.equal(extracted.operations[0].category, 'form_reset');
  assert.equal(extracted.operations[0].exercise_name, 'Lat Pulldown');
  assert.equal(extracted.operations[1].action, 'archive');
  assert.equal(extracted.operations[1].target_id, 'mem-old123');

  // Malformed JSON still strips the fence cleanly without throwing
  const broken = 'Özet metin\n\n```hx-memory\n{broken json\n```';
  const brokenRes = extractCoachMemoryOperations(broken);
  assert.equal(brokenRes.cleanedContent, 'Özet metin');
  assert.deepEqual(brokenRes.operations, []);
});

test('parseCoachMessage hides hx-memory during both streaming and finished states', () => {
  const streamingUnclosed =
    'Harika bir teknik karar! 💪\n\n```hx-memory\n{"operations":[{"action":"upsert","category":"form_reset"';
  const streamBlocks = parseCoachMessage(streamingUnclosed, { isStreaming: true });
  assert.equal(streamBlocks.length, 1);
  assert.equal(streamBlocks[0].type, 'paragraph');

  const completed =
    'Harika bir teknik karar! 💪\n\n```hx-memory\n{"operations":[{"action":"upsert","category":"form_reset","summary":"Test"}]}\n```';
  const finalBlocks = parseCoachMessage(completed, { isStreaming: false });
  assert.equal(finalBlocks.length, 1);
  assert.equal(finalBlocks[0].type, 'paragraph');
});

test('form_reset memory resets exercise progression baseline (50 kg -> 30 kg -> 35 kg shows positive progress)', () => {
  const resetDate = isoDaysAgo(10);
  const workouts: Workout[] = [
    // Old sloppy form before reset: 50 kg x 10 -> e1RM 66.7
    {
      id: 1,
      user_id: 1,
      date: isoDaysAgo(25),
      session_type: 'Pull',
      total_volume: 500,
      exercises: [
        {
          exercise_id: 'lat',
          exercise_name: 'Lat Pulldown',
          muscle_group: 'Sırt',
          is_bodyweight: false,
          sets_data: [{ weight_kg: 50, reps: 10, rir: 1 }],
        },
      ],
    },
    // First clean-form workout on reset date: 30 kg x 10 -> e1RM 40.0
    {
      id: 2,
      user_id: 1,
      date: resetDate,
      session_type: 'Pull',
      total_volume: 300,
      exercises: [
        {
          exercise_id: 'lat',
          exercise_name: 'Lat Pulldown',
          muscle_group: 'Sırt',
          is_bodyweight: false,
          sets_data: [{ weight_kg: 30, reps: 10, rir: 2 }],
        },
      ],
    },
    // Recent clean-form workout: 35 kg x 10 -> e1RM 46.7 (+16.8% over clean baseline!)
    {
      id: 3,
      user_id: 1,
      date: isoDaysAgo(2),
      session_type: 'Pull',
      total_volume: 350,
      exercises: [
        {
          exercise_id: 'lat',
          exercise_name: 'Lat Pulldown',
          muscle_group: 'Sırt',
          is_bodyweight: false,
          sets_data: [{ weight_kg: 35, reps: 10, rir: 2 }],
        },
      ],
    },
  ];

  const memories: AIMemoryItem[] = [
    {
      id: 'mem-lat1',
      category: 'form_reset',
      exercise_name: 'Lat Pulldown',
      muscle_group: 'Sırt',
      summary: 'Hareket tekniği düzeltildiği için 50 kg yerine 30 kg yeni baz alındı.',
      effective_from: resetDate,
      source: 'auto',
      status: 'active',
      created_at: '2026-12-07T00:00:00Z',
      updated_at: '2026-12-07T00:00:00Z',
    },
    {
      id: 'mem-inj1',
      category: 'injury_context',
      exercise_name: '',
      muscle_group: 'Sol Omuz',
      summary: 'Derin dips sol önde gerginlik yapıyor.',
      effective_from: '',
      source: 'manual',
      status: 'active',
      created_at: '2026-12-07T00:00:00Z',
      updated_at: '2026-12-07T00:00:00Z',
    },
  ];

  const ctx = buildUserTrainingContext(makeMinimalExpertData(), workouts, {
    range: '3months',
    includeHealth: true,
    memoryEnabled: true,
    personalProfileNotes: 'Sabah 07:00 çalışıyorum.',
    athleteProfile: {
      training_time: 'Sabah',
      session_duration: '60 dk',
      sleep_tempo: 'Düzenli (7-9 sa)',
      training_styles: ['Dengeli (8-12)', 'Serbest Ağırlık'],
    },
    memories,
  });

  const lat = ctx.training_summary.top_exercises.find((e) => e.exercise_name === 'Lat Pulldown');
  assert.ok(lat);
  assert.equal(lat.sessions_count, 2);
  assert.equal(lat.first_e1rm_kg, 40);
  assert.equal(lat.latest_e1rm_kg, 46.7);
  assert.ok((lat.e1rm_delta_pct ?? 0) > 15, `Expected positive delta from clean baseline, got ${lat.e1rm_delta_pct}`);
  assert.equal(lat.form_reset_from, resetDate);
  assert.equal(lat.pre_reset_best_e1rm_kg, 66.7);

  const promptText = formatTrainingContextForPrompt(ctx);
  assert.match(promptText, /Kalıcı Koç Hafızası & Kişisel Sporcu Notları/);
  assert.match(promptText, /Tercih Edilen Antrenman Saati: Sabah/);
  assert.match(promptText, /Hedef Seans Süresi: 60 dk/);
  assert.match(promptText, /Antrenman Tarzı: Dengeli \(8-12\), Serbest Ağırlık/);
  assert.match(promptText, /Sabah 07:00 çalışıyorum/);
  assert.match(promptText, /\[Form Reset:/);

  // includeHealth=false strips injury_context memories too
  const filteredNoHealth = filterMemoriesForPrompt(memories, {
    memoryEnabled: true,
    includeHealth: false,
  });
  assert.equal(filteredNoHealth.length, 1);
  assert.equal(filteredNoHealth[0].id, 'mem-lat1');

  // System prompt respects memoryEnabled and coachInstructions
  const fullSysPrompt = buildCoachSystemPrompt({
    userContextText: promptText,
    memoryEnabled: true,
    coachInstructions: 'Önce 2 cümle özet ver.',
  });
  assert.match(fullSysPrompt, /KULLANICININ ÖZEL KOÇ TALİMATLARI/);
  assert.match(fullSysPrompt, /Önce 2 cümle özet ver/);
  assert.match(fullSysPrompt, /hx-memory/);

  const disabledSysPrompt = buildCoachSystemPrompt({
    memoryEnabled: false,
    coachInstructions: '',
  });
  assert.doesNotMatch(disabledSysPrompt, /hx-memory/);
});
