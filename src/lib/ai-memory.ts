/**
 * Pure TypeScript AI Coach Memory helpers & hidden `hx-memory` extractor.
 *
 * Zero React Native / Expo imports so `node --test` can execute directly.
 */

import type {
  AIMemoryCategory,
  AIMemoryItem,
  AIMemorySyncOperation,
} from '../types/expert.ts';
import { fastLowerTR } from './tr-text.ts';

export const AI_MEMORY_CATEGORY_OPTIONS: readonly AIMemoryCategory[] = [
  'form_reset',
  'technique_note',
  'preference',
  'recovery_pattern',
  'injury_context',
  'equipment_note',
];

export const AI_MEMORY_CATEGORY_LABELS: Record<AIMemoryCategory, string> = {
  form_reset: 'Form Sıfırlama',
  technique_note: 'Teknik Not',
  preference: 'Tercih',
  recovery_pattern: 'Toparlanma',
  injury_context: 'Sakatlık & Kısıt',
  equipment_note: 'Ekipman Notu',
};

const VALID_CATEGORIES = new Set<AIMemoryCategory>(AI_MEMORY_CATEGORY_OPTIONS);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HX_MEMORY_BLOCK_RE = /(?:^|\n)```hx-memory[ \t]*\n([\s\S]*?)```[ \t]*(?=\n|$)/gi;

export function normalizeMemoryLookupKey(value?: string | null): string {
  return fastLowerTR(value)
    .trim()
    .replace(/\s+/g, ' ');
}

function asCategory(value: unknown): AIMemoryCategory {
  if (typeof value === 'string' && VALID_CATEGORIES.has(value.trim() as AIMemoryCategory)) {
    return value.trim() as AIMemoryCategory;
  }
  return 'preference';
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function normalizeEffectiveFrom(value: unknown, category: AIMemoryCategory): string {
  if (typeof value === 'string') {
    const clean = value.trim().slice(0, 10);
    if (ISO_DATE_RE.test(clean)) return clean;
  }
  return category === 'form_reset' ? todayIsoDate() : '';
}

function parseSingleOperation(rawOp: unknown): AIMemorySyncOperation | null {
  if (typeof rawOp !== 'object' || rawOp === null || Array.isArray(rawOp)) return null;
  const rec = rawOp as Record<string, unknown>;

  const rawAction = typeof rec.action === 'string' ? rec.action.trim().toLowerCase() : 'upsert';
  const action: 'upsert' | 'archive' = rawAction === 'archive' ? 'archive' : 'upsert';
  const category = asCategory(rec.category);
  const exerciseName = typeof rec.exercise_name === 'string' ? rec.exercise_name.trim().slice(0, 100) : '';
  const muscleGroup = typeof rec.muscle_group === 'string' ? rec.muscle_group.trim().slice(0, 80) : '';
  const summary = typeof rec.summary === 'string' ? rec.summary.trim().slice(0, 400) : '';
  const targetId = typeof rec.target_id === 'string' ? rec.target_id.trim().slice(0, 120) : '';

  if (action === 'archive') {
    if (!targetId && !exerciseName && !muscleGroup && !summary) {
      return null;
    }
    return {
      action: 'archive',
      category,
      exercise_name: exerciseName,
      muscle_group: muscleGroup,
      summary,
      ...(targetId ? { target_id: targetId } : {}),
    };
  }

  if (!summary) return null;

  return {
    action: 'upsert',
    category,
    exercise_name: exerciseName,
    muscle_group: muscleGroup,
    effective_from: normalizeEffectiveFrom(rec.effective_from, category),
    summary,
  };
}

/**
 * Extracts valid memory operations from hidden ```hx-memory``` blocks and strips
 * every ```hx-memory``` fence from user-visible text. Never throws on malformed JSON.
 */
export function extractCoachMemoryOperations(rawText: string): {
  cleanedContent: string;
  operations: AIMemorySyncOperation[];
} {
  if (!rawText) {
    return { cleanedContent: '', operations: [] };
  }

  const normalized = rawText.replace(/\r\n?/g, '\n');
  const operations: AIMemorySyncOperation[] = [];

  const withoutBlocks = normalized.replace(HX_MEMORY_BLOCK_RE, (_fullMatch, body: string) => {
    const trimmed = String(body ?? '').trim();
    if (!trimmed) return '';

    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const op = parseSingleOperation(item);
          if (op) operations.push(op);
        }
      } else if (typeof parsed === 'object' && parsed !== null) {
        const record = parsed as Record<string, unknown>;
        if (Array.isArray(record.operations)) {
          for (const item of record.operations) {
            const op = parseSingleOperation(item);
            if (op) operations.push(op);
          }
        } else {
          const single = parseSingleOperation(record);
          if (single) operations.push(single);
        }
      }
    } catch {
      // Malformed JSON is ignored silently; fence is still stripped so nothing leaks.
    }

    return '';
  });

  // Also strip any unclosed trailing ```hx-memory``` fence if a stream ended early
  const cleaned = withoutBlocks
    .replace(/(?:^|\n)```hx-memory[ \t]*(?:\n[\s\S]*)?$/i, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    cleanedContent: cleaned,
    operations: operations.slice(0, 6),
  };
}

/**
 * Filters active memories for inclusion in the training context & system prompt.
 * Respects both master memory toggle and Health Data privacy toggle.
 */
export function filterMemoriesForPrompt(
  memories: readonly AIMemoryItem[],
  options: { memoryEnabled?: boolean; includeHealth?: boolean } = {}
): AIMemoryItem[] {
  const memoryEnabled = options.memoryEnabled ?? true;
  if (!memoryEnabled) return [];

  const includeHealth = options.includeHealth ?? true;
  return memories.filter((item) => {
    if (item.status === 'archived') return false;
    if (!includeHealth && item.category === 'injury_context') return false;
    return item.summary.trim().length > 0;
  });
}

export function formatMemoryBadgeLabel(memory: AIMemoryItem): string {
  const catLabel = AI_MEMORY_CATEGORY_LABELS[memory.category] ?? 'Hafıza';
  if (memory.exercise_name) {
    return `${memory.exercise_name} · ${catLabel}`;
  }
  if (memory.muscle_group) {
    return `${memory.muscle_group} · ${catLabel}`;
  }
  const short = memory.summary.length > 34 ? `${memory.summary.slice(0, 34)}…` : memory.summary;
  return `${catLabel}: ${short}`;
}
