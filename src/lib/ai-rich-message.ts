/**
 * Pure TypeScript parser & validator for Hypertrophy-X AI Coach rich messages.
 *
 * Intentionally has zero React Native / Expo imports so `node --test` can
 * execute directly against this module without a bundler.
 */

import { fastLowerTR } from './tr-text.ts';

export type CoachBlockTone =
  | 'positive'
  | 'warning'
  | 'danger'
  | 'accent'
  | 'info'
  | 'neutral';

export interface InlineTextRun {
  type: 'text' | 'bold' | 'code';
  text: string;
}

export interface KpiRowItem {
  label: string;
  value: string;
  delta?: string;
  sub?: string;
  tone?: CoachBlockTone;
}

export interface KpiRowBlockData {
  type: 'kpi_row';
  title?: string;
  items: KpiRowItem[];
}

export interface BarChartTargetRange {
  min: number;
  max: number;
  label?: string;
}

export interface BarChartItem {
  label: string;
  value: number;
  tone?: CoachBlockTone;
}

export interface BarChartBlockData {
  type: 'bar_chart';
  title: string;
  subtitle?: string;
  unit?: string;
  targetRange?: BarChartTargetRange;
  items: BarChartItem[];
}

export interface LineChartPoint {
  label: string;
  value: number;
}

export interface LineChartBlockData {
  type: 'line_chart';
  title: string;
  subtitle?: string;
  unit?: string;
  tone?: CoachBlockTone;
  points: LineChartPoint[];
}

export interface ComparisonRow {
  metric: string;
  left: string;
  right: string;
  delta?: string;
  tone?: CoachBlockTone;
}

export interface ComparisonBlockData {
  type: 'comparison';
  title: string;
  leftLabel: string;
  rightLabel: string;
  rows: ComparisonRow[];
}

export interface ActionPlanItem {
  title: string;
  detail: string;
  tag?: string;
  tone?: CoachBlockTone;
}

export interface ActionPlanBlockData {
  type: 'action_plan';
  title: string;
  items: ActionPlanItem[];
}

export interface ProgramProposalExercise {
  id?: string;
  name: string;
  sets: number;
  reps: string;
}

export interface ProgramProposalDay {
  day: string;
  type: string;
  focus: string;
  isRest: boolean;
  exercises: ProgramProposalExercise[];
}

export interface ProgramProposalWeek {
  label: string;
  days: ProgramProposalDay[];
}

export interface ProgramProposalBlockData {
  type: 'program_proposal';
  name: string;
  duration_weeks: number;
  summary?: string;
  weeks: ProgramProposalWeek[];
}

export type CoachVisualBlockData =
  | KpiRowBlockData
  | BarChartBlockData
  | LineChartBlockData
  | ComparisonBlockData
  | ActionPlanBlockData
  | ProgramProposalBlockData;

export interface RichTableBlock {
  type: 'table';
  headers: string[];
  rows: string[][];
}

export interface HeadingBlock {
  type: 'heading';
  level: 1 | 2 | 3;
  text: string;
  runs: InlineTextRun[];
}

export interface ParagraphBlock {
  type: 'paragraph';
  text: string;
  runs: InlineTextRun[];
}

export interface RichListItem {
  text: string;
  runs: InlineTextRun[];
}

export interface BulletListBlock {
  type: 'bullet_list';
  items: RichListItem[];
}

export interface OrderedListItem {
  index: number;
  text: string;
  runs: InlineTextRun[];
}

export interface OrderedListBlock {
  type: 'ordered_list';
  items: OrderedListItem[];
}

export interface CalloutBlock {
  type: 'callout';
  text: string;
  runs: InlineTextRun[];
  tone?: CoachBlockTone;
}

export type VisualPlaceholderKind =
  | 'kpi_row'
  | 'bar_chart'
  | 'line_chart'
  | 'comparison'
  | 'action_plan'
  | 'program_proposal'
  | 'table'
  | 'generic';

export interface VisualPlaceholderBlock {
  type: 'visual_placeholder';
  kind: VisualPlaceholderKind;
  label: string;
  title?: string;
}

export type CoachMessageBlock =
  | CoachVisualBlockData
  | RichTableBlock
  | VisualPlaceholderBlock
  | HeadingBlock
  | ParagraphBlock
  | BulletListBlock
  | OrderedListBlock
  | CalloutBlock;

