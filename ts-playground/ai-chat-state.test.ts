import assert from 'node:assert/strict';

import {
  computeSessionTitle,
  consumeReopenAISettingsPanelOnReturn,
  DEFAULT_CHAT_TITLE,
  dedupeMessages,
  detectAIProviderFromApiKey,
  getPersistedAIChatState,
  mergeSidebarSessions,
  resetPersistedAIChatState,
  resolveActiveSession,
  setReopenAISettingsPanelOnReturn,
  updatePersistedAIChatState,
  validateCustomApiKeyFormat,
  type ChatMessageItem,
  type SidebarChatItem,
} from '../src/lib/ai-chat-state.ts';
import type { AIChatSessionSummary } from '../src/types/expert.ts';

// 1. Başlangıçta sohbet listesi boşken hayalet satır oluşmamalı
const initialSidebar = mergeSidebarSessions([], null);
assert.equal(initialSidebar.length, 0);
assert.equal(resolveActiveSession(null, initialSidebar), null);

// 2. İlk mesajda geçici başlık türetimi
const derivedTitle = computeSessionTitle(DEFAULT_CHAT_TITLE, 'Göğüs hacmim yeterli mi acaba?');
assert.equal(derivedTitle, 'Göğüs hacmim yeterli mi acab…');

// Kullanıcı özel isim verdiyse sonraki mesajlarda asla üzerine yazılmamalı
const preservedTitle = computeSessionTitle('Göğüs Hacim Analizi', 'RIR kaç olmalı?');
assert.equal(preservedTitle, 'Göğüs Hacim Analizi');

// 3. Bekleyen yeni sohbet + sunucudan dönen aynı ID tekilleşmeli (asla 2 satır olmamalı)
const pending: SidebarChatItem = {
  id: 'chat-101',
  title: 'Göğüs Hacim Analizi',
  updatedAt: '2026-12-03T01:55:00Z',
  isPinned: false,
};

const savedSameId: AIChatSessionSummary[] = [
  {
    id: 'chat-101',
    title: 'Göğüs Hacim Analizi',
    provider: 'gemini',
    model: 'gemini-3.5-flash-lite',
    is_pinned: false,
    message_count: 2,
    created_at: '2026-12-03T01:55:00Z',
    updated_at: '2026-12-03T01:55:01Z',
  },
];

const mergedDeduped = mergeSidebarSessions(savedSameId, pending);
assert.equal(mergedDeduped.length, 1);
assert.equal(mergedDeduped[0].id, 'chat-101');
assert.equal(mergedDeduped[0].title, 'Göğüs Hacim Analizi');

// 4. Sabitleme (pin) sıralaması
const twoSaved: AIChatSessionSummary[] = [
  {
    id: 'chat-102',
    title: 'Daha Yeni Sohbet',
    provider: 'gemini',
    model: 'gemini-3.5-flash-lite',
    is_pinned: false,
    message_count: 2,
    created_at: '2026-12-03T02:00:00Z',
    updated_at: '2026-12-03T02:00:00Z',
  },
  {
    id: 'chat-101',
    title: 'Sabitlenmiş Eski Sohbet',
    provider: 'gemini',
    model: 'gemini-3.5-flash-lite',
    is_pinned: true,
    message_count: 4,
    created_at: '2026-12-03T01:55:00Z',
    updated_at: '2026-12-03T01:55:00Z',
  },
];

const sortedSidebar = mergeSidebarSessions(twoSaved, null);
assert.equal(sortedSidebar.length, 2);
assert.equal(sortedSidebar[0].id, 'chat-101');
assert.equal(sortedSidebar[1].id, 'chat-102');

// 5. Silme sonrası dirilme (resurrection) olmamalı, silinen ID çözülünce null dönmeli
const afterDelete = mergeSidebarSessions(
  twoSaved.filter((s) => s.id !== 'chat-101'),
  null
);
assert.equal(afterDelete.length, 1);
assert.equal(resolveActiveSession('chat-101', afterDelete), null);

// 6. Mesaj tekilleştirme
const sampleMsgs: ChatMessageItem[] = [
  { id: 'm1', role: 'user', content: 'Soru 1' },
  { id: 'm2', role: 'assistant', content: 'Cevap 1' },
  { id: 'm2', role: 'assistant', content: 'Cevap 1 (tekrar)' },
];
assert.equal(dedupeMessages(sampleMsgs).length, 2);

// 7. Sayfa değişimlerinde aktif sohbet oturumu bellekte korunmalı
resetPersistedAIChatState();
const sessionToPersist: SidebarChatItem = {
  id: 'chat-202',
  title: 'Sırt Hacim Analizi',
  updatedAt: '2026-12-07T03:15:00Z',
  isPinned: false,
};
updatePersistedAIChatState({
  ownerUserId: 7,
  activeSessionId: 'chat-202',
  pendingSession: sessionToPersist,
  localMessagesBySession: {
    'chat-202': [
      { id: 'u-1', role: 'user', content: 'Sırt hacmim nasıl?' },
      { id: 'a-1', role: 'assistant', content: 'Haftalık 14 set ile iyi seviyede.' },
    ],
  },
  coachTone: 'strict',
  analysisRange: 'yearly',
});

