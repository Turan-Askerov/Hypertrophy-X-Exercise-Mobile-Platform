/**
 * Pure TypeScript SSE stream parser & context-aware thinking stage builder
 * for the Hypertrophy-X AI Coach.
 *
 * Intentionally has zero React Native / Expo imports so `node --test` can
 * execute directly against this module without a bundler.
 */

import type { AIAnalysisRangeOption } from './ai-chat-state.ts';
import { fastLowerTR } from './tr-text.ts';

export type AIStreamProviderId = 'gemini' | 'openai' | 'anthropic';

export interface SseEventDecoder {
  push: (chunk: string) => string[];
  flush: () => string[];
}

export interface StreamDeltaResult {
  delta?: string;
  thoughtDelta?: string;
  done?: boolean;
  error?: string;
}

export type ThinkingSourceIcon =
  | 'engine'
  | 'volume'
  | 'trend'
  | 'nutrition'
  | 'health'
  | 'visual';

export interface ThinkingStage {
  headline: string;
  detail: string;
  sourceLabel: string;
  sourceIcon: ThinkingSourceIcon;
}

export interface BuildThinkingStagesParams {
  prompt: string;
  analysisRange: AIAnalysisRangeOption;
  includeHealth: boolean;
  includeNutrition?: boolean;
  appLanguage?: string;
}

/**
 * Decodes chunked Server-Sent Events (`data: ...` payloads separated by blank lines).
 * Handles CRLF, mid-line chunk boundaries, comment lines (`: ...`), and multi-line `data:` blocks.
 */
