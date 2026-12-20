import assert from "node:assert/strict";
import fs from "node:fs";
import module from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

// 1. Statik güvenlik kontrolü: ai-client.ts içinde asla EXPO_PUBLIC_GEMINI_API_KEY olmamalı
const aiClientPath = path.join(repoRoot, "src/lib/ai-client.ts");
const aiClientSource = fs.readFileSync(aiClientPath, "utf8");
assert.equal(
  aiClientSource.includes("EXPO_PUBLIC_GEMINI_API_KEY"),
  false,
  "ai-client.ts içinde EXPO_PUBLIC_GEMINI_API_KEY bulunmamalı!"
);
assert.equal(
  aiClientSource.includes("getEnvGeminiApiKey"),
  false,
  "ai-client.ts içinde getEnvGeminiApiKey bulunmamalı!"
);

// 2. React Native / Expo modüllerini stub'layarak gerçek resolveEffectiveCredentials fonksiyonunu test et
const stubs: Record<string, string> = {
  "expo-secure-store": `export async function getItemAsync() { return null; } export async function setItemAsync() {}`,
  "expo/fetch": `export const fetch = globalThis.fetch;`,
  "react-native": `export const Platform = { OS: 'ios' };`,
  "@/api/client": `export const api = { call: async () => { throw new Error('stub'); } }; export const refreshAccessToken = async () => null;`,
  "@/auth/token-storage": `export const tokenStorage = { getToken: async () => null };`,
  "@/config/env": `export const API_BASE_URL = 'https://example.run.app';`,
};

const srcLibDir = path.join(repoRoot, "src/lib");

module.registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier in stubs) {
      return { url: `data:text/javascript,${encodeURIComponent(stubs[specifier])}`, shortCircuit: true };
    }
    if (
      (specifier === "./ai-chat-state" || specifier === "./ai-stream-parser") &&
      context.parentURL?.includes("ai-client.ts")
    ) {
      const target = path.join(srcLibDir, `${specifier.slice(2)}.ts`);
      return { url: `file://${target}`, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const aiClientUrl = new URL("../src/lib/ai-client.ts", import.meta.url).href;
const { resolveEffectiveCredentials } = (await import(aiClientUrl)) as {
  resolveEffectiveCredentials: (
    config: { keyMode: "app_default" | "custom_byok"; provider: "gemini" | "openai" | "anthropic"; customApiKey: string },
    proxyStatus?: {
      proxy_enabled: boolean;
      provider: "gemini";
      model: string;
      daily_limit: number;
      used_today: number;
      remaining_today: number;
    } | null
  ) => {
    provider: "gemini" | "openai" | "anthropic";
    model: string;
    apiKey: string;
    sourceLabel: string;
    settingsValueLabel: string;
    drawerPlanLabel: string;
    useProxy: boolean;
  };
};

// app_default, proxyStatus henüz yüklenmedi (null)
{
  const creds = resolveEffectiveCredentials({
    keyMode: "app_default",
    provider: "gemini",
    customApiKey: "",
  });
  assert.equal(creds.useProxy, true);
  assert.equal(creds.provider, "gemini");
  assert.equal(creds.model, "gemini-3.5-flash-lite");
  assert.equal(creds.apiKey, "");
  assert.equal(creds.sourceLabel, "Sunucu AI (Ayarlanmadı)");
  assert.equal(creds.settingsValueLabel, "Sunucu AI");
  assert.equal(creds.drawerPlanLabel, "Sunucu AI · Anahtar Gerekli");
}

// app_default, proxyStatus disabled
{
  const creds = resolveEffectiveCredentials(
    { keyMode: "app_default", provider: "gemini", customApiKey: "" },
    {
      proxy_enabled: false,
      provider: "gemini",
      model: "gemini-2.5-flash-lite",
      daily_limit: 20,
      used_today: 0,
      remaining_today: 0,
    }
  );
  assert.equal(creds.useProxy, true);
  assert.equal(creds.sourceLabel, "Sunucu AI (Ayarlanmadı)");
  assert.equal(creds.drawerPlanLabel, "Sunucu AI · Anahtar Gerekli");
}

// app_default, proxyStatus enabled
{
  const creds = resolveEffectiveCredentials(
    { keyMode: "app_default", provider: "gemini", customApiKey: "" },
    {
      proxy_enabled: true,
      provider: "gemini",
      model: "gemini-2.5-flash-lite",
      daily_limit: 20,
      used_today: 5,
      remaining_today: 15,
    }
  );
  assert.equal(creds.useProxy, true);
  assert.equal(creds.provider, "gemini");
  assert.equal(creds.model, "gemini-2.5-flash-lite");
  assert.equal(creds.apiKey, "");
  assert.equal(creds.sourceLabel, "Sunucu AI");
  assert.equal(creds.settingsValueLabel, "Sunucu AI");
  assert.equal(creds.drawerPlanLabel, "Sunucu AI · 15/20 kalan");
}

// custom_byok: OpenAI anahtarından otomatik algılama & useProxy = false
{
  const creds = resolveEffectiveCredentials({
    keyMode: "custom_byok",
    provider: "gemini",
    customApiKey: "  sk-test-openai-key-1234567890  ",
  });
  assert.equal(creds.useProxy, false);
  assert.equal(creds.provider, "openai");
  assert.equal(creds.apiKey, "sk-test-openai-key-1234567890");
  assert.equal(creds.sourceLabel, "OpenAI · Kendi Anahtarın");
  assert.equal(creds.settingsValueLabel, "OpenAI");
  assert.equal(creds.drawerPlanLabel, "OpenAI · Kendi Anahtarın");
}

// custom_byok: Anthropic anahtarı & useProxy = false
{
  const creds = resolveEffectiveCredentials({
    keyMode: "custom_byok",
    provider: "gemini",
    customApiKey: "sk-ant-api03-1234567890abcdef",
  });
  assert.equal(creds.useProxy, false);
  assert.equal(creds.provider, "anthropic");
  assert.equal(creds.sourceLabel, "Anthropic · Kendi Anahtarın");
}

// custom_byok: Gemini anahtarı & useProxy = false
{
  const creds = resolveEffectiveCredentials({
    keyMode: "custom_byok",
    provider: "openai",
    customApiKey: "AIzaSyTestKey12345678901234567890",
  });
  assert.equal(creds.useProxy, false);
  assert.equal(creds.provider, "gemini");
  assert.equal(creds.sourceLabel, "Google AI Studio · Kendi Anahtarın");
}

console.log("ai-client-proxy testleri geçti ✅");
