import * as SecureStore from 'expo-secure-store';
import { fetch as expoFetch } from 'expo/fetch';
import { Platform } from 'react-native';

import { api, refreshAccessToken } from '@/api/client';
import { tokenStorage } from '@/auth/token-storage';
import { API_BASE_URL } from '@/config/env';

import {
  detectAIProviderFromApiKey,
  validateCustomApiKeyFormat,
} from './ai-chat-state';
import {
  createSseEventDecoder,
  extractProviderStreamDelta,
} from './ai-stream-parser';
export { detectAIProviderFromApiKey, validateCustomApiKeyFormat };

export type AIProviderId = 'gemini' | 'openai' | 'anthropic';

export type AIKeySourceMode = 'app_default' | 'custom_byok';

export interface AIConfigState {
  keyMode: AIKeySourceMode;
  provider: AIProviderId;
  customApiKey: string;
}

export interface AIChatMessagePayload {
  role: 'user' | 'assistant';
  content: string;
}

export const AI_PROVIDER_META: Record<
  AIProviderId,
  { label: string; model: string; placeholder: string }
> = {
  gemini: {
    label: 'Google AI Studio',
    model: 'gemini-3.5-flash-lite',
    placeholder: 'AIzaSy...',
  },
  openai: {
    label: 'OpenAI',
    model: 'gpt-4o-mini',
    placeholder: 'sk-...',
  },
  anthropic: {
    label: 'Anthropic',
    model: 'claude-3-5-sonnet-latest',
    placeholder: 'sk-ant-...',
  },
};

export interface AICoachProxyStatus {
  proxy_enabled: boolean;
  provider: 'gemini';
  model: string;
  daily_limit: number;
  used_today: number;
  remaining_today: number;
}

export async function fetchAICoachProxyStatus(): Promise<AICoachProxyStatus> {
  return api.call<AICoachProxyStatus>('/api/ai/coach/status');
}

const STORAGE_KEY_CONFIG = 'hypertrophy_ai_coach_config_v1';

export async function loadAIConfig(): Promise<AIConfigState> {
  const fallback: AIConfigState = {
    keyMode: 'app_default',
    provider: 'gemini',
    customApiKey: '',
  };

  try {
    let raw: string | null = null;
    if (Platform.OS === 'web') {
      raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY_CONFIG) : null;
    } else {
      raw = await SecureStore.getItemAsync(STORAGE_KEY_CONFIG);
    }

    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AIConfigState>;
    const keyMode: AIKeySourceMode =
      parsed.keyMode === 'custom_byok' ? 'custom_byok' : 'app_default';
    const customApiKey = typeof parsed.customApiKey === 'string' ? parsed.customApiKey : '';
    const parsedProvider: AIProviderId =
      parsed.provider === 'openai' || parsed.provider === 'anthropic'
        ? parsed.provider
        : 'gemini';
    const resolvedProvider =
      keyMode === 'custom_byok'
        ? (detectAIProviderFromApiKey(customApiKey) ?? parsedProvider)
        : parsedProvider;
    return {
      keyMode,
      provider: resolvedProvider,
      customApiKey,
    };
  } catch {
    return fallback;
  }
}

export async function saveAIConfig(config: AIConfigState): Promise<void> {
  const serialized = JSON.stringify(config);
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY_CONFIG, serialized);
    }
    return;
  }
  await SecureStore.setItemAsync(STORAGE_KEY_CONFIG, serialized);
}

const STORAGE_KEY_PREFS = 'hypertrophy_ai_coach_prefs_v1';

export interface StoredAICoachPreferences {
  explanationLevel: 'simple' | 'balanced' | 'technical';
  coachTone: 'supportive' | 'concise' | 'disciplined';
  analysisRange: '3months' | 'yearly' | 'all';
  includeHealthContext: boolean;
  includeNutritionContext: boolean;
}

const DEFAULT_STORED_PREFS: StoredAICoachPreferences = {
  explanationLevel: 'simple',
  coachTone: 'supportive',
  analysisRange: '3months',
  includeHealthContext: true,
  includeNutritionContext: true,
};