export function createSseEventDecoder(): SseEventDecoder {
  let lineBuffer = '';
  let dataLines: string[] = [];

  const emitEvent = (): string | null => {
    if (dataLines.length === 0) return null;
    const payload = dataLines.join('\n');
    dataLines = [];
    return payload;
  };

  const processLine = (rawLine: string): string | null => {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
    if (line === '') {
      return emitEvent();
    }
    if (line.startsWith(':')) {
      return null;
    }
    if (line.startsWith('data:')) {
      const value = line.slice(5);
      dataLines.push(value.startsWith(' ') ? value.slice(1) : value);
    }
    return null;
  };

  return {
    push(chunk: string): string[] {
      if (!chunk) return [];
      lineBuffer += chunk;
      const events: string[] = [];

      let newlineIdx = lineBuffer.indexOf('\n');
      while (newlineIdx !== -1) {
        const line = lineBuffer.slice(0, newlineIdx);
        lineBuffer = lineBuffer.slice(newlineIdx + 1);
        const evt = processLine(line);
        if (evt !== null) events.push(evt);
        newlineIdx = lineBuffer.indexOf('\n');
      }

      return events;
    },

    flush(): string[] {
      const events: string[] = [];
      if (lineBuffer.length > 0) {
        const lastLine = lineBuffer;
        lineBuffer = '';
        const evt = processLine(lastLine);
        if (evt !== null) events.push(evt);
      }
      const trailing = emitEvent();
      if (trailing !== null) events.push(trailing);
      return events;
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Extracts streamed text delta, thinking delta, completion, or API error
 * from a single SSE `data:` payload for Gemini, OpenAI, or Anthropic.
 */
export function extractProviderStreamDelta(
  provider: AIStreamProviderId,
  payload: string
): StreamDeltaResult {
  const trimmed = payload.trim();
  if (!trimmed) return {};

  if (trimmed === '[DONE]') {
    return { done: true };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {};
  }

  if (!isRecord(parsed)) return {};

  if (isRecord(parsed.error) && typeof parsed.error.message === 'string') {
    return { error: parsed.error.message };
  }

  if (provider === 'gemini') {
    const candidates = Array.isArray(parsed.candidates) ? parsed.candidates : [];
    const first = candidates[0];
    if (!isRecord(first) || !isRecord(first.content)) return {};
    const parts = Array.isArray(first.content.parts) ? first.content.parts : [];

    let textDelta = '';
    let thoughtDelta = '';

    for (const part of parts) {
      if (!isRecord(part) || typeof part.text !== 'string') continue;
      if (part.thought === true) {
        thoughtDelta += part.text;
      } else {
        textDelta += part.text;
      }
    }

    const result: StreamDeltaResult = {};
    if (textDelta.length > 0) result.delta = textDelta;
    if (thoughtDelta.length > 0) result.thoughtDelta = thoughtDelta;
    return result;
  }

  if (provider === 'openai') {
    const choices = Array.isArray(parsed.choices) ? parsed.choices : [];
    const first = choices[0];
    if (!isRecord(first)) return {};
    const deltaObj = isRecord(first.delta) ? first.delta : null;
    if (deltaObj && typeof deltaObj.content === 'string' && deltaObj.content.length > 0) {
      return { delta: deltaObj.content };
    }
    return {};
  }

  // Anthropic SSE events
  const eventType = typeof parsed.type === 'string' ? parsed.type : '';
  if (eventType === 'message_stop') {
    return { done: true };
  }
  if (eventType === 'error') {
    const msg =
      isRecord(parsed.error) && typeof parsed.error.message === 'string'
        ? parsed.error.message
        : 'Anthropic akış hatası oluştu.';
    return { error: msg };
  }
  if (eventType === 'content_block_delta' && isRecord(parsed.delta)) {
    const deltaType = typeof parsed.delta.type === 'string' ? parsed.delta.type : '';
    if (deltaType === 'text_delta' && typeof parsed.delta.text === 'string' && parsed.delta.text.length > 0) {
      return { delta: parsed.delta.text };
    }
    if (
      deltaType === 'thinking_delta' &&
      typeof parsed.delta.thinking === 'string' &&
      parsed.delta.thinking.length > 0
    ) {
      return { thoughtDelta: parsed.delta.thinking };
    }
  }

  return {};
}

function getRangePhrase(range: AIAnalysisRangeOption): string {
  switch (range) {
    case '3months':
      return 'Son 3 aylık';
    case 'yearly':
      return 'Son 1 yıllık';
    case 'all':
      return 'Tüm geçmiş';
  }
}

/**
 * Generates Gemini-style dynamic thinking stages tailored to the user's question,
 * selected training window, and health-data privacy toggle.
 */
export function buildThinkingStages({
  prompt,
  analysisRange,
  includeHealth,
  includeNutrition = true,
  appLanguage = 'tr',
}: BuildThinkingStagesParams): ThinkingStage[] {
  void appLanguage;
  const q = fastLowerTR(prompt);
  const rangePhrase = getRangePhrase(analysisRange);

  const isVolume =
    /hacim|set\b|mev|mav|mrv|eksik|bölge|bolge|kas grub|göğüs|gogus|sırt|sirt|omuz|bacak|kol/.test(
      q
    );
  const isStrengthOrPlateau =
    /e1rm|plato|güç|guc|duraklama|progressive|overload|progresyon|ağırlık|agirlik|tekrar|rir|rpe|rekor|pr\b/.test(
      q
    );
  const isNutrition =
    /beslen|kalori|protein|karb|yağ\b|yag\b|kilo|ağırlığım|agirligim|kütle|kutle|makro|uyum/.test(
      q
    );
  const isRecoveryOrInjury =
    /deload|toparlan|yorgun|doms|ağrı|agri|sakat|eklem|dinlen|uyku/.test(q);

  const stages: ThinkingStage[] = [
    {
      headline: 'Antrenman geçmişin taranıyor...',
      detail: `${rangePhrase} antrenman kayıtların, set dağılımın ve ağırlık geçmişin inceleniyor`,
      sourceLabel: 'Antrenman Veri Motoru',
      sourceIcon: 'engine',
    },
  ];

  if (isVolume) {
    stages.push({
      headline: 'Kas grubu set dengesi kontrol ediliyor...',
      detail: `${rangePhrase} haftalık set sayıların ideal gelişim aralıklarıyla karşılaştırılıyor`,
      sourceLabel: 'Haftalık Set Dengesi',
      sourceIcon: 'volume',
    });
  }

  if (isStrengthOrPlateau) {
    stages.push({
      headline: 'Güç gelişimi ve duraklamalar inceleniyor...',
      detail: `${rangePhrase} tahmini maksimum güç eğrilerin, set zorluğun ve artış hızın ölçülüyor`,
      sourceLabel: 'Güç Gelişimi & Trend',
      sourceIcon: 'trend',
    });
  }

  if (isNutrition && includeNutrition) {
    stages.push({
      headline: 'Beslenme ve kas gelişimi uyumu değerlendiriliyor...',
      detail: 'Günlük protein, kalori dengesi ve kilo değişimin antrenman yoğunluğunla eşleştiriliyor',
      sourceLabel: 'Beslenme & Enerji',
      sourceIcon: 'nutrition',
    });
  }

  if (isRecoveryOrInjury) {
    stages.push({
      headline: 'Toparlanma ve yorgunluk sinyalleri kontrol ediliyor...',
      detail: includeHealth
        ? 'Performans düşüşleri, aktif hassasiyetler ve kas ağrısı kayıtların birlikte değerlendiriliyor'
        : 'Performans düşüşleri, set yoğunluğu ve yorgunluk işaretlerin üzerinden dinlenme ihtiyacın ölçülüyor',
      sourceLabel: includeHealth ? 'Sakatlık & Toparlanma' : 'Toparlanma & Yorgunluk',
      sourceIcon: includeHealth ? 'health' : 'trend',
    });
  }

  // Fill balanced stages when prompt is broad (e.g. "Hızlı Analiz" or general question)
  if (stages.length === 1) {
    stages.push({
      headline: 'Set dengesi ve güç artışı kıyaslanıyor...',
      detail: `${rangePhrase} kas grubu setlerin ile hareket bazlı ağırlık değişimlerin bir araya getiriliyor`,
      sourceLabel: 'Hacim & Güç Analizi',
      sourceIcon: 'volume',
    });
    if (includeHealth) {
      stages.push({
        headline: 'Ekipman ve hassasiyet kayıtları doğrulanıyor...',
        detail: 'Salondaki ekipmanların, aktif sakatlıkların ve güncel toparlanma durumun kontrol ediliyor',
        sourceLabel: 'Ekipman & Sağlık Verisi',
        sourceIcon: 'health',
      });
    } else if (includeNutrition) {
      stages.push({
        headline: 'Toparlanma ve beslenme uyumu inceleniyor...',
        detail: 'Günlük protein/kalori ortalamaların ile vücut ağırlığı trendin antrenman yükünle eşleştiriliyor',
        sourceLabel: 'Beslenme & Toparlanma',
        sourceIcon: 'nutrition',
      });
    } else {
      stages.push({
        headline: 'Toparlanma ve set zorluğu inceleniyor...',
        detail: 'Set zorluğu ortalamaların, antrenman yoğunluğun ve kilo trendin üzerinden yük dengesi ölçülüyor',
        sourceLabel: 'Toparlanma & RIR',
        sourceIcon: 'trend',
      });
    }
  }

  stages.push({
    headline: 'Anlaşılır grafik ve aksiyon planı hazırlanıyor...',
    detail: 'Sonuçlar sade açıklamalar, görsel grafikler ve sıradaki adım önerilerine dönüştürülüyor',
    sourceLabel: 'Görsel Koç Sentezi',
    sourceIcon: 'visual',
  });

  return stages;
}

export interface AdvanceStreamRevealParams {
  target: string;
  displayedLen: number;
  dtMs: number;
  isStreamDone: boolean;
  carryBudget: number;
}

/**
 * Time-based, frame-rate-independent word-by-word stream pacer.
 * Ensures 60Hz, 90Hz, and 120Hz displays glide at the exact same calm reading pace
 * (~185 chars/sec for prose) while fast-forwarding structured fences (`hx-block`) and
 * instantly skipping hidden `hx-memory` fences.
 */
export function advanceStreamRevealCursor({
  target,
  displayedLen,
  dtMs,
  isStreamDone,
  carryBudget,
}: AdvanceStreamRevealParams): { nextLen: number; nextCarryBudget: number } {
  const backlog = target.length - displayedLen;
  if (backlog <= 0) {
    return { nextLen: displayedLen, nextCarryBudget: 0 };
  }

  const clampedDt = Math.max(4, Math.min(48, Number.isFinite(dtMs) ? dtMs : 16.6));
  const soFar = target.slice(0, displayedLen);

  // Detect active fenced block
  const lastFenceIdx = soFar.lastIndexOf('```');
  let insideVisualFence = false;
  let insideMemoryFence = false;

  if (lastFenceIdx !== -1) {
    const lineStart = soFar.lastIndexOf('\n', lastFenceIdx) + 1;
    const isOpening = (soFar.match(/(?:^|\n)```/g)?.length ?? 0) % 2 === 1;
    if (isOpening) {
      const tagLine = target
        .slice(lineStart, target.indexOf('\n', lastFenceIdx) === -1 ? target.length : target.indexOf('\n', lastFenceIdx))
        .trim()
        .toLowerCase();
      if (tagLine.startsWith('```hx-memory')) {
        insideMemoryFence = true;
      } else {
        insideVisualFence = true;
      }
    }
  }

  // Never waste visible time on hidden ```hx-memory blocks
  if (insideMemoryFence) {
    const closeIdx = target.indexOf('\n```', displayedLen);
    if (closeIdx !== -1) {
      return { nextLen: Math.min(target.length, closeIdx + 4), nextCarryBudget: 0 };
    }
    if (isStreamDone) {
      return { nextLen: target.length, nextCarryBudget: 0 };
    }
    return { nextLen: target.length, nextCarryBudget: 0 };
  }

  // If the trailing hidden hx-memory block hasn't started displaying yet and stream is done, finish cleanly
  if (isStreamDone && backlog <= 12) {
    return { nextLen: target.length, nextCarryBudget: 0 };
  }

  const charsPerSec = insideVisualFence
    ? 760
    : backlog > 650
      ? 280
      : isStreamDone && backlog > 220
        ? 250
        : 185;

  const updatedBudget = carryBudget + (charsPerSec * clampedDt) / 1000;
  if (updatedBudget < 1 && !(isStreamDone && backlog <= 16)) {
    return { nextLen: displayedLen, nextCarryBudget: updatedBudget };
  }

  const wholeSteps = Math.max(1, Math.floor(updatedBudget));
  let candidateLen = Math.min(target.length, displayedLen + wholeSteps);

  if (insideVisualFence) {
    // Allow closing fence to snap in as soon as its closing ``` arrives
    const closeFence = target.indexOf('\n```', displayedLen);
    if (closeFence !== -1 && closeFence + 4 <= candidateLen + 40) {
      candidateLen = Math.min(target.length, closeFence + 4);
      return { nextLen: candidateLen, nextCarryBudget: 0 };
    }
    return { nextLen: candidateLen, nextCarryBudget: updatedBudget - (candidateLen - displayedLen) };
  }

  // Align prose step cleanly to the next word boundary so words glide in whole without jagged letter-cuts
  if (candidateLen < target.length) {
    const aheadLimit = Math.min(target.length, candidateLen + 10);
    let snapped = false;
    for (let k = candidateLen; k < aheadLimit; k += 1) {
      const ch = target[k];
      if (ch === ' ' || ch === '\n') {
        candidateLen = k + 1;
        snapped = true;
        break;
      }
    }
    // Avoid jumping way past a long word if word boundary wasn't hit soon
    if (!snapped && wholeSteps < 4 && backlog > 24) {
      // Wait for enough budget for next short word unless this is a continuous token
      const ch = target[candidateLen];
      if (ch && ch !== ' ' && ch !== '\n') {
        for (let back = candidateLen - 1; back > displayedLen; back -= 1) {
          if (target[back] === ' ' || target[back] === '\n') {
            candidateLen = back + 1;
            break;
          }
        }
      }
    }
  }

  const consumed = candidateLen - displayedLen;
  const remainingBudget = Math.max(-6, updatedBudget - consumed);
  return { nextLen: candidateLen, nextCarryBudget: remainingBudget };
}
