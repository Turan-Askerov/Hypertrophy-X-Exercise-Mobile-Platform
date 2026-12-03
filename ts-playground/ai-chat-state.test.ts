import assert from 'node:assert/strict';

import {
  computeSessionTitle,
  DEFAULT_CHAT_TITLE,
  dedupeMessages,
  mergeSidebarSessions,
  resolveActiveSession,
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

console.log('ai-chat-state testleri geçti ✅');