const restoredSameUser = getPersistedAIChatState(7);
assert.equal(restoredSameUser.activeSessionId, 'chat-202');
assert.equal(restoredSameUser.pendingSession?.id, 'chat-202');
assert.equal(restoredSameUser.localMessagesBySession['chat-202']?.length, 2);
assert.equal(restoredSameUser.coachTone, 'strict');
assert.equal(restoredSameUser.analysisRange, 'yearly');

// 8. Farklı kullanıcıya geçildiğinde önceki kullanıcının aktif sohbeti sıfırlanmalı
const switchedUserState = getPersistedAIChatState(99);
assert.equal(switchedUserState.ownerUserId, 99);
assert.equal(switchedUserState.activeSessionId, null);
assert.equal(switchedUserState.pendingSession, null);
assert.deepEqual(switchedUserState.localMessagesBySession, {});

// 9. Reset fonksiyonu tüm ayarları ve aktif oturumu varsayılana döndürmeli
const resetState = resetPersistedAIChatState();
assert.equal(resetState.ownerUserId, null);
assert.equal(resetState.activeSessionId, null);
assert.equal(resetState.analysisRange, '3months');
assert.equal(resetState.explanationLevel, 'simple');
assert.equal(resetState.coachTone, 'supportive');

// 10. Kişiselleştirme dönüş bayrağı tek sefer tüketilmeli
assert.equal(consumeReopenAISettingsPanelOnReturn(), false);
setReopenAISettingsPanelOnReturn(true);
assert.equal(consumeReopenAISettingsPanelOnReturn(), true);
assert.equal(consumeReopenAISettingsPanelOnReturn(), false);

// 11. Yeniden girişte aynı kullanıcı için bile aktif sohbet temizlenmeli (temiz hoş geldiniz ekranı)
updatePersistedAIChatState({
  ownerUserId: 7,
  activeSessionId: 'chat-202',
  pendingSession: sessionToPersist,
});
const freshLoginSameUser = resetPersistedAIChatState(7);
assert.equal(freshLoginSameUser.ownerUserId, 7);
assert.equal(freshLoginSameUser.activeSessionId, null);
assert.equal(freshLoginSameUser.pendingSession, null);
assert.deepEqual(freshLoginSameUser.localMessagesBySession, {});

// 12. API anahtarından sağlayıcı otomatik algılama
assert.equal(detectAIProviderFromApiKey('  AIzaSyDemoKey123  '), 'gemini');
assert.equal(detectAIProviderFromApiKey('sk-proj-openai123'), 'openai');
assert.equal(detectAIProviderFromApiKey('sk-ant-api03-xyz'), 'anthropic');
assert.equal(detectAIProviderFromApiKey(''), null);
assert.equal(detectAIProviderFromApiKey('custom-unknown-token'), null);

// 13. API anahtarı biçim doğrulama kuralları
const emptyValidation = validateCustomApiKeyFormat('   ');
assert.equal(emptyValidation.ok, false);
if (!emptyValidation.ok) assert.equal(emptyValidation.reason, 'empty');

const spaceValidation = validateCustomApiKeyFormat('AIzaSyDemoKey 1234567890123456789012345');
assert.equal(spaceValidation.ok, false);
if (!spaceValidation.ok) assert.equal(spaceValidation.reason, 'whitespace');

const unknownValidation = validateCustomApiKeyFormat('1234567890abcdef');
assert.equal(unknownValidation.ok, false);
if (!unknownValidation.ok) assert.equal(unknownValidation.reason, 'unrecognized_format');

const shortGemini = validateCustomApiKeyFormat('AIza123');
assert.equal(shortGemini.ok, false);
if (!shortGemini.ok) assert.equal(shortGemini.reason, 'too_short');

const shortOpenAi = validateCustomApiKeyFormat('sk-short');
assert.equal(shortOpenAi.ok, false);
if (!shortOpenAi.ok) assert.equal(shortOpenAi.reason, 'too_short');

const validGemini = validateCustomApiKeyFormat('  AIzaSyD123456789012345678901234567890  ');
assert.equal(validGemini.ok, true);
if (validGemini.ok) {
  assert.equal(validGemini.provider, 'gemini');
  assert.equal(validGemini.cleanKey, 'AIzaSyD123456789012345678901234567890');
}

const validOpenAi = validateCustomApiKeyFormat('sk-proj-12345678901234567890123456789012');
assert.equal(validOpenAi.ok, true);
if (validOpenAi.ok) assert.equal(validOpenAi.provider, 'openai');

const validAnthropic = validateCustomApiKeyFormat('sk-ant-api03-1234567890123456789012345678');
assert.equal(validAnthropic.ok, true);
if (validAnthropic.ok) assert.equal(validAnthropic.provider, 'anthropic');

console.log('ai-chat-state testleri geçti ✅');