export async function loadAIPreferences(): Promise<StoredAICoachPreferences> {
  try {
    let raw: string | null = null;
    if (Platform.OS === 'web') {
      raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY_PREFS) : null;
    } else {
      raw = await SecureStore.getItemAsync(STORAGE_KEY_PREFS);
    }
    if (!raw) return DEFAULT_STORED_PREFS;
    const parsed = JSON.parse(raw) as Partial<StoredAICoachPreferences>;
    const explanationLevel =
      parsed.explanationLevel === 'balanced' || parsed.explanationLevel === 'technical'
        ? parsed.explanationLevel
        : 'simple';
    const rawTone = parsed.coachTone as string | undefined;
    const coachTone =
      rawTone === 'concise'
        ? 'concise'
        : rawTone === 'disciplined' || rawTone === 'strict'
          ? 'disciplined'
          : 'supportive';
    const analysisRange =
      parsed.analysisRange === 'yearly' || parsed.analysisRange === 'all'
        ? parsed.analysisRange
        : '3months';
    return {
      explanationLevel,
      coachTone,
      analysisRange,
      includeHealthContext:
        typeof parsed.includeHealthContext === 'boolean' ? parsed.includeHealthContext : true,
      includeNutritionContext:
        typeof parsed.includeNutritionContext === 'boolean'
          ? parsed.includeNutritionContext
          : true,
    };
  } catch {
    return DEFAULT_STORED_PREFS;
  }
}

export async function saveAIPreferences(prefs: StoredAICoachPreferences): Promise<void> {
  try {
    const serialized = JSON.stringify(prefs);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY_PREFS, serialized);
      }
      return;
    }
    await SecureStore.setItemAsync(STORAGE_KEY_PREFS, serialized);
  } catch {
    // Sessizce yoksay; backend DB zaten kalıcı kopyayı tutar
  }
}

export function resolveEffectiveCredentials(
  config: AIConfigState,
  proxyStatus?: AICoachProxyStatus | null
): {
  provider: AIProviderId;
  model: string;
  apiKey: string;
  sourceLabel: string;
  settingsValueLabel: string;
  drawerPlanLabel: string;
  useProxy: boolean;
} {
  if (config.keyMode === 'custom_byok') {
    const resolvedProvider =
      detectAIProviderFromApiKey(config.customApiKey) ?? config.provider;
    const meta = AI_PROVIDER_META[resolvedProvider];
    return {
      provider: resolvedProvider,
      model: meta.model,
      apiKey: config.customApiKey.trim(),
      sourceLabel: `${meta.label} · Kendi Anahtarın`,
      settingsValueLabel: meta.label,
      drawerPlanLabel: `${meta.label} · Kendi Anahtarın`,
      useProxy: false,
    };
  }

  return {
    provider: 'gemini',
    model: proxyStatus?.model || 'gemini-3.5-flash-lite',
    apiKey: '',
    sourceLabel: proxyStatus?.proxy_enabled ? 'Sunucu AI' : 'Sunucu AI (Ayarlanmadı)',
    settingsValueLabel: 'Sunucu AI',
    drawerPlanLabel: proxyStatus?.proxy_enabled
      ? 'Sunucu AI · ' + proxyStatus.remaining_today + '/' + proxyStatus.daily_limit + ' kalan'
      : 'Sunucu AI · Anahtar Gerekli',
    useProxy: true,
  };
}

export async function verifyCustomApiKey(
  apiKey: string
): Promise<
  | { ok: true; provider: AIProviderId; cleanKey: string }
  | { ok: false; message: string }
