import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import Reanimated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Polygon,
  Polyline,
  Rect,
  Stop,
} from 'react-native-svg';

import {
  parseCoachMessage,
  parseInlineRuns,
  type ActionPlanBlockData,
  type BarChartBlockData,
  type BulletListBlock,
  type CalloutBlock,
  type CoachBlockTone,
  type CoachMessageBlock,
  type ComparisonBlockData,
  type HeadingBlock,
  type InlineTextRun,
  type KpiRowBlockData,
  type LineChartBlockData,
  type OrderedListBlock,
  type ParagraphBlock,
  type RichTableBlock,
  type VisualPlaceholderBlock,
} from '@/lib/ai-rich-message';

const STREAM_EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

const C = {
  bg: '#080B14',
  card: '#101524',
  cardInner: '#0B0F1A',
  surfaceSoft: '#131A2D',
  border: 'rgba(255, 255, 255, 0.08)',
  borderSoft: 'rgba(255, 255, 255, 0.05)',
  text: '#F8FAFC',
  textSoft: '#E2E8F0',
  muted: '#94A3B8',
  dim: '#64748B',
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleBg: 'rgba(139, 92, 246, 0.16)',
  purpleBorder: 'rgba(139, 92, 246, 0.38)',
  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.36)',
  amber: '#F59E0B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.14)',
  amberBorder: 'rgba(245, 158, 11, 0.36)',
  info: '#38BDF8',
  infoBg: 'rgba(56, 189, 248, 0.14)',
  infoBorder: 'rgba(56, 189, 248, 0.34)',
  danger: '#EF4444',
  dangerLight: '#FCA5A5',
  dangerBg: 'rgba(239, 68, 68, 0.14)',
  dangerBorder: 'rgba(239, 68, 68, 0.34)',
  neutralBg: 'rgba(148, 163, 184, 0.10)',
  neutralBorder: 'rgba(255, 255, 255, 0.10)',
  codeBg: '#182036',
} as const;

export interface CoachToneColors {
  text: string;
  accent: string;
  bg: string;
  border: string;
}

export function resolveCoachToneColors(tone?: CoachBlockTone): CoachToneColors {
  switch (tone) {
    case 'positive':
      return {
        text: C.emeraldLight,
        accent: C.emerald,
        bg: C.emeraldBg,
        border: C.emeraldBorder,
      };
    case 'warning':
      return {
        text: C.amberLight,
        accent: C.amber,
        bg: C.amberBg,
        border: C.amberBorder,
      };
    case 'danger':
      return {
        text: C.dangerLight,
        accent: C.danger,
        bg: C.dangerBg,
        border: C.dangerBorder,
      };
    case 'info':
      return {
        text: C.info,
        accent: C.info,
        bg: C.infoBg,
        border: C.infoBorder,
      };
    case 'accent':
      return {
        text: C.purpleLight,
        accent: C.purple,
        bg: C.purpleBg,
        border: C.purpleBorder,
      };
    case 'neutral':
    default:
      return {
        text: C.muted,
        accent: C.dim,
        bg: C.neutralBg,
        border: C.neutralBorder,
      };
  }
}

function formatMetricValue(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (Number.isInteger(value)) return String(value);
  return Number(value.toFixed(2)).toString();
}