const VALID_TONES: ReadonlySet<CoachBlockTone> = new Set<CoachBlockTone>([
  'positive',
  'warning',
  'danger',
  'accent',
  'info',
  'neutral',
]);

const VISUAL_FENCE_LANGS = new Set(['hx-block', 'hx-chart', 'json']);
const HIDDEN_FENCE_LANGS = new Set(['hx-memory']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function asNonEmptyString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function asTone(value: unknown): CoachBlockTone | undefined {
  if (typeof value !== 'string') return undefined;
  return VALID_TONES.has(value as CoachBlockTone)
    ? (value as CoachBlockTone)
    : undefined;
}

function pushTextRun(runs: InlineTextRun[], text: string): void {
  if (text.length === 0) return;
  const last = runs[runs.length - 1];
  if (last && last.type === 'text') {
    last.text += text;
    return;
  }
  runs.push({ type: 'text', text });
}

/**
 * Parses `**bold**` and `` `code` `` inline markers while treating unclosed
 * or empty markers safely as plain text.
 */
export function parseInlineRuns(text: string): InlineTextRun[] {
  if (!text) return [];

  const runs: InlineTextRun[] = [];
  let plain = '';
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    if (ch === '`') {
      const end = text.indexOf('`', i + 1);
      if (end > i + 1 && !text.slice(i + 1, end).includes('\n')) {
        pushTextRun(runs, plain);
        plain = '';
        runs.push({ type: 'code', text: text.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
      plain += ch;
      i += 1;
      continue;
    }

    if (ch === '*' && text[i + 1] === '*') {
      const end = text.indexOf('**', i + 2);
      if (end > i + 2 && !text.slice(i + 2, end).includes('\n')) {
        pushTextRun(runs, plain);
        plain = '';
        runs.push({ type: 'bold', text: text.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
      plain += '**';
      i += 2;
      continue;
    }

    plain += ch;
    i += 1;
  }

  pushTextRun(runs, plain);
  return runs;
}

function parseKpiRowBlock(raw: Record<string, unknown>): KpiRowBlockData | null {
  if (!Array.isArray(raw.items) || raw.items.length === 0) return null;

  const items: KpiRowItem[] = [];
  for (const entry of raw.items) {
    if (!isRecord(entry)) return null;
    const label = asNonEmptyString(entry.label);
    const value = asNonEmptyString(entry.value);
    if (!label || !value) return null;

    const item: KpiRowItem = { label, value };
    const delta = asNonEmptyString(entry.delta);
    const sub = asNonEmptyString(entry.sub);
    const tone = asTone(entry.tone);
    if (delta) item.delta = delta;
    if (sub) item.sub = sub;
    if (tone) item.tone = tone;
    items.push(item);
  }

  const block: KpiRowBlockData = { type: 'kpi_row', items };
  const title = asNonEmptyString(raw.title);
  if (title) block.title = title;
  return block;
}

function parseTargetRange(value: unknown): BarChartTargetRange | undefined {
  if (!isRecord(value)) return undefined;
  if (!isFiniteNumber(value.min) || !isFiniteNumber(value.max)) return undefined;
  if (value.min > value.max) return undefined;

  const range: BarChartTargetRange = { min: value.min, max: value.max };
  const label = asNonEmptyString(value.label);
  if (label) range.label = label;
  return range;
}

function parseBarChartBlock(raw: Record<string, unknown>): BarChartBlockData | null {
  const title = asNonEmptyString(raw.title);
  if (!title || !Array.isArray(raw.items) || raw.items.length === 0) return null;

  const items: BarChartItem[] = [];
  for (const entry of raw.items) {
    if (!isRecord(entry)) return null;
    const label = asNonEmptyString(entry.label);
    if (!label || !isFiniteNumber(entry.value)) return null;

    const item: BarChartItem = { label, value: entry.value };
    const tone = asTone(entry.tone);
    if (tone) item.tone = tone;
    items.push(item);
  }

  const block: BarChartBlockData = { type: 'bar_chart', title, items };
  const subtitle = asNonEmptyString(raw.subtitle);
  const unit = asNonEmptyString(raw.unit);
  const targetRange = parseTargetRange(raw.targetRange);
  if (subtitle) block.subtitle = subtitle;
  if (unit) block.unit = unit;
  if (targetRange) block.targetRange = targetRange;
  return block;
}

function parseLineChartBlock(raw: Record<string, unknown>): LineChartBlockData | null {
  const title = asNonEmptyString(raw.title);
  if (!title || !Array.isArray(raw.points) || raw.points.length === 0) return null;

  const points: LineChartPoint[] = [];
  for (const entry of raw.points) {
    if (!isRecord(entry)) return null;
    const label = asNonEmptyString(entry.label);
    if (!label || !isFiniteNumber(entry.value)) return null;
    points.push({ label, value: entry.value });
  }

  const block: LineChartBlockData = { type: 'line_chart', title, points };
  const subtitle = asNonEmptyString(raw.subtitle);
  const unit = asNonEmptyString(raw.unit);
  const tone = asTone(raw.tone);
  if (subtitle) block.subtitle = subtitle;
  if (unit) block.unit = unit;
  if (tone) block.tone = tone;
  return block;
}

function parseComparisonBlock(raw: Record<string, unknown>): ComparisonBlockData | null {
  const title = asNonEmptyString(raw.title);
  const leftLabel = asNonEmptyString(raw.leftLabel);
  const rightLabel = asNonEmptyString(raw.rightLabel);
  if (!title || !leftLabel || !rightLabel) return null;
  if (!Array.isArray(raw.rows) || raw.rows.length === 0) return null;

  const rows: ComparisonRow[] = [];
  for (const entry of raw.rows) {
    if (!isRecord(entry)) return null;
    const metric = asNonEmptyString(entry.metric);
    const left = asNonEmptyString(entry.left);
    const right = asNonEmptyString(entry.right);
    if (!metric || !left || !right) return null;

    const row: ComparisonRow = { metric, left, right };
    const delta = asNonEmptyString(entry.delta);
    const tone = asTone(entry.tone);
    if (delta) row.delta = delta;
    if (tone) row.tone = tone;
    rows.push(row);
  }

  return { type: 'comparison', title, leftLabel, rightLabel, rows };
}

function parseActionPlanBlock(raw: Record<string, unknown>): ActionPlanBlockData | null {
  const title = asNonEmptyString(raw.title);
  if (!title || !Array.isArray(raw.items) || raw.items.length === 0) return null;

  const items: ActionPlanItem[] = [];
  for (const entry of raw.items) {
    if (!isRecord(entry)) return null;
    const itemTitle = asNonEmptyString(entry.title);
    const detail = asNonEmptyString(entry.detail);
    if (!itemTitle || !detail) return null;

    const item: ActionPlanItem = { title: itemTitle, detail };
    const tag = asNonEmptyString(entry.tag);
    const tone = asTone(entry.tone);
    if (tag) item.tag = tag;
    if (tone) item.tone = tone;
    items.push(item);
  }

  return { type: 'action_plan', title, items };
}

const PROPOSAL_WEEKDAYS = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
] as const;

const WEEKDAY_ALIASES: Record<string, number> = {
  pazartesi: 0,
  pzt: 0,
  monday: 0,
  mon: 0,
  salı: 1,
  sali: 1,
  sal: 1,
  tuesday: 1,
  tue: 1,
  çarşamba: 2,
  carsamba: 2,
  çar: 2,
  car: 2,
  wednesday: 2,
  wed: 2,
  perşembe: 3,
  persembe: 3,
  per: 3,
  thursday: 3,
  thu: 3,
  cuma: 4,
  cum: 4,
  friday: 4,
  fri: 4,
  cumartesi: 5,
  cmt: 5,
  saturday: 5,
  sat: 5,
  pazar: 6,
  paz: 6,
  sunday: 6,
  sun: 6,
};

const PROPOSAL_REST_TOKENS = new Set([
  'dinlenme',
  'rest',
  'off',
  'tatil',
  'toparlanma',
  'recovery',
]);

function resolveProposalWeekdayIndex(dayValue: unknown): number | null {
  const clean = fastLowerTR(typeof dayValue === 'string' ? dayValue.trim() : '');
  if (!clean) return null;
  if (clean in WEEKDAY_ALIASES) {
    return WEEKDAY_ALIASES[clean];
  }
  const firstToken = clean.split(/[\s.,/-]+/)[0] ?? '';
  if (firstToken in WEEKDAY_ALIASES) {
    return WEEKDAY_ALIASES[firstToken];
  }
  return null;
}

function isProposalRestLabel(value?: string): boolean {
  if (!value) return false;
  const normalized = fastLowerTR(value)
    .replace(/[^a-z0-9ğüşıöç]/g, ' ')
    .trim();
  if (!normalized) return false;
  return normalized.split(/\s+/).some((token) => PROPOSAL_REST_TOKENS.has(token));
}

function parseOptionalRestFlag(raw: Record<string, unknown>): boolean | undefined {
  const flag = raw.isRest !== undefined ? raw.isRest : raw.is_rest;
  if (typeof flag === 'boolean') return flag;
  if (flag === 1 || flag === '1' || flag === 'true') return true;
  if (flag === 0 || flag === '0' || flag === 'false') return false;
  return undefined;
}

function clampExerciseSets(value: unknown, setsData?: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(1, Math.min(20, Math.round(value)));
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const match = /^-?\d+/.exec(trimmed);
    if (match) {
      const parsed = Number(match[0]);
      if (Number.isFinite(parsed)) {
        return Math.max(1, Math.min(20, Math.round(parsed)));
      }
    }
  }
  if (Array.isArray(setsData) && setsData.length > 0) {
    return Math.max(1, Math.min(20, setsData.length));
  }
  return 3;
}

function normalizeExerciseReps(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return String(Math.round(value));
  }
  if (typeof value === 'string') {
    const trimmed = value.trim().replace(/\s+/g, ' ');
    if (trimmed.length > 0) return trimmed;
  }
  return '8-12';
}

function mapRawDaysToWeekdaySlots<T>(rawDays: readonly T[], getDayLabel: (item: T) => unknown): (T | undefined)[] {
  const slots: (T | undefined)[] = Array.from({ length: PROPOSAL_WEEKDAYS.length }, () => undefined);
  const unassigned: T[] = [];

  for (const item of rawDays) {
    const slotIdx = resolveProposalWeekdayIndex(getDayLabel(item));
    if (slotIdx !== null && slots[slotIdx] === undefined) {
      slots[slotIdx] = item;
    } else {
      unassigned.push(item);
    }
  }

  let nextFree = 0;
  for (const item of unassigned) {
    while (nextFree < slots.length && slots[nextFree] !== undefined) {
      nextFree += 1;
    }
    if (nextFree >= slots.length) break;
    slots[nextFree] = item;
    nextFree += 1;
  }

  return slots;
}

/**
 * Validates and normalizes a `program_proposal` JSON payload from AI output.
 * Rejects payloads with no weeks or 0 total exercises across all weeks.
 */
export function normalizeProgramProposalBlock(raw: unknown): ProgramProposalBlockData | null {
  if (!isRecord(raw)) return null;
  if (raw.type !== undefined && raw.type !== 'program_proposal') return null;
  if (!Array.isArray(raw.weeks) || raw.weeks.length === 0) return null;

  const rawWeeks = raw.weeks.slice(0, 4);
  const normalizedWeeks: ProgramProposalWeek[] = [];
  let totalExercises = 0;

  for (const rawWeek of rawWeeks) {
    if (!isRecord(rawWeek) || !Array.isArray(rawWeek.days)) continue;
    const rawDayObjects = rawWeek.days.filter(isRecord);
    const slottedDays = mapRawDaysToWeekdaySlots(rawDayObjects, (d) => d.day);

    const normalizedDays: ProgramProposalDay[] = PROPOSAL_WEEKDAYS.map((weekdayName, dayIdx) => {
      const entry = slottedDays[dayIdx];
      if (!entry) {
        return {
          day: weekdayName,
          type: 'Dinlenme',
          focus: 'Toparlanma',
          isRest: true,
          exercises: [],
        };
      }

      const explicitRest = parseOptionalRestFlag(entry);
      const rawType = asNonEmptyString(entry.type) ?? asNonEmptyString(entry.session_type);
      const rawFocus = asNonEmptyString(entry.focus);

      if (explicitRest === true) {
        return {
          day: weekdayName,
          type: rawType ?? 'Dinlenme',
          focus: rawFocus ?? 'Toparlanma',
          isRest: true,
          exercises: [],
        };
      }

      const exercises: ProgramProposalExercise[] = [];
      if (Array.isArray(entry.exercises)) {
        for (const rawEx of entry.exercises) {
          if (!isRecord(rawEx)) continue;
          const exName =
            asNonEmptyString(rawEx.name) ??
            asNonEmptyString(rawEx.exercise_name) ??
            asNonEmptyString(rawEx.title);
          if (!exName) continue;

          const exId = asNonEmptyString(rawEx.id) ?? asNonEmptyString(rawEx.exercise_id);
          const sets = clampExerciseSets(rawEx.sets, rawEx.sets_data);
          const reps = normalizeExerciseReps(rawEx.reps);
          const normalizedEx: ProgramProposalExercise = exId
            ? { id: exId, name: exName, sets, reps }
            : { name: exName, sets, reps };
          exercises.push(normalizedEx);
        }
      }

      const isRest =
        isProposalRestLabel(rawType) ||
        exercises.length === 0;

      if (isRest) {
        return {
          day: weekdayName,
          type: rawType ?? 'Dinlenme',
          focus: rawFocus ?? 'Toparlanma',
          isRest: true,
          exercises: [],
        };
      }

      totalExercises += exercises.length;
      return {
        day: weekdayName,
        type: rawType ?? 'Antrenman',
        focus: rawFocus ?? '',
        isRest: false,
        exercises,
      };
    });

    const weekLabel =
      asNonEmptyString(rawWeek.label) ?? `${normalizedWeeks.length + 1}. Hafta`;
    normalizedWeeks.push({
      label: weekLabel,
      days: normalizedDays,
    });
  }

  if (normalizedWeeks.length === 0 || totalExercises === 0) {
    return null;
  }

  const name = (
    asNonEmptyString(raw.name) ??
    asNonEmptyString(raw.title) ??
    'AI Koç Antrenman Programı'
  ).slice(0, 120);
  const summary = asNonEmptyString(raw.summary);
  const durationWeeks = Math.max(1, Math.min(4, normalizedWeeks.length));

  const block: ProgramProposalBlockData = {
    type: 'program_proposal',
    name,
    duration_weeks: durationWeeks,
    weeks: normalizedWeeks,
  };
  if (summary) {
    block.summary = summary;
  }
  return block;
}

export interface ProgramProposalFingerprintExercise {
  id?: string;
  exercise_id?: string;
  name?: string;
  exercise_name?: string;
  title?: string;
  sets?: number | string;
  reps?: string | number;
  sets_data?: readonly unknown[];
}

export interface ProgramProposalFingerprintDay {
  day?: string;
  isRest?: boolean;
  type?: string;
  session_type?: string;
  exercises?: readonly ProgramProposalFingerprintExercise[] | null;
}

export interface ProgramProposalFingerprintWeek {
  days?: readonly ProgramProposalFingerprintDay[] | null;
}

export interface ProgramProposalFingerprintInput {
  name?: string | null;
  duration_weeks?: number | null;
  weeks?: readonly ProgramProposalFingerprintWeek[] | null;
}

/**
 * Produces a deterministic fingerprint for both an AI `ProgramProposalBlockData`
 * and a persisted `ExpertRecommendation` so UI state can verify whether a proposal
 * has already been imported.
 */
export function buildProgramProposalFingerprint(
  input: ProgramProposalFingerprintInput | null | undefined
): string {
  if (!input || !Array.isArray(input.weeks) || input.weeks.length === 0) {
    return '';
  }

  const effectiveWeeks = input.weeks.slice(0, 4);
  const normalizedName = fastLowerTR(String(input.name ?? '').trim())
    .replace(/\s+/g, ' ')
    .slice(0, 120);

  let totalExercises = 0;
  const weekTokens: string[] = [];

  for (const week of effectiveWeeks) {
    const rawDays: readonly ProgramProposalFingerprintDay[] = Array.isArray(week?.days)
      ? week.days
      : [];
    const slottedDays = mapRawDaysToWeekdaySlots(rawDays, (d) => d?.day);

    const dayTokens: string[] = [];
    for (let dayIdx = 0; dayIdx < PROPOSAL_WEEKDAYS.length; dayIdx += 1) {
      const day = slottedDays[dayIdx];
      if (!day) {
        dayTokens.push(`${dayIdx}:rest`);
        continue;
      }

      const rawType = String(day.type ?? day.session_type ?? '').trim();
      const rawExercises = Array.isArray(day.exercises) ? day.exercises : [];
      const exTokens: string[] = [];

      if (!day.isRest && !isProposalRestLabel(rawType)) {
        for (const ex of rawExercises) {
          if (!ex) continue;
          const exName = fastLowerTR(
            String(ex.name ?? ex.exercise_name ?? ex.title ?? '').trim()
          ).replace(/\s+/g, ' ');
          if (!exName) continue;
          const sets = clampExerciseSets(ex.sets, ex.sets_data);
          const reps = fastLowerTR(normalizeExerciseReps(ex.reps));
          exTokens.push(`${exName}|${sets}|${reps}`);
        }
      }

      if (exTokens.length === 0) {
        dayTokens.push(`${dayIdx}:rest`);
      } else {
        totalExercises += exTokens.length;
        const dayType = fastLowerTR(rawType || 'antrenman').replace(/\s+/g, ' ');
        dayTokens.push(`${dayIdx}:${dayType}:${exTokens.join(';')}`);
      }
    }

    weekTokens.push(dayTokens.join(','));
  }

  if (totalExercises === 0) {
    return '';
  }

  const durationWeeks = Math.max(1, Math.min(4, effectiveWeeks.length));
  return `${normalizedName}#${durationWeeks}#${weekTokens.join('||')}`;
}

export function parseVisualBlock(rawJson: string): CoachVisualBlockData | null {
  const trimmed = rawJson.trim();
  if (!trimmed) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || typeof parsed.type !== 'string') return null;

  switch (parsed.type) {
    case 'kpi_row':
      return parseKpiRowBlock(parsed);
    case 'bar_chart':
      return parseBarChartBlock(parsed);
    case 'line_chart':
      return parseLineChartBlock(parsed);
    case 'comparison':
      return parseComparisonBlock(parsed);
    case 'action_plan':
      return parseActionPlanBlock(parsed);
    case 'program_proposal':
      return normalizeProgramProposalBlock(parsed);
    default:
      return null;
  }
}

function parseVisualBlockJson(rawJson: string): CoachMessageBlock | null {
  return parseVisualBlock(rawJson);
}

const FENCE_OPEN_RE = /^\s*```([a-zA-Z0-9_-]*)\s*$/;
const FENCE_CLOSE_RE = /^\s*```\s*$/;
const HEADING_RE = /^\s*(#{1,6})\s+(.+?)\s*$/;
const BULLET_RE = /^\s*[-*•]\s+(.+)$/;
const ORDERED_RE = /^\s*(\d+)[.)]\s+(.+)$/;
const BLOCKQUOTE_RE = /^\s*>\s?(.*)$/;
const TABLE_SEP_RE = /^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/;

function splitPipeCells(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);

  const cells: string[] = [];
  let current = '';
  for (let i = 0; i < trimmed.length; i += 1) {
    if (trimmed[i] === '\\' && trimmed[i + 1] === '|') {
      current += '|';
      i += 1;
      continue;
    }
    if (trimmed[i] === '|') {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += trimmed[i];
  }
  cells.push(current.trim());
  return cells;
}

function isTableStart(lines: string[], index: number): boolean {
  if (index + 1 >= lines.length) return false;
  const headerLine = lines[index];
  const sepLine = lines[index + 1];
  if (!headerLine.includes('|') || !TABLE_SEP_RE.test(sepLine)) return false;

  const headers = splitPipeCells(headerLine);
  return headers.length >= 2 && headers.some((cell) => cell.length > 0);
}

function inferCalloutTone(text: string): CoachBlockTone | undefined {
  const trimmed = text.trim();
  if (/^(?:⚠️|⚡|dikkat|uyarı)/i.test(trimmed)) return 'warning';
  if (/^(?:🚨|⛔|risk|tehlike|kırmızı)/i.test(trimmed)) return 'danger';
  if (/^(?:✅|🏆|🔥|harika|başarı)/i.test(trimmed)) return 'positive';
  if (/^(?:💡|ℹ️|not|ipucu|bilgi)/i.test(trimmed)) return 'info';
  return undefined;
}

function isBlockStarter(lines: string[], index: number): boolean {
  const line = lines[index];
  if (line.trim() === '') return true;
  if (FENCE_OPEN_RE.test(line)) return true;
  if (HEADING_RE.test(line)) return true;
  if (BULLET_RE.test(line)) return true;
  if (ORDERED_RE.test(line)) return true;
  if (BLOCKQUOTE_RE.test(line)) return true;
  if (isTableStart(lines, index)) return true;
  return false;
}

function inferVisualPlaceholder(body: string): VisualPlaceholderBlock {
  const typeMatch = /"type"\s*:\s*"([^"]+)"/.exec(body);
  const rawType = typeMatch ? typeMatch[1].trim() : '';
  const titleMatch = /"(?:title|name)"\s*:\s*"([^"\\]{1,64})"/.exec(body);
  const title = titleMatch ? asNonEmptyString(titleMatch[1]) : undefined;

  let kind: VisualPlaceholderKind = 'generic';
  let label = 'Görsel bileşen hazırlanıyor...';

  switch (rawType) {
    case 'kpi_row':
      kind = 'kpi_row';
      label = 'Özet metrik kartları hazırlanıyor...';
      break;
    case 'bar_chart':
      kind = 'bar_chart';
      label = 'Hacim grafiği çiziliyor...';
      break;
    case 'line_chart':
      kind = 'line_chart';
      label = 'Trend eğrisi oluşturuluyor...';
      break;
    case 'comparison':
      kind = 'comparison';
      label = 'Karşılaştırma kartı hazırlanıyor...';
      break;
    case 'action_plan':
      kind = 'action_plan';
      label = 'Aksiyon planı derleniyor...';
      break;
    case 'program_proposal':
      kind = 'program_proposal';
      label = 'Antrenman programı hazırlanıyor...';
      break;
    default:
      break;
  }

  return title
    ? { type: 'visual_placeholder', kind, label, title }
    : { type: 'visual_placeholder', kind, label };
}

