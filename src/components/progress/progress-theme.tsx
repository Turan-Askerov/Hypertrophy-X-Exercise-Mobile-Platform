import React from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { ExerciseThumbnail } from '@/components/workout/exercise-thumbnail';
import { getExerciseMedia } from '@/lib/exercise-media';
import type { ImprovementCardData } from '@/lib/progress-chart';

export const C = {
  bg: '#080B14',
  surface: '#101524',
  surfaceAlt: '#0F1528',
  input: '#161E33',
  border: 'rgba(255, 255, 255, 0.08)',
  borderSoft: 'rgba(255, 255, 255, 0.06)',
  text: '#F8FAFC',
  muted: '#94A3B8',
  violet: '#C084FC',
  primaryDeep: '#8B5CF6',
  cyan: '#38BDF8',
  mint: '#34D399',
  yellow: '#FBBF24',
  danger: '#FF7898',
} as const;

export const PROGRESS_GROUP_ORDER = [
  'Göğüs',
  'Sırt',
  'Omuz',
  'Kol',
  'Bacak',
  'Rotatorlar',
  'Core',
  'Diğer',
] as const;

const MUSCLE_ALIASES: Record<string, string> = {
  Chest: 'Göğüs',
  Göğüs: 'Göğüs',
  Back: 'Sırt',
  Sırt: 'Sırt',
  Shoulders: 'Omuz',
  Shoulder: 'Omuz',
  Omuz: 'Omuz',
  Biceps: 'Kol',
  Triceps: 'Kol',
  Arms: 'Kol',
  Arm: 'Kol',
  Kol: 'Kol',
  Legs: 'Bacak',
  Leg: 'Bacak',
  Bacak: 'Bacak',
  'Alt Vücut': 'Bacak',
  Quadriceps: 'Bacak',
  Hamstring: 'Bacak',
  Glute: 'Bacak',
  Gluteus: 'Bacak',
  Calf: 'Bacak',
  Adductors: 'Bacak',
  Rotatorlar: 'Rotatorlar',
  'Rotator Cuff': 'Rotatorlar',
  'Hip Rotators': 'Rotatorlar',
  Core: 'Core',
  Abs: 'Core',
  Karın: 'Core',
};

export function getProgressMuscleGroup(rawMuscle?: string, rawGroup?: string): string {
  const raw = String(rawMuscle || rawGroup || 'Diğer').trim();
  return MUSCLE_ALIASES[raw] || raw || 'Diğer';
}

export type ProgressExerciseOption = {
  id: string;
  name: string;
  muscle: string;
  group: string;
  bw: boolean;
  weighted: boolean;
  nameLower: string;
  muscleLower: string;
  groupLower: string;
};

// ─── Yardımcı SVG İkonlar ───

export function AlertCircleIcon({
  size = 20,
  color = '#F87171',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="10" strokeWidth="2" />
      <Line x1="12" y1="8" x2="12" y2="12" strokeWidth="2" strokeLinecap="round" />
      <Line x1="12" y1="16" x2="12.01" y2="16" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

export function SearchIcon({
  size = 16,
  color = C.violet,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="11" cy="11" r="8" strokeWidth="2" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35" />
    </Svg>
  );
}

export function ChevronDownIcon({
  size = 14,
  color = C.muted,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 9l6 6 6-6" />
    </Svg>
  );
}

export function CalendarIcon({
  size = 14,
  color = C.violet,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z"
      />
    </Svg>
  );
}

export function DumbbellIcon({
  size = 22,
  color = '#C084FC',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
        d="M6 5v14M18 5v14M2 9v6M22 9v6M6 12h12"
      />
    </Svg>
  );
}

export function RepeatIcon({
  size = 22,
  color = '#34D399',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
      />
    </Svg>
  );
}

export function BarChartIcon({
  size = 18,
  color = '#34D399',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M18 20V10M12 20V4M6 20v-6" />
    </Svg>
  );
}

export function ChevronRightIcon({
  size = 16,
  color = '#34D399',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
    </Svg>
  );
}

export function MultiBarChartIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id="multiBar1" x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0%" stopColor="#8B5CF6" />
          <Stop offset="100%" stopColor="#A855F7" />
        </LinearGradient>
        <LinearGradient id="multiBar2" x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0%" stopColor="#6366F1" />
          <Stop offset="100%" stopColor="#818CF8" />
        </LinearGradient>
        <LinearGradient id="multiBar3" x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0%" stopColor="#06B6D4" />
          <Stop offset="100%" stopColor="#38BDF8" />
        </LinearGradient>
      </Defs>
      <Rect x="3" y="13" width="4" height="9" rx="2" fill="url(#multiBar1)" />
      <Rect x="10" y="8" width="4" height="14" rx="2" fill="url(#multiBar2)" />
      <Rect x="17" y="3" width="4" height="19" rx="2" fill="url(#multiBar3)" />
    </Svg>
  );
}

export function TrendingUpIcon({
  size = 15,
  color = '#2DD4BF',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M23 6l-9.5 9.5-5-5L1 18" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M17 6h6v6" />
    </Svg>
  );
}

// ─── Bağlantı Hatası / Boş Veri & İlerleme Listesi Bileşenleri ───