> {
  const formatCheck = validateCustomApiKeyFormat(apiKey);
  if (!formatCheck.ok) {
    return { ok: false, message: formatCheck.message };
  }

  const { provider, cleanKey } = formatCheck;
  const meta = AI_PROVIDER_META[provider];
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
  }, 8000);

  try {
    let res: Response;
    if (provider === 'gemini') {
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1&key=${encodeURIComponent(cleanKey)}`,
        { method: 'GET', signal: controller.signal }
      );
    } else if (provider === 'openai') {
      res = await fetch('https://api.openai.com/v1/models', {
        method: 'GET',
        headers: { Authorization: `Bearer ${cleanKey}` },
        signal: controller.signal,
      });
    } else {
      res = await fetch('https://api.anthropic.com/v1/models', {
        method: 'GET',
        headers: {
          'x-api-key': cleanKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        signal: controller.signal,
      });
    }

    if (res.ok || res.status === 429) {
      return { ok: true, provider, cleanKey };
    }
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      return {
        ok: false,
        message: `Geçersiz ${meta.label} API anahtarı. Anahtarını kontrol edip tekrar dene.`,
      };
    }
    return {
      ok: false,
      message: `${meta.label} servisi şu an yanıt vermiyor. Lütfen biraz sonra tekrar dene.`,
    };
  } catch {
    if (controller.signal.aborted) {
      return {
        ok: false,
        message: `${meta.label} doğrulaması zaman aşımına uğradı. İnternet bağlantını kontrol edip tekrar dene.`,
      };
    }
    return {
      ok: false,
      message: 'API anahtarı doğrulanırken internet bağlantısı kurulamadı.',
    };
  } finally {
    clearTimeout(timeout);
  }
}

function friendlyAiHttpError(status: number): string {
  if (status === 401 || status === 403) {
    return 'API anahtarı geçersiz veya yetkisiz. Yapay Zeka Ayarları panelinden anahtarını kontrol et.';
  }
  if (status === 429) {
    return 'Yapay zeka kullanım limitine ulaşıldı. Biraz bekleyip tekrar dene.';
  }
  if (status === 400 || status === 404) {
    return 'Yapay zeka servisi isteği işleyemedi. Ayarlardaki sağlayıcı ve API anahtarını kontrol et.';
  }
  if (status >= 500) {
    return 'Yapay zeka servisi geçici olarak yanıt veremiyor. Lütfen biraz sonra tekrar dene.';
  }
  return 'Yapay zeka yanıtı alınamadı. Lütfen biraz sonra tekrar dene.';
}

async function safeAiFetch<T>(url: string, init: RequestInit): Promise<{ ok: boolean; status: number; data: T | null }> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error('İnternet bağlantısı kurulamadı. Bağlantını kontrol edip tekrar dene.');
  }
  const data = (await res.json().catch(() => null)) as T | null;
  return { ok: res.ok, status: res.status, data };
}

function friendlyProxyHttpError(status: number): string {
  if (status === 429) {
    return 'Günlük ücretsiz Sunucu AI limitine ulaştın. Yarın tekrar deneyebilir veya Ayarlar (⚙) panelinden kendi API anahtarını (BYOK) ekleyebilirsin.';
  }
  if (status === 503) {
    return 'Sunucu AI servisi şu an aktif değil. Devam etmek için Ayarlar (⚙) panelinden kendi API anahtarını (BYOK) ekleyebilirsin.';
  }
  if (status === 401 || status === 403) {
    return 'Oturum süresi doldu. Lütfen tekrar giriş yapın.';
  }
  return friendlyAiHttpError(status);
}

export interface SendCoachMessageParams {
  provider: AIProviderId;
  apiKey: string;
  keyMode?: AIKeySourceMode;
  systemPrompt: string;
  messages: AIChatMessagePayload[];
}

export async function sendCoachMessage({
  provider,
  apiKey,
  systemPrompt,
  messages,
}: SendCoachMessageParams): Promise<string> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error(
      'Yapay zeka API anahtarı tanımlı değil. Ayarlar (⚙) panelinden kendi API anahtarını ekleyebilirsin.'
    );
  }

  if (provider === 'gemini') {
    const model = AI_PROVIDER_META.gemini.model;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cleanKey)}`;

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const { ok, status, data } = await safeAiFetch<{
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    }>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 2800,
        },
      }),
    });

    if (!ok) {
      throw new Error(friendlyAiHttpError(status));
    }

    const text = data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim();

    if (!text) {
      throw new Error('Model boş yanıt döndürdü. Lütfen tekrar dene.');
    }
    return text;
  }

  if (provider === 'openai') {
    const { ok, status, data } = await safeAiFetch<{
      choices?: { message?: { content?: string } }[];
    }>('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cleanKey}`,
      },
      body: JSON.stringify({
        model: AI_PROVIDER_META.openai.model,
        temperature: 0.4,
        max_tokens: 2800,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    });

    if (!ok) {
      throw new Error(friendlyAiHttpError(status));
    }

    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error('Yapay zeka boş yanıt döndürdü. Lütfen tekrar dene.');
    }
    return text;
  }

  // Anthropic (Claude)
  const { ok, status, data } = await safeAiFetch<{
    content?: { type?: string; text?: string }[];
  }>('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': cleanKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: AI_PROVIDER_META.anthropic.model,
      max_tokens: 2800,
      system: systemPrompt,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    }),
  });

  if (!ok) {
    throw new Error(friendlyAiHttpError(status));
  }

  const text = data?.content
    ?.filter((c) => c.type === 'text')
    .map((c) => c.text || '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('Yapay zeka boş yanıt döndürdü. Lütfen tekrar dene.');
  }
  return text;
}