function formatUnitSuffix(unit?: string): string {
  if (!unit) return '';
  return unit === '%' ? '%' : ` ${unit}`;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function renderStyledRunSpan(
  run: InlineTextRun,
  key: React.Key,
  overrideColor?: string
): React.ReactNode {
  if (run.type === 'bold') {
    return (
      <Text
        key={key}
        style={[styles.inlineBold, overrideColor ? { color: overrideColor } : null]}
      >
        {run.text}
      </Text>
    );
  }
  if (run.type === 'code') {
    return (
      <Text
        key={key}
        style={[styles.inlineCode, overrideColor ? { color: overrideColor } : null]}
      >
        {` ${run.text} `}
      </Text>
    );
  }
  if (overrideColor) {
    return (
      <Text key={key} style={{ color: overrideColor }}>
        {run.text}
      </Text>
    );
  }
  return <React.Fragment key={key}>{run.text}</React.Fragment>;
}

function InlineRunsText({
  runs,
  style,
  streamingWave = false,
}: {
  runs: InlineTextRun[];
  style?: StyleProp<TextStyle>;
  streamingWave?: boolean;
}) {
  if (!streamingWave) {
    return (
      <Text style={style}>
        {runs.map((run, idx) => renderStyledRunSpan(run, idx))}
      </Text>
    );
  }

  let totalLen = 0;
  for (const run of runs) totalLen += run.text.length;

  if (totalLen <= 4) {
    return (
      <Text style={style}>
        {runs.map((run, idx) => renderStyledRunSpan(run, idx, 'rgba(248, 250, 252, 0.38)'))}
      </Text>
    );
  }

  const tailWindow = Math.min(28, Math.max(10, Math.floor(totalLen * 0.45)));
  const midCutoff = Math.max(0, totalLen - tailWindow);
  const tipCutoff = Math.max(midCutoff, totalLen - Math.ceil(tailWindow * 0.45));

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  runs.forEach((run, rIdx) => {
    const start = cursor;
    const end = cursor + run.text.length;
    cursor = end;

    const slices: { from: number; to: number; color?: string }[] = [
      { from: start, to: Math.min(end, midCutoff) },
      {
        from: Math.max(start, midCutoff),
        to: Math.min(end, tipCutoff),
        color: 'rgba(248, 250, 252, 0.72)',
      },
      {
        from: Math.max(start, tipCutoff),
        to: end,
        color: 'rgba(248, 250, 252, 0.34)',
      },
    ];

    slices.forEach((seg, sIdx) => {
      if (seg.to <= seg.from) return;
      const sliceText = run.text.slice(seg.from - start, seg.to - start);
      nodes.push(
        renderStyledRunSpan(
          { type: run.type, text: sliceText },
          `${rIdx}-${sIdx}`,
          seg.color
        )
      );
    });
  });

  return <Text style={style}>{nodes}</Text>;
}

function HeadingRenderer({
  block,
  streamingWave,
}: {
  block: HeadingBlock;
  streamingWave: boolean;
}) {
  if (block.level === 1) {
    return (
      <View style={styles.h1Row}>
        <View style={styles.h1Accent} />
        <InlineRunsText runs={block.runs} style={styles.h1Text} streamingWave={streamingWave} />
      </View>
    );
  }
  if (block.level === 2) {
    return <InlineRunsText runs={block.runs} style={styles.h2Text} streamingWave={streamingWave} />;
  }
  return <InlineRunsText runs={block.runs} style={styles.h3Text} streamingWave={streamingWave} />;
}

function ParagraphRenderer({
  block,
  isStreaming,
  isTailBlock,
  reducedMotion,
}: {
  block: ParagraphBlock;
  isStreaming: boolean;
  isTailBlock: boolean;
  reducedMotion: boolean;
}) {
  const wave = isStreaming && isTailBlock && !reducedMotion;

  if (!isStreaming || !block.text.includes('\n')) {
    return (
      <InlineRunsText
        runs={block.runs}
        style={styles.paragraphText}
        streamingWave={wave}
      />
    );
  }

  const lineParts = block.text.split('\n');
  return (
    <View style={styles.paraLineStack}>
      {lineParts.map((lineText, idx) => (
        <Reanimated.View
          key={`pl-${idx}`}
          entering={
            reducedMotion
              ? FadeIn.duration(140)
              : FadeInDown.duration(300).easing(STREAM_EASE_OUT)
          }
        >
          <InlineRunsText
            runs={parseInlineRuns(lineText)}
            style={styles.paragraphText}
            streamingWave={wave && idx === lineParts.length - 1}
          />
        </Reanimated.View>
      ))}
    </View>
  );
}

function BulletListRenderer({
  block,
  isStreaming,
  isTailBlock,
  reducedMotion,
}: {
  block: BulletListBlock;
  isStreaming: boolean;
  isTailBlock: boolean;
  reducedMotion: boolean;
}) {
  const wave = isStreaming && isTailBlock && !reducedMotion;

  return (
    <View style={styles.listWrap}>
      {block.items.map((item, idx) => {
        const isLastItem = idx === block.items.length - 1;
        const row = (
          <View key={isStreaming ? undefined : idx} style={styles.listRow}>
            <View style={styles.bulletDot} />
            <InlineRunsText
              runs={item.runs}
              style={styles.listItemText}
              streamingWave={wave && isLastItem}
            />
          </View>
        );
        if (!isStreaming) return row;
        return (
          <Reanimated.View
            key={`bl-${idx}`}
            entering={
              reducedMotion
                ? FadeIn.duration(150)
                : FadeInDown.duration(300).easing(STREAM_EASE_OUT)
            }
          >
            {row}
          </Reanimated.View>
        );
      })}
    </View>
  );
}

function OrderedListRenderer({
  block,
  isStreaming,
  isTailBlock,
  reducedMotion,
}: {
  block: OrderedListBlock;
  isStreaming: boolean;
  isTailBlock: boolean;
  reducedMotion: boolean;
}) {
  const wave = isStreaming && isTailBlock && !reducedMotion;

  return (
    <View style={styles.listWrap}>
      {block.items.map((item, idx) => {
        const isLastItem = idx === block.items.length - 1;
        const row = (
          <View key={isStreaming ? undefined : idx} style={styles.listRow}>
            <View style={styles.orderBadge}>
              <Text style={styles.orderBadgeText}>{item.index}</Text>
            </View>
            <InlineRunsText
              runs={item.runs}
              style={styles.listItemText}
              streamingWave={wave && isLastItem}
            />
          </View>
        );
        if (!isStreaming) return row;
        return (
          <Reanimated.View
            key={`ol-${idx}`}
            entering={
              reducedMotion
                ? FadeIn.duration(150)
                : FadeInDown.duration(280).easing(STREAM_EASE_OUT)
            }
          >
            {row}
          </Reanimated.View>
        );
      })}
    </View>
  );
}

function CalloutRenderer({ block }: { block: CalloutBlock }) {
  const tone = resolveCoachToneColors(block.tone ?? 'accent');
  return (
    <View
      style={[
        styles.calloutCard,
        {
          backgroundColor: tone.bg,
          borderColor: tone.border,
          borderLeftColor: tone.accent,
        },
      ]}
    >
      <InlineRunsText runs={block.runs} style={styles.calloutText} />
    </View>
  );
}

function KpiRowRenderer({ block }: { block: KpiRowBlockData }) {
  return (
    <View style={styles.blockSection}>
      {block.title ? <Text style={styles.sectionEyebrow}>{block.title}</Text> : null}
      <View style={styles.kpiGrid}>
        {block.items.map((item, idx) => {
          const tone = resolveCoachToneColors(item.tone);
          const hasTone = Boolean(item.tone && item.tone !== 'neutral');
          return (
            <View
              key={`${item.label}-${idx}`}
              style={[
                styles.kpiTile,
                hasTone ? { borderColor: tone.border } : null,
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabel} numberOfLines={2}>
                  {item.label}
                </Text>
                {item.delta ? (
                  <View
                    style={[
                      styles.deltaPill,
                      {
                        backgroundColor: tone.bg,
                        borderColor: tone.border,
                      },
                    ]}
                  >
                    <Text style={[styles.deltaPillText, { color: tone.text }]}>
                      {item.delta}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[
                  styles.kpiValue,
                  hasTone ? { color: tone.text } : null,
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {item.value}
              </Text>
              {item.sub ? (
                <Text style={styles.kpiSub} numberOfLines={2}>
                  {item.sub}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function BarChartRenderer({ block }: { block: BarChartBlockData }) {
  const unitSuffix = formatUnitSuffix(block.unit);
  const maxItemValue = block.items.reduce(
    (acc, item) => Math.max(acc, Math.max(0, item.value)),
    0
  );
  const targetMax = block.targetRange ? Math.max(0, block.targetRange.max) : 0;
  const scaleMax = Math.max(maxItemValue, targetMax, 1);

  const targetBand = block.targetRange
    ? (() => {
        const leftPct = clamp((block.targetRange.min / scaleMax) * 100, 0, 100);
        const rightPct = clamp((block.targetRange.max / scaleMax) * 100, leftPct, 100);
        return {
          leftPct,
          widthPct: Math.max(2, rightPct - leftPct),
          label: block.targetRange.label ?? 'Hedef',
          text: `${formatMetricValue(block.targetRange.min)}–${formatMetricValue(
            block.targetRange.max
          )}${unitSuffix}`,
        };
      })()
    : null;

  return (
    <View style={styles.visualCard}>
      <View style={styles.visualHeaderRow}>
        <View style={styles.visualHeaderLeft}>
          <Text style={styles.visualTitle}>{block.title}</Text>
          {block.subtitle ? (
            <Text style={styles.visualSubtitle}>{block.subtitle}</Text>
          ) : null}
        </View>
        {targetBand ? (
          <View style={styles.targetRangePill}>
            <Text style={styles.targetRangeText}>
              {targetBand.label}: {targetBand.text}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.barRows}>
        {block.items.map((item, idx) => {
          const tone = resolveCoachToneColors(item.tone ?? 'accent');
          const fillPct =
            item.value <= 0
              ? 0
              : clamp((item.value / scaleMax) * 100, 4, 100);

          return (
            <View key={`${item.label}-${idx}`} style={styles.barRow}>
              <View style={styles.barLabelRow}>
                <Text style={styles.barLabel} numberOfLines={1}>
                  {item.label}
                </Text>
                <Text style={[styles.barValue, { color: tone.text }]}>
                  {formatMetricValue(item.value)}
                  {unitSuffix}
                </Text>
              </View>
              <View style={styles.barTrack}>
                {targetBand ? (
                  <View
                    style={[
                      styles.barTargetBand,
                      {
                        left: `${targetBand.leftPct}%`,
                        width: `${targetBand.widthPct}%`,
                      },
                    ]}
                  />
                ) : null}
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${fillPct}%`,
                      backgroundColor: tone.accent,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function LineChartRenderer({ block }: { block: LineChartBlockData }) {
  const [chartWidth, setChartWidth] = useState(264);
  const rawId = useId();
  const gradId = `hxLineGrad_${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const tone = resolveCoachToneColors(block.tone ?? 'accent');
  const unitSuffix = formatUnitSuffix(block.unit);
  const points = block.points;

  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const lastVal = values[values.length - 1];
  const span = maxVal - minVal;

  const chartHeight = 124;
  const padX = 10;
  const padTop = 14;
  const padBottom = 14;
  const plotW = Math.max(60, chartWidth - padX * 2);
  const plotH = chartHeight - padTop - padBottom;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padX + plotW / 2
        : padX + (idx / (points.length - 1)) * plotW;
    const y =
      span === 0
        ? padTop + plotH / 2
        : padTop + (1 - (pt.value - minVal) / span) * plotH;
    return {
      x: Number.isFinite(x) ? x : padX + plotW / 2,
      y: Number.isFinite(y) ? y : padTop + plotH / 2,
      label: pt.label,
      value: pt.value,
    };
  });

  const polylineStr = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const bottomY = padTop + plotH;
  const areaStr =
    coords.length >= 2
      ? [
          `${coords[0].x.toFixed(1)},${bottomY.toFixed(1)}`,
          ...coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`),
          `${coords[coords.length - 1].x.toFixed(1)},${bottomY.toFixed(1)}`,
        ].join(' ')
      : '';

  const xLabels =
    points.length <= 5
      ? points.map((p) => p.label)
      : [
          points[0].label,
          points[Math.floor((points.length - 1) / 2)].label,
          points[points.length - 1].label,
        ];

  const handleLayout = (event: LayoutChangeEvent) => {
    const measured = Math.floor(event.nativeEvent.layout.width);
    if (measured > 60 && measured !== chartWidth) {
      setChartWidth(measured);
    }
  };

  return (
    <View style={styles.visualCard}>
      <View style={styles.visualHeaderRow}>
        <View style={styles.visualHeaderLeft}>
          <Text style={styles.visualTitle}>{block.title}</Text>
          {block.subtitle ? (
            <Text style={styles.visualSubtitle}>{block.subtitle}</Text>
          ) : null}
        </View>
      </View>

      <View style={styles.lineStatsRow}>
        <View style={styles.lineStatPill}>
          <Text style={styles.lineStatLabel}>Min</Text>
          <Text style={styles.lineStatValue}>
            {formatMetricValue(minVal)}
            {unitSuffix}
          </Text>
        </View>
        <View style={styles.lineStatPill}>
          <Text style={styles.lineStatLabel}>Maks</Text>
          <Text style={styles.lineStatValue}>
            {formatMetricValue(maxVal)}
            {unitSuffix}
          </Text>
        </View>
        <View
          style={[
            styles.lineStatPill,
            { backgroundColor: tone.bg, borderColor: tone.border },
          ]}
        >
          <Text style={[styles.lineStatLabel, { color: tone.text }]}>Son</Text>
          <Text style={[styles.lineStatValue, { color: tone.text }]}>
            {formatMetricValue(lastVal)}
            {unitSuffix}
          </Text>
        </View>
      </View>

      <View style={styles.svgHost} onLayout={handleLayout}>
        <Svg width={chartWidth} height={chartHeight}>
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={tone.accent} stopOpacity="0.32" />
              <Stop offset="100%" stopColor={tone.accent} stopOpacity="0.02" />
            </LinearGradient>
          </Defs>

          {[0, 0.5, 1].map((ratio) => {
            const gy = padTop + ratio * plotH;
            return (
              <Line
                key={ratio}
                x1={padX}
                y1={gy}
                x2={padX + plotW}
                y2={gy}
                stroke="rgba(255, 255, 255, 0.07)"
                strokeWidth={1}
                strokeDasharray="3 4"
              />
            );
          })}

          {coords.length >= 2 ? (
            <>
              <Polygon points={areaStr} fill={`url(#${gradId})`} />
              <Polyline
                points={polylineStr}
                fill="none"
                stroke={tone.accent}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : null}

          {coords.map((pt, idx) => {
            const isLast = idx === coords.length - 1;
            return (
              <React.Fragment key={`${pt.label}-${idx}`}>
                {isLast ? (
                  <Circle
                    cx={pt.x}
                    cy={pt.y}
                    r={7.5}
                    fill={tone.accent}
                    fillOpacity={0.22}
                  />
                ) : null}
                <Circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isLast ? 4.2 : 3}
                  fill={isLast ? tone.text : C.cardInner}
                  stroke={tone.accent}
                  strokeWidth={2}
                />
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      <View
        style={[
          styles.lineLabelsRow,
          points.length === 1 ? styles.lineLabelsCenter : null,
        ]}
      >
        {xLabels.map((lbl, idx) => (
          <Text
            key={`${lbl}-${idx}`}
            style={styles.lineXLabel}
            numberOfLines={1}
          >
            {lbl}
          </Text>
        ))}
      </View>
    </View>
  );
}

function ComparisonRenderer({ block }: { block: ComparisonBlockData }) {
  const hasAnyDelta = block.rows.some((r) => Boolean(r.delta));

  return (
    <View style={styles.comparisonCard}>
      <Text style={styles.comparisonTitle}>{block.title}</Text>

      <View style={styles.comparisonHeadRow}>
        <Text style={[styles.comparisonHeadText, styles.compColMetric]}>Metrik</Text>
        <Text
          style={[styles.comparisonHeadText, styles.compColValue]}
          numberOfLines={1}
        >
          {block.leftLabel}
        </Text>
        <Text
          style={[styles.comparisonHeadText, styles.compColValue]}
          numberOfLines={1}
        >
          {block.rightLabel}
        </Text>
        {hasAnyDelta ? (
          <Text style={[styles.comparisonHeadText, styles.compColDelta]}>Fark</Text>
        ) : null}
      </View>

      {block.rows.map((row, idx) => {
        const tone = resolveCoachToneColors(row.tone ?? 'neutral');
        return (
          <View
            key={`${row.metric}-${idx}`}
            style={[
              styles.comparisonRow,
              idx % 2 === 1 ? styles.rowStripe : null,
            ]}
          >
            <Text style={[styles.compMetricText, styles.compColMetric]}>
              {row.metric}
            </Text>
            <Text style={[styles.compLeftText, styles.compColValue]}>
              {row.left}
            </Text>
            <Text style={[styles.compRightText, styles.compColValue]}>
              {row.right}
            </Text>
            {hasAnyDelta ? (
              <View style={styles.compColDelta}>
                {row.delta ? (
                  <View
                    style={[
                      styles.deltaPill,
                      {
                        backgroundColor: tone.bg,
                        borderColor: tone.border,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.deltaPillText, { color: tone.text }]}
                      numberOfLines={1}
                    >
                      {row.delta}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.compMutedDash}>—</Text>
                )}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function ActionPlanRenderer({ block }: { block: ActionPlanBlockData }) {
  return (
    <View style={styles.visualCard}>
      <Text style={styles.visualTitle}>{block.title}</Text>
      <View style={styles.actionList}>
        {block.items.map((item, idx) => {
          const tone = resolveCoachToneColors(item.tone ?? 'accent');
          return (
            <View key={`${item.title}-${idx}`} style={styles.actionRow}>
              <View
                style={[
                  styles.actionStepBadge,
                  {
                    backgroundColor: tone.bg,
                    borderColor: tone.border,
                  },
                ]}
              >
                <Text style={[styles.actionStepText, { color: tone.text }]}>
                  {idx + 1}
                </Text>
              </View>
              <View style={styles.actionBody}>
                <View style={styles.actionTitleRow}>
                  <Text style={styles.actionTitle}>{item.title}</Text>
                  {item.tag ? (
                    <View
                      style={[
                        styles.actionTagPill,
                        {
                          backgroundColor: tone.bg,
                          borderColor: tone.border,
                        },
                      ]}
                    >
                      <Text style={[styles.actionTagText, { color: tone.text }]}>
                        {item.tag}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.actionDetail}>{item.detail}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const DELTA_CELL_RE = /^([+-])\s*\d+(?:[.,]\d+)?%$/;

function TableRenderer({
  block,
  isStreaming,
  reducedMotion,
}: {
  block: RichTableBlock;
  isStreaming: boolean;
  reducedMotion: boolean;
}) {
  const columnWidths = block.headers.map((header, colIdx) => {
    let maxLen = header.length;
    for (const row of block.rows) {
      const cell = row[colIdx] ?? '';
      if (cell.length > maxLen) maxLen = cell.length;
    }
    return clamp(maxLen * 7.4 + 24, 78, 178);
  });

  return (
    <View style={styles.tableOuter}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tableScrollContent}
      >
        <View style={styles.tableInner}>
          <View style={styles.tableHeaderRow}>
            {block.headers.map((header, colIdx) => (
              <View
                key={`h-${colIdx}`}
                style={[styles.tableCell, { width: columnWidths[colIdx] }]}
              >
                <Text style={styles.tableHeaderText} numberOfLines={2}>
                  {header}
                </Text>
              </View>
            ))}
          </View>

          {block.rows.map((row, rowIdx) => {
            const rowNode = (
              <View
                key={isStreaming ? undefined : `r-${rowIdx}`}
                style={[
                  styles.tableDataRow,
                  rowIdx % 2 === 1 ? styles.rowStripe : null,
                ]}
              >
                {block.headers.map((_, colIdx) => {
                  const rawCell = row[colIdx] ?? '';
                  const trimmed = rawCell.trim();
                  const deltaMatch = DELTA_CELL_RE.exec(trimmed);

                  return (
                    <View
                      key={`c-${rowIdx}-${colIdx}`}
                      style={[styles.tableCell, { width: columnWidths[colIdx] }]}
                    >
                      {deltaMatch ? (
                        <View
                          style={[
                            styles.deltaPill,
                            deltaMatch[1] === '+'
                              ? {
                                  backgroundColor: C.emeraldBg,
                                  borderColor: C.emeraldBorder,
                                }
                              : {
                                  backgroundColor: C.dangerBg,
                                  borderColor: C.dangerBorder,
                                },
                          ]}
                        >
                          <Text
                            style={[
                              styles.deltaPillText,
                              {
                                color:
                                  deltaMatch[1] === '+'
                                    ? C.emeraldLight
                                    : C.dangerLight,
                              },
                            ]}
                          >
                            {trimmed}
                          </Text>
                        </View>
                      ) : (
                        <InlineRunsText
                          runs={parseInlineRuns(rawCell)}
                          style={[
                            styles.tableCellText,
                            colIdx === 0 ? styles.tableCellPrimary : null,
                          ]}
                        />
                      )}
                    </View>
                  );
                })}
              </View>
            );
            if (!isStreaming) return rowNode;
            return (
              <Reanimated.View
                key={`tr-${rowIdx}`}
                entering={
                  reducedMotion
                    ? FadeIn.duration(140)
                    : FadeIn.duration(260).easing(STREAM_EASE_OUT)
                }
              >
                {rowNode}
              </Reanimated.View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function VisualPlaceholderRenderer({ block }: { block: VisualPlaceholderBlock }) {
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(0.35);

  useEffect(() => {
    if (reducedMotion) {
      pulse.set(0.65);
      return;
    }
    pulse.set(
      withRepeat(
        withSequence(
          withTiming(0.85, { duration: 680, easing: Easing.inOut(Easing.sin) }),
          withTiming(0.3, { duration: 680, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );
  }, [pulse, reducedMotion]);

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: pulse.get(),
  }));

  return (
    <View style={styles.placeholderCard}>
      <View style={styles.placeholderTopRow}>
        <Reanimated.View style={[styles.placeholderDot, shimmerStyle]} />
        <View style={styles.placeholderTextCol}>
          {block.title ? (
            <Text style={styles.placeholderTitle} numberOfLines={1}>
              {block.title}
            </Text>
          ) : null}
          <Text style={styles.placeholderLabel}>{block.label}</Text>
        </View>
      </View>

      <View style={styles.placeholderBars}>
        <Reanimated.View style={[styles.placeholderBar, styles.placeholderBarWide, shimmerStyle]} />
        <Reanimated.View style={[styles.placeholderBar, styles.placeholderBarMid, shimmerStyle]} />
      </View>
    </View>
  );
}

function StreamingFadeVeil({
  active,
  reducedMotion,
}: {
  active: boolean;
  reducedMotion: boolean;
}) {
  const gradId = useId();
  const veilOpacity = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    const target = active ? 1 : 0;
    if (reducedMotion) {
      veilOpacity.set(target);
      return;
    }
    veilOpacity.set(
      withTiming(target, {
        duration: active ? 120 : 280,
        easing: STREAM_EASE_OUT,
      })
    );
  }, [active, reducedMotion, veilOpacity]);

  const veilStyle = useAnimatedStyle(() => ({
    opacity: veilOpacity.get(),
  }));

  return (
    <Reanimated.View pointerEvents="none" style={[styles.streamFadeVeil, veilStyle]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.card} stopOpacity="0" />
            <Stop offset="0.55" stopColor={C.card} stopOpacity="0.62" />
            <Stop offset="1" stopColor={C.card} stopOpacity="0.96" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${gradId})`} />
      </Svg>
    </Reanimated.View>
  );
}

function AnimatedBlockSlot({
  shouldAnimate,
  reducedMotion,
  children,
}: {
  shouldAnimate: boolean;
  reducedMotion: boolean;
  children: React.ReactNode;
}) {
  if (!shouldAnimate) {
    return <View>{children}</View>;
  }
  return (
    <Reanimated.View
      entering={
        reducedMotion
          ? FadeIn.duration(160)
          : FadeInDown.duration(340).easing(STREAM_EASE_OUT)
      }
    >
      {children}
    </Reanimated.View>
  );
}

function renderBlock(
  block: CoachMessageBlock,
  isStreaming: boolean,
  isTailBlock: boolean,
  reducedMotion: boolean
): React.ReactNode {
  const wave = isStreaming && isTailBlock && !reducedMotion;
  switch (block.type) {
    case 'heading':
      return <HeadingRenderer block={block} streamingWave={wave} />;
    case 'paragraph':
      return (
        <ParagraphRenderer
          block={block}
          isStreaming={isStreaming}
          isTailBlock={isTailBlock}
          reducedMotion={reducedMotion}
        />
      );
    case 'bullet_list':
      return (
        <BulletListRenderer
          block={block}
          isStreaming={isStreaming}
          isTailBlock={isTailBlock}
          reducedMotion={reducedMotion}
        />
      );
    case 'ordered_list':
      return (
        <OrderedListRenderer
          block={block}
          isStreaming={isStreaming}
          isTailBlock={isTailBlock}
          reducedMotion={reducedMotion}
        />
      );
    case 'callout':
      return <CalloutRenderer block={block} />;
    case 'kpi_row':
      return <KpiRowRenderer block={block} />;
    case 'bar_chart':
      return <BarChartRenderer block={block} />;
    case 'line_chart':
      return <LineChartRenderer block={block} />;
    case 'comparison':
      return <ComparisonRenderer block={block} />;
    case 'action_plan':
      return <ActionPlanRenderer block={block} />;
    case 'table':
      return (
        <TableRenderer
          block={block}
          isStreaming={isStreaming}
          reducedMotion={reducedMotion}
        />
      );
    case 'visual_placeholder':
      return <VisualPlaceholderRenderer block={block} />;
  }
}

export interface RichCoachMessageProps {
  content: string;
  animate?: boolean;
  isStreaming?: boolean;
  onDone?: () => void;
}

export const RichCoachMessage = React.memo(function RichCoachMessage({
  content,
  animate = false,
  isStreaming = false,
  onDone,
}: RichCoachMessageProps) {
  const reducedMotion = useReducedMotion();
  const blocks = useMemo(
    () => parseCoachMessage(content, { isStreaming }),
    [content, isStreaming]
  );
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (!animate || isStreaming) return;
    const timer = setTimeout(() => {
      onDoneRef.current?.();
    }, 240);
    return () => clearTimeout(timer);
  }, [animate, content, isStreaming]);

  if (blocks.length === 0) {
    return null;
  }

  const lastBlock = blocks[blocks.length - 1];
  const shouldAnimateBlocks = animate || isStreaming;
  const showFadeVeil = isStreaming && lastBlock?.type !== 'visual_placeholder';

  return (
    <View style={styles.root}>
      {blocks.map((block, index) => (
        <AnimatedBlockSlot
          key={`${index}-${block.type}`}
          shouldAnimate={shouldAnimateBlocks}
          reducedMotion={reducedMotion}
        >
          {renderBlock(block, isStreaming, index === blocks.length - 1, reducedMotion)}
        </AnimatedBlockSlot>
      ))}
      <StreamingFadeVeil active={showFadeVeil} reducedMotion={reducedMotion} />
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    position: 'relative',
    gap: 10,
  },
  paraLineStack: {
    gap: 4,
  },
  streamFadeVeil: {
    position: 'absolute',
    left: -12,
    right: -12,
    bottom: -11,
    height: 34,
  },
  blockSection: {
    gap: 6,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: C.muted,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },

  // ─── Prose & Inline ────────────────────────────────────────────────────────
  h1Row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  h1Accent: {
    width: 3,
    height: 16,
    borderRadius: 2,
    backgroundColor: C.purple,
  },
  h1Text: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    color: C.text,
  },
  h2Text: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: '800',
    color: C.text,
    marginTop: 2,
  },
  h3Text: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '700',
    color: C.purpleLight,
    marginTop: 1,
  },
  paragraphText: {
    fontSize: 13.5,
    lineHeight: 20.5,
    color: C.text,
  },
  inlineBold: {
    fontWeight: '700',
    color: '#FFFFFF',
  },
  inlineCode: {
    backgroundColor: C.codeBg,
    color: C.purpleLight,
    fontWeight: '600',
    fontSize: 12.5,
  },

  // ─── Lists ─────────────────────────────────────────────────────────────────
  listWrap: {
    gap: 6,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.purpleLight,
    marginTop: 7,
  },
  orderBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    marginTop: 1,
  },
  orderBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: C.purpleLight,
  },
  listItemText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    color: C.text,
  },

  // ─── Callout ───────────────────────────────────────────────────────────────
  calloutCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 3,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  calloutText: {
    fontSize: 13,
    lineHeight: 19,
    color: C.textSoft,
  },

  // ─── KPI Row ───────────────────────────────────────────────────────────────
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kpiTile: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: '45%',
    minWidth: 108,
    backgroundColor: C.cardInner,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 4,
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
  },
  kpiLabel: {
    flex: 1,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    color: C.muted,
  },
  kpiValue: {
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '800',
    color: C.text,
    fontVariant: ['tabular-nums'],
  },
  kpiSub: {
    fontSize: 11,
    lineHeight: 14,
    color: C.dim,
  },
  deltaPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  deltaPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  // ─── Visual Card Shared ────────────────────────────────────────────────────
  visualCard: {
    backgroundColor: C.cardInner,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    gap: 10,
  },
  visualHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  visualHeaderLeft: {
    flex: 1,
    gap: 2,
  },
  visualTitle: {
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: '800',
    color: C.text,
  },
  visualSubtitle: {
    fontSize: 11.5,
    lineHeight: 15,
    color: C.muted,
  },
  targetRangePill: {
    borderRadius: 999,
    backgroundColor: C.emeraldBg,
    borderWidth: 1,
    borderColor: C.emeraldBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  targetRangeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: C.emeraldLight,
  },

  // ─── Bar Chart ─────────────────────────────────────────────────────────────
  barRows: {
    gap: 9,
  },
  barRow: {
    gap: 5,
  },
  barLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  barLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: C.textSoft,
  },
  barValue: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: C.surfaceSoft,
    overflow: 'hidden',
    position: 'relative',
  },
  barTargetBand: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.45)',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },

  // ─── Line Chart ────────────────────────────────────────────────────────────
  lineStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  lineStatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 8,
    backgroundColor: C.surfaceSoft,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  lineStatLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: C.muted,
  },
  lineStatValue: {
    fontSize: 11.5,
    fontWeight: '800',
    color: C.text,
    fontVariant: ['tabular-nums'],
  },
  svgHost: {
    width: '100%',
    alignItems: 'center',
  },
  lineLabelsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  lineLabelsCenter: {
    justifyContent: 'center',
  },
  lineXLabel: {
    fontSize: 10.5,
    color: C.dim,
    fontWeight: '600',
  },

  // ─── Comparison ────────────────────────────────────────────────────────────
  comparisonCard: {
    backgroundColor: C.cardInner,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  comparisonTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: C.text,
    paddingHorizontal: 12,
    paddingTop: 11,
    paddingBottom: 8,
  },
  comparisonHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.surfaceSoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.borderSoft,
  },
  comparisonHeadText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: C.borderSoft,
  },
  compColMetric: {
    flex: 1.25,
  },
  compColValue: {
    flex: 0.9,
    textAlign: 'right',
  },
  compColDelta: {
    width: 64,
    alignItems: 'flex-end',
    textAlign: 'right',
  },
  compMetricText: {
    fontSize: 12,
    fontWeight: '600',
    color: C.textSoft,
  },
  compLeftText: {
    fontSize: 12,
    color: C.muted,
    fontVariant: ['tabular-nums'],
  },
  compRightText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.text,
    fontVariant: ['tabular-nums'],
  },
  compMutedDash: {
    fontSize: 12,
    color: C.dim,
  },

  // ─── Action Plan ───────────────────────────────────────────────────────────
  actionList: {
    gap: 9,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  actionStepBadge: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  actionStepText: {
    fontSize: 11,
    fontWeight: '800',
  },
  actionBody: {
    flex: 1,
    gap: 3,
  },
  actionTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  actionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
  },
  actionTagPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  actionTagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  actionDetail: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.muted,
  },

  // ─── Markdown Table ────────────────────────────────────────────────────────
  tableOuter: {
    backgroundColor: C.cardInner,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  tableScrollContent: {
    flexGrow: 1,
  },
  tableInner: {
    minWidth: '100%',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    borderBottomWidth: 1,
    borderBottomColor: C.purpleBorder,
  },
  tableDataRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: C.borderSoft,
  },
  tableCell: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  tableHeaderText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: C.purpleLight,
  },
  tableCellText: {
    fontSize: 12,
    lineHeight: 17,
    color: C.textSoft,
  },
  tableCellPrimary: {
    fontWeight: '700',
    color: C.text,
  },
  rowStripe: {
    backgroundColor: 'rgba(255, 255, 255, 0.025)',
  },

  // ─── Streaming Placeholder & Live Tail ───────────────────────────────────────
  placeholderCard: {
    backgroundColor: C.cardInner,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.purpleBorder,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 8,
  },
  placeholderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  placeholderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.purpleLight,
  },
  placeholderTextCol: {
    flex: 1,
    gap: 1,
  },
  placeholderTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: C.text,
  },
  placeholderLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: C.purpleLight,
  },
  placeholderBars: {
    gap: 6,
    paddingTop: 2,
  },
  placeholderBar: {
    height: 7,
    borderRadius: 999,
    backgroundColor: C.surfaceSoft,
  },
  placeholderBarWide: {
    width: '88%',
  },
  placeholderBarMid: {
    width: '58%',
  },
});
