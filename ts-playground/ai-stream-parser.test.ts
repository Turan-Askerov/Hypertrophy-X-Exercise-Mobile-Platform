import assert from 'node:assert/strict';
import test from 'node:test';

import {
  advanceStreamRevealCursor,
  buildThinkingStages,
  createSseEventDecoder,
  extractProviderStreamDelta,
} from '../src/lib/ai-stream-parser.ts';

test('createSseEventDecoder handles split chunks, CRLF, comments, multi-line data, and flush', () => {
  const decoder = createSseEventDecoder();

  const out1 = decoder.push(': keepalive comment\r\n');
  assert.deepEqual(out1, []);

  // Split right in the middle of JSON across two chunks
  const out2 = decoder.push('event: message\r\ndata: {"hello":');
  assert.deepEqual(out2, []);

  const out3 = decoder.push('"world"}\r\n\r\ndata: line1\n');
  assert.deepEqual(out3, ['{"hello":"world"}']);

  // Second line of multi-line data + boundary
  const out4 = decoder.push('data: line2\n\n');
  assert.deepEqual(out4, ['line1\nline2']);

  // Trailing unterminated event flushed cleanly at EOF
  const out5 = decoder.push('data: [DONE]');
  assert.deepEqual(out5, []);
  assert.deepEqual(decoder.flush(), ['[DONE]']);
  assert.deepEqual(decoder.flush(), []);
});

test('extractProviderStreamDelta parses Gemini normal text, Gemini thoughts, and API errors', () => {
  const thoughtRes = extractProviderStreamDelta(
    'gemini',
    JSON.stringify({
      candidates: [
        {
          content: {
            parts: [{ thought: true, text: 'MEV eşiklerini tarıyorum...' }],
          },
        },
      ],
    })
  );
  assert.equal(thoughtRes.thoughtDelta, 'MEV eşiklerini tarıyorum...');
  assert.equal(thoughtRes.delta, undefined);

  const mixedRes = extractProviderStreamDelta(
    'gemini',
    JSON.stringify({
      candidates: [
        {
          content: {
            parts: [
              { thought: true, text: 'iç analiz ' },
              { text: '## 📊 Hacim ' },
              { text: 'Özeti' },
            ],
          },
        },
      ],
    })
  );
  assert.equal(mixedRes.thoughtDelta, 'iç analiz ');
  assert.equal(mixedRes.delta, '## 📊 Hacim Özeti');

  const errRes = extractProviderStreamDelta(
    'gemini',
    JSON.stringify({ error: { message: 'API key invalid' } })
  );
  assert.equal(errRes.error, 'API key invalid');
});

test('extractProviderStreamDelta parses OpenAI and Anthropic SSE payloads including DONE and errors', () => {
  assert.deepEqual(
    extractProviderStreamDelta(
      'openai',
      JSON.stringify({ choices: [{ delta: { content: 'Merhaba ' } }] })
    ),
    { delta: 'Merhaba ' }
  );
  assert.deepEqual(extractProviderStreamDelta('openai', '[DONE]'), { done: true });

  assert.deepEqual(
    extractProviderStreamDelta(
      'anthropic',
      JSON.stringify({
        type: 'content_block_delta',
        delta: { type: 'text_delta', text: 'Göğüs hacmin ' },
      })
    ),
    { delta: 'Göğüs hacmin ' }
  );
  assert.deepEqual(
    extractProviderStreamDelta(
      'anthropic',
      JSON.stringify({
        type: 'content_block_delta',
        delta: { type: 'thinking_delta', thinking: 'Düşünüyor' },
      })
    ),
    { thoughtDelta: 'Düşünüyor' }
  );
  assert.deepEqual(
    extractProviderStreamDelta('anthropic', JSON.stringify({ type: 'message_stop' })),
    { done: true }
  );
  assert.deepEqual(
    extractProviderStreamDelta(
      'anthropic',
      JSON.stringify({ type: 'error', error: { message: 'Overloaded' } })
    ),
    { error: 'Overloaded' }
  );
});

