import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { useAuth } from '@/auth/auth-provider';
import { useExpertData } from '@/hooks/use-expert';
import { useUser } from '@/hooks/use-user';
import { useWorkouts } from '@/hooks/use-workouts';
import {
  DashboardProgramDay,
  DEFAULT_WEEKLY_SCHEDULE,
  isRestDayLabel,
  parseCustomProgramWeeks,
  WEEKDAYS,
} from '@/lib/custom-program';
import type { ExpertRecommendation, RecommendationDay } from '@/types/expert';

// ─── Minimalist Vektörel İkonlar ───
function BellIcon({ size = 18, color = '#A98BFF' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ExpertPulseIcon({ size = 15, color = '#C084FC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 12h4l3-7 4 14 3-7h4"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ArrowRightIcon({ size = 15, color = '#38BDF8' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12h14M13 6l6 6-6 6"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ClipboardPlanIcon({ size = 24, color = '#C084FC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect
        x="8"
        y="2"
        width="8"
        height="4"
        rx="1.2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9 12h6M9 16h4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function SparkBurstIcon({ size = 24, color = '#38BDF8' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3v3M12 18v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M3 12h3M18 12h3M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="12" r="3.2" stroke={color} strokeWidth={2} />
    </Svg>
  );
}

function BoltMiniIcon({ size = 14, color = '#C084FC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function FlameMiniIcon({ size = 14, color = '#FBBF24' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 22c4.4 0 7-3 7-7 0-2.8-1.6-5.2-3.5-7-.5 1.8-1.7 2.8-2.5 3.1C13.4 7.7 12.1 5 9.8 2.5 9.5 6 7 8 5.8 10.7 5.3 11.9 5 13.4 5 15c0 4 2.6 7 7 7z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function TargetMiniIcon({ size = 14, color = '#38BDF8' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
      <Circle cx="12" cy="12" r="4.5" stroke={color} strokeWidth={2} />
      <Circle cx="12" cy="12" r="1.4" fill={color} />
    </Svg>
  );
}

function FlaskMiniIcon({ size = 14, color = '#38BDF8' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 3h6M10 3v5.5L5.2 17.4A2 2 0 007 20h10a2 2 0 001.8-2.6L14 8.5V3"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ShieldMiniIcon({ size = 14, color = '#34D399' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3l7 3v5c0 5-3.1 8.8-7 10-3.9-1.2-7-5-7-10V6l7-3z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function TrendMiniIcon({ size = 14, color = '#C084FC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 17l6-6 4 4 8-8M16 7h5v5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// ─── Ay İsmi Formatlayıcı (YYYY-MM -> "Kasım 2026") ───
function formatMonthTR(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const months = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
  ];
  return `${months[m - 1]} ${y}`;
}

// ─── MuscleWiki Tarzı Mini Vektörel Vücut Silüeti ───
type SilhouetteTarget = 'legs' | 'push' | 'pull' | 'upper' | 'lower' | 'other' | 'rest';

// Bugün aktif olan kasları oturum türüne göre neon renklerle vurgular.
function AnatomyMiniSilhouette({ target = 'legs' }: { target?: SilhouetteTarget }) {
  const isRest = target === 'rest';
  const isLegs = !isRest && (target === 'legs' || target === 'lower' || target === 'other');
  const isPush = !isRest && (target === 'push' || target === 'upper' || target === 'other');
  const isPull = !isRest && (target === 'pull' || target === 'upper' || target === 'other');

  const labelText =
    target === 'rest'
      ? 'DİNLENME'
      : target === 'push'
      ? 'İTİŞ'
      : target === 'pull'
      ? 'ÇEKİŞ'
      : target === 'upper'
      ? 'ÜST VÜCUT'
      : target === 'other'
      ? 'TÜM VÜCUT'
      : 'BACAK';

  const labelColor = isRest ? '#F4C35C' : isPull && !isPush && !isLegs ? '#35D69F' : '#55D6FF';

  return (
    <View style={styles.anatomyBox}>
      <Svg width={58} height={80} viewBox="0 0 100 140" fill="none">
        <Defs>
          <LinearGradient id="glowLegs" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#55D6FF" stopOpacity="1" />
            <Stop offset="100%" stopColor="#35D69F" stopOpacity="1" />
          </LinearGradient>
        </Defs>

        {/* Baş & Boyun */}
        <Circle cx="50" cy="13" r="8" stroke={isRest ? '#475569' : '#334155'} strokeWidth="1.5" fill="#141c2e" />
        <Path d="M46 21 L46 25 L54 25 L54 21" stroke="#334155" strokeWidth="1.2" fill="#141c2e" />

        {/* Omuzlar */}
        <Path
          d="M33 26 C26 30 24 38 25 45 C28 42 32 40 35 36 Z"
          fill={isPush ? '#55D6FF' : isPull ? '#35D69F' : '#141c2e'}
          stroke={isPush ? '#A98BFF' : isPull ? '#35D69F' : '#334155'}
          strokeWidth={1.2}
        />
        <Path
          d="M67 26 C74 30 76 38 75 45 C72 42 68 40 65 36 Z"
          fill={isPush ? '#55D6FF' : isPull ? '#35D69F' : '#141c2e'}
          stroke={isPush ? '#A98BFF' : isPull ? '#35D69F' : '#334155'}
          strokeWidth={1.2}
        />

        {/* Göğüs / Sırt Üst Gövde */}
        <Path
          d="M36 29 C42 28 48 30 49 40 C42 41 36 41 34 38 Z"
          fill={isPush ? '#55D6FF' : isPull ? '#35D69F' : '#141c2e'}
          stroke={isPush ? '#55D6FF' : isPull ? '#35D69F' : '#334155'}
          strokeWidth={1.2}
        />
        <Path
          d="M64 29 C58 28 52 30 51 40 C58 41 64 41 66 38 Z"
          fill={isPush ? '#55D6FF' : isPull ? '#35D69F' : '#141c2e'}
          stroke={isPush ? '#55D6FF' : isPull ? '#35D69F' : '#334155'}
          strokeWidth={1.2}
        />

        {/* Merkez / Sırt Bölgesi */}
        <Rect
          x="42"
          y="42"
          width="16"
          height="23"
          rx="3"
          fill={isPull ? 'rgba(53, 214, 159, 0.35)' : '#141c2e'}
          stroke={isPull ? '#35D69F' : '#334155'}
          strokeWidth="1.2"
        />

        {/* Kollar */}
        <Path
          d="M24 47 L20 72 L26 72 L29 47 Z"
          fill={isPull || isPush ? '#55D6FF' : '#141c2e'}
          stroke={isPull || isPush ? '#A98BFF' : '#334155'}
          strokeWidth={1.2}
        />
        <Path
          d="M76 47 L80 72 L74 72 L71 47 Z"
          fill={isPull || isPush ? '#55D6FF' : '#141c2e'}
          stroke={isPull || isPush ? '#A98BFF' : '#334155'}
          strokeWidth={1.2}
        />

        {/* Üst Bacak (Quadriceps & Gluteus) */}
        <Path
          d="M33 67 C30 84 31 100 35 106 C42 106 46 100 48 67 Z"
          fill={isLegs ? '#55D6FF' : '#141c2e'}
          stroke={isLegs ? '#A98BFF' : '#334155'}
          strokeWidth={isLegs ? 1.6 : 1.2}
        />
        <Path
          d="M67 67 C70 84 69 100 65 106 C58 106 54 100 52 67 Z"
          fill={isLegs ? '#55D6FF' : '#141c2e'}
          stroke={isLegs ? '#A98BFF' : '#334155'}
          strokeWidth={isLegs ? 1.6 : 1.2}
        />

        {/* Alt Bacak (Calf / Kalf) */}
        <Path
          d="M34 109 C32 120 33 133 39 135 C42 135 44 125 45 109 Z"
          fill={isLegs ? '#35D69F' : '#141c2e'}
          stroke={isLegs ? '#35D69F' : '#334155'}
          strokeWidth={1.2}
        />
        <Path
          d="M66 109 C68 120 67 133 61 135 C58 135 56 125 55 109 Z"
          fill={isLegs ? '#35D69F' : '#141c2e'}
          stroke={isLegs ? '#35D69F' : '#334155'}
          strokeWidth={1.2}
        />
      </Svg>
      <Text style={[styles.anatomyLabel, { color: labelColor }]}>{labelText}</Text>
    </View>
  );
}

// ─── Oturum Türü & Biçimlendirme Araçları (Web Platform Uyumu) ───
function getSessionKind(
  value?: string | null
): 'push' | 'pull' | 'legs' | 'upper' | 'lower' | 'rest' | 'other' | null {
  if (!value) return null;
  const text = value.toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, ' ').trim();
  const tokens = new Set(text.split(/\s+/));
  if (!text || text === 'workout' || text === 'antrenman' || text === 'training') return null;
  if (
    tokens.has('dinlenme') ||
    tokens.has('rest') ||
    tokens.has('off') ||
    tokens.has('tatil') ||
    tokens.has('toparlanma')
  ) {
    return 'rest';
  }
  if (
    tokens.has('push') ||
    tokens.has('itis') ||
    tokens.has('itiş') ||
    tokens.has('itme') ||
    tokens.has('gogus') ||
    tokens.has('göğüs')
  ) {
    return 'push';
  }
  if (
    tokens.has('pull') ||
    tokens.has('cekis') ||
    tokens.has('çekiş') ||
    tokens.has('ceki') ||
    tokens.has('sirt') ||
    tokens.has('sırt')
  ) {
    return 'pull';
  }
  if (
    tokens.has('leg') ||
    tokens.has('legs') ||
    tokens.has('bacak') ||
    tokens.has('alt')
  ) {
    return 'legs';
  }
  if (tokens.has('upper') || tokens.has('ust') || tokens.has('üst')) return 'upper';
  if (tokens.has('lower')) return 'lower';
  return 'other';
}

function formatSessionTitle(rawType?: string | null): string {
  const kind = getSessionKind(rawType);
  if (kind === 'push') return 'Push Day';
  if (kind === 'pull') return 'Pull Day';
  if (kind === 'legs') return 'Legs Day';
  if (kind === 'upper') return 'Upper Body';
  if (kind === 'lower') return 'Lower Body';
  if (kind === 'rest') return 'Dinlenme Günü';
  return rawType?.trim() || 'Antrenman';
}

function formatCompactTargetFocus(rawFocus: string): string {
  const normalized = rawFocus.replace(
    /(^|[\s,&/·])(?:Ön|Yan|Arka)\s+Omuz(?=$|[\s,&/·])/gi,
    '$1Omuz',
  );
  const parts = normalized
    .split(/[,·]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  return Array.from(new Set(parts)).join(', ');
}

function formatExerciseRepsRange(setsData: unknown, rawReps?: unknown): string {
  let setsList = setsData;
  if (typeof setsData === 'string' && setsData.trim()) {
    try {
      setsList = JSON.parse(setsData);
    } catch {
      setsList = [];
    }
  }

  if (Array.isArray(setsList) && setsList.length > 0) {
    const repValues = setsList
      .map((s: any) => Number(s?.reps))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (repValues.length > 0) {
      const minReps = Math.min(...repValues);
      const maxReps = Math.max(...repValues);
      return minReps === maxReps
        ? `${minReps} tekrar`
        : `${minReps}–${maxReps} tekrar`;
    }
  }

  if (typeof rawReps === 'string' && rawReps.trim()) {
    return rawReps.includes('tekrar') ? rawReps.trim() : `${rawReps.trim()} tekrar`;
  }
  if (typeof rawReps === 'number' && Number.isFinite(rawReps) && rawReps > 0) {
    return `${rawReps} tekrar`;
  }
  return '8–12 tekrar';
}

const SESSION_DEFAULT_FOCUS: Record<string, string> = {
  push: 'Göğüs · Omuz · Triceps',
  pull: 'Latissimus · Üst Sırt · Biceps',
  legs: 'Quadriceps · Hamstring · Gluteus · Calf',
  upper: 'Göğüs · Sırt · Omuz · Kollar',
  lower: 'Quadriceps · Hamstring · Gluteus · Calf',
  rest: 'Toparlanma ve Dinlenme',
  other: 'Genel Kuvvet & Hipertrofi',
};

type HeroExerciseItem = {
  index: number;
  name: string;
  target: string;
  setsCount: number;
  sets: string;
  reps: string;
};

const DEFAULT_EXERCISES_BY_KIND: Record<string, HeroExerciseItem[]> = {
  legs: [
    { index: 1, name: 'Squat', target: 'Ön Bacak & Kalça Çömelmesi', setsCount: 4, sets: '4 set', reps: '6–8 tekrar' },
    { index: 2, name: 'Romanian Deadlift', target: 'Arka Bacak & Bel Çekişi', setsCount: 3, sets: '3 set', reps: '8–10 tekrar' },
    { index: 3, name: 'Bulgarian Split Squat', target: 'Tek Bacak Çömelme (Kalça & Denge)', setsCount: 3, sets: '3 set', reps: '10–12 tekrar' },
    { index: 4, name: 'Standing Calf Raise', target: 'Baldır Yükselişi (Alt Bacak)', setsCount: 4, sets: '4 set', reps: '12–15 tekrar' },
  ],
  lower: [
    { index: 1, name: 'Squat', target: 'Ön Bacak & Kalça', setsCount: 4, sets: '4 set', reps: '6–8 tekrar' },
    { index: 2, name: 'Romanian Deadlift', target: 'Arka Bacak & Kalça', setsCount: 3, sets: '3 set', reps: '8–10 tekrar' },
    { index: 3, name: 'Leg Press / Split Squat', target: 'Quadriceps & Denge', setsCount: 3, sets: '3 set', reps: '10–12 tekrar' },
    { index: 4, name: 'Standing Calf Raise', target: 'Baldır (Alt Bacak)', setsCount: 4, sets: '4 set', reps: '12–15 tekrar' },
  ],
  push: [
    { index: 1, name: 'Incline Dumbbell Press', target: 'Üst Göğüs İtişi', setsCount: 4, sets: '4 set', reps: '6–8 tekrar' },
    { index: 2, name: 'Overhead Press', target: 'Omuz & Üst İtiş', setsCount: 3, sets: '3 set', reps: '6–10 tekrar' },
    { index: 3, name: 'Lateral Raises', target: 'Yan Omuz Yana Açış', setsCount: 4, sets: '4 set', reps: '12–15 tekrar' },
    { index: 4, name: 'Dips / Skull Crushers', target: 'Arka Kol / Triceps', setsCount: 3, sets: '3 set', reps: '8–12 tekrar' },
  ],
  pull: [
    { index: 1, name: 'Lat Pulldown / Chin Ups', target: 'Geniş Sırt & Kanat', setsCount: 4, sets: '4 set', reps: '6–10 tekrar' },
    { index: 2, name: 'Dumbbell Row', target: 'Orta Sırt Çekişi', setsCount: 3, sets: '3 set', reps: '8–12 tekrar' },
    { index: 3, name: 'Face Pull', target: 'Arka Omuz & Postür', setsCount: 3, sets: '3 set', reps: '12–15 tekrar' },
    { index: 4, name: 'Incline Biceps Curl', target: 'Pazu & Kol Büküşü', setsCount: 3, sets: '3 set', reps: '10–12 tekrar' },
  ],
  upper: [
    { index: 1, name: 'Bench / Incline Press', target: 'Göğüs & Ön Omuz', setsCount: 4, sets: '4 set', reps: '6–10 tekrar' },
    { index: 2, name: 'Barbell / Lat Row', target: 'Sırt & Kanat', setsCount: 4, sets: '4 set', reps: '8–12 tekrar' },
    { index: 3, name: 'Overhead Press & Lateral', target: 'Omuz Kompleksi', setsCount: 3, sets: '3 set', reps: '8–15 tekrar' },
    { index: 4, name: 'Biceps & Triceps', target: 'Kollar', setsCount: 3, sets: '3 set', reps: '10–12 tekrar' },
  ],
  other: [
    { index: 1, name: 'Bileşik İtiş (Press)', target: 'Göğüs & Omuz', setsCount: 4, sets: '4 set', reps: '6–10 tekrar' },
    { index: 2, name: 'Bileşik Çekiş (Row / Pull)', target: 'Sırt & Kol', setsCount: 4, sets: '4 set', reps: '8–12 tekrar' },
    { index: 3, name: 'Squat / Hinge', target: 'Bacak & Kalça', setsCount: 3, sets: '3 set', reps: '8–10 tekrar' },
    { index: 4, name: 'Core & İzolasyon', target: 'Merkez & Denge', setsCount: 3, sets: '3 set', reps: '12–15 tekrar' },
  ],
  rest: [
    { index: 1, name: 'Hafif Yürüyüş', target: 'Aktif Toparlanma', setsCount: 0, sets: 'Dinlenme', reps: '20–30 dk' },
    { index: 2, name: 'Mobilite & Esneme', target: 'Kas Gevşetme', setsCount: 0, sets: 'Dinlenme', reps: '10–15 dk' },
  ],
};

type WeekScheduleItem = {
  dayNum: string;
  dayName: string;
  fullDayName: string;
  dateIso: string;
  title: string;
  subtitle: string;
  plannedFocus: string;
  isRest: boolean;
  exercises: any[];
  status: 'done' | 'today' | 'missed' | 'rest' | 'planned' | 'neutral';
  badgeText: string;
  actualWorkout?: any;
};

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMondayOfDate(d: Date): Date {
  const clean = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const distToMon = (clean.getDay() + 6) % 7;
  clean.setDate(clean.getDate() - distToMon);
  return clean;
}

function parseExpertStartDate(rawGeneratedAt?: string | null): Date | null {
  if (!rawGeneratedAt) return null;
  const trimmed = String(rawGeneratedAt).trim();
  if (!trimmed) return null;
  const isoDateOnly = /^\d{4}-\d{2}-\d{2}$/.exec(trimmed);
  if (isoDateOnly) {
    const [y, m, day] = trimmed.split('-').map(Number);
    return new Date(y, m - 1, day);
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    const prefix = trimmed.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(prefix)) {
      const [y, m, day] = prefix.split('-').map(Number);
      return new Date(y, m - 1, day);
    }
    return null;
  }
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

function recommendationDaysToScheduleDays(
  days?: RecommendationDay[] | null
): DashboardProgramDay[] {
  return Array.from({ length: 7 }, (_, idx) => {
    const raw = Array.isArray(days) ? days[idx] : undefined;
    const weekday = WEEKDAYS[idx % WEEKDAYS.length];
    if (!raw || typeof raw !== 'object') {
      return {
        day: weekday,
        type: 'Dinlenme Günü',
        focus: 'Aktif Toparlanma',
        isRest: true,
        exercises: [],
      };
    }
    const rawType = String(raw.type || raw.session_type || '').trim();
    const isRest =
      raw.isRest !== undefined
        ? Boolean(raw.isRest)
        : rawType
          ? isRestDayLabel(rawType)
          : !(Array.isArray(raw.exercises) && raw.exercises.length > 0);
    const title = isRest ? rawType || 'Dinlenme Günü' : rawType || 'Antrenman';
    const focus = String(raw.focus || raw.content_reason || '').trim() || (isRest ? 'Toparlanma ve dinlenme' : 'Uzman önerisi seansı');
    const exercises = Array.isArray(raw.exercises)
      ? raw.exercises.map((ex, exIdx) => {
          const setsCount = Number(ex.sets || (Array.isArray(ex.sets_data) ? ex.sets_data.length : 0) || 3);
          const repsVal = ex.reps ?? ex.sets_data?.[0]?.reps ?? '8-12';
          return {
            index: exIdx + 1,
            name: String(ex.name || ex.exercise_name || ex.title || `Egzersiz ${exIdx + 1}`),
            target: focus,
            setsCount,
            sets: `${setsCount} set`,
            reps: `${repsVal} tekrar`,
          };
        })
      : [];
    return {
      day: weekday,
      type: title,
      focus,
      isRest,
      exercises,
    };
  });
}

type MonthDayCellData = {
  kind: 'day';
  key: string;
  day: number;
  cellIso: string;
  isToday: boolean;
  isDone: boolean;
  isMissed: boolean;
  isRest: boolean;
};

type MonthCellEntry = { kind: 'empty'; key: string } | MonthDayCellData;

function getDefaultIsoForMonth(
  monthIso: string,
  todayIso: string,
  currentSelectedIso: string
): string {
  if (monthIso === todayIso.slice(0, 7)) {
    return todayIso;
  }
  const [y, m] = monthIso.split('-').map(Number);
  const maxDays = new Date(y, m, 0).getDate();
  const preferredDay = Number(currentSelectedIso.slice(8, 10)) || 1;
  const clampedDay = Math.min(preferredDay, maxDays);
  return `${monthIso}-${String(clampedDay).padStart(2, '0')}`;
}

const WeekPage = React.memo(function WeekPage({
  schedule,
  width,
  pageIndex,
  scrollX,
  cascadeTrigger,
  isCascadeTarget,
}: {
  schedule: WeekScheduleItem[];
  width: number;
  pageIndex: number;
  scrollX: Animated.Value;
  cascadeTrigger: number;
  isCascadeTarget: boolean;
}) {
  const [cardAnims] = useState(() =>
    Array.from({ length: 7 }, () => new Animated.Value(1))
  );
  const lastTriggerRef = useRef(0);

  useEffect(() => {
    if (cascadeTrigger <= 0 || cascadeTrigger === lastTriggerRef.current) {
      return;
    }
    lastTriggerRef.current = cascadeTrigger;

    if (!isCascadeTarget) {
      cardAnims.forEach((anim) => {
        anim.stopAnimation();
        anim.setValue(1);
      });
      return;
    }

    cardAnims.forEach((anim) => {
      anim.stopAnimation();
      anim.setValue(0);
    });

    const composite = Animated.stagger(
      55,
      cardAnims.map((anim) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 360,
          easing: Easing.bezier(0.25, 1, 0.5, 1),
          useNativeDriver: Platform.OS !== 'web',
        })
      )
    );
    composite.start();

    return () => {
      composite.stop();
    };
  }, [cascadeTrigger, isCascadeTarget, cardAnims]);

  const inputRange = [(pageIndex - 1) * width, pageIndex * width, (pageIndex + 1) * width];
  const pageOpacity = scrollX.interpolate({
    inputRange,
    outputRange: [0.45, 1, 0.45],
    extrapolate: 'clamp',
  });
  const pageScale = scrollX.interpolate({
    inputRange,
    outputRange: [0.955, 1, 0.955],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ width, paddingHorizontal: 5 }}>
      <Animated.View
        style={[
          styles.weekBoard,
          {
            opacity: pageOpacity,
            transform: [{ scale: pageScale }],
          },
        ]}
      >
        {schedule.map((item, idx) => {
          const isToday = item.status === 'today';
          const isDone = item.status === 'done';
          const isMissed = item.status === 'missed';
          const isRest = item.status === 'rest';
          const cardAnim = cardAnims[idx];
          const cardTranslateY = cardAnim
            ? cardAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-18, 0],
              })
            : 0;

          return (
            <Animated.View
              key={`${item.dateIso}-${idx}`}
              style={[
                styles.programCard,
                isDone && styles.cardDone,
                isMissed && styles.cardMissed,
                isRest && styles.cardRest,
                isToday && styles.cardToday,
                cardAnim
                  ? {
                      opacity: cardAnim,
                      transform: [{ translateY: cardTranslateY }],
                    }
                  : null,
              ]}
            >
              <View style={styles.cardTopRow}>
                <View
                  style={[
                    styles.dateBox,
                    isDone && styles.dateBoxDone,
                    isMissed && styles.dateBoxMissed,
                    isRest && styles.dateBoxRest,
                    isToday && styles.dateBoxToday,
                  ]}
                >
                  <Text style={styles.dateBoxNum}>{item.dayNum}</Text>
                  <Text style={styles.dateBoxName}>{item.dayName}</Text>
                </View>

                <View style={styles.cardCopy}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardSub}>{item.subtitle}</Text>
                </View>

                {item.badgeText.trim().length > 0 ? (
                  <View
                    style={[
                      styles.statusBadge,
                      isDone && styles.statusBadgeDone,
                      isMissed && styles.statusBadgeMissed,
                      isRest && styles.statusBadgeRest,
                      isToday && styles.statusBadgeToday,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        isDone && styles.statusBadgeTextDone,
                        isMissed && styles.statusBadgeTextMissed,
                        isRest && styles.statusBadgeTextRest,
                        isToday && styles.statusBadgeTextToday,
                      ]}
                    >
                      {item.badgeText}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Animated.View>
          );
        })}
      </Animated.View>
    </View>
  );
});

