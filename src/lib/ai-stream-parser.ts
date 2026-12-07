/**
 * Pure TypeScript SSE stream parser & context-aware thinking stage builder
 * for the Hypertrophy-X AI Coach.
 *
 * Intentionally has zero React Native / Expo imports so `node --test` can
 * execute directly against this module without a bundler.
 */

import type { AIAnalysisRangeOption } from './ai-chat-state.ts';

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
}: BuildThinkingStagesParams): ThinkingStage[] {
  const q = prompt.toLocaleLowerCase('tr-TR');
  const rangePhrase = getRangePhrase(analysisRange);

  const isVolume =
    /hacim|set\b|mev|mav|mrv|eksik|bölge|bolge|kas grub|göğüs|gogus|sırt|sirt|omuz|bacak|kol/.test(
      q
    );
  const isStrengthOrPlateau =
    /e1rm|plato|güç|guc|progressive|overload|progresyon|ağırlık|agirlik|tekrar|rir|rpe|rekor|pr\b/.test(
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
      headline: 'Kapsamlı bir şekilde düşünülüyor...',
      detail: `${rangePhrase} hipertrofi seansların, set hacmin ve egzersiz kayıtların taranıyor`,
      sourceLabel: 'Hipertrofi Veri Motoru',
      sourceIcon: 'engine',
    },
  ];

  if (isVolume) {
    stages.push({
      headline: 'Kas grubu hacim dengesi inceleniyor...',
      detail: `${rangePhrase} direkt set dağılımın bilimsel MEV / MAV / MRV hipertrofi eşikleriyle kıyaslanıyor`,
      sourceLabel: 'MEV / MAV Hacim Modeli',
      sourceIcon: 'volume',
    });
  }

  if (isStrengthOrPlateau) {
    stages.push({
      headline: 'Kuvvet ve plato sinyalleri hesaplanıyor...',
      detail: `${rangePhrase} e1RM eğrilerin, RIR ortalamaların ve progressive overload ivmen analiz ediliyor`,
      sourceLabel: 'e1RM & Progresyon',
      sourceIcon: 'trend',
    });
  }

  if (isNutrition && includeNutrition) {
    stages.push({
      headline: 'Beslenme ve anabolik uyum kontrol ediliyor...',
      detail: 'Protein sentezi aralığı (~1.6–2.2 g/kg), kalori yeterliliği ve vücut ağırlığı trendin eşleştiriliyor',
      sourceLabel: 'Hipertrofi Beslenme',
      sourceIcon: 'nutrition',
    });
  }

  if (isRecoveryOrInjury) {
    stages.push({
      headline: 'Toparlanma ve yük yönetimi değerlendiriliyor...',
      detail: includeHealth
        ? 'Performans düşüşü sinyalleri, aktif sakatlıklar ve kas ağrısı (DOMS) verilerin birlikte taranıyor'
        : 'Performans düşüşü, set yoğunluğu ve RIR sinyallerin üzerinden toparlanma ihtiyacın inceleniyor',
      sourceLabel: includeHealth ? 'Sakatlık & Toparlanma' : 'Toparlanma & Deload',
      sourceIcon: includeHealth ? 'health' : 'trend',
    });
  }

  // Fill balanced stages when prompt is broad (e.g. "Hızlı Analiz" or general question)
  if (stages.length === 1) {
    stages.push({
      headline: 'Hacim ve progresyon verileri kıyaslanıyor...',
      detail: `${rangePhrase} kas grubu setlerin ile hareket bazlı e1RM değişimlerin bir araya getiriliyor`,
      sourceLabel: 'MEV / MAV & e1RM',
      sourceIcon: 'volume',
    });
    if (includeHealth) {
      stages.push({
        headline: 'Ekipman ve sağlık filtreleri uygulanıyor...',
        detail: 'Kayıtlı ekipman havuzun, sakatlık kısıtların ve güncel toparlanma durumun doğrulanıyor',
        sourceLabel: 'Ekipman & Sağlık Verisi',
        sourceIcon: 'health',
      });
    } else if (includeNutrition) {
      stages.push({
        headline: 'Toparlanma ve beslenme uyumu taranıyor...',
        detail: 'Günlük protein/kalori ortalamaların ile vücut ağırlığı trendin antrenman yükünle eşleştiriliyor',
        sourceLabel: 'Beslenme & Toparlanma',
        sourceIcon: 'nutrition',
      });
    } else {
      stages.push({
        headline: 'Toparlanma ve RIR dengesi taranıyor...',
        detail: 'Seans içi RIR ortalamaların, set yoğunluğun ve vücut ağırlığı trendin üzerinden yük dengesi inceleniyor',
        sourceLabel: 'Toparlanma & RIR',
        sourceIcon: 'trend',
      });
    }
  }

  stages.push({
    headline: 'Görsel analiz ve aksiyon planı hazırlanıyor...',
    detail: 'Bulgular okunabilir grafikler, karşılaştırma tabloları ve net hipertrofi adımlarına dönüştürülüyor',
    sourceLabel: 'Görsel Koç Sentezi',
    sourceIcon: 'visual',
  });

  return stages;
}
