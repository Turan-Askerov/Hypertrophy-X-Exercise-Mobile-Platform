import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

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

const STORAGE_KEY_CONFIG = 'hypertrophy_ai_coach_config_v1';

/** Geliştirme aşaması için .env dosyasından okunan varsayılan Google AI Studio anahtarı */
export function getEnvGeminiApiKey(): string {
  return (process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '').trim();
}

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
    return {
      keyMode: parsed.keyMode === 'custom_byok' ? 'custom_byok' : 'app_default',
      provider:
        parsed.provider === 'openai' || parsed.provider === 'anthropic'
          ? parsed.provider
          : 'gemini',
      customApiKey: typeof parsed.customApiKey === 'string' ? parsed.customApiKey : '',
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

export function resolveEffectiveCredentials(config: AIConfigState): {
  provider: AIProviderId;
  model: string;
  apiKey: string;
  sourceLabel: string;
} {
  if (config.keyMode === 'custom_byok') {
    const meta = AI_PROVIDER_META[config.provider];
    return {
      provider: config.provider,
      model: meta.model,
      apiKey: config.customApiKey.trim(),
      sourceLabel: `${meta.label} (Kendi Anahtarın)`,
    };
  }

  const envKey = getEnvGeminiApiKey();
  return {
    provider: 'gemini',
    model: AI_PROVIDER_META.gemini.model,
    apiKey: envKey,
    sourceLabel: envKey ? 'Gemini · Hazır Anahtar' : 'Hazır Anahtar Tanımsız',
  };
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

export interface SendCoachMessageParams {
  provider: AIProviderId;
  apiKey: string;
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
          maxOutputTokens: 1024,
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
      max_tokens: 1024,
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
