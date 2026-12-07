/**
 * Pure TypeScript parser & validator for Hypertrophy-X AI Coach rich messages.
 *
 * Intentionally has zero React Native / Expo imports so `node --test` can
 * execute directly against this module without a bundler.
 */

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
  | 'table'
  | 'generic';

export interface VisualPlaceholderBlock {
  type: 'visual_placeholder';
  kind: VisualPlaceholderKind;
  label: string;
  title?: string;
}

export type CoachMessageBlock =
  | KpiRowBlockData
  | BarChartBlockData
  | LineChartBlockData
  | ComparisonBlockData
  | ActionPlanBlockData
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

function parseVisualBlockJson(rawJson: string): CoachMessageBlock | null {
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
    default:
      return null;
  }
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
  const titleMatch = /"title"\s*:\s*"([^"\\]{1,64})"/.exec(body);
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