const EmptyProgramBoardCard = React.memo(function EmptyProgramBoardCard({
  variant,
  onPrimaryPress,
  onSwitchSource,
}: {
  variant: 'custom' | 'expert';
  onPrimaryPress: () => void;
  onSwitchSource: () => void;
}) {
  const isExpert = variant === 'expert';
  const accent = isExpert ? '#38BDF8' : '#C084FC';
  const accentBorder = isExpert ? 'rgba(56, 189, 248, 0.45)' : 'rgba(192, 132, 252, 0.45)';
  const accentTint = isExpert ? 'rgba(56, 189, 248, 0.14)' : 'rgba(139, 92, 246, 0.14)';
  const ctaBg = isExpert ? 'rgba(56, 189, 248, 0.18)' : 'rgba(139, 92, 246, 0.22)';
  const ctaBorder = isExpert ? 'rgba(56, 189, 248, 0.7)' : 'rgba(192, 132, 252, 0.72)';
  const ctaText = isExpert ? '#E0F2FE' : '#F3E8FF';

  const features = isExpert
    ? [
        {
          key: 'vol',
          title: 'Bilimsel Hacim',
          sub: 'Optimal set',
          color: '#38BDF8',
          bg: 'rgba(56, 189, 248, 0.1)',
          border: 'rgba(56, 189, 248, 0.28)',
          icon: <FlaskMiniIcon size={14} color="#38BDF8" />,
        },
        {
          key: 'doms',
          title: 'Ağrı & Kısıt',
          sub: 'DOMS duyarlı',
          color: '#34D399',
          bg: 'rgba(16, 185, 129, 0.1)',
          border: 'rgba(52, 211, 153, 0.28)',
          icon: <ShieldMiniIcon size={14} color="#34D399" />,
        },
        {
          key: 'prog',
          title: 'Periyotlama',
          sub: 'Aşırı yüklenme',
          color: '#C084FC',
          bg: 'rgba(139, 92, 246, 0.1)',
          border: 'rgba(192, 132, 252, 0.28)',
          icon: <TrendMiniIcon size={14} color="#C084FC" />,
        },
      ]
    : [
        {
          key: 'free',
          title: 'Serbest Kurgu',
          sub: 'Günlük eşleşme',
          color: '#C084FC',
          bg: 'rgba(139, 92, 246, 0.1)',
          border: 'rgba(192, 132, 252, 0.28)',
          icon: <BoltMiniIcon size={14} color="#C084FC" />,
        },
        {
          key: 'streak',
          title: 'Haftalık Seri',
          sub: 'Kesintisiz takip',
          color: '#FBBF24',
          bg: 'rgba(245, 158, 11, 0.1)',
          border: 'rgba(251, 191, 36, 0.28)',
          icon: <FlameMiniIcon size={14} color="#FBBF24" />,
        },
        {
          key: 'live',
          title: 'Canlı Takip',
          sub: 'Durum kartları',
          color: '#38BDF8',
          bg: 'rgba(56, 189, 248, 0.1)',
          border: 'rgba(56, 189, 248, 0.28)',
          icon: <TargetMiniIcon size={14} color="#38BDF8" />,
        },
      ];

  return (
    <View style={styles.emptySplitCard}>
      <View
        style={[
          styles.emptySplitIconBox,
          { backgroundColor: accentTint, borderColor: accentBorder },
        ]}
      >
        {isExpert ? (
          <SparkBurstIcon size={24} color="#38BDF8" />
        ) : (
          <ClipboardPlanIcon size={24} color="#C084FC" />
        )}
      </View>

      <View
        style={[
          styles.emptySplitTagPill,
          { backgroundColor: accentTint, borderColor: accentBorder },
        ]}
      >
        <View style={[styles.emptySplitTagDot, { backgroundColor: accent }]} />
        <Text style={[styles.emptySplitTagText, { color: accent }]}>
          {isExpert ? 'HİPERTROFİ UZMAN SİSTEMİ' : 'HAFTALIK ANTRENMAN PLANI'}
        </Text>
      </View>

      <Text style={styles.emptySplitTitle}>
        {isExpert ? 'Akıllı Uzman Split Programı Üret' : 'Kendi Özel Split Programını Oluştur'}
      </Text>

      <Text style={styles.emptySplitDesc}>
        {isExpert
          ? 'Seviyene, ekipmanlarına ve öncelikli kas hedeflerine göre bilimsel hacimli haftalık plan hazırla.'
          : 'Push/Pull/Legs veya bölgesel günlerini kurgula, dinlenme günlerini ve antrenman serini takip et.'}
      </Text>

      <View style={styles.emptySplitFeaturesRow}>
        {features.map((feat) => (
          <View
            key={feat.key}
            style={[
              styles.emptySplitFeatureItem,
              { backgroundColor: feat.bg, borderColor: feat.border },
            ]}
          >
            <View style={styles.emptySplitFeatureIconWrap}>{feat.icon}</View>
            <Text style={[styles.emptySplitFeatureTitle, { color: feat.color }]} numberOfLines={1}>
              {feat.title}
            </Text>
            <Text style={styles.emptySplitFeatureSub} numberOfLines={1}>
              {feat.sub}
            </Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={[
          styles.emptySplitCtaBtn,
          { backgroundColor: ctaBg, borderColor: ctaBorder },
        ]}
        activeOpacity={0.82}
        accessibilityRole="button"
        onPress={onPrimaryPress}
      >
        <Text style={[styles.emptySplitCtaText, { color: ctaText }]}>
          {isExpert ? 'Uzman Sisteminden Program Üret' : 'Hemen Özel Program Yaz'}
        </Text>
        <ArrowRightIcon size={16} color={ctaText} />
      </TouchableOpacity>

      <View style={styles.emptySplitSwitchRow}>
        <Text style={styles.emptySplitSwitchMuted}>
          {isExpert ? 'veya kendi planın için ' : 'veya '}
        </Text>
        <TouchableOpacity
          activeOpacity={0.75}
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          onPress={onSwitchSource}
        >
          <Text
            style={[
              styles.emptySplitSwitchLink,
              { color: isExpert ? '#C084FC' : '#38BDF8' },
            ]}
          >
            {isExpert ? 'Özel Programım' : 'Uzman Önerisi'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.emptySplitSwitchMuted}>
          {isExpert ? "'a dön" : ' kısmına geç'}
        </Text>
      </View>
    </View>
  );
});

const EmptyTodayPlanCard = React.memo(function EmptyTodayPlanCard({
  onOpenPool,
}: {
  onOpenPool: () => void;
}) {
  return (
    <View style={styles.emptyTodayCard}>
      <View style={styles.emptyTodayTopRow}>
        <View style={styles.eyebrowRow}>
          <Text style={styles.eyebrowStar}>✦</Text>
          <Text style={styles.eyebrowText}>BUGÜNÜN PLANI</Text>
        </View>
        <View style={styles.emptyTodayBadge}>
          <Text style={styles.emptyTodayBadgeText}>BAŞLANGIÇ</Text>
        </View>
      </View>

      <Text style={styles.emptyTodayTitle}>Henüz Aktif Bir Programın Yok</Text>
      <Text style={styles.emptyTodayDesc}>
        Bugünün antrenman seansı ve egzersiz detayları, bir program oluşturduğun anda burada
        otomatik görünür. Kendi özel programını yazabilir veya uzman sistemden program
        üretebilirsin.
      </Text>

      <View style={styles.emptyTodayHintsRow}>
        <View style={styles.emptyTodayHintPill}>
          <View style={[styles.emptyTodayHintDot, { backgroundColor: '#C084FC' }]} />
          <Text style={styles.emptyTodayHintText}>Özel Split</Text>
        </View>
        <View style={[styles.emptyTodayHintPill, styles.emptyTodayHintPillCyan]}>
          <View style={[styles.emptyTodayHintDot, { backgroundColor: '#38BDF8' }]} />
          <Text style={[styles.emptyTodayHintText, { color: '#BAE6FD' }]}>Uzman Önerisi</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.emptyTodayCtaBtn}
        activeOpacity={0.82}
        accessibilityRole="button"
        onPress={onOpenPool}
      >
        <Text style={styles.emptyTodayCtaText}>Program Havuzuna Git</Text>
        <ArrowRightIcon size={16} color="#F3E8FF" />
      </TouchableOpacity>
    </View>
  );
});

const MonthDayCell = React.memo(function MonthDayCell({
  cell,
  isSelected,
  onSelect,
}: {
  cell: MonthDayCellData;
  isSelected: boolean;
  onSelect: (iso: string) => void;
}) {
  const [selectAnim] = useState(() => new Animated.Value(isSelected ? 1 : 0));

  useEffect(() => {
    selectAnim.stopAnimation();
    Animated.timing(selectAnim, {
      toValue: isSelected ? 1 : 0,
      duration: 420,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [isSelected, selectAnim]);

  const cardScale = selectAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.07],
  });

  const selectedBorderColor =
    cell.isDone ? '#35D69F' :
    cell.isMissed ? '#FF7188' :
    cell.isRest ? '#F4C35C' :
    cell.isToday ? '#BFA7FF' :
    '#55D6FF';

  return (
    <TouchableOpacity
      style={styles.monthCell}
      activeOpacity={0.75}
      delayPressIn={0}
      onPress={() => onSelect(cell.cellIso)}
    >
      <Animated.View
        style={[
          styles.monthDot,
          cell.isToday && styles.dotToday,
          cell.isDone && styles.dotDone,
          cell.isMissed && styles.dotMissed,
          cell.isRest && styles.dotRest,
          { transform: [{ scale: cardScale }] },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.monthDotSelectedRing,
            {
              borderColor: selectedBorderColor,
              opacity: selectAnim,
            },
          ]}
        />
        <Text
          style={[
            styles.dotText,
            cell.isToday && styles.dotTextToday,
            isSelected && styles.dotTextSelected,
          ]}
        >
          {cell.day}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
});

const MonthGridPage = React.memo(function MonthGridPage({
  cells,
  selectedIsoInMonth,
  width,
  pageIndex,
  scrollX,
  onSelectDay,
}: {
  cells: MonthCellEntry[];
  selectedIsoInMonth: string | null;
  width: number;
  pageIndex: number;
  scrollX: Animated.Value;
  onSelectDay: (iso: string) => void;
}) {
  const inputRange = [(pageIndex - 1) * width, pageIndex * width, (pageIndex + 1) * width];
  const pageOpacity = scrollX.interpolate({
    inputRange,
    outputRange: [0.45, 1, 0.45],
    extrapolate: 'clamp',
  });
  const pageScale = scrollX.interpolate({
    inputRange,
    outputRange: [0.955, 1, 0.955],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ width, paddingHorizontal: 4 }}>
      <Animated.View
        style={[
          styles.animatedMonthGrid,
          {
            opacity: pageOpacity,
            transform: [{ scale: pageScale }],
          },
        ]}
      >
        {cells.map((cell) => {
          if (cell.kind === 'empty') {
            return <View key={cell.key} style={styles.monthCellEmpty} />;
          }
          return (
            <MonthDayCell
              key={cell.key}
              cell={cell}
              isSelected={selectedIsoInMonth === cell.cellIso}
              onSelect={onSelectDay}
            />
          );
        })}
      </Animated.View>
    </View>
  );
});

export default function DashboardScreen() {
  const router = useRouter();
  const { state } = useAuth();
  const { user } = useUser();
  const { workouts } = useWorkouts();
  const { expertData } = useExpertData();

  // Durum Yönetimi: Sekmeler & Hero Akordiyon (Kullanıcı isteği: default kapalı)
  const [viewTab, setViewTab] = useState<'weekly' | 'monthly'>('weekly');
  const isWeeklyView = viewTab === 'weekly';
  const [isHeroOpen, setIsHeroOpen] = useState<boolean>(false);
  const [isHeroMounted, setIsHeroMounted] = useState<boolean>(false);
  const [heroContentHeight, setHeroContentHeight] = useState<number>(360);

  // Sekmeler arası yavaş, akıcı (slow-motion) tek eksenli native geçiş sürücüsü (0: Haftalık, 1: Aylık)
  const [tabProgress] = useState(() => new Animated.Value(0));

  const handleTabChange = (newTab: 'weekly' | 'monthly') => {
    if (newTab === viewTab) return;
    tabProgress.stopAnimation();
    setViewTab(newTab);

    Animated.timing(tabProgress, {
      toValue: newTab === 'weekly' ? 0 : 1,
      duration: 460,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  // Bugünün planı detayları için gün detay kartıyla aynı yavaş & soft geçiş animasyonu
  const [heroHeightAnim] = useState(() => new Animated.Value(0));
  const [heroFadeAnim] = useState(() => new Animated.Value(0));
  const [heroDriftAnim] = useState(() => new Animated.Value(-8));

  const toggleHeroDetail = () => {
    heroHeightAnim.stopAnimation();
    heroFadeAnim.stopAnimation();
    heroDriftAnim.stopAnimation();

    if (isHeroOpen) {
      setIsHeroOpen(false);
      Animated.parallel([
        Animated.timing(heroFadeAnim, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(heroDriftAnim, {
          toValue: -6,
          duration: 240,
          easing: Easing.out(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(heroHeightAnim, {
          toValue: 0,
          duration: 480,
          delay: 60,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setIsHeroMounted(false);
        }
      });
    } else {
      setIsHeroOpen(true);
      if (!isHeroMounted) {
        setIsHeroMounted(true);
        heroFadeAnim.setValue(0);
        heroDriftAnim.setValue(-8);
      }

      Animated.parallel([
        Animated.timing(heroHeightAnim, {
          toValue: 1,
          duration: 480,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.timing(heroFadeAnim, {
          toValue: 1,
          duration: 540,
          delay: 90,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.timing(heroDriftAnim, {
          toValue: 0,
          duration: 540,
          delay: 90,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
      ]).start();
    }
  };

  const detailHeight = heroHeightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, heroContentHeight],
  });

  // Kullanıcı Bilgisi
  const username =
    user?.nickname?.trim() ||
    user?.username ||
    (state.status === 'signedIn' ? state.user.username : 'Turan');
  const avatarUrl = (user?.avatar_url ?? '').trim();
  const userInitials = username.slice(0, 1).toUpperCase();
  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false);

  // Tarih Bilgisi
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => {
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, '0');
    const d = String(today.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, [today]);

  const todayFormatted = useMemo(() => {
    const dayNames = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const monthNames = [
      'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
    ];
    return `Bugün, ${today.getDate()} ${monthNames[today.getMonth()]} ${dayNames[today.getDay()]}`;
  }, [today]);

  // ─── PAGER & GENİŞLİK YÖNETİMİ (MODERN YATAY AKIŞ) ───
  const { width: windowWidth } = useWindowDimensions();
  const initialBoardOuterWidth = Math.max(300, windowWidth - 32);
  const initialBoardInnerWidth = Math.max(270, initialBoardOuterWidth - 30);
  const [segTabWidth, setSegTabWidth] = useState<number>(initialBoardOuterWidth);
  const [tabStageWidth, setTabStageWidth] = useState<number>(initialBoardOuterWidth);
  const [containerWidth, setContainerWidth] = useState<number>(initialBoardInnerWidth);
  const [monthGridWidth, setMonthGridWidth] = useState<number>(initialBoardInnerWidth);

  // Haftalık Program Pager Ref & Aktif İndeks (0: 4 Hafta Önce, ..., 4: Bu Hafta)
  const weekScrollRef = useRef<any>(null);
  const [weekScrollX] = useState(() => new Animated.Value(4 * initialBoardInnerWidth));
  const isProgrammaticWeekScrollRef = useRef<boolean>(false);
  const [activeWeekIndex, setActiveWeekIndex] = useState<number>(4);

  // Aylık Takip Pager Ref & Aktif İndeks (0: 11 Ay Önce, ..., 11: Bu Ay)
  const monthScrollRef = useRef<any>(null);
  const [monthScrollX] = useState(() => new Animated.Value(11 * initialBoardInnerWidth));
  const isProgrammaticMonthScrollRef = useRef<boolean>(false);
  const [activeMonthIndex, setActiveMonthIndex] = useState<number>(11);
  // Gün kartı daima seçili kalır (varsayılan: bugün)
  const [detailTransition, setDetailTransition] = useState<{
    seq: number;
    currentIso: string;
    exitingIso: string | null;
    direction: 1 | -1;
  }>(() => ({
    seq: 0,
    currentIso: todayIso,
    exitingIso: null,
    direction: 1,
  }));
  const selectedMonthIso = detailTransition.currentIso;
  const exitingDetailIso = detailTransition.exitingIso;
  const detailSlideDirection = detailTransition.direction;
  const selectedMonthIsoRef = useRef<string>(todayIso);

  // Seçili gün detay kartı içeriği için yatay sayfa geçişiyle birebir kayma + ölçek animasyonu
  const [monthDetailProgress] = useState(() => new Animated.Value(1));

  const selectMonthIso = React.useCallback((nextIso: string) => {
    const prevIso = selectedMonthIsoRef.current;
    if (nextIso === prevIso) return;
    const dir: 1 | -1 = nextIso > prevIso ? 1 : -1;
    selectedMonthIsoRef.current = nextIso;
    setDetailTransition((prev) => ({
      seq: prev.seq + 1,
      currentIso: nextIso,
      exitingIso: prevIso,
      direction: dir,
    }));
  }, []);

  useEffect(() => {
    if (detailTransition.seq === 0) return;
    let active = true;
    const seq = detailTransition.seq;
    monthDetailProgress.stopAnimation();
    monthDetailProgress.setValue(0);
    Animated.timing(monthDetailProgress, {
      toValue: 1,
      duration: 280,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (active && finished) {
        setDetailTransition((prev) =>
          prev.seq === seq ? { ...prev, exitingIso: null } : prev
        );
      }
    });
    return () => {
      active = false;
    };
  }, [detailTransition.seq, monthDetailProgress]);

  const { enteringDetailStyle, exitingDetailStyle } = useMemo(
    () => ({
      enteringDetailStyle: {
        opacity: monthDetailProgress.interpolate({
          inputRange: [0, 0.35, 1],
          outputRange: [0, 0.25, 1],
        }),
        transform: [
          {
            translateX: monthDetailProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [detailSlideDirection * 56, 0],
            }),
          },
          {
            scale: monthDetailProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [0.955, 1],
            }),
          },
        ],
      },
      exitingDetailStyle: {
        opacity: monthDetailProgress.interpolate({
          inputRange: [0, 0.65, 1],
          outputRange: [1, 0.25, 0],
        }),
        transform: [
          {
            translateX: monthDetailProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -detailSlideDirection * 56],
            }),
          },
          {
            scale: monthDetailProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0.955],
            }),
          },
        ],
      },
    }),
    [monthDetailProgress, detailSlideDirection]
  );

  const handleSelectMonthDay = React.useCallback(
    (cellIso: string) => {
      // Aynı güne tekrar basıldığında detay kartını kapatma, seçili kalsın
      selectMonthIso(cellIso);
    },
    [selectMonthIso]
  );

  const activeWeekIndexRef = useRef(activeWeekIndex);
  const activeMonthIndexRef = useRef(activeMonthIndex);

  useEffect(() => {
    activeWeekIndexRef.current = activeWeekIndex;
  }, [activeWeekIndex]);

  useEffect(() => {
    activeMonthIndexRef.current = activeMonthIndex;
  }, [activeMonthIndex]);

  // Kayıtlı gerçek antrenmanların haritası
  const workoutDatesMap = useMemo(() => {
    const map = new Map<string, (typeof workouts)[0]>();
    workouts.forEach((w) => {
      map.set(w.date, w);
    });
    return map;
  }, [workouts]);

  // ─── KULLANICININ ÖZEL PROGRAMI & UZMAN SİSTEM ÖNERİSİ ───
  const userCustomSplit = user?.custom_split;
  const userDashboardPreferencesRaw = user?.dashboard_preferences;

  const { baseProgram, hasCustomProgram } = useMemo(() => {
    const parsed = parseCustomProgramWeeks(userCustomSplit);
    return {
      baseProgram: parsed.firstWeekDashboardDays,
      hasCustomProgram: parsed.hasCustomProgram,
    };
  }, [userCustomSplit]);

  const parsedDashboardPrefs = useMemo(() => {
    if (!userDashboardPreferencesRaw) return {} as Record<string, unknown>;
    if (typeof userDashboardPreferencesRaw === 'object') {
      return userDashboardPreferencesRaw as Record<string, unknown>;
    }
    if (typeof userDashboardPreferencesRaw === 'string') {
      try {
        const parsed = JSON.parse(userDashboardPreferencesRaw);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
      } catch {
        return {} as Record<string, unknown>;
      }
    }
    return {} as Record<string, unknown>;
  }, [userDashboardPreferencesRaw]);

  const expertRecommendation: ExpertRecommendation | null = useMemo(() => {
    const fromExpert = expertData?.recommendation;
    if (fromExpert && Array.isArray(fromExpert.weeks) && fromExpert.weeks.length > 0) {
      return fromExpert;
    }
    const rawPrefRec = parsedDashboardPrefs.expert_recommendation as ExpertRecommendation | undefined;
    if (rawPrefRec && Array.isArray(rawPrefRec.weeks) && rawPrefRec.weeks.length > 0) {
      return rawPrefRec;
    }
    return null;
  }, [expertData?.recommendation, parsedDashboardPrefs]);

  const [manualProgramSource, setManualProgramSource] = useState<'custom' | 'expert' | null>(null);
  const [sourceCascadeTrigger, setSourceCascadeTrigger] = useState(0);

  const defaultProgramSource: 'custom' | 'expert' = useMemo(() => {
    if (hasCustomProgram) return 'custom';
    if (expertRecommendation) return 'expert';
    return 'custom';
  }, [hasCustomProgram, expertRecommendation]);

  const programSource: 'custom' | 'expert' = manualProgramSource ?? defaultProgramSource;

  const handleSelectProgramSource = (nextSource: 'custom' | 'expert') => {
    if (!isWeeklyView || nextSource === programSource) return;
    setManualProgramSource(nextSource);
    setSourceCascadeTrigger((prev) => prev + 1);
  };

  const expertStartDate = useMemo(
    () => parseExpertStartDate(expertRecommendation?.generated_at),
    [expertRecommendation?.generated_at]
  );

  const expertStartIso = useMemo(
    () => (expertStartDate ? toLocalIsoDate(expertStartDate) : null),
    [expertStartDate]
  );

  const elapsedExpertWeeks = useMemo(() => {
    if (!expertStartDate) return 0;
    const todayMon = getMondayOfDate(today);
    const startMon = getMondayOfDate(expertStartDate);
    const diffWeeks = Math.floor((todayMon.getTime() - startMon.getTime()) / (7 * 24 * 60 * 60 * 1000));
    return Math.max(0, diffWeeks);
  }, [expertStartDate, today]);

  const weekOffsets = useMemo(() => {
    if (programSource === 'custom') {
      return hasCustomProgram ? [-4, -3, -2, -1, 0] : [0];
    }
    const weeksLen = expertRecommendation?.weeks?.length ?? 0;
    if (!weeksLen) {
      return [0];
    }
    const minBack = -Math.min(3, elapsedExpertWeeks);
    const maxForward =
      weeksLen <= 1
        ? 0
        : elapsedExpertWeeks < weeksLen - 1
          ? weeksLen - 1 - elapsedExpertWeeks
          : Math.min(weeksLen - 1, 3);
    const result: number[] = [];
    for (let o = minBack; o <= maxForward; o += 1) {
      result.push(o);
    }
    return result.length > 0 ? result : [0];
  }, [programSource, hasCustomProgram, expertRecommendation?.weeks?.length, elapsedExpertWeeks]);

  const thisWeekIndex = useMemo(() => {
    const idx = weekOffsets.indexOf(0);
    return idx >= 0 ? idx : 0;
  }, [weekOffsets]);

  const maxWeekIndex = Math.max(0, weekOffsets.length - 1);
  const maxWeekIndexRef = useRef(maxWeekIndex);

  useEffect(() => {
    maxWeekIndexRef.current = maxWeekIndex;
  }, [maxWeekIndex]);

  const weekOffsetsKey = weekOffsets.join(',');
  const prevWeekModeKeyRef = useRef('');

  useEffect(() => {
    const modeKey = `${programSource}:${weekOffsetsKey}`;
    if (prevWeekModeKeyRef.current !== modeKey) {
      prevWeekModeKeyRef.current = modeKey;
      activeWeekIndexRef.current = thisWeekIndex;
      setActiveWeekIndex(thisWeekIndex);
      const targetX = thisWeekIndex * containerWidth;
      requestAnimationFrame(() => {
        weekScrollRef.current?.scrollTo({ x: targetX, animated: false });
        weekScrollX.setValue(targetX);
      });
    }
  }, [programSource, weekOffsetsKey, thisWeekIndex, containerWidth, weekScrollX]);

  const handlePrevWeek = () => {
    if (activeWeekIndex > 0) {
      const target = activeWeekIndex - 1;
      isProgrammaticWeekScrollRef.current = true;
      activeWeekIndexRef.current = target;
      setActiveWeekIndex(target);
      weekScrollRef.current?.scrollTo({ x: target * containerWidth, animated: true });
    }
  };

  const handleNextWeek = () => {
    if (activeWeekIndex < maxWeekIndex) {
      const target = activeWeekIndex + 1;
      isProgrammaticWeekScrollRef.current = true;
      activeWeekIndexRef.current = target;
      setActiveWeekIndex(target);
      weekScrollRef.current?.scrollTo({ x: target * containerWidth, animated: true });
    }
  };

  // İlk çizim ve genişlik değişimlerinde hafta pager'ını hizala (sekme değişiminde sıfırlama yok)
  useEffect(() => {
    const targetX = activeWeekIndexRef.current * containerWidth;
    requestAnimationFrame(() => {
      weekScrollRef.current?.scrollTo({ x: targetX, animated: false });
      weekScrollX.setValue(targetX);
    });
  }, [containerWidth, weekScrollX]);

  // Haftalık yatay kaydırmada aktif hafta başlığını canlı güncelle
  useEffect(() => {
    const listenerId = weekScrollX.addListener(({ value }) => {
      if (isProgrammaticWeekScrollRef.current || containerWidth <= 0) return;
      const idx = Math.max(0, Math.min(maxWeekIndexRef.current, Math.round(value / containerWidth)));
      if (idx !== activeWeekIndexRef.current) {
        activeWeekIndexRef.current = idx;
        setActiveWeekIndex(idx);
      }
    });
    return () => {
      weekScrollX.removeListener(listenerId);
    };
  }, [containerWidth, weekScrollX]);

  // İlk çizim ve genişlik değişimlerinde aylık pager'ı hizala (sekme değişiminde sıfırlama yok)
  useEffect(() => {
    const targetX = activeMonthIndexRef.current * monthGridWidth;
    requestAnimationFrame(() => {
      monthScrollRef.current?.scrollTo({ x: targetX, animated: false });
      monthScrollX.setValue(targetX);
    });
  }, [monthGridWidth, monthScrollX]);

  const buildWeekSchedule = React.useCallback(
    (offset: number, sourceOverride?: 'custom' | 'expert') => {
      const targetSource = sourceOverride ?? programSource;
      const isExpertActive =
        targetSource === 'expert' &&
        Boolean(expertRecommendation?.weeks?.length);

      const weeksList = expertRecommendation?.weeks ?? [];
      let activeDaysPool: DashboardProgramDay[] = baseProgram;
      if (isExpertActive && weeksList.length > 0) {
        const rawWeekIdx = elapsedExpertWeeks + offset;
        const safeWeekIdx = ((rawWeekIdx % weeksList.length) + weeksList.length) % weeksList.length;
        activeDaysPool = recommendationDaysToScheduleDays(weeksList[safeWeekIdx]?.days);
      }

      // Haftanın (Pazartesi - Pazar) gün tarihlerini hesapla
      const dayOfWeek = today.getDay(); // 0: Pazar, 1: Pazartesi
      const distToMon = (dayOfWeek + 6) % 7; // Pazartesi = 0

      const dayLabelsTR = ['PZT', 'SAL', 'ÇAR', 'PER', 'CUM', 'CMT', 'PAZ'];
      const fullDayLabelsTR = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

      const weekDates: {
        dateIso: string;
        dayNum: string;
        dayName: string;
        fullDayName: string;
        index: number;
      }[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - distToMon + offset * 7 + i);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const dateNum = String(d.getDate()).padStart(2, '0');
        weekDates.push({
          dateIso: `${y}-${m}-${dateNum}`,
          dayNum: String(d.getDate()),
          dayName: dayLabelsTR[i],
          fullDayName: fullDayLabelsTR[i],
          index: i,
        });
      }

      // Başlangıç haftalık kartlarını oluştur
      const result: WeekScheduleItem[] = weekDates.map((wDate, idx) => {
        const base = activeDaysPool[idx] || DEFAULT_WEEKLY_SCHEDULE[idx];
        const focusText = base.focus || (base.isRest ? 'Toparlanma ve dinlenme' : 'Genel antrenman');
        return {
          dayNum: wDate.dayNum,
          dayName: wDate.dayName,
          fullDayName: wDate.fullDayName,
          dateIso: wDate.dateIso,
          title: base.type || (base.isRest ? 'Dinlenme Günü' : 'Antrenman'),
          subtitle: focusText,
          plannedFocus: focusText,
          isRest: !!base.isRest,
          exercises: base.exercises || [],
          status: 'planned',
          badgeText: 'Planlandı',
          actualWorkout: undefined,
        };
      });

      // Bu haftaya denk gelen gerçek antrenmanları eşle
      const actualSlots = new Map<number, (typeof workouts)[0]>();
      for (let i = 0; i < 7; i++) {
        const w = workoutDatesMap.get(weekDates[i].dateIso);
        if (w) {
          actualSlots.set(i, w);
        }
      }

      const isPreExpertStart = (idx: number) =>
        isExpertActive && Boolean(expertStartIso && weekDates[idx].dateIso < expertStartIso);

      if (offset === 0) {
        // 5. Adaptif Seans Yer Değiştirme (Dinamik Reconcile & Swap Logic - Sadece Bu Hafta için)
        for (const [sourceIndex, actual] of actualSlots.entries()) {
          if (isPreExpertStart(sourceIndex)) {
            result[sourceIndex].title = formatSessionTitle(actual.session_type || result[sourceIndex].title);
            result[sourceIndex].subtitle = actual.exercises?.length
              ? `${actual.exercises.length} Egzersiz Tamamlandı`
              : (result[sourceIndex].subtitle || 'Antrenman tamamlandı');
            result[sourceIndex].isRest = false;
            result[sourceIndex].status = 'done';
            result[sourceIndex].badgeText = 'Yapıldı ✓';
            result[sourceIndex].actualWorkout = actual;
            if (actual.exercises && actual.exercises.length > 0) {
              result[sourceIndex].exercises = actual.exercises;
            }
            continue;
          }

          const actualKind = getSessionKind(actual.session_type);
          if (!actualKind || actualKind === 'rest') continue;

          const plannedKind = getSessionKind(result[sourceIndex].title);

          if (plannedKind === actualKind && !result[sourceIndex].isRest) {
            result[sourceIndex].title = formatSessionTitle(actual.session_type || result[sourceIndex].title);
            result[sourceIndex].status = 'done';
            result[sourceIndex].badgeText = 'Yapıldı ✓';
            result[sourceIndex].actualWorkout = actual;
            if (actual.exercises && actual.exercises.length > 0) {
              result[sourceIndex].exercises = actual.exercises;
            }
            continue;
          }

          const candidates = [
            ...Array.from({ length: 7 - sourceIndex - 1 }, (_, k) => sourceIndex + 1 + k),
            ...Array.from({ length: sourceIndex }, (_, k) => sourceIndex - 1 - k),
          ].filter((idx) => !isPreExpertStart(idx));

          let targetIndex = candidates.find(
            (idx) =>
              !actualSlots.has(idx) &&
              !result[idx].isRest &&
              getSessionKind(result[idx].title) === actualKind
          );

          if (targetIndex === undefined) {
            targetIndex = candidates.find((idx) => !actualSlots.has(idx));
          }

          if (targetIndex !== undefined) {
            const displacedContent = {
              title: result[sourceIndex].title,
              subtitle: result[sourceIndex].subtitle,
              plannedFocus: result[sourceIndex].plannedFocus,
              isRest: result[sourceIndex].isRest,
              exercises: result[sourceIndex].exercises,
            };

            result[sourceIndex].title = formatSessionTitle(actual.session_type);
            result[sourceIndex].subtitle = actual.exercises?.length
              ? `${actual.exercises.length} Egzersiz Tamamlandı`
              : (SESSION_DEFAULT_FOCUS[actualKind] || result[sourceIndex].subtitle);
            result[sourceIndex].isRest = false;
            result[sourceIndex].status = 'done';
            result[sourceIndex].badgeText = 'Yapıldı ✓';
            result[sourceIndex].actualWorkout = actual;
            if (actual.exercises && actual.exercises.length > 0) {
              result[sourceIndex].exercises = actual.exercises;
            }

            result[targetIndex].title = displacedContent.title;
            result[targetIndex].subtitle = displacedContent.subtitle;
            result[targetIndex].plannedFocus = displacedContent.plannedFocus;
            result[targetIndex].isRest = displacedContent.isRest;
            result[targetIndex].exercises = displacedContent.exercises;
          } else {
            result[sourceIndex].title = formatSessionTitle(actual.session_type);
            result[sourceIndex].status = 'done';
            result[sourceIndex].badgeText = 'Yapıldı ✓';
            result[sourceIndex].actualWorkout = actual;
          }
        }

        // 6. Bu haftanın boş günlerini finalize et
        const todayIndex = distToMon;
        for (let i = 0; i < 7; i++) {
          if (!actualSlots.has(i)) {
            if (isPreExpertStart(i)) {
              result[i].status = 'neutral';
              result[i].badgeText = '';
            } else if (i < todayIndex) {
              if (result[i].isRest) {
                result[i].status = 'rest';
                result[i].badgeText = 'Dinlenme ☾';
              } else {
                result[i].status = 'missed';
                result[i].badgeText = 'Kaçırıldı !';
              }
            } else if (i === todayIndex) {
              if (result[i].isRest) {
                result[i].status = 'rest';
                result[i].badgeText = 'Dinlenme ☾';
              } else {
                result[i].status = 'today';
                result[i].badgeText = 'BUGÜN 🔥';
              }
            } else {
              if (result[i].isRest) {
                result[i].status = 'rest';
                result[i].badgeText = 'Dinlenme ☾';
              } else {
                result[i].status = 'planned';
                result[i].badgeText = 'Planlandı';
              }
            }
          }
        }
      } else if (offset < 0) {
        // GEÇMİŞ HAFTALAR İÇİN (offset < 0)
        // Hangi günler antrenman yapılmışsa doğrudan gösterilir
        for (let i = 0; i < 7; i++) {
          const actual = actualSlots.get(i);
          if (actual) {
            result[i].title = formatSessionTitle(actual.session_type || result[i].title);
            result[i].subtitle = actual.exercises?.length
              ? `${actual.exercises.length} Egzersiz Tamamlandı`
              : (result[i].subtitle || 'Antrenman tamamlandı');
            result[i].isRest = false;
            result[i].status = 'done';
            result[i].badgeText = 'Yapıldı ✓';
            result[i].actualWorkout = actual;
            if (actual.exercises && actual.exercises.length > 0) {
              result[i].exercises = actual.exercises;
            }
          } else if (isPreExpertStart(i)) {
            result[i].status = 'neutral';
            result[i].badgeText = '';
          } else {
            if (result[i].isRest) {
              result[i].status = 'rest';
              result[i].badgeText = 'Dinlenme ☾';
            } else {
              result[i].status = 'missed';
              result[i].badgeText = 'Kaçırıldı !';
            }
          }
        }
      } else {
        // GELECEK HAFTALAR İÇİN (offset > 0 - çok haftalı uzman sistemi)
        for (let i = 0; i < 7; i++) {
          if (result[i].isRest) {
            result[i].status = 'rest';
            result[i].badgeText = 'Dinlenme ☾';
          } else {
            result[i].status = 'planned';
            result[i].badgeText = 'Planlandı';
          }
        }
      }

      return result;
    },
    [
      programSource,
      expertRecommendation,
      baseProgram,
      elapsedExpertWeeks,
      today,
      workoutDatesMap,
      expertStartIso,
    ]
  );

  const getWeekInfo = React.useCallback(
    (offset: number) => {
      const dayOfWeek = today.getDay();
      const distToMon = (dayOfWeek + 6) % 7;
      const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - distToMon + offset * 7);
      const sunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - distToMon + offset * 7 + 6);

      const monthNamesTR = [
        'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
        'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
      ];

      let label = 'Bu Hafta';
      if (offset === -1) label = 'Geçen Hafta';
      else if (offset < -1) label = `${Math.abs(offset)} Hafta Önce`;
      else if (offset === 1) label = 'Gelecek Hafta';
      else if (offset > 1) label = `${offset} Hafta Sonra`;

      const mMonth = monthNamesTR[monday.getMonth()];
      const sMonth = monthNamesTR[sunday.getMonth()];

      let rangeText = '';
      if (mMonth === sMonth) {
        rangeText = `${monday.getDate()} - ${sunday.getDate()} ${sMonth}`;
      } else {
        rangeText = `${monday.getDate()} ${mMonth} - ${sunday.getDate()} ${sMonth}`;
      }

      return { label, rangeText };
    },
    [today]
  );

  // Haftalık Tüm Veriler Önceden Hazırlanır (Yatay kaydırma anında yan yana durur)
  const allWeeksData = useMemo(() => {
    return weekOffsets.map((offset) => {
      const schedule = buildWeekSchedule(offset);
      const info = getWeekInfo(offset);
      return {
        offset,
        schedule,
        info,
      };
    });
  }, [weekOffsets, buildWeekSchedule, getWeekInfo]);

  const currentWeekItem = allWeeksData[activeWeekIndex] || allWeeksData[thisWeekIndex] || allWeeksData[0];

  const hasExpertProgram = Boolean(expertRecommendation?.weeks?.length);
  const hasAnyProgram = hasCustomProgram || hasExpertProgram;

  // Bugünün planı kartı için veriler (Aktif kaynak; yoksa diğer mevcut programa düşer)
  const todayEffectiveSource: 'custom' | 'expert' =
    programSource === 'expert' && hasExpertProgram
      ? 'expert'
      : programSource === 'custom' && hasCustomProgram
      ? 'custom'
      : hasCustomProgram
      ? 'custom'
      : hasExpertProgram
      ? 'expert'
      : 'custom';
  const currentWeekSchedule = useMemo(
    () => buildWeekSchedule(0, todayEffectiveSource),
    [buildWeekSchedule, todayEffectiveSource]
  );
  const todayIndex = useMemo(() => (today.getDay() + 6) % 7, [today]);
  const todayCard = useMemo(
    () => currentWeekSchedule[todayIndex] || currentWeekSchedule[0],
    [currentWeekSchedule, todayIndex]
  );

  const todaySilhouetteTarget = useMemo((): SilhouetteTarget => {
    if (todayCard.isRest) return 'rest';
    const kind = getSessionKind(todayCard.title);
    if (kind === 'rest') return 'rest';
    if (kind === 'push') return 'push';
    if (kind === 'pull') return 'pull';
    if (kind === 'upper') return 'upper';
    if (kind === 'lower') return 'lower';
    if (kind === 'legs') return 'legs';
    return 'other';
  }, [todayCard.isRest, todayCard.title]);

  const todayExercisesList = useMemo<HeroExerciseItem[]>(() => {
    if (todayCard.isRest) {
      return DEFAULT_EXERCISES_BY_KIND.rest;
    }
    if (todayCard.exercises && todayCard.exercises.length > 0) {
      return todayCard.exercises.map((ex: any, idx: number) => {
        const setsCount = Array.isArray(ex.sets_data)
          ? ex.sets_data.length
          : Number(ex.sets) || 3;
        return {
          index: idx + 1,
          name: String(ex.exercise_name || ex.name || 'Egzersiz'),
          target: String(ex.muscle_group || ex.target || todayCard.plannedFocus || todayCard.subtitle),
          setsCount,
          sets: `${setsCount} set`,
          reps: formatExerciseRepsRange(ex.sets_data, ex.reps),
        };
      });
    }
    const kind = getSessionKind(todayCard.title);
    return DEFAULT_EXERCISES_BY_KIND[kind || 'other'] || DEFAULT_EXERCISES_BY_KIND.other;
  }, [todayCard]);

  const todayExerciseCount = todayCard.isRest ? 0 : todayExercisesList.length;

  const todayTotalSets = useMemo(() => {
    if (todayCard.isRest) return 0;
    return todayExercisesList.reduce((sum, item) => sum + item.setsCount, 0);
  }, [todayCard.isRest, todayExercisesList]);

  const todayTargetMuscles = useMemo(() => {
    if (todayCard.isRest) {
      return 'Dinlenme';
    }
    const actualExercises = todayCard.actualWorkout?.exercises;
    if (Array.isArray(actualExercises) && actualExercises.length > 0) {
      const uniqueMuscles = Array.from(
        new Set(actualExercises.map((ex: any) => ex.muscle_group).filter(Boolean))
      );
      if (uniqueMuscles.length > 0) {
        return formatCompactTargetFocus(uniqueMuscles.join(', '));
      }
    }
    const kind = getSessionKind(todayCard.title);
    const rawFocus =
      todayCard.plannedFocus ||
      todayCard.subtitle ||
      SESSION_DEFAULT_FOCUS[kind || 'other'] ||
      'Genel Kuvvet';
    return formatCompactTargetFocus(rawFocus);
  }, [todayCard]);

  // 12 Aylık Tüm Takvim Verileri Önceden Hazırlanır (Yatay kaydırırken aylar anında görünür)
  const MONTH_OFFSETS = useMemo(
    () => [-11, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 0] as const,
    []
  );

  const allMonthsData = useMemo(() => {
    return MONTH_OFFSETS.map((offset) => {
      const target = new Date(today.getFullYear(), today.getMonth() + offset, 1);
      const y = target.getFullYear();
      const m = String(target.getMonth() + 1).padStart(2, '0');
      const monthIso = `${y}-${m}`;

      const firstDay = new Date(y, target.getMonth(), 1);
      const lastDay = new Date(y, target.getMonth() + 1, 0);

      let startDayIdx = firstDay.getDay() - 1;
      if (startDayIdx === -1) startDayIdx = 6;

      const totalDays = lastDay.getDate();
      const cells: MonthCellEntry[] = [];
      let completed = 0;
      let missed = 0;
      let rest = 0;

      for (let i = 0; i < startDayIdx; i++) {
        cells.push({ kind: 'empty', key: `empty-lead-${monthIso}-${i}` });
      }

      for (let d = 1; d <= totalDays; d++) {
        const dayStr = String(d).padStart(2, '0');
        const cellIso = `${monthIso}-${dayStr}`;
        const hasRealWorkout = workoutDatesMap.has(cellIso);
        const isToday = cellIso === todayIso;
        const isFuture = cellIso > todayIso;

        const isDone = hasRealWorkout;
        let isMissed = false;
        let isRest = false;

        if (hasRealWorkout) {
          completed++;
        } else if (!isFuture) {
          const dayIdx = (startDayIdx + d - 1) % 7;
          const plannedDay = baseProgram[dayIdx] || DEFAULT_WEEKLY_SCHEDULE[dayIdx];

          if (cellIso < todayIso) {
            if (plannedDay.isRest) {
              isRest = true;
              rest++;
            } else {
              isMissed = true;
              missed++;
            }
          } else if (isToday) {
            if (plannedDay.isRest) {
              isRest = true;
              rest++;
            }
          }
        }

        cells.push({
          kind: 'day',
          key: `day-${cellIso}`,
          day: d,
          cellIso,
          isToday,
          isDone,
          isMissed,
          isRest,
        });
      }

      let trailIdx = 0;
      while (cells.length < 42) {
        cells.push({ kind: 'empty', key: `empty-trail-${monthIso}-${trailIdx++}` });
      }

      return {
        offset,
        monthIso,
        title: formatMonthTR(monthIso),
        cells,
        stats: { completed, missed, rest },
      };
    });
  }, [MONTH_OFFSETS, today, todayIso, workoutDatesMap, baseProgram]);

  const currentMonthItem = allMonthsData[activeMonthIndex] || allMonthsData[allMonthsData.length - 1];
  const monthStats = currentMonthItem.stats;

  const syncMonthIndexAndSelection = React.useCallback(
    (targetIdx: number) => {
      activeMonthIndexRef.current = targetIdx;
      setActiveMonthIndex(targetIdx);
      const targetMonthIso = allMonthsData[targetIdx]?.monthIso;
      if (!targetMonthIso) return;
      const currentIso = selectedMonthIsoRef.current;
      if (!currentIso.startsWith(targetMonthIso)) {
        selectMonthIso(getDefaultIsoForMonth(targetMonthIso, todayIso, currentIso));
      }
    },
    [allMonthsData, todayIso, selectMonthIso]
  );

  // Aylık yatay kaydırmada aktif ay başlığını canlı güncelle (kart geçişi durduğunda tek sefer tetiklenir)
  useEffect(() => {
    const maxIndex = Math.max(0, allMonthsData.length - 1);
    const listenerId = monthScrollX.addListener(({ value }) => {
      if (isProgrammaticMonthScrollRef.current || monthGridWidth <= 0) return;
      const idx = Math.max(0, Math.min(maxIndex, Math.round(value / monthGridWidth)));
      if (idx !== activeMonthIndexRef.current) {
        activeMonthIndexRef.current = idx;
        setActiveMonthIndex(idx);
      }
    });
    return () => {
      monthScrollX.removeListener(listenerId);
    };
  }, [allMonthsData.length, monthGridWidth, monthScrollX]);

  const handlePrevMonth = () => {
    if (activeMonthIndex > 0) {
      const target = activeMonthIndex - 1;
      isProgrammaticMonthScrollRef.current = true;
      syncMonthIndexAndSelection(target);
      monthScrollRef.current?.scrollTo({ x: target * monthGridWidth, animated: true });
    }
  };

  const handleNextMonth = () => {
    if (activeMonthIndex < allMonthsData.length - 1) {
      const target = activeMonthIndex + 1;
      isProgrammaticMonthScrollRef.current = true;
      syncMonthIndexAndSelection(target);
      monthScrollRef.current?.scrollTo({ x: target * monthGridWidth, animated: true });
    }
  };

  // Seçili günün seans detay bilgileri (anlık güncellenir, geç metin atlaması yapmaz)
  const resolveMonthDayInfo = React.useCallback(
    (targetIso: string) => {
      if (!targetIso) {
        return null;
      }
      const realW = workoutDatesMap.get(targetIso);
      const isToday = targetIso === todayIso;
      const isFuture = targetIso > todayIso;

      // 1. Gerçek Yapılmış Antrenman
      if (realW) {
        const realSets =
          realW.exercises?.reduce((sum, ex) => sum + (ex.sets_data?.length || 0), 0) || 0;
        const setDisplay =
          realSets > 0 ? `${realSets} Set` : `${realW.exercises?.length || 4} Egzersiz`;

        const uniqueMuscles = Array.from(
          new Set(realW.exercises?.map((e) => e.muscle_group).filter(Boolean))
        );
        const kind = getSessionKind(realW.session_type);
        const muscles =
          uniqueMuscles.length > 0
            ? uniqueMuscles.join(' · ')
            : (SESSION_DEFAULT_FOCUS[kind || 'other'] || 'Tüm Vücut');

        const rawNote = realW.notes?.replace(/\s+/g, ' ').trim() || '';
        const NOTE_MAX_CHARS = 42;
        const truncatedNote = rawNote
          ? rawNote.length > NOTE_MAX_CHARS
            ? `${rawNote.slice(0, NOTE_MAX_CHARS - 3).trimEnd()}...`
            : rawNote
          : '';

        return {
          sessionType: formatSessionTitle(realW.session_type),
          totalSets: setDisplay,
          subtitleText: truncatedNote || muscles,
          hasNote: Boolean(truncatedNote),
          statusBadge: isToday ? 'Bugün Tamamlandı ✓' : 'Tamamlandı ✓',
          statusType: 'done' as const,
        };
      }

      // Seçilen günün haftalık plandaki karşılığını bul
      const [y, m, d] = targetIso.split('-').map(Number);
      const cellDate = new Date(y, m - 1, d);
      const dayIdx = (cellDate.getDay() + 6) % 7;
      const planned = baseProgram[dayIdx] || DEFAULT_WEEKLY_SCHEDULE[dayIdx];
      const kind = getSessionKind(planned.type);
      const focusMuscles =
        planned.focus || SESSION_DEFAULT_FOCUS[kind || 'other'] || 'Genel Kuvvet & Hipertrofi';

      // 2. Bugün (Henüz girilmemişse)
      if (isToday) {
        if (planned.isRest) {
          return {
            sessionType: 'Dinlenme Günü',
            totalSets: '0 Set',
            subtitleText: 'Toparlanma ve Dinlenme',
            hasNote: false,
            statusBadge: 'Bugün Dinlenme ☾',
            statusType: 'rest' as const,
          };
        }
        const setsEst =
          todayExercisesList.length > 0
            ? `${todayExercisesList.length * 3} Set`
            : '14 Set';
        return {
          sessionType: todayCard.title || formatSessionTitle(planned.type),
          totalSets: setsEst,
          subtitleText: todayCard.subtitle || focusMuscles,
          hasNote: false,
          statusBadge: 'Bugünün Planı 🔥',
          statusType: 'today' as const,
        };
      }

      // 3. Geçmiş Gün (Antrenman yapılmamış)
      if (!isFuture) {
        if (planned.isRest) {
          return {
            sessionType: 'Dinlenme Günü',
            totalSets: '0 Set',
            subtitleText: 'Toparlanma ve Dinlenme',
            hasNote: false,
            statusBadge: 'Dinlenme ☾',
            statusType: 'rest' as const,
          };
        }
        return {
          sessionType: formatSessionTitle(planned.type),
          totalSets: '0',
          subtitleText: focusMuscles,
          hasNote: false,
          statusBadge: 'Kaçırıldı !',
          statusType: 'missed' as const,
        };
      }

      // 4. Gelecek Gün (Planlanan)
      if (planned.isRest) {
        return {
          sessionType: 'Dinlenme Günü',
          totalSets: '0 Set',
          subtitleText: 'Toparlanma ve Dinlenme',
          hasNote: false,
          statusBadge: 'Planlanan Dinlenme',
          statusType: 'rest' as const,
        };
      }
      const plannedSets = planned.exercises?.length
        ? `${planned.exercises.length * 3} Set`
        : '14 Set';
      return {
        sessionType: formatSessionTitle(planned.type),
        totalSets: plannedSets,
        subtitleText: focusMuscles,
        hasNote: false,
        statusBadge: 'Planlandı',
        statusType: 'planned' as const,
      };
    },
    [workoutDatesMap, todayIso, baseProgram, todayCard, todayExercisesList]
  );

  const selectedDayInfo = useMemo(
    () => resolveMonthDayInfo(selectedMonthIso),
    [resolveMonthDayInfo, selectedMonthIso]
  );
  const exitingDayInfo = useMemo(
    () => (exitingDetailIso ? resolveMonthDayInfo(exitingDetailIso) : null),
    [resolveMonthDayInfo, exitingDetailIso]
  );

  const renderMonthDetailContent = (
    info: NonNullable<typeof selectedDayInfo>,
    interactive: boolean
  ) => (
    <>
      <View style={styles.detailLeftCol}>
        <View style={styles.detailTypeWrap}>
          <Text style={styles.detailSessionType} numberOfLines={1}>
            {info.sessionType}
          </Text>
          <View
            style={[
              styles.detailStatusBadge,
              info.statusType === 'done' && styles.detailBadgeDone,
              info.statusType === 'today' && styles.detailBadgeToday,
              info.statusType === 'rest' && styles.detailBadgeRest,
              info.statusType === 'missed' && styles.detailBadgeMissed,
            ]}
          >
            <Text
              style={[
                styles.detailStatusText,
                info.statusType === 'done' && styles.detailTextDone,
                info.statusType === 'today' && styles.detailTextToday,
                info.statusType === 'rest' && styles.detailTextRest,
                info.statusType === 'missed' && styles.detailTextMissed,
              ]}
            >
              {info.statusBadge}
            </Text>
          </View>
        </View>

        <View style={styles.detailMuscleRow}>
          <Text
            style={[
              styles.detailMuscleVal,
              info.hasNote && styles.detailNoteVal,
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {info.subtitleText}
          </Text>
        </View>
      </View>

      <View style={styles.detailSetBox}>
        <View style={styles.detailSetRow}>
          <Text style={styles.detailSetLabel}>TOPLAM SET</Text>
          <Text style={styles.detailSetVal}>{info.totalSets}</Text>
        </View>
        <TouchableOpacity
          style={styles.detailHistoryBtn}
          activeOpacity={0.65}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          disabled={!interactive}
          onPress={interactive ? () => router.push('/(app)/history') : undefined}
        >
          <Text style={styles.detailHistoryBtnText}>Detayları Gör →</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
      >
        {/* ─── 1. ÜST HEADER: AVATAR, SELAMLAMA & SERİ ─── */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            style={styles.avatarWrap}
            activeOpacity={0.8}
            onPress={() => router.push('/(app)/(tabs)/profile')}
          >
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.avatarImageFill}
                contentFit="cover"
              />
            ) : (
              <Text style={styles.avatarText}>{userInitials}</Text>
            )}
          </TouchableOpacity>

          <View style={styles.greetingCol}>
            <Text style={styles.greetingTitle} numberOfLines={1} adjustsFontSizeToFit>
               Hoş Geldiniz {username} 👋
            </Text> 
            <Text style={styles.greetingDate}>{todayFormatted}</Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.expertHeaderBtn}
              activeOpacity={0.75}
              onPress={() => router.push('/(app)/expert/analysis' as never)}
              accessibilityLabel="AI ile Sohbet"
            >
              <ExpertPulseIcon size={15} color="#C084FC" />
              <Text style={styles.expertHeaderBtnText}>AI</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bellBtn}
              activeOpacity={0.75}
              onPress={() => setNotificationsModalOpen(true)}
            >
              <BellIcon size={18} color="#A98BFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* ─── 2. HERO KART: BUGÜNÜN PLANI (Dinamik ve Uyumlaştırılmış) ─── */}
        {!hasAnyProgram ? (
          <EmptyTodayPlanCard onOpenPool={() => router.push('/(app)/program/pool')} />
        ) : (
        <View style={styles.heroCard}>
          <View style={styles.heroMainRow}>
            <View style={styles.heroLeft}>
              <View style={styles.eyebrowRow}>
                <Text style={styles.eyebrowStar}>✦</Text>
                <Text style={styles.eyebrowText}>
                  {todayCard.status === 'done' ? 'BUGÜN TAMAMLANDI ✓' : 'BUGÜNÜN PLANI'}
                </Text>
              </View>
              <Text style={styles.heroTitle}>{todayCard.title}</Text>
              {todayCard.isRest ? (
                <Text style={styles.heroDesc}>
                  Kas onarımı ve sinir sistemi yenilenmesi için ayrılmış{' '}
                  <Text style={[styles.heroDescBold, { color: '#F4C35C' }]}>aktif dinlenme</Text> günü.
                </Text>
              ) : (
                <Text style={styles.heroDesc}>
                  Hedef:{' '}
                  <Text style={styles.heroDescBold}>{todayTargetMuscles}</Text> odaklı güç ve hipertrofi seansı.
                </Text>
              )}
            </View>

            {/* MuscleWiki Görsel Silüeti (Bugünün hedefine göre dinamik parlar) */}
            <AnatomyMiniSilhouette target={todaySilhouetteTarget} />
          </View>

          {/* Mini 3 İstatistik */}
          <View style={styles.heroMetaRow}>
            <View style={[styles.miniMetaBox, styles.miniMetaCompact]}>
              <Text style={styles.miniMetaLabel} numberOfLines={1}>
                HAREKET
              </Text>
              <Text style={styles.miniMetaVal} numberOfLines={1}>
                {todayExerciseCount} Egzersiz
              </Text>
            </View>
            <View style={[styles.miniMetaBox, styles.miniMetaCompact]}>
              <Text style={styles.miniMetaLabel} numberOfLines={1}>
                TOPLAM SET
              </Text>
              <Text style={styles.miniMetaVal} numberOfLines={1}>
                {todayTotalSets} Set
              </Text>
            </View>
            <View style={[styles.miniMetaBox, styles.miniMetaWide]}>
              <Text style={styles.miniMetaLabel} numberOfLines={1}>
                HEDEF BÖLGE
              </Text>
              <Text
                style={[
                  styles.miniMetaVal,
                  styles.miniMetaTargetVal,
                  { color: todayCard.isRest ? '#F4C35C' : '#55D6FF' },
                ]}
                numberOfLines={1}
                ellipsizeMode="tail"
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                {todayTargetMuscles}
              </Text>
            </View>
          </View>

          {/* Hızlı Başlat & Detay Butonları (Detay flex:1, Antrenmanı Başlat Kompakt) */}
          <View style={styles.heroActionBar}>
            <TouchableOpacity
              style={styles.heroExpandBtn}
              activeOpacity={0.8}
              onPress={toggleHeroDetail}
            >
              <Text style={styles.heroExpandBtnText}>
                {isHeroOpen ? 'Detayları Kapat ▴' : 'Detayları Gör ▾'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.heroStartBtn,
                todayCard.status === 'done' && styles.heroStartBtnDone,
              ]}
              activeOpacity={0.85}
              onPress={() => router.push('/(app)/(tabs)/workout')}
            >
              <Text style={styles.heroStartBtnText}>
                {todayCard.status === 'done' ? '✓ Kaydedildi' : '▶ Başlat'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Genişleyen Egzersiz Listesi (Gün detay kartıyla aynı yumuşak ve yavaş animasyon) */}
          {isHeroMounted && (
            <Animated.View
              style={{
                height: detailHeight,
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <Animated.View
                onLayout={(e) => {
                  const h = Math.ceil(e.nativeEvent.layout.height) + 14;
                  if (h > 14 && Math.abs(h - heroContentHeight) > 1) {
                    setHeroContentHeight(h);
                  }
                }}
                style={[
                  styles.heroDetailContainer,
                  {
                    opacity: heroFadeAnim,
                    transform: [{ translateY: heroDriftAnim }],
                  },
                ]}
              >
                {todayExercisesList.map((ex) => (
                  <View key={ex.index} style={styles.exerciseItem}>
                    <View style={styles.exerciseIndexBadge}>
                      <Text style={styles.exerciseIndexText}>{ex.index}</Text>
                    </View>
                    <View style={styles.exerciseCopy}>
                      <Text style={styles.exerciseName}>{ex.name}</Text>
                      <Text style={styles.exerciseTarget}>{ex.target}</Text>
                    </View>
                    <View style={styles.exerciseValue}>
                      <Text style={styles.exerciseSetsVal}>{ex.sets}</Text>
                      <Text style={styles.exerciseRepsVal}>{ex.reps}</Text>
                    </View>
                  </View>
                ))}

                <View style={styles.detailNoteBox}>
                  <Text style={styles.detailNoteText}>
                    {todayCard.isRest
                      ? '💧 Kas onarımı için gün boyu yeterli su tüketin, hafif yürüyüş yapın ve 7–9 saat uykuya özen gösterin.'
                      : '💡 Kontrollü negatif tekrarlar uygulayın. Set aralarında 90–120 saniye dinlenin.'}
                  </Text>
                </View>
              </Animated.View>
            </Animated.View>
          )}
        </View>
        )}

        {/* ─── 3. BÖLÜM BAŞLIĞI & SEKMELER ─── */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Antrenman Programım</Text>
            <View style={styles.programSourceRow}>
              <TouchableOpacity
                disabled={!isWeeklyView}
                style={[
                  styles.programSourceChip,
                  isWeeklyView && programSource === 'custom' && styles.programSourceChipActive,
                  !isWeeklyView && styles.programSourceChipDisabled,
                ]}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Özel programım kartını göster"
                accessibilityState={{ disabled: !isWeeklyView, selected: isWeeklyView && programSource === 'custom' }}
                onPress={() => handleSelectProgramSource('custom')}
              >
                <Text
                  style={[
                    styles.programSourceChipText,
                    isWeeklyView && programSource === 'custom' && styles.programSourceChipTextActive,
                    !isWeeklyView && styles.programSourceChipTextDisabled,
                  ]}
                >
                  Özel
                </Text>
              </TouchableOpacity>
              <Text style={[styles.programSourceSep, !isWeeklyView && styles.programSourceSepDisabled]}>/</Text>
              <TouchableOpacity
                disabled={!isWeeklyView}
                style={[
                  styles.programSourceChip,
                  isWeeklyView && programSource === 'expert' && styles.programSourceChipActive,
                  !isWeeklyView && styles.programSourceChipDisabled,
                ]}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Uzman sistemi öneri kartını göster"
                accessibilityState={{ disabled: !isWeeklyView, selected: isWeeklyView && programSource === 'expert' }}
                onPress={() => handleSelectProgramSource('expert')}
              >
                <Text
                  style={[
                    styles.programSourceChipText,
                    isWeeklyView && programSource === 'expert' && styles.programSourceChipTextActive,
                    !isWeeklyView && styles.programSourceChipTextDisabled,
                  ]}
                >
                  Uzman
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.programPoolArrowBtn}
            activeOpacity={0.75}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Program Havuzu sayfasına git"
            onPress={() => router.push('/(app)/program/pool')}
          >
            <ArrowRightIcon size={18} color="#38BDF8" />
          </TouchableOpacity>
        </View>

        {/* Hafta / Ay Geçiş Düğmeleri (Kayan Akıcı Gösterge) */}
        <View
          style={styles.segmentedTabs}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - segTabWidth) > 1) {
              setSegTabWidth(w);
            }
          }}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.segTabIndicator,
              {
                width: Math.max(80, (segTabWidth - 8) / 2),
                transform: [
                  {
                    translateX: tabProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, Math.max(80, (segTabWidth - 8) / 2)],
                    }),
                  },
                ],
              },
            ]}
          />

          <TouchableOpacity
            style={styles.segTab}
            activeOpacity={0.85}
            onPress={() => handleTabChange('weekly')}
          >
            <Text style={[styles.segTabText, viewTab === 'weekly' && styles.segTabTextActive]}>
              Haftalık Program
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.segTab}
            activeOpacity={0.85}
            onPress={() => handleTabChange('monthly')}
          >
            <Text style={[styles.segTabText, viewTab === 'monthly' && styles.segTabTextActive]}>
              Aylık Takip
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sekmeler Arası Sıfır Takılmalı Yatay Kaydırma Sahnesi (Slow-Motion Native Driver) */}
        <View
          style={styles.tabStageOuter}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - tabStageWidth) > 1) {
              setTabStageWidth(w);
            }
          }}
        >
          <Animated.View
            style={{
              flexDirection: 'row',
              width: tabStageWidth * 2,
              alignItems: 'flex-start',
              transform: [
                {
                  translateX: tabProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -tabStageWidth],
                  }),
                },
              ],
            }}
          >
            {/* ─── 4A. HAFTALIK PROGRAM KARTLARI (YATAY MODERN PAGER) ─── */}
            <Animated.View
              pointerEvents={viewTab === 'weekly' ? 'auto' : 'none'}
              style={{
                width: tabStageWidth,
                opacity: tabProgress.interpolate({
                  inputRange: [0, 0.65, 1],
                  outputRange: [1, 0.25, 0],
                }),
                transform: [
                  {
                    scale: tabProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0.955],
                    }),
                  },
                ],
              }}
            >
              <View style={styles.weeklyBoard}>
                {programSource === 'custom' && !hasCustomProgram ? (
                  <EmptyProgramBoardCard
                    variant="custom"
                    onPrimaryPress={() => router.push('/(app)/program/custom')}
                    onSwitchSource={() => handleSelectProgramSource('expert')}
                  />
                ) : programSource === 'expert' && !expertRecommendation?.weeks?.length ? (
                  <EmptyProgramBoardCard
                    variant="expert"
                    onPrimaryPress={() => router.push('/(app)/expert/recommendation')}
                    onSwitchSource={() => handleSelectProgramSource('custom')}
                  />
                ) : (
                  <>
                    {/* Hafta Gezinme Başlığı (Aylık Takvim gibi Oklar & Başlık) */}
                    <View style={styles.weekCenterNav}>
                      <TouchableOpacity
                        style={[styles.weekArrowBtn, activeWeekIndex <= 0 && styles.arrowBtnDisabled]}
                        onPress={handlePrevWeek}
                        disabled={activeWeekIndex <= 0}
                        activeOpacity={0.7}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Text style={[styles.weekArrowText, activeWeekIndex <= 0 && styles.arrowTextDisabled]}>‹</Text>
                      </TouchableOpacity>

                      <View style={styles.weekTitleWrap}>
                        <Text style={styles.weekTitleText}>{currentWeekItem.info.label}</Text>
                        <Text style={styles.weekRangeText}>{currentWeekItem.info.rangeText}</Text>
                      </View>

                      <TouchableOpacity
                        style={[styles.weekArrowBtn, activeWeekIndex >= maxWeekIndex && styles.arrowBtnDisabled]}
                        onPress={handleNextWeek}
                        disabled={activeWeekIndex >= maxWeekIndex}
                        activeOpacity={0.7}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Text style={[styles.weekArrowText, activeWeekIndex >= maxWeekIndex && styles.arrowTextDisabled]}>›</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Modern Yatay Paging ScrollView: Yumuşak ivmelenme ve sayfa geçiş animasyonu */}
                    <View
                      style={styles.weekContainer}
                      onLayout={(e) => {
                        const w = e.nativeEvent.layout.width;
                        if (w > 0 && Math.abs(w - containerWidth) > 1) {
                          setContainerWidth(w);
                        }
                      }}
                    >
                      <Animated.ScrollView
                        key={`week-pager-${programSource}-${weekOffsetsKey}`}
                        ref={weekScrollRef}
                        horizontal
                        pagingEnabled={true}
                        scrollEnabled={allWeeksData.length > 1}
                        decelerationRate="normal"
                        showsHorizontalScrollIndicator={false}
                        nestedScrollEnabled={true}
                        directionalLockEnabled={true}
                        overScrollMode="never"
                        scrollEventThrottle={16}
                        contentOffset={{ x: thisWeekIndex * containerWidth, y: 0 }}
                        onScrollBeginDrag={() => {
                          isProgrammaticWeekScrollRef.current = false;
                        }}
                        onScroll={Animated.event(
                          [{ nativeEvent: { contentOffset: { x: weekScrollX } } }],
                          { useNativeDriver: Platform.OS !== 'web' }
                        )}
                        onMomentumScrollEnd={(e) => {
                          isProgrammaticWeekScrollRef.current = false;
                          const x = e.nativeEvent.contentOffset.x;
                          const idx = Math.max(0, Math.min(maxWeekIndex, Math.round(x / containerWidth)));
                          if (idx !== activeWeekIndexRef.current) {
                            activeWeekIndexRef.current = idx;
                            setActiveWeekIndex(idx);
                          }
                        }}
                      >
                        {allWeeksData.map((weekItem, wIndex) => (
                          <WeekPage
                            key={`week-${programSource}-${weekItem.offset}`}
                            schedule={weekItem.schedule}
                            width={containerWidth}
                            pageIndex={wIndex}
                            scrollX={weekScrollX}
                            cascadeTrigger={sourceCascadeTrigger}
                            isCascadeTarget={weekItem.offset === 0}
                          />
                        ))}
                      </Animated.ScrollView>
                    </View>

                    {/* Uzman Önerisi alt şeridi (Programın İsmi ve Düzenle butonu) */}
                    {programSource === 'expert' && expertRecommendation ? (
                      <View style={styles.expertBoardFooterBar}>
                        <View style={styles.expertBoardTopInfo}>
                          <Text style={styles.expertBoardTopTitle} numberOfLines={1}>
                            {expertRecommendation.name || 'Uzman Önerisi'}
                          </Text>
                          {expertRecommendation.weeks.length > 1 ? (
                            <Text style={styles.expertBoardTopSub}>
                              {expertRecommendation.weeks.length} Haftalık Döngüsel Plan
                            </Text>
                          ) : null}
                        </View>
                        <TouchableOpacity
                          style={styles.expertEditMiniBtn}
                          activeOpacity={0.75}
                          onPress={() => router.push('/(app)/expert/recommendation')}
                        >
                          <Text style={styles.expertEditMiniText}>Düzenle</Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                  </>
                )}
              </View>
            </Animated.View>

            {/* ─── 4B. AYLIK TAKİP GÖRÜNÜMÜ (KAYDIRILABİLİR PANORAMA) ─── */}
            <Animated.View
              pointerEvents={viewTab === 'monthly' ? 'auto' : 'none'}
              style={{
                width: tabStageWidth,
                opacity: tabProgress.interpolate({
                  inputRange: [0, 0.35, 1],
                  outputRange: [0, 0.25, 1],
                }),
                transform: [
                  {
                    scale: tabProgress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.955, 1],
                    }),
                  },
                ],
              }}
            >
              <View style={styles.monthBoard}>
                {/* 1. KARTIN YUKARISINA TAŞINAN NEON ETİKETLER */}
                <View style={styles.neonBadgesRow}>
                  <View style={[styles.neonBadge, styles.neonBadgeGreen]}>
                    <Text style={styles.neonBadgeLabelGreen}>YAPILDI</Text>
                    <Text style={styles.neonBadgeValGreen}>{monthStats.completed}</Text>
                  </View>

                  <View style={[styles.neonBadge, styles.neonBadgeRed]}>
                    <Text style={styles.neonBadgeLabelRed}>KAÇIRILDI</Text>
                    <Text style={styles.neonBadgeValRed}>{monthStats.missed}</Text>
                  </View>

                  <View style={[styles.neonBadge, styles.neonBadgeYellow]}>
                    <Text style={styles.neonBadgeLabelYellow}>DİNLENME</Text>
                    <Text style={styles.neonBadgeValYellow}>{monthStats.rest}</Text>
                  </View>
                </View>

                {/* 2. KÖŞELERE YASLANMIŞ OK BUTONLARI VE ORTADA AY BAŞLIĞI */}
                <View style={styles.monthCenterNav}>
                  <TouchableOpacity
                    onPress={handlePrevMonth}
                    style={[styles.monthArrowBtn, activeMonthIndex <= 0 && styles.arrowBtnDisabled]}
                    disabled={activeMonthIndex <= 0}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Text style={[styles.monthArrowText, activeMonthIndex <= 0 && styles.arrowTextDisabled]}>‹</Text>
                  </TouchableOpacity>

                  <Text style={styles.monthTitleText}>{currentMonthItem.title}</Text>

                  <TouchableOpacity
                    onPress={handleNextMonth}
                    style={[styles.monthArrowBtn, activeMonthIndex >= allMonthsData.length - 1 && styles.arrowBtnDisabled]}
                    disabled={activeMonthIndex >= allMonthsData.length - 1}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Text style={[styles.monthArrowText, activeMonthIndex >= allMonthsData.length - 1 && styles.arrowTextDisabled]}>›</Text>
                  </TouchableOpacity>
                </View>

                {/* Gün Kısaltmaları (Pzt Sal Çar Per Cum Cmt Paz) - Üstte Sabit */}
                <View style={styles.monthDaysHeadRow}>
                  {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((d, i) => (
                    <View key={i} style={styles.monthDayHeadCol}>
                      <Text style={styles.monthDayHeadText}>{d}</Text>
                    </View>
                  ))}
                </View>

                {/* Modern Yatay Paging ScrollView: Yumuşak ivmelenme ve sayfa geçiş animasyonu */}
                <View
                  style={styles.gridContainer}
                  onLayout={(e) => {
                    const w = e.nativeEvent.layout.width;
                    if (w > 0 && Math.abs(w - monthGridWidth) > 1) {
                      setMonthGridWidth(w);
                    }
                  }}
                >
                  <Animated.ScrollView
                    ref={monthScrollRef}
                    horizontal
                    pagingEnabled={true}
                    decelerationRate="normal"
                    showsHorizontalScrollIndicator={false}
                    nestedScrollEnabled={true}
                    directionalLockEnabled={true}
                    overScrollMode="never"
                    scrollEventThrottle={16}
                    contentOffset={{ x: (allMonthsData.length - 1) * monthGridWidth, y: 0 }}
                    onScrollBeginDrag={() => {
                      isProgrammaticMonthScrollRef.current = false;
                    }}
                    onScroll={Animated.event(
                      [{ nativeEvent: { contentOffset: { x: monthScrollX } } }],
                      { useNativeDriver: Platform.OS !== 'web' }
                    )}
                    onMomentumScrollEnd={(e) => {
                      isProgrammaticMonthScrollRef.current = false;
                      const x = e.nativeEvent.contentOffset.x;
                      const idx = Math.max(0, Math.min(allMonthsData.length - 1, Math.round(x / monthGridWidth)));
                      syncMonthIndexAndSelection(idx);
                    }}
                  >
                    {allMonthsData.map((mItem, mIndex) => (
                      <MonthGridPage
                        key={`month-${mItem.monthIso}`}
                        cells={mItem.cells}
                        selectedIsoInMonth={
                          selectedMonthIso.startsWith(mItem.monthIso) ? selectedMonthIso : null
                        }
                        width={monthGridWidth}
                        pageIndex={mIndex}
                        scrollX={monthScrollX}
                        onSelectDay={handleSelectMonthDay}
                      />
                    ))}
                  </Animated.ScrollView>
                </View>

                {/* Seçili Günün Seans Detayı (2 sayfa arası yatay kayma + scale + opaklık geçişi) */}
                {selectedDayInfo ? (
                  <View style={styles.monthDetailCard}>
                    <View style={{ position: 'relative' }}>
                      {exitingDayInfo ? (
                        <Animated.View
                          pointerEvents="none"
                          style={[
                            StyleSheet.absoluteFill,
                            styles.detailContentRow,
                            exitingDetailStyle,
                          ]}
                        >
                          {renderMonthDetailContent(exitingDayInfo, false)}
                        </Animated.View>
                      ) : null}

                      <Animated.View
                        style={[
                          styles.detailContentRow,
                          enteringDetailStyle,
                        ]}
                      >
                        {renderMonthDetailContent(selectedDayInfo, true)}
                      </Animated.View>
                    </View>
                  </View>
                ) : null}
              </View>
            </Animated.View>
          </Animated.View>
        </View>
      </ScrollView>

      {/* ─── BİLDİRİM PANOSU (EKRANIN ORTASINDA) ─── */}
      {notificationsModalOpen && (
        <Modal
          visible={notificationsModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setNotificationsModalOpen(false)}
          statusBarTranslucent
        >
          <Pressable
            style={styles.notifModalOverlay}
            onPress={() => setNotificationsModalOpen(false)}
          >
            <Pressable
              style={styles.notifModalCard}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.notifModalHeader}>
                <View style={styles.notifModalHeaderIcon}>
                  <BellIcon size={16} color="#A98BFF" />
                </View>
                <Text style={styles.notifModalTitle}>Bildirimler</Text>
              </View>

              <View style={styles.notifEmptyBody}>
                <View style={styles.notifEmptyCircle}>
                  <BellIcon size={24} color="#A98BFF" />
                </View>
                <Text style={styles.notifEmptyTitle}>Henüz bildiriminiz yok</Text>
                <Text style={styles.notifEmptySubtitle}>
                  Yeni antrenman ve uygulama bildirimleri burada görünecektir.
                </Text>
              </View>

              <View style={styles.notifModalFooter}>
                <TouchableOpacity
                  style={styles.notifCloseBtn}
                  onPress={() => setNotificationsModalOpen(false)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.notifCloseBtnText}>Kapat</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#060813',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },

  // 1. ÜST HEADER
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
    marginBottom: 16,
  },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#7049DF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#8C5CFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarImageFill: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  greetingCol: {
    flex: 1,
  },
  greetingTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  greetingDate: {
    fontSize: 10,
    color: '#8E99B5',
    marginTop: 2,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expertHeaderBtn: {
    height: 38,
    paddingHorizontal: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.35)',
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  expertHeaderBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#D8B4FE',
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // 2. HERO KART
  heroCard: {
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    backgroundColor: '#12182D',
    padding: 16,
    shadowColor: '#743BFF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 6,
  },
  heroMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroLeft: {
    flex: 1,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  eyebrowStar: {
    fontSize: 10,
    color: '#D0B9FF',
  },
  eyebrowText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D0B9FF',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginVertical: 2,
  },
  heroDesc: {
    fontSize: 11,
    color: '#C0B9D7',
    lineHeight: 15,
  },
  heroDescBold: {
    fontWeight: '700',
    color: '#55D6FF',
  },

  // Anatomi Vektör Kutusu
  anatomyBox: {
    width: 76,
    height: 98,
    backgroundColor: '#090C18',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  anatomyLabel: {
    position: 'absolute',
    bottom: 4,
    fontSize: 7.5,
    fontWeight: '800',
    color: '#55D6FF',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Hero Mini Meta
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 6,
    marginTop: 14,
  },
  miniMetaBox: {
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    paddingVertical: 8,
    paddingHorizontal: 9,
    justifyContent: 'center',
  },
  miniMetaCompact: {
    flexShrink: 0,
  },
  miniMetaWide: {
    flex: 1,
    minWidth: 0,
  },
  miniMetaLabel: {
    fontSize: 7.5,
    fontWeight: '700',
    color: '#A9A4BF',
    letterSpacing: 0.5,
  },
  miniMetaVal: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#F1F5F9',
    marginTop: 3,
  },
  miniMetaTargetVal: {
    fontSize: 10.5,
  },

  // Hero Butonları (Detay flex:1, Antrenmanı Başlat Kompakt)
  heroActionBar: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  heroExpandBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.45)',
    backgroundColor: 'rgba(169, 139, 255, 0.15)',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroExpandBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#D0B9FF',
  },
  heroStartBtn: {
    backgroundColor: '#7049DF',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7049DF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 4,
  },
  heroStartBtnDone: {
    backgroundColor: '#35D69F',
    shadowColor: '#35D69F',
  },
  heroStartBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // Genişleyen Egzersiz Listesi
  heroDetailContainer: {
    position: 'absolute',
    top: 14,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 10,
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  exerciseIndexBadge: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: 'rgba(169, 139, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exerciseIndexText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#A98BFF',
  },
  exerciseCopy: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  exerciseTarget: {
    fontSize: 9.5,
    color: '#55D6FF',
    marginTop: 2,
    fontWeight: '500',
  },
  exerciseValue: {
    alignItems: 'flex-end',
  },
  exerciseSetsVal: {
    fontSize: 11,
    fontWeight: '800',
    color: '#55D6FF',
  },
  exerciseRepsVal: {
    fontSize: 9,
    color: '#D8CAFF',
    marginTop: 1,
  },
  detailNoteBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderLeftWidth: 2,
    borderLeftColor: '#A98BFF',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginTop: 10,
  },
  detailNoteText: {
    fontSize: 9,
    color: '#8E99B5',
    lineHeight: 13,
  },

  // 3. BÖLÜM BAŞLIĞI & SEKMELER
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  programSourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  programSourceChip: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.28)',
    justifyContent: 'center',
  },
  programSourceChipActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderColor: 'rgba(192, 132, 252, 0.65)',
  },
  programSourceChipDisabled: {
    opacity: 0.35,
    backgroundColor: 'rgba(148, 163, 184, 0.06)',
    borderColor: 'rgba(148, 163, 184, 0.16)',
  },
  programSourceChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A98BFF',
    letterSpacing: 0.15,
  },
  programSourceChipTextActive: {
    color: '#DDD6FE',
    fontWeight: '800',
  },
  programSourceChipTextDisabled: {
    color: '#64748B',
  },
  programSourceSep: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(169, 139, 255, 0.45)',
  },
  programSourceSepDisabled: {
    color: 'rgba(148, 163, 184, 0.25)',
  },
  programPoolArrowBtn: {
    paddingVertical: 4,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  segmentedTabs: {
    flexDirection: 'row',
    position: 'relative',
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 13,
    marginBottom: 12,
  },
  segTabIndicator: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#A98BFF',
    backgroundColor: 'rgba(169, 139, 255, 0.16)',
  },
  segTab: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    zIndex: 1,
  },
  segTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8E99B5',
  },
  segTabTextActive: {
    color: '#FFFFFF',
  },
  tabStageOuter: {
    overflow: 'hidden',
  },

  // 4A. HAFTALIK PROGRAM KARTLARI
  weeklyBoard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: '#0E1528',
    padding: 14,
  },
  weekContainer: {
    overflow: 'hidden',
  },
  weekBoard: {
    gap: 6,
  },
  weekCenterNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  weekArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekArrowText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#A98BFF',
    lineHeight: 20,
  },
  arrowBtnDisabled: {
    opacity: 0.25,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    backgroundColor: 'transparent',
  },
  arrowTextDisabled: {
    color: '#8E99B5',
  },
  weekTitleWrap: {
    alignItems: 'center',
  },
  weekTitleText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  weekRangeText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#8E99B5',
    marginTop: 2,
  },
  expertBoardFooterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  expertBoardTopInfo: {
    flex: 1,
    minWidth: 0,
  },
  expertBoardTopTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#DDD6FE',
  },
  expertBoardTopSub: {
    fontSize: 10,
    fontWeight: '600',
    color: '#55D6FF',
    marginTop: 2,
  },
  expertEditMiniBtn: {
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 8,
    backgroundColor: 'rgba(85, 214, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(85, 214, 255, 0.35)',
  },
  expertEditMiniText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#55D6FF',
  },
  emptySplitCard: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  emptySplitIconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptySplitTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 10,
  },
  emptySplitTagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  emptySplitTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  emptySplitTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.2,
    marginBottom: 6,
  },
  emptySplitDesc: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 17.5,
    marginBottom: 14,
    paddingHorizontal: 6,
  },
  emptySplitFeaturesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 7,
    width: '100%',
    marginBottom: 14,
  },
  emptySplitFeatureItem: {
    flex: 1,
    minWidth: 0,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 7,
    alignItems: 'center',
    gap: 3,
  },
  emptySplitFeatureIconWrap: {
    marginBottom: 2,
  },
  emptySplitFeatureTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySplitFeatureSub: {
    fontSize: 9,
    fontWeight: '600',
    color: '#94A3B8',
    textAlign: 'center',
  },
  emptySplitCtaBtn: {
    width: '100%',
    height: 44,
    borderRadius: 13,
    borderWidth: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptySplitCtaText: {
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  emptySplitSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 11,
  },
  emptySplitSwitchMuted: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  emptySplitSwitchLink: {
    fontSize: 11,
    fontWeight: '800',
  },
  programCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: '#11192F',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  cardToday: {
    borderColor: 'rgba(169, 139, 255, 0.45)',
    backgroundColor: 'rgba(169, 139, 255, 0.06)',
  },
  cardDone: {
    borderColor: 'rgba(53, 214, 159, 0.35)',
    backgroundColor: 'rgba(53, 214, 159, 0.04)',
  },
  cardMissed: {
    borderColor: 'rgba(255, 113, 136, 0.35)',
    backgroundColor: 'rgba(255, 113, 136, 0.04)',
  },
  cardRest: {
    borderColor: 'rgba(244, 195, 92, 0.35)',
    backgroundColor: 'rgba(244, 195, 92, 0.04)',
  },

  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  dateBox: {
    width: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    backgroundColor: 'rgba(169, 139, 255, 0.08)',
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBoxDone: {
    borderColor: 'rgba(53, 214, 159, 0.4)',
    backgroundColor: 'rgba(53, 214, 159, 0.12)',
  },
  dateBoxMissed: {
    borderColor: 'rgba(255, 113, 136, 0.4)',
    backgroundColor: 'rgba(255, 113, 136, 0.12)',
  },
  dateBoxRest: {
    borderColor: 'rgba(244, 195, 92, 0.4)',
    backgroundColor: 'rgba(244, 195, 92, 0.12)',
  },
  dateBoxToday: {
    borderColor: 'rgba(169, 139, 255, 0.45)',
    backgroundColor: 'rgba(169, 139, 255, 0.12)',
  },
  dateBoxNum: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dateBoxName: {
    fontSize: 7.5,
    fontWeight: '700',
    color: '#8E99B5',
    marginTop: 0.5,
  },

  cardCopy: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardSub: {
    fontSize: 9,
    color: '#8E99B5',
    marginTop: 1,
  },

  statusBadge: {
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    backgroundColor: 'rgba(169, 139, 255, 0.08)',
  },
  statusBadgeDone: {
    borderColor: 'rgba(53, 214, 159, 0.4)',
    backgroundColor: 'rgba(53, 214, 159, 0.12)',
  },
  statusBadgeMissed: {
    borderColor: 'rgba(255, 113, 136, 0.4)',
    backgroundColor: 'rgba(255, 113, 136, 0.12)',
  },
  statusBadgeRest: {
    borderColor: 'rgba(244, 195, 92, 0.4)',
    backgroundColor: 'rgba(244, 195, 92, 0.12)',
  },
  statusBadgeToday: {
    borderColor: 'rgba(169, 139, 255, 0.45)',
    backgroundColor: 'rgba(169, 139, 255, 0.12)',
  },
  statusBadgeText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#A98BFF',
  },
  statusBadgeTextDone: { color: '#35D69F' },
  statusBadgeTextMissed: { color: '#FF7188' },
  statusBadgeTextRest: { color: '#F4C35C' },
  statusBadgeTextToday: { color: '#BFA7FF' },

  // 4B. AYLIK TAKİP GÖRÜNÜMÜ
  monthBoard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: '#0E1528',
    padding: 14,
  },

  // 1. Neon Rozetler (Kartın Üstünde - Kompakt ve Yan Yana)
  neonBadgesRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  neonBadge: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 3.5,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4.5,
  },
  neonBadgeGreen: {
    borderColor: 'rgba(53, 214, 159, 0.45)',
    backgroundColor: 'rgba(53, 214, 159, 0.1)',
  },
  neonBadgeRed: {
    borderColor: 'rgba(255, 113, 136, 0.45)',
    backgroundColor: 'rgba(255, 113, 136, 0.1)',
  },
  neonBadgeYellow: {
    borderColor: 'rgba(244, 195, 92, 0.45)',
    backgroundColor: 'rgba(244, 195, 92, 0.1)',
  },
  neonBadgeLabelGreen: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#8E99B5',
    letterSpacing: 0.3,
  },
  neonBadgeValGreen: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#35D69F',
  },
  neonBadgeLabelRed: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#8E99B5',
    letterSpacing: 0.3,
  },
  neonBadgeValRed: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#FF7188',
  },
  neonBadgeLabelYellow: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#8E99B5',
    letterSpacing: 0.3,
  },
  neonBadgeValYellow: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#F4C35C',
  },

  // 2. Köşelere Yaslanmış Ok Butonları ve Ortada Ay Başlığı
  monthCenterNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  monthArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthArrowText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#A98BFF',
    lineHeight: 20,
  },
  monthTitleText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  monthDaysHeadRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  monthDayHeadCol: {
    width: '14.2857%',
    alignItems: 'center',
  },
  monthDayHeadText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#8E99B5',
  },
  gridContainer: {
    overflow: 'hidden',
    height: 270,
  },
  animatedMonthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  monthCellEmpty: {
    width: '14.2857%',
    height: 38,
    marginBottom: 4,
  },
  monthCell: {
    width: '14.2857%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  monthDot: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: {
    borderColor: 'rgba(53, 214, 159, 0.4)',
    backgroundColor: 'rgba(53, 214, 159, 0.12)',
  },
  dotMissed: {
    borderColor: 'rgba(255, 113, 136, 0.4)',
    backgroundColor: 'rgba(255, 113, 136, 0.12)',
  },
  dotRest: {
    borderColor: 'rgba(244, 195, 92, 0.4)',
    backgroundColor: 'rgba(244, 195, 92, 0.12)',
  },
  dotToday: {
    borderColor: 'rgba(169, 139, 255, 0.45)',
    backgroundColor: 'rgba(169, 139, 255, 0.12)',
  },
  // Kartın kendi rengindeki seçili çerçevenin yumuşak animasyonla belirmesi
  monthDotSelectedRing: {
    position: 'absolute',
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
    borderRadius: 8,
    borderWidth: 2,
  },
  dotText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  dotTextToday: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  dotTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  monthDetailCard: {
    marginTop: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    backgroundColor: '#151B32',
    paddingVertical: 10,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  detailContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailLeftCol: {
    flex: 1,
    paddingRight: 10,
    justifyContent: 'center',
  },
  detailTypeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 4,
  },
  detailSessionType: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  detailStatusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  detailBadgeDone: {
    borderColor: 'rgba(53, 214, 159, 0.45)',
    backgroundColor: 'rgba(53, 214, 159, 0.12)',
  },
  detailBadgeToday: {
    borderColor: 'rgba(169, 139, 255, 0.55)',
    backgroundColor: 'rgba(169, 139, 255, 0.18)',
  },
  detailBadgeRest: {
    borderColor: 'rgba(244, 195, 92, 0.45)',
    backgroundColor: 'rgba(244, 195, 92, 0.12)',
  },
  detailBadgeMissed: {
    borderColor: 'rgba(255, 113, 136, 0.45)',
    backgroundColor: 'rgba(255, 113, 136, 0.12)',
  },
  detailStatusText: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#8E99B5',
  },
  detailTextDone: { color: '#35D69F' },
  detailTextToday: { color: '#BFA7FF' },
  detailTextRest: { color: '#F4C35C' },
  detailTextMissed: { color: '#FF7188' },
  detailMuscleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailMuscleVal: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#D8CAFF',
    flex: 1,
  },
  detailNoteVal: {
    fontWeight: '500',
    color: '#CBD5E1',
  },
  detailSetBox: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  detailSetRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  detailSetLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: '#8E99B5',
    letterSpacing: 0.5,
  },
  detailSetVal: {
    fontSize: 10,
    fontWeight: '800',
    color: '#55D6FF',
  },
  detailHistoryBtn: {
    marginTop: 3,
    paddingVertical: 1,
    paddingHorizontal: 0,
    backgroundColor: 'transparent',
  },
  detailHistoryBtnText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#A98BFF',
    letterSpacing: 0.2,
  },
  notifModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  notifModalCard: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: '#12182D',
    borderRadius: 22,
    borderWidth: 1.6,
    borderColor: 'rgba(169, 139, 255, 0.42)',
    overflow: 'hidden',
    shadowColor: '#743BFF',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  notifModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  notifModalHeaderIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(169, 139, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  notifEmptyBody: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    paddingHorizontal: 22,
    gap: 8,
  },
  notifEmptyCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(169, 139, 255, 0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  notifEmptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#F8FAFC',
    textAlign: 'center',
  },
  notifEmptySubtitle: {
    fontSize: 12,
    color: '#8E99B5',
    textAlign: 'center',
    lineHeight: 18,
  },
  notifModalFooter: {
    paddingHorizontal: 18,
    paddingBottom: 18,
  },
  notifCloseBtn: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1.4,
    borderColor: 'rgba(169, 139, 255, 0.42)',
    backgroundColor: 'rgba(169, 139, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifCloseBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#D8CAFF',
  },
  emptyTodayCard: {
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    backgroundColor: '#12182D',
    padding: 18,
  },
  emptyTodayTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  emptyTodayBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.42)',
  },
  emptyTodayBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: 0.7,
  },
  emptyTodayTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  emptyTodayDesc: {
    fontSize: 12.5,
    color: '#94A3B8',
    lineHeight: 18,
    marginBottom: 14,
  },
  emptyTodayHintsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  emptyTodayHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.32)',
  },
  emptyTodayHintPillCyan: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderColor: 'rgba(56, 189, 248, 0.32)',
  },
  emptyTodayHintDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  emptyTodayHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E9D5FF',
  },
  emptyTodayCtaBtn: {
    height: 44,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: 'rgba(192, 132, 252, 0.72)',
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyTodayCtaText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#F3E8FF',
  },
});