test('buildThinkingStages adapts to prompt intent, analysis range, and health toggle', () => {
  const volumeStages = buildThinkingStages({
    prompt: 'Kas gruplarımın MEV/MAV hacim analizini çıkar',
    analysisRange: '3months',
    includeHealth: true,
  });
  assert.ok(volumeStages.length >= 3);
  assert.match(volumeStages[0].detail, /Son 3 aylık/);
  assert.ok(volumeStages.some((s) => s.sourceIcon === 'volume'));
  assert.equal(volumeStages[volumeStages.length - 1].sourceIcon, 'visual');

  const recoveryHiddenHealth = buildThinkingStages({
    prompt: 'Deload ve ağrı durumum nasıl?',
    analysisRange: 'yearly',
    includeHealth: false,
  });
  assert.match(recoveryHiddenHealth[0].detail, /Son 1 yıllık/);
  const joinedHidden = recoveryHiddenHealth.map((s) => `${s.detail} ${s.sourceLabel}`).join(' ');
  assert.doesNotMatch(joinedHidden, /Sakatlık & Toparlanma/);

  const recoveryWithHealth = buildThinkingStages({
    prompt: 'Deload ve sakatlık durumum nasıl?',
    analysisRange: 'all',
    includeHealth: true,
  });
  assert.match(recoveryWithHealth[0].detail, /Tüm geçmiş/);
  assert.ok(recoveryWithHealth.some((s) => s.sourceIcon === 'health'));

  const hiddenNutritionStages = buildThinkingStages({
    prompt: 'Beslenme ve protein analizimi yap, genel toparlanma nasıl?',
    analysisRange: '3months',
    includeHealth: false,
    includeNutrition: false,
  });
  assert.ok(!hiddenNutritionStages.some((s) => s.sourceIcon === 'nutrition'));
  assert.ok(hiddenNutritionStages.some((s) => s.sourceLabel === 'Toparlanma & Yorgunluk'));

  const generalHiddenNutritionStages = buildThinkingStages({
    prompt: 'Genel hipertrofi gidişatımı yorumla',
    analysisRange: '3months',
    includeHealth: false,
    includeNutrition: false,
  });
  assert.ok(!generalHiddenNutritionStages.some((s) => s.sourceIcon === 'nutrition'));
  assert.ok(generalHiddenNutritionStages.some((s) => s.sourceLabel === 'Toparlanma & RIR'));
});

test('advanceStreamRevealCursor paces words evenly across 60Hz and 120Hz and skips hx-memory fast', () => {
  const sampleProse =
    'Göğüs antrenmanların ideal gelişim aralığında ilerliyor ve haftalık set hacmin dengeli görünüyor.';

  // Simulate 500ms at 120Hz (60 frames of 8.33ms) vs 500ms at 60Hz (30 frames of 16.67ms)
  let len120 = 0;
  let budget120 = 0;
  for (let i = 0; i < 60; i += 1) {
    const res = advanceStreamRevealCursor({
      target: sampleProse,
      displayedLen: len120,
      dtMs: 8.33,
      isStreamDone: false,
      carryBudget: budget120,
    });
    len120 = res.nextLen;
    budget120 = res.nextCarryBudget;
  }

  let len60 = 0;
  let budget60 = 0;
  for (let i = 0; i < 30; i += 1) {
    const res = advanceStreamRevealCursor({
      target: sampleProse,
      displayedLen: len60,
      dtMs: 16.67,
      isStreamDone: false,
      carryBudget: budget60,
    });
    len60 = res.nextLen;
    budget60 = res.nextCarryBudget;
  }

  // Both should reveal roughly ~85-95 chars in 500ms (~185 chars/sec), completely frame-rate independent
  assert.ok(Math.abs(len120 - len60) <= 16, `120Hz (${len120}) and 60Hz (${len60}) should stay synced`);
  assert.ok(len120 >= 65 && len120 <= sampleProse.length);

  // Inside ```hx-memory fence skips immediately to the end without waiting
  const withHiddenMem =
    'Özet tamam.\n```hx-memory\n{"operations":[{"action":"upsert","category":"preference","summary":"Sabah çalışıyor"}]}\n```';
  const fenceStart = withHiddenMem.indexOf('```hx-memory') + '```hx-memory\n{"op'.length;
  const memRes = advanceStreamRevealCursor({
    target: withHiddenMem,
    displayedLen: fenceStart,
    dtMs: 8.33,
    isStreamDone: false,
    carryBudget: 0,
  });
  assert.equal(memRes.nextLen, withHiddenMem.length);
});