function isPartialOpeningBacktickFenceAtEof(line: string, index: number, totalLines: number): boolean {
  if (index !== totalLines - 1) return false;
  return /^\s*`{1,3}[a-z0-9_-]*\s*$/i.test(line);
}

/**
 * Parses an AI coach Markdown + `hx-block` response into structured visual
 * and prose blocks. Never throws on malformed or truncated input.
 */
export function parseCoachMessage(
  raw: string,
  options?: { isStreaming?: boolean }
): CoachMessageBlock[] {
  if (!raw) return [];
  const normalized = raw.replace(/\r\n?/g, '\n');
  if (normalized.trim().length === 0) return [];

  const isStreaming = Boolean(options?.isStreaming);
  const lines = normalized.split('\n');
  const blocks: CoachMessageBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === '') {
      i += 1;
      continue;
    }

    if (isStreaming && isPartialOpeningBacktickFenceAtEof(line, i, lines.length)) {
      i += 1;
      continue;
    }

    // 1. Fenced blocks (```hx-block, ```hx-chart, ```json, or generic)
    const fenceMatch = FENCE_OPEN_RE.exec(line);
    if (fenceMatch) {
      const lang = fenceMatch[1].toLowerCase();
      let closeIdx = i + 1;
      while (closeIdx < lines.length && !FENCE_CLOSE_RE.test(lines[closeIdx])) {
        closeIdx += 1;
      }

      const isClosed = closeIdx < lines.length;
      const body = lines.slice(i + 1, closeIdx).join('\n');
      i = isClosed ? closeIdx + 1 : lines.length;

      if (HIDDEN_FENCE_LANGS.has(lang)) {
        continue;
      }

      if (VISUAL_FENCE_LANGS.has(lang)) {
        if (!isClosed) {
          if (isStreaming) {
            blocks.push(inferVisualPlaceholder(body));
          }
          continue;
        }
        const visualBlock = parseVisualBlockJson(body);
        if (visualBlock) {
          blocks.push(visualBlock);
        }
        continue;
      }

      if (!isClosed && isStreaming) {
        continue;
      }

      const trimmedBody = body.trim();
      if (trimmedBody.length > 0) {
        blocks.push({
          type: 'paragraph',
          text: trimmedBody,
          runs: [{ type: 'code', text: trimmedBody }],
        });
      }
      continue;
    }

    // 2. Headings (#, ##, ###)
    const headingMatch = HEADING_RE.exec(line);
    if (headingMatch) {
      const level = Math.min(headingMatch[1].length, 3) as 1 | 2 | 3;
      const text = headingMatch[2].replace(/\s+#+\s*$/, '').trim();
      if (text.length > 0) {
        blocks.push({
          type: 'heading',
          level,
          text,
          runs: parseInlineRuns(text),
        });
      }
      i += 1;
      continue;
    }

    // 3. Markdown pipe tables
    if (isTableStart(lines, i)) {
      const headers = splitPipeCells(lines[i]);
      let rowIdx = i + 2;
      const rows: string[][] = [];

      while (rowIdx < lines.length) {
        const rowLine = lines[rowIdx];
        if (
          rowLine.trim() === '' ||
          !rowLine.includes('|') ||
          FENCE_OPEN_RE.test(rowLine) ||
          TABLE_SEP_RE.test(rowLine)
        ) {
          break;
        }
        const cells = splitPipeCells(rowLine);
        const normalizedRow = headers.map((_, colIdx) => cells[colIdx] ?? '');
        rows.push(normalizedRow);
        rowIdx += 1;
      }

      i = rowIdx;
      if (rows.length > 0) {
        blocks.push({ type: 'table', headers, rows });
      } else if (isStreaming) {
        blocks.push({
          type: 'visual_placeholder',
          kind: 'table',
          label: 'Tablo hazırlanıyor...',
        });
      }
      continue;
    }

    // Suppress incomplete trailing table header line at EOF while streaming
    if (isStreaming && i === lines.length - 1 && line.trim().startsWith('|')) {
      blocks.push({
        type: 'visual_placeholder',
        kind: 'table',
        label: 'Tablo hazırlanıyor...',
      });
      i += 1;
      continue;
    }

    // 4. Blockquotes / callouts (> ...)
    if (BLOCKQUOTE_RE.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length) {
        const qm = BLOCKQUOTE_RE.exec(lines[i]);
        if (!qm) break;
        const cleaned = qm[1].trim();
        if (cleaned.length > 0) quoteLines.push(cleaned);
        i += 1;
      }
      const text = quoteLines.join('\n').trim();
      if (text.length > 0) {
        const tone = inferCalloutTone(text);
        const callout: CalloutBlock = {
          type: 'callout',
          text,
          runs: parseInlineRuns(text),
        };
        if (tone) callout.tone = tone;
        blocks.push(callout);
      }
      continue;
    }

    // 5. Bullet lists (- , * , • )
    if (BULLET_RE.test(line)) {
      const items: RichListItem[] = [];
      while (i < lines.length) {
        const bm = BULLET_RE.exec(lines[i]);
        if (!bm) break;
        const text = bm[1].trim();
        if (text.length > 0) {
          items.push({ text, runs: parseInlineRuns(text) });
        }
        i += 1;
      }
      if (items.length > 0) {
        blocks.push({ type: 'bullet_list', items });
      }
      continue;
    }

    // 6. Ordered lists (1. , 2) )
    if (ORDERED_RE.test(line)) {
      const items: OrderedListItem[] = [];
      while (i < lines.length) {
        const om = ORDERED_RE.exec(lines[i]);
        if (!om) break;
        const index = Number(om[1]);
        const text = om[2].trim();
        if (text.length > 0 && Number.isFinite(index)) {
          items.push({ index, text, runs: parseInlineRuns(text) });
        }
        i += 1;
      }
      if (items.length > 0) {
        blocks.push({ type: 'ordered_list', items });
      }
      continue;
    }

    // 7. Paragraphs
    const paraLines: string[] = [];
    while (i < lines.length && !isBlockStarter(lines, i)) {
      paraLines.push(lines[i].trimEnd());
      i += 1;
    }
    const text = paraLines.join('\n').trim();
    if (text.length > 0) {
      blocks.push({
        type: 'paragraph',
        text,
        runs: parseInlineRuns(text),
      });
    }
  }

  return blocks;
}
