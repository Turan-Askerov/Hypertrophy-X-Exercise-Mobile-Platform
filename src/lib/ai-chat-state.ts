import type { AIChatSessionSummary } from '../types/expert.ts';

export const DEFAULT_CHAT_TITLE = 'Yeni Antrenman Analizi';

export interface SidebarChatItem {
  id: string;
  title: string;
  updatedAt: string;
  isPinned: boolean;
}

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

/**
 * İlk kullanıcı mesajından varsayılan sohbet başlığı türetir.
 * Kullanıcı sohbeti zaten yeniden adlandırdıysa mevcut başlığı korur.
 */
export function computeSessionTitle(
  currentTitle: string | null | undefined,
  firstUserMessage: string
): string {
  const existing = (currentTitle ?? '').trim();
  if (existing && existing !== DEFAULT_CHAT_TITLE) {
    return existing;
  }
  const trimmed = firstUserMessage.trim();
  if (!trimmed) return DEFAULT_CHAT_TITLE;
  return trimmed.length > 28 ? `${trimmed.slice(0, 28)}…` : trimmed;
}

/**
 * Sunucudaki kayıtlı sohbet listesi ile henüz sunucuya yazılmakta olan bekleyen sohbeti
 * ID bazında tekilleştirerek (duplikasyon olmadan) ve sabitlemeye göre sıralayarak birleştirir.
 */
export function mergeSidebarSessions(
  savedSessions: readonly AIChatSessionSummary[],
  pendingSession: SidebarChatItem | null
): SidebarChatItem[] {
  const map = new Map<string, SidebarChatItem>();

  for (const s of savedSessions) {
    map.set(s.id, {
      id: s.id,
      title: s.title,
      updatedAt: s.updated_at || s.created_at || '',
      isPinned: Boolean(s.is_pinned),
    });
  }

  if (pendingSession && !map.has(pendingSession.id)) {
    map.set(pendingSession.id, pendingSession);
  }

  return Array.from(map.values()).sort((a, b) => {
    const pinDiff = Number(b.isPinned) - Number(a.isPinned);
    if (pinDiff !== 0) return pinDiff;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

/**
 * Aktif sohbet ID'sine göre tam eşleşen sohbeti döndürür; yoksa null döner.
 * Eski sohbeti silerken yanlışlıkla başka bir sohbete veya hayalet kayda atlamaz.
 */
export function resolveActiveSession(
  activeSessionId: string | null,
  sidebarSessions: readonly SidebarChatItem[]
): SidebarChatItem | null {
  if (!activeSessionId) return null;
  return sidebarSessions.find((s) => s.id === activeSessionId) ?? null;
}

/**
 * Mesaj listesini sırasını bozmadan ID bazında tekilleştirir.
 */
export function dedupeMessages(messages: readonly ChatMessageItem[]): ChatMessageItem[] {
  const seen = new Set<string>();
  const result: ChatMessageItem[] = [];
  for (const msg of messages) {
    if (seen.has(msg.id)) continue;
    seen.add(msg.id);
    result.push(msg);
  }
  return result;
}
