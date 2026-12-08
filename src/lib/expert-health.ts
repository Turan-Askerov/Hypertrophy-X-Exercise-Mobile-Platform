import type {
  DetailedMuscleCatalogItem,
  DomsDailyEntry,
  DomsHistoryEntry,
  InjuryRecord,
  SaveDomsRequest,
} from '../types/expert.ts';
import { formatTrDate } from './rpe.ts';

export interface SeverityLevelMeta {
  level: number;
  label: string;
  short: string;
  injuryLabel: string;
  injuryShort: string;
  color: string;
}

// Pano kartları ve silme önizleme kartlarında kullanılan canlı renk spektrumu (web birebir)
export const BOARD_SEVERITY_LEVELS: readonly SeverityLevelMeta[] = [
  { level: 0, label: '0 · Yok', short: 'Yok', injuryLabel: '0 · Kısıt Yok', injuryShort: 'Kısıt Yok', color: '#A78BFA' },
  { level: 1, label: '1 · Çok Hafif', short: 'Çok Hafif', injuryLabel: '1 · Çok Hafif', injuryShort: 'Çok Hafif', color: '#22D3EE' },
  { level: 2, label: '2 · Hafif', short: 'Hafif', injuryLabel: '2 · Hafif', injuryShort: 'Hafif', color: '#34D399' },
  { level: 3, label: '3 · Orta', short: 'Orta', injuryLabel: '3 · Orta', injuryShort: 'Orta', color: '#FBBF24' },
  { level: 4, label: '4 · Belirgin', short: 'Belirgin', injuryLabel: '4 · Belirgin', injuryShort: 'Belirgin', color: '#FB923C' },
  { level: 5, label: '5 · Şiddetli', short: 'Şiddetli', injuryLabel: '5 · Şiddetli', injuryShort: 'Şiddetli', color: '#F43F5E' },
];

// Form giriş ölçeklerinde kullanılan yeşilden kırmızıya geçiş paleti (web birebir)
export const INPUT_SEVERITY_COLORS: readonly string[] = [
  '#10B981', // 0
  '#34D399', // 1
  '#86EFAC', // 2
  '#FCA5A5', // 3
  '#F87171', // 4
  '#EF4444', // 5
];

export interface InjuryTypeVisualMeta {
  id: string;
  label: string;
  color: string;
  bg: string;
  border: string;
}

export const INJURY_TYPE_META: Record<string, InjuryTypeVisualMeta> = {
  tendon: {
    id: 'tendon',
    label: 'Tendon',
    color: '#FF70A6',
    bg: 'rgba(255, 112, 166, 0.16)',
    border: 'rgba(255, 112, 166, 0.45)',
  },
  joint: {
    id: 'joint',
    label: 'Eklem',
    color: '#38BDF8',
    bg: 'rgba(56, 189, 248, 0.16)',
    border: 'rgba(56, 189, 248, 0.45)',
  },
  muscle_tissue: {
    id: 'muscle_tissue',
    label: 'Kas Dokusu',
    color: '#C084FC',
    bg: 'rgba(192, 132, 252, 0.16)',
    border: 'rgba(192, 132, 252, 0.45)',
  },
  bone: {
    id: 'bone',
    label: 'Kemik',
    color: '#FBBF24',
    bg: 'rgba(251, 191, 36, 0.16)',
    border: 'rgba(251, 191, 36, 0.45)',
  },
  nerve: {
    id: 'nerve',
    label: 'Sinir',
    color: '#A3E635',
    bg: 'rgba(163, 230, 53, 0.16)',
    border: 'rgba(163, 230, 53, 0.45)',
  },
  other: {
    id: 'other',
    label: 'Diğer',
    color: '#93C5FD',
    bg: 'rgba(147, 197, 253, 0.16)',
    border: 'rgba(147, 197, 253, 0.45)',
  },
};

export function clampSeverity(value: unknown): number {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(5, Math.round(num)));
}

export function getBoardSeverityMeta(severity: unknown): SeverityLevelMeta {
  const level = clampSeverity(severity);
  return BOARD_SEVERITY_LEVELS[level] ?? BOARD_SEVERITY_LEVELS[0];
}

export function getInjuryTypeMeta(
  typeId: string,
  fallbackLabels?: Record<string, string>
): InjuryTypeVisualMeta {
  const preset = INJURY_TYPE_META[typeId];
  if (preset) {
    return {
      ...preset,
      label: fallbackLabels?.[typeId] ?? preset.label,
    };
  }
  return {
    id: typeId || 'other',
    label: fallbackLabels?.[typeId] || 'Diğer',
    color: '#93C5FD',
    bg: 'rgba(147, 197, 253, 0.16)',
    border: 'rgba(147, 197, 253, 0.45)',
  };
}

export function getLocalTodayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatHealthDate(value?: string | null): string {
  if (!value) return '—';
  return formatTrDate(value);
}

export function flattenDomsHistory(daily?: Record<string, DomsDailyEntry[]>): DomsHistoryEntry[] {
  if (!daily || typeof daily !== 'object') return [];
  return Object.entries(daily)
    .flatMap(([reportDate, entries]) =>
      Array.isArray(entries)
        ? entries.map((entry) => ({
            muscle_group: String(entry?.muscle_group ?? ''),
            severity: clampSeverity(entry?.severity ?? 0),
            notes: entry?.notes ? String(entry.notes) : '',
            updated_at: entry?.updated_at,
            report_date: reportDate,
          }))
        : []
    )
    .filter((entry) => entry.muscle_group.length > 0)
    .sort((a, b) => {
      const da = String(a.report_date);
      const db = String(b.report_date);
      return db < da ? -1 : db > da ? 1 : 0;
    });
}

export function buildChangedDomsBatch(
  muscles: readonly DetailedMuscleCatalogItem[],
  resolveSeverity: (muscleId: string) => number,
  todayEntries: readonly DomsDailyEntry[]
): SaveDomsRequest[] {
  const existingMuscles = new Set(todayEntries.map((entry) => entry.muscle_group));
  const batch: SaveDomsRequest[] = [];
  for (const muscle of muscles) {
    const severity = clampSeverity(resolveSeverity(muscle.id));
    if (severity > 0 || existingMuscles.has(muscle.id)) {
      batch.push({
        muscle_group: muscle.id,
        severity,
        notes: '',
      });
    }
  }
  return batch;
}

export function computeHealthCounts(
  domsHistory: readonly DomsHistoryEntry[],
  injuries?: readonly InjuryRecord[]
) {
  const activeDomsCount = domsHistory.filter((item) => clampSeverity(item.severity) > 0).length;
  const recoveredDomsCount = domsHistory.length - activeDomsCount;
  const list = Array.isArray(injuries) ? injuries : [];
  const activeInjuryCount = list.filter((item) => item.is_active !== false).length;
  const recoveredInjuryCount = list.length - activeInjuryCount;
  return {
    activeDomsCount,
    recoveredDomsCount,
    activeInjuryCount,
    recoveredInjuryCount,
  };
}