export function ConnectionErrorNotice({
  title,
  message = 'Veriler yüklenirken bir sorun oluştu. Bağlantınızı kontrol edip tekrar deneyin.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <View style={themeStyles.errorNoticeBox}>
      <View style={themeStyles.errorNoticeIconWrap}>
        <AlertCircleIcon size={20} color="#F87171" />
      </View>
      {Boolean(title) && <Text style={themeStyles.errorNoticeTitle}>{title}</Text>}
      <Text style={themeStyles.errorNoticeText}>{message}</Text>
      {onRetry && (
        <TouchableOpacity
          style={themeStyles.errorNoticeRetryBtn}
          onPress={onRetry}
          activeOpacity={0.7}
        >
          <Text style={themeStyles.errorNoticeRetryText}>Tekrar Dene</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function EmptySessionsCard({
  title = 'Kayıtlı Seans Bulunamadı',
  subtitle,
}: {
  title?: string;
  subtitle: string;
}) {
  return (
    <View style={themeStyles.emptySessionsCard}>
      <View style={themeStyles.chartEmptyIconWrap}>
        <DumbbellIcon size={24} color="#C084FC" />
      </View>
      <Text style={themeStyles.chartEmptyTitle}>{title}</Text>
      <Text style={themeStyles.chartEmptySubtitle}>{subtitle}</Text>
    </View>
  );
}

export const ImprovementCompactRow = React.memo(function ImprovementCompactRow({
  item,
  isLast,
  showThumbnails = false,
  onPress,
}: {
  item: ImprovementCardData;
  isLast: boolean;
  showThumbnails?: boolean;
  onPress?: () => void;
}) {
  const hasMedia = showThumbnails ? Boolean(getExerciseMedia(undefined, item.name)) : false;

  return (
    <Pressable
      style={({ pressed }) => [
        themeStyles.impCompactRow,
        showThumbnails && themeStyles.impCompactRowWithThumb,
        pressed && themeStyles.impCompactRowPressed,
        isLast && { borderBottomWidth: 0 },
      ]}
      onPress={onPress}
      android_ripple={{ color: 'rgba(139, 92, 246, 0.14)' }}
    >
      {showThumbnails ? (
        <View style={themeStyles.impCompactLeadingGroup}>
          {hasMedia ? (
            <ExerciseThumbnail
              exerciseName={item.name}
              size={42}
              borderColor="rgba(192, 132, 252, 0.32)"
              style={themeStyles.impCompactThumbRadius}
            />
          ) : (
            <View style={themeStyles.impCompactThumbFallback}>
              <DumbbellIcon size={18} color="#C084FC" />
            </View>
          )}
          <View style={themeStyles.impCompactLeft}>
            <Text numberOfLines={1} style={themeStyles.impCompactName}>
              {item.name}
            </Text>
            <Text numberOfLines={1} style={themeStyles.impCompactMeta}>
              {item.dateRange ? `${item.muscle} · ${item.dateRange}` : item.muscle}
            </Text>
          </View>
        </View>
      ) : (
        <View style={themeStyles.impCompactLeft}>
          <Text numberOfLines={1} style={themeStyles.impCompactName}>
            {item.name}
          </Text>
          <Text numberOfLines={1} style={themeStyles.impCompactMeta}>
            {item.dateRange ? `${item.muscle} · ${item.dateRange}` : item.muscle}
          </Text>
        </View>
      )}

      <View
        style={[
          themeStyles.impCompactRight,
          showThumbnails && themeStyles.impCompactRightStacked,
        ]}
      >
        <Text numberOfLines={1} style={themeStyles.impCompactRange}>
          {item.valueRange}
        </Text>
        <View style={themeStyles.impCompactPctPill}>
          <Text numberOfLines={1} style={themeStyles.impCompactPctText}>
            {item.change}
          </Text>
        </View>
      </View>
    </Pressable>
  );
});

export const ImprovementCompactList = React.memo(function ImprovementCompactList({
  items,
  maxVisible = 3,
  showThumbnails = false,
  onPressGraph,
}: {
  items: ImprovementCardData[];
  maxVisible?: number;
  showThumbnails?: boolean;
  onPressGraph: (name: string) => void;
}) {
  const visibleItems = items.slice(0, maxVisible);

  return (
    <View style={themeStyles.impCompactListCard}>
      {visibleItems.map((item, idx) => (
        <ImprovementCompactRow
          key={`${item.name}-${idx}`}
          item={item}
          isLast={idx === visibleItems.length - 1}
          showThumbnails={showThumbnails}
          onPress={() => onPressGraph(item.name)}
        />
      ))}
    </View>
  );
});

export const themeStyles = StyleSheet.create({
  impCompactListCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    marginBottom: 4,
  },
  impCompactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  impCompactRowWithThumb: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  impCompactRowPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  impCompactLeadingGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  impCompactThumbRadius: {
    borderRadius: 10,
    borderWidth: 1.2,
  },
  impCompactThumbFallback: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#131A2E',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  impCompactLeft: {
    flex: 1,
    minWidth: 0,
  },
  impCompactName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  impCompactMeta: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 2,
  },
  impCompactRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  impCompactRightStacked: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 4,
  },
  impCompactRange: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
    fontVariant: ['tabular-nums'],
  },
  impCompactPctPill: {
    backgroundColor: 'rgba(52, 211, 153, 0.14)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  impCompactPctText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#34D399',
    fontVariant: ['tabular-nums'],
  },
  emptySessionsCard: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    paddingVertical: 26,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  chartEmptyIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(192, 132, 252, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.25)',
  },
  chartEmptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 4,
    textAlign: 'center',
  },
  chartEmptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 290,
  },
  errorNoticeBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1.2,
    borderColor: 'rgba(239, 68, 68, 0.28)',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    gap: 8,
  },
  errorNoticeTitle: {
    color: '#FEE2E2',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  errorNoticeIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  errorNoticeText: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
  },
  errorNoticeRetryBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  errorNoticeRetryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