export interface SendCoachMessageStreamParams extends SendCoachMessageParams {
  signal?: AbortSignal;
  onDelta: (delta: string, fullText: string) => void;
  onThought?: (thought: string) => void;
}

export function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const maybeErr = err as { name?: unknown; code?: unknown; message?: unknown };
  if (maybeErr.name === 'AbortError' || maybeErr.code === 'ABORT_ERR') {
    return true;
  }
  if (typeof maybeErr.message === 'string' && /aborted?/i.test(maybeErr.message)) {
    return true;
  }
  return false;
}

function createAbortError(): Error {
  const err = new Error('İstek kullanıcı tarafından durduruldu.');
  err.name = 'AbortError';
  return err;
}

function buildStreamRequest(
  provider: AIProviderId,
  cleanKey: string,
  systemPrompt: string,
  messages: AIChatMessagePayload[]
): { url: string; headers: Record<string, string>; body: string } {
  if (provider === 'gemini') {
    const model = AI_PROVIDER_META.gemini.model;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(cleanKey)}`;
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
    return {
      url,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 2800,
        },
      }),
    };
  }

  if (provider === 'openai') {
    return {
      url: 'https://api.openai.com/v1/chat/completions',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${cleanKey}`,
      },
      body: JSON.stringify({
        model: AI_PROVIDER_META.openai.model,
        temperature: 0.4,
        max_tokens: 2800,
        stream: true,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    };
  }

  return {
    url: 'https://api.anthropic.com/v1/messages',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      'x-api-key': cleanKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: AI_PROVIDER_META.anthropic.model,
      max_tokens: 2800,
      stream: true,
      system: systemPrompt,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    }),
  };
}

/**
 * Sends a coach chat request over SSE streaming via `expo/fetch` (`ReadableStream`)
 * with graceful fallback to standard non-streaming completion when a stream body
 * is unavailable on the runtime/proxy.
 */
export async function sendCoachMessageStream({
  provider,
  apiKey,
  keyMode,
  systemPrompt,
  messages,
  signal,
  onDelta,
  onThought,
}: SendCoachMessageStreamParams): Promise<string> {
  const cleanKey = apiKey.trim();
  const effectiveKeyMode: AIKeySourceMode =
    keyMode ?? (cleanKey.length > 0 ? 'custom_byok' : 'app_default');
  const isProxyMode = effectiveKeyMode === 'app_default';

  if (!isProxyMode && !cleanKey) {
    throw new Error(
      'Yapay zeka API anahtarı tanımlı değil. Ayarlar (⚙) panelinden kendi API anahtarını ekleyebilirsin.'
    );
  }

  if (signal?.aborted) {
    throw createAbortError();
  }

  let res: Awaited<ReturnType<typeof expoFetch>>;
  if (isProxyMode) {
    const proxyUrl = `${API_BASE_URL}/api/ai/coach/stream`;
    const proxyBody = JSON.stringify({
      system_prompt: systemPrompt,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    });

    const executeProxyFetch = async (token: string) =>
      expoFetch(proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
        },
        body: proxyBody,
        signal,
      });

    const initialToken = await tokenStorage.getToken();
    if (!initialToken) {
      throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.');
    }

    try {
      res = await executeProxyFetch(initialToken);
      if (res.status === 401) {
        const refreshedToken = await refreshAccessToken();
        if (refreshedToken) {
          res = await executeProxyFetch(refreshedToken);
        }
      }
    } catch (err: unknown) {
      if (signal?.aborted || isAbortError(err)) {
        throw createAbortError();
      }
      throw new Error('İnternet bağlantısı kurulamadı. Bağlantını kontrol edip tekrar dene.');
    }

    if (!res.ok) {
      let serverDetail = '';
      try {
        const errJson = (await res.json()) as { detail?: unknown } | null;
        if (errJson && typeof errJson.detail === 'string' && errJson.detail.trim()) {
          serverDetail = errJson.detail.trim();
        }
      } catch {
        // JSON değilse varsayılan durum mesajına düş
      }
      throw new Error(serverDetail || friendlyProxyHttpError(res.status));
    }
  } else {
    const req = buildStreamRequest(provider, cleanKey, systemPrompt, messages);
    try {
      res = await expoFetch(req.url, {
        method: 'POST',
        headers: req.headers,
        body: req.body,
        signal,
      });
    } catch (err: unknown) {
      if (signal?.aborted || isAbortError(err)) {
        throw createAbortError();
      }
      throw new Error('İnternet bağlantısı kurulamadı. Bağlantını kontrol edip tekrar dene.');
    }

    if (!res.ok) {
      throw new Error(friendlyAiHttpError(res.status));
    }
  }

  const parseProvider: AIProviderId = isProxyMode ? 'gemini' : provider;
  const sseDecoder = createSseEventDecoder();
  let fullText = '';
  let fullThought = '';
  let streamError: string | null = null;

  const consumePayloads = (payloads: string[]) => {
    for (const payload of payloads) {
      const parsed = extractProviderStreamDelta(parseProvider, payload);
      if (parsed.error) {
        streamError = parsed.error;
        continue;
      }
      if (parsed.thoughtDelta && onThought) {
        fullThought += parsed.thoughtDelta;
        onThought(fullThought);
      }
      if (parsed.delta) {
        fullText += parsed.delta;
        onDelta(parsed.delta, fullText);
      }
    }
  };

  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const textDecoder = new TextDecoder('utf-8');
    let readerClosedByAbort = false;

    const onAbort = () => {
      readerClosedByAbort = true;
      void reader.cancel().catch(() => {});
    };

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }

    try {
      while (true) {
        if (signal?.aborted) {
          throw createAbortError();
        }
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          let chunkText = '';
          try {
            chunkText = textDecoder.decode(value, { stream: true });
          } catch {
            chunkText = textDecoder.decode(value);
          }
          if (chunkText) {
            consumePayloads(sseDecoder.push(chunkText));
          }
        }
      }
      const trailingChunk = textDecoder.decode();
      if (trailingChunk) {
        consumePayloads(sseDecoder.push(trailingChunk));
      }
      consumePayloads(sseDecoder.flush());
    } catch (err: unknown) {
      if (signal?.aborted || readerClosedByAbort || isAbortError(err)) {
        throw createAbortError();
      }
      if (!fullText.trim()) {
        throw err instanceof Error
          ? err
          : new Error('Yanıt akışı kesildi. Lütfen tekrar dene.');
      }
    } finally {
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
      reader.releaseLock();
    }
  } else {
    // Fallback if runtime buffers the SSE response or omits ReadableStream body
    const rawBody = await res.text().catch(() => '');
    if (signal?.aborted) {
      throw createAbortError();
    }
    if (rawBody) {
      consumePayloads(sseDecoder.push(rawBody));
      consumePayloads(sseDecoder.flush());
    }
    if (!fullText.trim() && !streamError && !isProxyMode) {
      const fallbackText = await sendCoachMessage({
        provider,
        apiKey: cleanKey,
        systemPrompt,
        messages,
      });
      if (signal?.aborted) {
        throw createAbortError();
      }
      fullText = fallbackText;
      onDelta(fallbackText, fallbackText);
    }
  }

  if (signal?.aborted) {
    throw createAbortError();
  }

  const finalTrimmed = fullText.trim();
  if (!finalTrimmed) {
    if (streamError) {
      throw new Error('Yapay zeka akışı başlatılamadı. Lütfen tekrar dene.');
    }
    throw new Error('Model boş yanıt döndürdü. Lütfen tekrar dene.');
  }

  return finalTrimmed;
}
