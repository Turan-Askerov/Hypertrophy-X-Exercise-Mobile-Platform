import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { Card } from '@/components/ui/card';
import { TopNeonToast, type TopNeonToastTone } from '@/components/ui/top-neon-toast';
import { useBodyMeasurements, useUser } from '@/hooks/use-user';
import { formatLocalTimestampTrDate } from '@/lib/rpe';
import { getUserErrorInfo } from '@/lib/user-error';

const MONTHS_SHORT_TR = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara',
];

function getBodyMeasurementKey(userId: number): string {
  return `hx_body_measurement_meta_${userId}`;
}

// ─── Renk Token'ları (Cyber Dark Paleti) ───
const colors = {
  background: '#080B14',
  cardBg: '#101524',
  cardBgInner: '#0C101C',
  itemBg: '#121829',
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  cardBorderHover: 'rgba(139, 92, 246, 0.35)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',

  // Cyan (Boy)
  cyan: '#38BDF8',
  cyanLight: '#7DD3FC',
  cyanBg: 'rgba(56, 189, 248, 0.12)',
  cyanBorder: 'rgba(56, 189, 248, 0.28)',

  // Amber (Yaş)
  amber: '#F59E0B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.12)',
  amberBorder: 'rgba(245, 158, 11, 0.28)',

  // Emerald (Kilo)
  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.12)',
  emeraldBorder: 'rgba(16, 185, 129, 0.28)',

  // Purple (Cinsiyet)
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleBg: 'rgba(139, 92, 246, 0.12)',
  purpleBorder: 'rgba(139, 92, 246, 0.28)',

  // Pembe (Kadın)
  pink: '#EC4899',
  pinkLight: '#F472B6',
  pinkBg: 'rgba(236, 72, 153, 0.12)',
  pinkBorder: 'rgba(236, 72, 153, 0.28)',

  // Rose (Yüksek / Düşük Aralık)
  rose: '#F43F5E',
  roseLight: '#FB7185',
  roseBg: 'rgba(244, 63, 94, 0.12)',
  roseBorder: 'rgba(244, 63, 94, 0.28)',

  // Modal Sheet
  modalSheetBg: '#0F1424',
  modalHandle: '#334155',
};

// ─── SVG İkonları ───
function BackIcon({ color = '#F8FAFC', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function EditPencilIcon({ color = colors.purpleLight, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
      />
    </Svg>
  );
}

function RulerIcon({ color = colors.cyan, size = 22 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M21 7L7 21l-4-4L17 3l4 4zM7 13l2 2m-4-4l2 2m4-4l2 2m4-4l2 2"
      />
    </Svg>
  );
}



function MaleIcon({ color = colors.purpleLight, size = 22 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="10" cy="14" r="5" strokeWidth="2" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 5l-5.4 5.4M19 5h-4m4 0v4" />
    </Svg>
  );
}

function FemaleIcon({ color = colors.pinkLight, size = 22 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="9" r="5" strokeWidth="2" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14v7m-3-3h6" />
    </Svg>
  );
}

function CheckCircleFill({ size = 18, color = colors.purpleLight }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
    </Svg>
  );
}

function CheckBadgeSolidIcon({ size = 16, color = '#10B981' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" fill={color} />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.8"
        stroke="#080B14"
        d="M8.5 12.5l2.5 2.5 5-5"
      />
    </Svg>
  );
}

function SimplePencilIcon({ color = '#94A3B8', size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
      />
    </Svg>
  );
}

function ChevronDownIcon({ size = 16, color = colors.textMuted }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M19 9l-7 7-7-7" />
    </Svg>
  );
}

function ChevronUpIcon({ size = 16, color = colors.textMuted }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M5 15l7-7 7 7" />
    </Svg>
  );
}

function CloseIcon({ size = 16, color = colors.textMuted }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M6 18L18 6M6 6l12 12" />
    </Svg>
  );
}

function CalendarIcon({ color = '#C084FC', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
      <Circle cx="9" cy="15" r="1" fill={color} />
      <Circle cx="12" cy="15" r="1" fill={color} />
      <Circle cx="15" cy="15" r="1" fill={color} />
    </Svg>
  );
}

function UserMiniIcon({ color = colors.purpleLight, size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <Circle cx="12" cy="7" r="4" strokeWidth="2" />
    </Svg>
  );
}

function ClockIcon({ color = colors.purpleLight, size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="9" strokeWidth="2" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 7v5l3 3" />
    </Svg>
  );
}

function TargetIcon({ color = colors.purpleLight, size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="9" strokeWidth="2" />
      <Circle cx="12" cy="12" r="5" strokeWidth="2" />
      <Circle cx="12" cy="12" r="1.5" fill={color} />
    </Svg>
  );
}

function WeightBoxIcon({ color = colors.emeraldLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="6" r="3" strokeWidth="2" />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M6.5 9a2 2 0 00-1.9 1.46L2.1 19.5A2 2 0 004 22h16a2 2 0 001.9-2.5l-2.5-9.04A2 2 0 0017.5 9z"
      />
    </Svg>
  );
}

function DumbbellIcon({ color = colors.cyan, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 5v14M18 5v14M2 9v6M22 9v6M6 12h12" />
    </Svg>
  );
}

function HeartPulseIcon({ color = colors.emeraldLight, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
      />
    </Svg>
  );
}

function FlameIcon({ color = colors.purpleLight, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
      />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
      />
    </Svg>
  );
}

// ─── Yardımcı Fonksiyonlar & Seçenekler ───
const GOAL_CHOICES = [
  { key: 'hypertrophy', label: 'Kas geliştirme', desc: 'Hipertrofi odaklı hacim ve lif gelişimi' },
  { key: 'bulk', label: 'Hacim & Kütle', desc: 'Kontrollü kalori fazlası ve net kütle inşası' },
  { key: 'cut', label: 'Definasyon & Yağ Yakımı', desc: 'Kas kütlesini koruyarak yağ yakımı' },
  { key: 'strength', label: 'Maksimal Güç (Kuvvet)', desc: 'Nöromüsküler patlayıcı kuvvet' },
  { key: 'maintain', label: 'Form Koruma (Rekomp)', desc: 'Mevcut formu koruma ve zindelik' },
];

const LEVEL_CHOICES = [
  { key: 'Beginner', label: 'Başlangıç seviyesi', desc: '0 - 1 yıl antrenman deneyimi' },
  { key: 'Intermediate', label: 'Orta seviye', desc: '1 - 3 yıl düzenli antrenman' },
  { key: 'Advanced', label: 'İleri seviye', desc: '3+ yıl disiplinli hipertrofi' },
];

function formatGoal(raw?: string | null): string {
  if (!raw) return 'Kas geliştirme';
  const match = GOAL_CHOICES.find((c) => c.key.toLowerCase() === raw.toLowerCase());
  if (match) return match.label;
  const l = raw.toLowerCase();
  if (l.includes('hypertrophy') || l.includes('kas')) return 'Kas geliştirme';
  if (l.includes('strength') || l.includes('güç')) return 'Maksimal Güç (Kuvvet)';
  if (l.includes('endurance') || l.includes('dayanıklılık')) return 'Dayanıklılık';
  if (l.includes('fat') || l.includes('kilo') || l.includes('cut')) return 'Definasyon & Yağ Yakımı';
  return raw;
}

function formatFitnessLevel(raw?: string | null): string {
  if (!raw) return 'İleri seviye';
  const match = LEVEL_CHOICES.find((c) => c.key.toLowerCase() === raw.toLowerCase());
  if (match) return match.label;
  const l = raw.toLowerCase();
  if (l.includes('adv') || l.includes('ileri')) return 'İleri seviye';
  if (l.includes('inter') || l.includes('orta')) return 'Orta seviye';
  if (l.includes('beg') || l.includes('başlangıç')) return 'Başlangıç seviyesi';
  return raw;
}
function normalizeGender(raw?: string | null): 'male' | 'female' {
  if (!raw) return 'male';
  const g = raw.toLowerCase();
  if (g.includes('fem') || g.includes('kadın') || g.includes('kadin')) return 'female';
  return 'male';
}

export default function PersonalInfoScreen() {
  const router = useRouter();
  const { user, updateProfile, isUpdatingProfile } = useUser();
  const { data: measurementsData } = useBodyMeasurements(365);

  const cardHeightRef = useRef(0);
  const scrollWrapTopRef = useRef(0);
  const scrollOffsetRef = useRef(0);
  const prefRowLayoutRef = useRef({ y: 0, height: 0 });
  const durationLayoutRef = useRef({ y: 0, height: 0 });

  // Düzenleme Modalı State'leri
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [formGender, setFormGender] = useState<'male' | 'female'>('male');
  const [formAge, setFormAge] = useState('');
  const [formHeight, setFormHeight] = useState('');
  const [formWeight, setFormWeight] = useState('');
  const [formTargetWeight, setFormTargetWeight] = useState('');
  const [formGoal, setFormGoal] = useState('hypertrophy');
  const [formFitnessLevel, setFormFitnessLevel] = useState('Advanced');
  const [formDaysPerWeek, setFormDaysPerWeek] = useState(4);
  const [formSessionTimeMins, setFormSessionTimeMins] = useState(60);
  const [activeDropdown, setActiveDropdown] = useState<'goal' | 'level' | null>(null);
  const [isDurationOpen, setIsDurationOpen] = useState(false);
  const [dropdownTop, setDropdownTop] = useState(140);
  const [lastMeasurementDate, setLastMeasurementDate] = useState<string | null>(null);
  const [chartPeriod, setChartPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [periodMenuMounted, setPeriodMenuMounted] = useState(false);
  const [periodMenuAnim] = useState(() => new Animated.Value(0));
  const [selectedChartMetric, setSelectedChartMetric] = useState<'weight' | 'bmi'>('weight');
  const [chartPlotWidth, setChartPlotWidth] = useState(250);
  const [chartBeamProgress] = useState(() => new Animated.Value(0));
  const [chartBeamOpacity] = useState(() => new Animated.Value(0));
  const [toastState, setToastState] = useState<{
    visible: boolean;
    title?: string;
    message: string;
    tone: TopNeonToastTone;
  }>({
    visible: false,
    message: '',
    tone: 'success',
  });
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const playChartBeamReveal = useCallback(() => {
    chartBeamProgress.stopAnimation();
    chartBeamOpacity.stopAnimation();

    chartBeamProgress.setValue(0);
    chartBeamOpacity.setValue(1);

    Animated.timing(chartBeamProgress, {
      toValue: 1,
      duration: 760,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished) {
        Animated.timing(chartBeamOpacity, {
          toValue: 0,
          duration: 160,
          easing: Easing.out(Easing.quad),
          useNativeDriver: Platform.OS !== 'web',
        }).start();
      }
    });
  }, [chartBeamOpacity, chartBeamProgress]);

  useEffect(() => {
    playChartBeamReveal();
  }, [playChartBeamReveal]);

  const openPeriodMenu = useCallback(() => {
    setPeriodMenuMounted(true);
    periodMenuAnim.setValue(0);
    Animated.spring(periodMenuAnim, {
      toValue: 1,
      tension: 120,
      friction: 14,
      useNativeDriver: true,
    }).start();
  }, [periodMenuAnim]);

  const closePeriodMenu = useCallback(() => {
    Animated.timing(periodMenuAnim, {
      toValue: 0,
      duration: 140,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setPeriodMenuMounted(false);
      }
    });
  }, [periodMenuAnim]);

  const togglePeriodMenu = useCallback(() => {
    if (periodMenuMounted) {
      closePeriodMenu();
    } else {
      openPeriodMenu();
    }
  }, [closePeriodMenu, openPeriodMenu, periodMenuMounted]);

  const handleSelectChartPeriod = useCallback(
    (nextPeriod: 'monthly' | 'yearly') => {
      if (nextPeriod !== chartPeriod) {
        setChartPeriod(nextPeriod);
        playChartBeamReveal();
      }
      closePeriodMenu();
    },
    [chartPeriod, closePeriodMenu, playChartBeamReveal]
  );

  const handleSelectChartMetric = useCallback(
    (nextMetric: 'weight' | 'bmi') => {
      if (periodMenuMounted) {
        closePeriodMenu();
      }
      if (nextMetric !== selectedChartMetric) {
        setSelectedChartMetric(nextMetric);
        playChartBeamReveal();
      }
    },
    [closePeriodMenu, periodMenuMounted, playChartBeamReveal, selectedChartMetric]
  );

  useEffect(() => {
    const userId = user?.id;
    if (!userId) return;

    let cancelled = false;
    const curHeight = user.height ?? null;
    const curWeight = user.weight ?? null;
    const fallbackDate =
      curHeight || curWeight ? user.updated_at || user.created_at || null : null;
    const storageKey = getBodyMeasurementKey(userId);

    void (async () => {
      try {
        const raw = await SecureStore.getItemAsync(storageKey);
        if (cancelled) return;

        if (raw) {
          const parsed = JSON.parse(raw) as {
            height?: number | null;
            weight?: number | null;
            updatedAt?: string | null;
          };
          const prevHeight = parsed.height ?? null;
          const prevWeight = parsed.weight ?? null;

          if (prevHeight !== curHeight || prevWeight !== curWeight) {
            const nextDate = user.updated_at || new Date().toISOString();
            await SecureStore.setItemAsync(
              storageKey,
              JSON.stringify({ height: curHeight, weight: curWeight, updatedAt: nextDate })
            );
            if (!cancelled) {
              setLastMeasurementDate(nextDate);
            }
          } else if (!cancelled) {
            setLastMeasurementDate(parsed.updatedAt ?? fallbackDate);
          }
          return;
        }

        await SecureStore.setItemAsync(
          storageKey,
          JSON.stringify({ height: curHeight, weight: curWeight, updatedAt: fallbackDate })
        );
        if (!cancelled) {
          setLastMeasurementDate(fallbackDate);
        }
      } catch {
        if (!cancelled) {
          setLastMeasurementDate(fallbackDate);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.height, user?.weight, user?.updated_at, user?.created_at]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const showToast = useCallback(
    (
      input:
        | string
        | { message: string; title?: string; tone?: TopNeonToastTone; durationMs?: number }
    ) => {
      const normalized =
        typeof input === 'string' ? { message: input, tone: 'success' as const } : input;
      const tone: TopNeonToastTone = normalized.tone ?? 'success';
      const durationMs =
        normalized.durationMs ?? (tone === 'error' || tone === 'warning' ? 3600 : 2800);

      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToastState({
        visible: true,
        title: normalized.title,
        message: normalized.message,
        tone,
      });
      toastTimerRef.current = setTimeout(() => {
        setToastState((prev) => ({ ...prev, visible: false }));
        toastTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  // Kullanıcı bilgileri
  const gender = normalizeGender(user?.gender);
  const age = user?.age ?? null;
  const height = user?.height ?? null;
  const weight = user?.weight ?? null;

  // Bilimsel Biyometrik Hesaplamalar (Görseldeki değerlerle birebir uyumlu)
  const { bmi, bmiCategory, bmr } = useMemo(() => {
    const effectiveHeight = height || 180;
    const effectiveWeight = weight || 80;
    const effectiveAge = age || 20;

    const heightM = effectiveHeight / 100;
    const bmiVal = effectiveWeight / (heightM * heightM);
    // Türkçe standart format (virgüllü, örn: 24,7)
    const bmiFormatted = bmiVal.toFixed(1).replace('.', ',');

    let category = 'Normal aralık';
    if (bmiVal < 18.5) {
      category = 'Düşük aralık';
    } else if (bmiVal < 25) {
      category = 'Normal aralık';
    } else if (bmiVal < 30) {
      category = 'Fazla kilo';
    } else {
      category = 'Yüksek aralık';
    }

    // Mifflin-St Jeor BMR Formülü
    let bmrVal = 10 * effectiveWeight + 6.25 * effectiveHeight - 5 * effectiveAge;
    if (gender === 'male') {
      bmrVal += 5;
    } else {
      bmrVal -= 161;
    }

    return {
      bmi: bmiFormatted,
      bmiCategory: category,
      bmr: Math.round(bmrVal),
    };
  }, [height, weight, age, gender]);

  // Gerçek backend ölçüm verileri + Aylık (6 Ay) / Yıllık (1 Yıl) grafik geometrisi
  const {
    displayLastMeasurement,
    metricDeltaText,
    bmiDeltaText,
    trendChartGeometry,
  } = useMemo(() => {
    const resolvedLastDate = measurementsData?.last_recorded_at ?? lastMeasurementDate;

    const now = new Date();
    const curMonthIdx = now.getMonth();
    const monthCount = chartPeriod === 'monthly' ? 6 : 12;
    const allMonths: string[] = [];
    for (let i = monthCount - 1; i >= 0; i--) {
      const idx = (curMonthIdx - i + 12) % 12;
      allMonths.push(MONTHS_SHORT_TR[idx]);
    }
    const axisLabels =
      chartPeriod === 'monthly'
        ? allMonths
        : [allMonths[0], allMonths[2], allMonths[4], allMonths[7], allMonths[9], allMonths[11]];

    const windowDays = chartPeriod === 'monthly' ? 180 : 365;
    const windowEndMs = now.getTime();
    const windowStartMs = windowEndMs - windowDays * 24 * 60 * 60 * 1000;
    const cutoffIso = new Date(windowStartMs).toISOString().slice(0, 10);

    const rawLogs = Array.isArray(measurementsData?.logs) ? measurementsData.logs : [];
    const filteredLogs = rawLogs.filter((item) => item.recorded_date >= cutoffIso);

    const fallbackWeight = weight && weight > 0 ? weight : 80;
    const fallbackHeight = height && height > 0 ? height : 180;
    const fallbackBmi = Number(
      (fallbackWeight / ((fallbackHeight / 100) * (fallbackHeight / 100))).toFixed(1)
    );

    const weightSeries = filteredLogs
      .map((l) => ({
        date: l.recorded_date,
        value: l.weight_kg,
      }))
      .filter((p) => Number.isFinite(p.value) && p.value > 0);

    const bmiSeries = filteredLogs
      .map((l) => {
        const hVal = l.height_cm && l.height_cm > 0 ? l.height_cm : fallbackHeight;
        const computed =
          l.bmi != null && Number.isFinite(l.bmi)
            ? l.bmi
            : Number((l.weight_kg / ((hVal / 100) * (hVal / 100))).toFixed(1));
        return {
          date: l.recorded_date,
          value: computed,
        };
      })
      .filter((p) => Number.isFinite(p.value) && p.value > 0);

    const formatDelta = (pts: { value: number }[], unit: string) => {
      if (pts.length < 2) return 'Tek ölçüm';
      const diff = pts[pts.length - 1].value - pts[0].value;
      if (Math.abs(diff) < 0.05) return 'Stabil';
      const sign = diff > 0 ? '+' : '';
      return `${sign}${diff.toFixed(1).replace('.', ',')}${unit}`;
    };

    const activeRawPoints =
      selectedChartMetric === 'weight'
        ? weightSeries.length > 0
          ? weightSeries
          : [{ date: now.toISOString().slice(0, 10), value: fallbackWeight }]
        : bmiSeries.length > 0
          ? bmiSeries
          : [{ date: now.toISOString().slice(0, 10), value: fallbackBmi }];

    const values = activeRawPoints.map((p) => p.value);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const span = maxVal - minVal;
    const padding = span < 0.8 ? 1.5 : span * 0.25;
    const domainMin = Math.max(0, minVal - padding);
    const domainMax = maxVal + padding;
    const domainSpan = Math.max(0.5, domainMax - domainMin);

    const fmtTick = (v: number) => v.toFixed(1).replace('.', ',');
    const yLabels = [
      fmtTick(domainMax),
      fmtTick((domainMax + domainMin) / 2),
      fmtTick(domainMin),
    ];

    const w = Math.max(180, chartPlotWidth);
    const h = 116;
    const padX = 10;
    const padTop = 14;
    const padBottom = 14;
    const usableW = Math.max(100, w - padX * 2);
    const usableH = h - padTop - padBottom;

    const toY = (val: number) => {
      const ratio = (domainMax - val) / domainSpan;
      return padTop + usableH * Math.max(0.05, Math.min(0.95, ratio));
    };

    let plotPoints: { x: number; y: number; value: number; date: string }[] = [];
    if (activeRawPoints.length === 1) {
      const yConst = toY(activeRawPoints[0].value);
      plotPoints = [
        { x: padX, y: yConst, value: activeRawPoints[0].value, date: activeRawPoints[0].date },
        {
          x: padX + usableW,
          y: yConst,
          value: activeRawPoints[0].value,
          date: activeRawPoints[0].date,
        },
      ];
    } else {
      const parsedTimes = activeRawPoints.map((p) => {
        const ms = new Date(`${p.date}T12:00:00`).getTime();
        return Number.isNaN(ms) ? windowEndMs : ms;
      });
      const firstTs = parsedTimes[0];
      const lastTs = parsedTimes[parsedTimes.length - 1];
      const tsRange = lastTs - firstTs;

      plotPoints = activeRawPoints.map((p, idx) => {
        const xFrac =
          tsRange > 0
            ? (parsedTimes[idx] - firstTs) / tsRange
            : idx / Math.max(1, activeRawPoints.length - 1);
        return {
          x: padX + usableW * Math.max(0, Math.min(1, xFrac)),
          y: toY(p.value),
          value: p.value,
          date: p.date,
        };
      });
    }

    const linePath = plotPoints
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const firstPt = plotPoints[0];
    const lastPt = plotPoints[plotPoints.length - 1];
    const areaPath = `${linePath} L ${lastPt.x.toFixed(1)} ${h} L ${firstPt.x.toFixed(1)} ${h} Z`;

    return {
      displayLastMeasurement: resolvedLastDate,
      metricDeltaText: formatDelta(weightSeries, ' kg'),
      bmiDeltaText: formatDelta(bmiSeries, ''),
      trendChartGeometry: {
        axisLabels,
        yLabels,
        width: w,
        height: h,
        linePath,
        areaPath,
        dots: activeRawPoints.length === 1 ? [lastPt] : plotPoints,
        realCount: filteredLogs.length,
        hasMultiplePoints: activeRawPoints.length >= 2,
      },
    };
  }, [
    chartPeriod,
    chartPlotWidth,
    height,
    lastMeasurementDate,
    measurementsData,
    selectedChartMetric,
    weight,
  ]);

  // BMI Kategoriye Göre Dinamik Rozet Teması
  const bmiBadgeStyle = useMemo(() => {
    if (bmiCategory === 'Normal aralık') {
      return {
        bg: 'rgba(16, 185, 129, 0.12)',
        border: 'rgba(16, 185, 129, 0.28)',
        text: colors.emeraldLight,
      };
    }
    if (bmiCategory === 'Fazla kilo') {
      return {
        bg: 'rgba(245, 158, 11, 0.12)',
        border: 'rgba(245, 158, 11, 0.28)',
        text: colors.amberLight,
      };
    }
    if (bmiCategory === 'Düşük aralık') {
      return {
        bg: 'rgba(56, 189, 248, 0.12)',
        border: 'rgba(56, 189, 248, 0.28)',
        text: colors.cyan,
      };
    }
    return {
      bg: 'rgba(244, 63, 94, 0.12)',
      border: 'rgba(244, 63, 94, 0.28)',
      text: colors.rose,
    };
  }, [bmiCategory]);

  // Cinsiyet yumuşak renk/çerçeve geçiş animasyonu (0: Erkek, 1: Kadın)
  const [genderAnim] = useState(() => new Animated.Value(0));

  // Açılır Listeleri Pano Boyutunu Değiştirmeden İçeriğin Üzerine Aç/Kapat
  const toggleDropdown = useCallback(
    (type: 'goal' | 'level') => {
      Keyboard.dismiss();
      setIsDurationOpen(false);
      setActiveDropdown((curr) => {
        if (curr === type) return null;
        const cardH = cardHeightRef.current || 540;
        const rawTop =
          scrollWrapTopRef.current +
          prefRowLayoutRef.current.y +
          prefRowLayoutRef.current.height -
          scrollOffsetRef.current +
          6;
        const maxTop = Math.max(12, cardH - 235);
        setDropdownTop(Math.max(12, Math.min(rawTop, maxTop)));
        return type;
      });
    },
    []
  );

  const toggleDuration = useCallback(() => {
    Keyboard.dismiss();
    setActiveDropdown(null);
    setIsDurationOpen((curr) => {
      if (curr) return false;
      const cardH = cardHeightRef.current || 540;
      const listH = 225;
      const triggerTop =
        scrollWrapTopRef.current + durationLayoutRef.current.y - scrollOffsetRef.current;
      const triggerBottom = triggerTop + durationLayoutRef.current.height + 6;
      if (triggerBottom + listH > cardH - 12 && triggerTop - listH - 6 >= 12) {
        setDropdownTop(triggerTop - listH - 6);
      } else {
        setDropdownTop(Math.max(12, Math.min(triggerBottom, Math.max(12, cardH - listH - 12))));
      }
      return true;
    });
  }, []);

  const closeEditModal = useCallback((onAfterClose?: () => void) => {
    Keyboard.dismiss();
    setIsEditModalVisible(false);
    setActiveDropdown(null);
    setIsDurationOpen(false);
    if (typeof onAfterClose === 'function') {
      onAfterClose();
    }
  }, []);

  // Modalı Aç ve Değerleri Yükle
  const openEditModal = () => {
    const curGender = normalizeGender(user?.gender);
    setFormGender(curGender);
    genderAnim.setValue(curGender === 'male' ? 0 : 1);
    setFormAge(user?.age ? String(user?.age) : '');
    setFormHeight(user?.height ? String(user?.height) : '');
    setFormWeight(user?.weight ? String(user?.weight) : '');
    setFormTargetWeight(
      user?.target_weight != null && user.target_weight > 0 ? String(user.target_weight) : ''
    );
    setFormGoal(user?.goal || 'hypertrophy');
    setFormFitnessLevel(user?.fitness_level || 'Advanced');
    setFormDaysPerWeek(user?.days_per_week || 4);
    setFormSessionTimeMins(user?.session_time_mins || 60);
    setActiveDropdown(null);
    setIsDurationOpen(false);
    setIsEditModalVisible(true);
  };

  // Cinsiyet Yumuşak Geçişi
  const selectGender = (newGender: 'male' | 'female') => {
    Keyboard.dismiss();
    setFormGender(newGender);
    Animated.spring(genderAnim, {
      toValue: newGender === 'male' ? 0 : 1,
      damping: 20,
      stiffness: 220,
      mass: 0.7,
      useNativeDriver: false,
    }).start();
  };

  // Yumuşak Geçiş Renkleri
  const maleBorderColor = useMemo(
    () =>
      genderAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [colors.cyan, 'rgba(255, 255, 255, 0.08)'],
      }),
    [genderAnim]
  );
  const maleBgColor = useMemo(
    () =>
      genderAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['rgba(56, 189, 248, 0.14)', '#121829'],
      }),
    [genderAnim]
  );
  const maleTextColor = useMemo(
    () =>
      genderAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [colors.cyan, colors.textMuted],
      }),
    [genderAnim]
  );

  const femaleBorderColor = useMemo(
    () =>
      genderAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['rgba(255, 255, 255, 0.08)', colors.pinkLight],
      }),
    [genderAnim]
  );
  const femaleBgColor = useMemo(
    () =>
      genderAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['#121829', 'rgba(236, 72, 153, 0.14)'],
      }),
    [genderAnim]
  );
  const femaleTextColor = useMemo(
    () =>
      genderAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [colors.textMuted, colors.pinkLight],
      }),
    [genderAnim]
  );

  // Bilgileri Kaydet
  const handleSave = async () => {
    Keyboard.dismiss();
    if (!user) return;

    const normalizeNum = (val: string) => val.trim().replace(',', '.');
    const rawTarget = normalizeNum(formTargetWeight);
    let parsedTargetWeight = 0;
    if (rawTarget !== '') {
      const n = parseFloat(rawTarget);
      if (!Number.isFinite(n) || n < 0 || n > 400) {
        showToast({
          tone: 'warning',
          title: 'Geçersiz Hedef Kilo',
          message: 'Lütfen 0 ile 400 kg arasında geçerli bir hedef kilo değeri girin.',
        });
        return;
      }
      parsedTargetWeight = n;
    }

    const rawHeight = normalizeNum(formHeight);
    const rawWeight = normalizeNum(formWeight);

    const parsedAge = formAge ? parseInt(formAge, 10) : null;
    const parsedHeight = rawHeight ? parseFloat(rawHeight) : null;
    const parsedWeight = rawWeight ? parseFloat(rawWeight) : null;
    const nextAge = parsedAge !== null && Number.isFinite(parsedAge) ? parsedAge : null;
    const nextHeight = parsedHeight !== null && Number.isFinite(parsedHeight) ? parsedHeight : null;
    const nextWeight = parsedWeight !== null && Number.isFinite(parsedWeight) ? parsedWeight : null;
    const didBodyMeasureChange =
      nextHeight !== (user.height ?? null) || nextWeight !== (user.weight ?? null);

    try {
      await updateProfile({
        gender: formGender,
        age: nextAge,
        height: nextHeight,
        weight: nextWeight,
        target_weight: parsedTargetWeight,
        fitness_level: formFitnessLevel,
        goal: formGoal,
        days_per_week: formDaysPerWeek,
        session_time_mins: formSessionTimeMins,
      });

      if (didBodyMeasureChange) {
        const nowIso = new Date().toISOString();
        setLastMeasurementDate(nowIso);
        try {
          await SecureStore.setItemAsync(
            getBodyMeasurementKey(user.id),
            JSON.stringify({ height: nextHeight, weight: nextWeight, updatedAt: nowIso })
          );
        } catch {
          // SecureStore yazım hatası akışı bozmaz
        }
      }

      closeEditModal(() => {
        showToast('Kişisel bilgiler güncellendi');
      });
    } catch (err: unknown) {
      const info = getUserErrorInfo(err, 'Kişisel bilgiler kaydedilemedi.', 'Kayıt Hatası');
      showToast({ tone: 'error', title: info.title, message: info.message });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* ─── Üst Başlık & Geri Dön Butonu ─── */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.headerCircleBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          hitSlop={10}
        >
          <BackIcon size={20} color="#F8FAFC" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Kişisel Bilgiler</Text>

        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ─── En Üst Kullanıcı Kartı (Kompakt Tasarım) ─── */}
        <Card style={styles.topUserCard}>
          <View style={styles.topAvatarCircle}>
            {user?.avatar_url?.trim() ? (
              <Image
                source={{ uri: user.avatar_url.trim() }}
                style={styles.topAvatarImage}
                contentFit="cover"
              />
            ) : (
              <>
                <Svg width={42} height={42} viewBox="0 0 42 42" style={StyleSheet.absoluteFill}>
                  <Defs>
                    <LinearGradient id="avatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <Stop offset="0%" stopColor="#8B5CF6" />
                      <Stop offset="100%" stopColor="#06B6D4" />
                    </LinearGradient>
                  </Defs>
                  <Circle cx="21" cy="21" r="21" fill="url(#avatarGrad)" />
                </Svg>
                <Text style={styles.topAvatarText}>
                  {(user?.nickname?.trim() || user?.username || 'T').charAt(0).toUpperCase()}
                </Text>
              </>
            )}
          </View>

          <View style={styles.topUserInfo}>
            <View style={styles.topNameRow}>
              <Text style={styles.topUsername}>
                {user?.nickname?.trim() || user?.username || 'Turan'}
              </Text>
              <CheckBadgeSolidIcon size={16} color="#10B981" />
            </View>
            <Text style={styles.topEmail}>{user?.email || 'turanaskerov2004@gmail.com'}</Text>
          </View>

          <TouchableOpacity
            style={styles.topCardEditBtn}
            onPress={openEditModal}
            activeOpacity={0.7}
            hitSlop={12}
          >
            <SimplePencilIcon size={18} color="#94A3B8" />
          </TouchableOpacity>
        </Card>

        {/* 1. BÖLÜM: TEMEL BİLGİLER & VÜCUT ÖLÇÜMLERİ (TEK KONTEYNER) */}
        <Card style={styles.combinedInfoCard}>
          <Text style={styles.innerSectionTitle}>TEMEL BİLGİLER</Text>

          {/* Kullanıcı Adı */}
          <View style={styles.infoRow}>
            <View style={styles.leftInfoWrap}>
              <View style={[styles.roundIconBox, styles.purpleRoundIcon]}>
                <UserMiniIcon size={18} color={colors.purpleLight} />
              </View>
              <Text style={styles.rowLabel}>Kullanıcı Adı</Text>
            </View>
            <Text style={styles.rowValue}>{user?.username || 'Turan'}</Text>
          </View>

          <View style={styles.rowDivider} />

          {/* Yaş */}
          <View style={styles.infoRow}>
            <View style={styles.leftInfoWrap}>
              <View style={[styles.roundIconBox, styles.cyanRoundIcon]}>
                <CalendarIcon size={18} color={colors.cyan} />
              </View>
              <Text style={styles.rowLabel}>Yaş</Text>
            </View>
            <Text style={styles.rowValue}>{age || 22} yaş</Text>
          </View>

          <View style={styles.rowDivider} />

          {/* Cinsiyet */}
          <View style={styles.infoRow}>
            <View style={styles.leftInfoWrap}>
              <View style={[styles.roundIconBox, styles.purpleRoundIcon]}>
                {gender === 'female' ? (
                  <FemaleIcon size={18} color={colors.pinkLight} />
                ) : (
                  <MaleIcon size={18} color={colors.purpleLight} />
                )}
              </View>
              <Text style={styles.rowLabel}>Cinsiyet</Text>
            </View>
            <Text style={styles.rowValue}>{gender === 'female' ? 'Kadın' : 'Erkek'}</Text>
          </View>

          {/* Aradaki Bölüm Ayırıcı ve Vücut Ölçümleri Başlığı + Son Ölçüm Tarihi */}
          <View style={styles.innerSectionDivider} />

          <View style={styles.innerSectionHeaderRow}>
            <Text style={styles.innerSectionTitleNoMargin}>VÜCUT ÖLÇÜMLERİ</Text>
            <View style={styles.inlineMeasurementDate}>
              <ClockIcon size={12} color={colors.textDim} />
              <Text style={styles.inlineMeasurementDateText}>
                Son ölçüm:{' '}
                {displayLastMeasurement
                  ? formatLocalTimestampTrDate(displayLastMeasurement)
                  : '--'}
              </Text>
            </View>
          </View>

          {/* Boy */}
          <View style={styles.infoRow}>
            <View style={styles.leftInfoWrap}>
              <View style={[styles.roundIconBox, styles.cyanRoundIcon]}>
                <RulerIcon size={18} color={colors.cyan} />
              </View>
              <Text style={styles.rowLabel}>Boy</Text>
            </View>
            <Text style={styles.rowValue}>{height ? `${height} cm` : '--'}</Text>
          </View>

          <View style={styles.rowDivider} />

          {/* Kilo */}
          <View style={styles.infoRow}>
            <View style={styles.leftInfoWrap}>
              <View style={[styles.roundIconBox, styles.emeraldRoundIcon]}>
                <WeightBoxIcon size={18} color={colors.emeraldLight} />
              </View>
              <Text style={styles.rowLabel}>Kilo</Text>
            </View>
            <Text style={styles.rowValue}>
              {weight ? `${String(weight).replace('.', ',')} kg` : '--'}
            </Text>
          </View>

          <View style={styles.rowDivider} />

          {/* Hedef Kilo */}
          <View style={styles.infoRow}>
            <View style={styles.leftInfoWrap}>
              <View style={[styles.roundIconBox, styles.amberRoundIcon]}>
                <TargetIcon size={18} color={colors.amberLight} />
              </View>
              <Text style={styles.rowLabel}>Hedef Kilo</Text>
            </View>
            <Text style={styles.rowValue}>
              {user?.target_weight != null && user.target_weight > 0
                ? `${String(user.target_weight).replace('.', ',')} kg`
                : '--'}
            </Text>
          </View>
        </Card>

        {/* 3. BÖLÜM: ANTRENMAN PROFİLİ */}
        <Text style={styles.sectionHeaderTitle}>ANTRENMAN PROFİLİ</Text>
        <Card style={styles.cardBox}>
          {/* Ana Hedef */}
          <View style={styles.infoRow}>
            <View style={styles.leftInfoWrap}>
              <View style={[styles.roundIconBox, styles.purpleRoundIcon]}>
                <TargetIcon size={18} color={colors.purpleLight} />
              </View>
              <Text style={styles.rowLabel}>Ana hedef</Text>
            </View>
            <Text style={styles.rowValue}>{user?.goal ? formatGoal(user.goal) : 'Kas geliştirme'}</Text>
          </View>

          <View style={styles.rowDivider} />

          {/* Seviye */}
          <View style={styles.infoRow}>
            <View style={styles.leftInfoWrap}>
              <View style={[styles.roundIconBox, styles.cyanRoundIcon]}>
                <DumbbellIcon size={18} color={colors.cyan} />
              </View>
              <Text style={styles.rowLabel}>Seviye</Text>
            </View>
            <Text style={styles.rowValue}>
              {user?.fitness_level ? formatFitnessLevel(user.fitness_level) : 'İleri seviye'}
            </Text>
          </View>

          <View style={styles.rowDivider} />

          {/* Haftalık Hedef */}
          <View style={styles.infoRow}>
            <View style={styles.leftInfoWrap}>
              <View style={[styles.roundIconBox, styles.emeraldRoundIcon]}>
                <CalendarIcon size={18} color={colors.emeraldLight} />
              </View>
              <Text style={styles.rowLabel}>Haftalık hedef</Text>
            </View>
            <Text style={styles.rowValue}>{user?.days_per_week || 4} antrenman</Text>
          </View>

          <View style={styles.rowDivider} />

          {/* Ortalama Süre */}
          <View style={styles.infoRow}>
            <View style={styles.leftInfoWrap}>
              <View style={[styles.roundIconBox, styles.amberRoundIcon]}>
                <ClockIcon size={18} color={colors.amberLight} />
              </View>
              <Text style={styles.rowLabel}>Ortalama süre</Text>
            </View>
            <Text style={styles.rowValue}>{user?.session_time_mins || 60} dakika</Text>
          </View>
        </Card>

        {/* 4. BÖLÜM: ANALİZ */}
        <Text style={styles.sectionHeaderTitle}>ANALİZ</Text>
        <View style={styles.twoColsRow}>
          {/* BMI Kartı (Üstte etiket + rakam, altta durum rozeti) */}
          <Card style={styles.analysisCardCol} padding="none">
            <View style={styles.analysisCompactTopRow}>
              <View style={styles.analysisCompactLeft}>
                <View style={[styles.analysisIconCircle, styles.emeraldRoundIcon]}>
                  <HeartPulseIcon size={13} color={colors.emeraldLight} />
                </View>
                <Text style={styles.analysisCardLabel}>BMI</Text>
              </View>
              <Text style={styles.analysisCardValue}>{bmi || '24,7'}</Text>
            </View>
            <View
              style={[
                styles.bmiBadge,
                { backgroundColor: bmiBadgeStyle.bg, borderColor: bmiBadgeStyle.border },
              ]}
            >
              <View style={[styles.badgeDot, { backgroundColor: bmiBadgeStyle.text }]} />
              <Text
                style={[styles.bmiBadgeText, { color: bmiBadgeStyle.text }]}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {bmiCategory || 'Normal aralık'}
              </Text>
            </View>
          </Card>

          {/* BMR Kartı (Üstte etiket + rakam, altta birim rozeti) */}
          <Card style={styles.analysisCardCol} padding="none">
            <View style={styles.analysisCompactTopRow}>
              <View style={styles.analysisCompactLeft}>
                <View style={[styles.analysisIconCircle, styles.purpleRoundIcon]}>
                  <FlameIcon size={13} color={colors.purpleLight} />
                </View>
                <Text style={styles.analysisCardLabel}>BMR</Text>
              </View>
              <Text style={styles.analysisCardValue}>
                {bmr ? bmr.toLocaleString('tr-TR') : '1.820'}
              </Text>
            </View>
            <View style={styles.bmrBadge}>
              <View style={[styles.badgeDot, { backgroundColor: colors.purpleLight }]} />
              <Text style={styles.bmrBadgeText} numberOfLines={1} ellipsizeMode="tail">
                kcal/gün
              </Text>
            </View>
          </Card>
        </View>

        {/* Kilo / BMI Ayrı Değişim Grafiği Kartı (Aylık / Yıllık Dropdown + Tıklanabilir Geçiş Kartları) */}
        <Card style={styles.trendChartCard}>
          <View style={[styles.trendChartHeaderRow, { zIndex: 40 }]}>
            <View style={styles.trendChartTitleCol}>
              <Text style={styles.trendChartTitle}>
                {selectedChartMetric === 'weight' ? 'Kilo Değişim Grafiği' : 'BMI Değişim Grafiği'}
              </Text>
              <Text style={styles.trendChartSubtitle}>
                {chartPeriod === 'monthly' ? 'Son 6 aylık trend' : 'Son 1 yıllık trend'} ·{' '}
                {trendChartGeometry.realCount} ölçüm
              </Text>
            </View>

            {/* İlerleme Grafiğindeki Gibi Aylık / Yıllık Açılır Dönem Seçici */}
            <View style={styles.periodPickerWrap}>
              <Pressable
                style={[styles.periodSelectBtn, periodMenuMounted && styles.periodSelectBtnActive]}
                onPress={togglePeriodMenu}
                hitSlop={8}
                accessibilityLabel="Grafik dönem seçimi"
              >
                <Text style={styles.periodSelectBtnText}>
                  {chartPeriod === 'monthly' ? 'Aylık' : 'Yıllık'}
                </Text>
                <Animated.Text
                  style={[
                    styles.periodSelectChevron,
                    {
                      transform: [
                        {
                          rotate: periodMenuAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0deg', '180deg'],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  ▾
                </Animated.Text>
              </Pressable>

              {periodMenuMounted ? (
                <Animated.View
                  style={[
                    styles.periodDropdownMenu,
                    {
                      opacity: periodMenuAnim,
                      transform: [
                        {
                          scale: periodMenuAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.9, 1],
                          }),
                        },
                        {
                          translateY: periodMenuAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [-6, 0],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  {(['monthly', 'yearly'] as const).map((opt) => {
                    const isSelected = chartPeriod === opt;
                    const label = opt === 'monthly' ? 'Aylık' : 'Yıllık';
                    return (
                      <Pressable
                        key={opt}
                        style={[
                          styles.periodDropdownItem,
                          isSelected && styles.periodDropdownItemActive,
                        ]}
                        onPress={() => handleSelectChartPeriod(opt)}
                      >
                        <Text
                          style={[
                            styles.periodDropdownItemText,
                            isSelected && styles.periodDropdownItemTextActive,
                          ]}
                        >
                          {label}
                        </Text>
                        {isSelected ? <View style={styles.periodDropdownDot} /> : null}
                      </Pressable>
                    );
                  })}
                </Animated.View>
              ) : null}
            </View>
          </View>

          {/* Beslenme Sayfasındaki Gibi Üzerine Basarak Geçiş Yapılan Kilo & BMI Kartları */}
          <View style={styles.metricSwitchRow}>
            <TouchableOpacity
              style={[
                styles.metricSwitchCard,
                selectedChartMetric === 'weight' && {
                  borderColor: colors.emeraldLight,
                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                },
              ]}
              onPress={() => handleSelectChartMetric('weight')}
              activeOpacity={0.75}
            >
              <View style={styles.metricSwitchHeader}>
                <Text
                  style={[
                    styles.metricSwitchLabel,
                    selectedChartMetric === 'weight' && { color: '#FFFFFF', fontWeight: '800' },
                  ]}
                >
                  Kilo Değişimi
                </Text>
                {selectedChartMetric === 'weight' ? (
                  <View style={[styles.activeMetricDot, { backgroundColor: colors.emeraldLight }]} />
                ) : null}
              </View>
              <View style={styles.metricSwitchValRow}>
                <Text style={[styles.metricSwitchVal, { color: colors.emeraldLight }]}>
                  {weight ? `${String(weight).replace('.', ',')} kg` : '--'}
                </Text>
                <Text style={styles.metricSwitchSub}>{metricDeltaText}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.metricSwitchCard,
                selectedChartMetric === 'bmi' && {
                  borderColor: colors.cyan,
                  backgroundColor: 'rgba(56, 189, 248, 0.12)',
                },
              ]}
              onPress={() => handleSelectChartMetric('bmi')}
              activeOpacity={0.75}
            >
              <View style={styles.metricSwitchHeader}>
                <Text
                  style={[
                    styles.metricSwitchLabel,
                    selectedChartMetric === 'bmi' && { color: '#FFFFFF', fontWeight: '800' },
                  ]}
                >
                  BMI Değişimi
                </Text>
                {selectedChartMetric === 'bmi' ? (
                  <View style={[styles.activeMetricDot, { backgroundColor: colors.cyan }]} />
                ) : null}
              </View>
              <View style={styles.metricSwitchValRow}>
                <Text style={[styles.metricSwitchVal, { color: colors.cyan }]}>
                  {bmi || '24,7'}
                </Text>
                <Text style={styles.metricSwitchSub}>{bmiDeltaText}</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Aktif Seçime Göre Tek Seri Grafik */}
          <View style={styles.trendChartCanvasWrap}>
            <View style={styles.trendYAxisCol}>
              {trendChartGeometry.yLabels.map((lbl, idx) => (
                <Text key={idx} style={styles.trendAxisTickText}>
                  {lbl}
                </Text>
              ))}
            </View>

            <View
              style={styles.trendSvgArea}
              onLayout={(e) => {
                const w = Math.round(e.nativeEvent.layout.width);
                if (w > 40 && Math.abs(w - chartPlotWidth) > 2) {
                  setChartPlotWidth(w);
                }
              }}
            >
              {/* 1. Katman: Aktif Metrik Eğrisi & Alan Dolgusu */}
              <Svg
                width={trendChartGeometry.width}
                height={trendChartGeometry.height}
                viewBox={`0 0 ${trendChartGeometry.width} ${trendChartGeometry.height}`}
              >
                <Defs>
                  <LinearGradient id="metricTrendFill" x1="0%" y1="0%" x2="0%" y2="100%">
                    <Stop
                      offset="0%"
                      stopColor={selectedChartMetric === 'weight' ? '#10B981' : '#38BDF8'}
                      stopOpacity="0.28"
                    />
                    <Stop
                      offset="100%"
                      stopColor={selectedChartMetric === 'weight' ? '#10B981' : '#38BDF8'}
                      stopOpacity="0.02"
                    />
                  </LinearGradient>
                </Defs>

                <Path d={trendChartGeometry.areaPath} fill="url(#metricTrendFill)" />
                <Path
                  d={trendChartGeometry.linePath}
                  fill="none"
                  stroke={selectedChartMetric === 'weight' ? '#34D399' : '#38BDF8'}
                  strokeWidth={2.3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {trendChartGeometry.dots.map((pt, idx) => (
                  <Circle
                    key={`${pt.date}-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={idx === trendChartGeometry.dots.length - 1 ? 4.5 : 3.2}
                    fill="#0D1222"
                    stroke={selectedChartMetric === 'weight' ? '#34D399' : '#38BDF8'}
                    strokeWidth={2}
                  />
                ))}
              </Svg>

              {/* 2. Katman: İlerleme Sayfası Gibi Yukarı Süzülen Hüzme Açılma Perdesi */}
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: trendChartGeometry.width,
                  height: trendChartGeometry.height + 2,
                  backgroundColor: '#0D1222',
                  transform: [
                    {
                      translateY: chartBeamProgress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -(trendChartGeometry.height + 2)],
                      }),
                    },
                  ],
                  opacity: chartBeamProgress.interpolate({
                    inputRange: [0, 0.98, 1],
                    outputRange: [1, 1, 0],
                  }),
                  zIndex: 6,
                }}
              />

              {/* 3. Katman: Yatay Kılavuz Çizgileri (Perde Üstünde Sabit & Net) */}
              <Svg
                width={trendChartGeometry.width}
                height={trendChartGeometry.height}
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, { zIndex: 7 }]}
              >
                {[18, 52, 86].map((yPos) => (
                  <Path
                    key={yPos}
                    d={`M 0 ${yPos} L ${trendChartGeometry.width} ${yPos}`}
                    stroke="rgba(255, 255, 255, 0.06)"
                    strokeWidth={1}
                    strokeDasharray="3 4"
                  />
                ))}
              </Svg>

              {/* 4. Katman: Işıltılı Lazer Hüzme Tarama Işığı */}
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: trendChartGeometry.width,
                  height: 56,
                  transform: [
                    {
                      translateY: chartBeamProgress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [trendChartGeometry.height - 28, -28],
                      }),
                    },
                  ],
                  opacity: chartBeamOpacity,
                  zIndex: 15,
                }}
              >
                <Svg width={trendChartGeometry.width} height={56}>
                  <Defs>
                    <LinearGradient id="hxPersonalBeamGrad" x1="0" y1="0" x2="0" y2="1">
                      <Stop
                        offset="0%"
                        stopColor={selectedChartMetric === 'weight' ? '#34D399' : '#38BDF8'}
                        stopOpacity="0"
                      />
                      <Stop
                        offset="42%"
                        stopColor={selectedChartMetric === 'weight' ? '#34D399' : '#38BDF8'}
                        stopOpacity="0.16"
                      />
                      <Stop
                        offset="50%"
                        stopColor={selectedChartMetric === 'weight' ? '#6EE7B7' : '#7DD3FC'}
                        stopOpacity="0.48"
                      />
                      <Stop
                        offset="58%"
                        stopColor={selectedChartMetric === 'weight' ? '#34D399' : '#38BDF8'}
                        stopOpacity="0.14"
                      />
                      <Stop
                        offset="100%"
                        stopColor={selectedChartMetric === 'weight' ? '#34D399' : '#38BDF8'}
                        stopOpacity="0"
                      />
                    </LinearGradient>
                  </Defs>
                  <Path
                    d={`M 0 0 H ${trendChartGeometry.width} V 56 H 0 Z`}
                    fill="url(#hxPersonalBeamGrad)"
                  />
                  <Path
                    d={`M 0 28 H ${trendChartGeometry.width}`}
                    stroke={selectedChartMetric === 'weight' ? '#6EE7B7' : '#7DD3FC'}
                    strokeWidth={1.6}
                    strokeOpacity={0.75}
                  />
                </Svg>
              </Animated.View>
            </View>
          </View>

          <View style={styles.trendXAxisRow}>
            {trendChartGeometry.axisLabels.map((month, idx) => (
              <Text key={`${month}-${idx}`} style={styles.trendXAxisText}>
                {month}
              </Text>
            ))}
          </View>

          {!trendChartGeometry.hasMultiplePoints ? (
            <Text style={styles.trendChartFootNote}>
              Yeni boy/kilo ölçümleri kaydedildikçe değişim eğrisi oluşacaktır.
            </Text>
          ) : null}
        </Card>

        {/* Alt Bilgilendirme */}
        <Text style={styles.autoNoteText}>
          Boy, kilo, yaş ve cinsiyet bilgilerine göre hesaplanır. ⓘ
        </Text>
      </ScrollView>

      {/* ─── DÜZENLEME ORTALANMIŞ PANO MODALI (CENTERED NEON PANEL) ─── */}
      {isEditModalVisible ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => closeEditModal()}
          statusBarTranslucent
        >
          <View style={styles.centerModalBackdrop}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => closeEditModal()}
            />

            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.centerModalWrap}
            >
              <View
                style={styles.centerModalCard}
                onLayout={(e) => {
                  cardHeightRef.current = e.nativeEvent.layout.height;
                }}
              >
                {/* Üst Başlık Satırı */}
                <View style={styles.modalHeaderRow}>
                  <View style={styles.modalHeaderLeft}>
                    <View style={styles.modalHeaderIconWrap}>
                      <EditPencilIcon size={18} color={colors.purpleLight} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalTitle}>Kişisel Bilgileri Düzenle</Text>
                      <Text style={styles.modalDesc}>
                        Ölçüm ve antrenman hedeflerinizi güncelleyin
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Form Alanı */}
                <View
                  style={styles.modalScrollWrap}
                  onLayout={(e) => {
                    scrollWrapTopRef.current = e.nativeEvent.layout.y;
                  }}
                >
                  <ScrollView
                    bounces={false}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    scrollEnabled={activeDropdown === null && !isDurationOpen}
                    onScroll={(e) => {
                      scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
                    }}
                    scrollEventThrottle={16}
                    contentContainerStyle={{ paddingBottom: 4 }}
                  >
                  {/* Cinsiyet Seçimi */}
                  <Text style={styles.modalSubheading}>CİNSİYET</Text>
                  <View style={styles.genderRow}>
                    <Animated.View style={[styles.genderCard, { borderColor: maleBorderColor, backgroundColor: maleBgColor }]}>
                      <TouchableOpacity
                        style={styles.genderCardInner}
                        onPress={() => selectGender('male')}
                        activeOpacity={0.8}
                      >
                        <MaleIcon size={20} color={formGender === 'male' ? colors.cyan : colors.textMuted} />
                        <Animated.Text style={[styles.genderText, { color: maleTextColor, fontWeight: formGender === 'male' ? '800' : '700' }]}>
                          Erkek
                        </Animated.Text>
                        {formGender === 'male' && <CheckCircleFill size={16} color={colors.cyan} />}
                      </TouchableOpacity>
                    </Animated.View>

                    <Animated.View style={[styles.genderCard, { borderColor: femaleBorderColor, backgroundColor: femaleBgColor }]}>
                      <TouchableOpacity
                        style={styles.genderCardInner}
                        onPress={() => selectGender('female')}
                        activeOpacity={0.8}
                      >
                        <FemaleIcon size={20} color={formGender === 'female' ? colors.pinkLight : colors.textMuted} />
                        <Animated.Text style={[styles.genderText, { color: femaleTextColor, fontWeight: formGender === 'female' ? '800' : '700' }]}>
                          Kadın
                        </Animated.Text>
                        {formGender === 'female' && <CheckCircleFill size={16} color={colors.pinkLight} />}
                      </TouchableOpacity>
                    </Animated.View>
                  </View>

                  {/* Biyometrik Ölçümler 4'lü Kart Sırası */}
                  <Text style={styles.modalSubheading}>BİYOMETRİK ÖLÇÜMLER</Text>
                  <View style={styles.metricInputRow}>
                    <View style={styles.metricInputCol}>
                      <View style={styles.inputLabelRow}>
                        <View style={[styles.inputNeonDot, { backgroundColor: colors.purpleLight }]} />
                        <Text style={[styles.label, { color: colors.purpleLight }]}>Yaş</Text>
                        <Text style={styles.labelUnit}>(yıl)</Text>
                      </View>
                      <TextInput
                        style={[styles.metricTextInput, styles.inputPurple]}
                        value={formAge}
                        onChangeText={setFormAge}
                        keyboardType="number-pad"
                        placeholder="24"
                        placeholderTextColor={colors.textDim}
                        maxLength={3}
                        returnKeyType="done"
                        onSubmitEditing={Keyboard.dismiss}
                      />
                    </View>

                    <View style={styles.metricInputCol}>
                      <View style={styles.inputLabelRow}>
                        <View style={[styles.inputNeonDot, { backgroundColor: colors.cyan }]} />
                        <Text style={[styles.label, { color: colors.cyan }]}>Boy</Text>
                        <Text style={styles.labelUnit}>(cm)</Text>
                      </View>
                      <TextInput
                        style={[styles.metricTextInput, styles.inputCyan]}
                        value={formHeight}
                        onChangeText={setFormHeight}
                        keyboardType="decimal-pad"
                        placeholder="180"
                        placeholderTextColor={colors.textDim}
                        maxLength={5}
                        returnKeyType="done"
                        onSubmitEditing={Keyboard.dismiss}
                      />
                    </View>

                    <View style={styles.metricInputCol}>
                      <View style={styles.inputLabelRow}>
                        <View style={[styles.inputNeonDot, { backgroundColor: colors.emeraldLight }]} />
                        <Text style={[styles.label, { color: colors.emeraldLight }]}>Kilo</Text>
                        <Text style={styles.labelUnit}>(kg)</Text>
                      </View>
                      <TextInput
                        style={[styles.metricTextInput, styles.inputEmerald]}
                        value={formWeight}
                        onChangeText={setFormWeight}
                        keyboardType="decimal-pad"
                        placeholder="80"
                        placeholderTextColor={colors.textDim}
                        maxLength={5}
                        returnKeyType="done"
                        onSubmitEditing={Keyboard.dismiss}
                      />
                    </View>

                    <View style={styles.metricInputCol}>
                      <View style={styles.inputLabelRow}>
                        <View style={[styles.inputNeonDot, { backgroundColor: colors.amberLight }]} />
                        <Text style={[styles.label, { color: colors.amberLight }]}>Hedef</Text>
                        <Text style={styles.labelUnit}>(kg)</Text>
                      </View>
                      <TextInput
                        style={[styles.metricTextInput, styles.inputAmber]}
                        value={formTargetWeight}
                        onChangeText={setFormTargetWeight}
                        keyboardType="decimal-pad"
                        placeholder="75"
                        placeholderTextColor={colors.textDim}
                        maxLength={5}
                        returnKeyType="done"
                        onSubmitEditing={Keyboard.dismiss}
                      />
                    </View>
                  </View>

                  {/* 3. BÖLÜM: ANTRENMAN TERCİHLERİ */}
                  <Text style={styles.modalSubheading}>ANTRENMAN TERCİHLERİ</Text>

                  <View
                    style={styles.prefTwoColsRow}
                    onLayout={(e) => {
                      prefRowLayoutRef.current = {
                        y: e.nativeEvent.layout.y,
                        height: e.nativeEvent.layout.height,
                      };
                    }}
                  >
                    <TouchableOpacity
                      style={[styles.prefBoxCol, activeDropdown === 'goal' && styles.prefBoxColActive]}
                      onPress={() => toggleDropdown('goal')}
                      activeOpacity={0.75}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.prefBoxLabel}>Ana Hedef</Text>
                        <Text style={styles.prefBoxValue} numberOfLines={1}>
                          {formatGoal(formGoal)}
                        </Text>
                      </View>
                      {activeDropdown === 'goal' ? (
                        <ChevronUpIcon size={16} color={colors.cyan} />
                      ) : (
                        <ChevronDownIcon size={16} color={colors.textMuted} />
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.prefBoxCol, activeDropdown === 'level' && styles.prefBoxColActive]}
                      onPress={() => toggleDropdown('level')}
                      activeOpacity={0.75}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.prefBoxLabel}>Antrenman Seviyesi</Text>
                        <Text style={styles.prefBoxValue} numberOfLines={1}>
                          {formatFitnessLevel(formFitnessLevel)}
                        </Text>
                      </View>
                      {activeDropdown === 'level' ? (
                        <ChevronUpIcon size={16} color={colors.cyan} />
                      ) : (
                        <ChevronDownIcon size={16} color={colors.textMuted} />
                      )}
                    </TouchableOpacity>
                  </View>

                  {/* Haftalık Hedef */}
                  <Text style={styles.weeklyGoalLabel}>Haftalık hedef</Text>
                  <View style={styles.weeklyDaysRow}>
                    {[2, 3, 4, 5, 6].map((day) => {
                      const isSelected = formDaysPerWeek === day;
                      return (
                        <TouchableOpacity
                          key={day}
                          style={[styles.dayPillBtn, isSelected && styles.dayPillBtnPurpleActive]}
                          onPress={() => {
                            Keyboard.dismiss();
                            setFormDaysPerWeek(day);
                          }}
                          activeOpacity={0.75}
                        >
                          <Text style={[styles.dayPillText, isSelected && styles.dayPillTextPurpleActive]}>
                            {day}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* 4. BÖLÜM: İSTEĞE BAĞLI BİLGİLER */}
                  <Text style={styles.modalSubheading}>İSTEĞE BAĞLI BİLGİLER</Text>

                  <TouchableOpacity
                    style={[
                      styles.durationTriggerCard,
                      isDurationOpen && styles.durationTriggerCardActive,
                    ]}
                    onPress={toggleDuration}
                    onLayout={(e) => {
                      durationLayoutRef.current = {
                        y: e.nativeEvent.layout.y,
                        height: e.nativeEvent.layout.height,
                      };
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.durationTriggerLabel}>Ortalama antrenman süresi</Text>
                      <View style={styles.durationTriggerValueRow}>
                        <Text style={styles.durationTriggerMainVal}>{formSessionTimeMins} dk</Text>
                        <Text style={styles.durationTriggerHint}>
                          Önerileri kişiselleştirmek için kullanılır
                        </Text>
                      </View>
                    </View>
                    {isDurationOpen ? (
                      <ChevronUpIcon size={18} color={colors.cyan} />
                    ) : (
                      <ChevronDownIcon size={18} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>

                  {/* Aksiyon Butonları: KAPAT ve KAYDET (Yeşil Neon) */}
                  <View style={styles.modalActionButtons}>
                    <TouchableOpacity
                      style={[styles.neonCloseBtn, isUpdatingProfile && { opacity: 0.65 }]}
                      onPress={() => closeEditModal()}
                      activeOpacity={0.75}
                      disabled={isUpdatingProfile}
                    >
                      <Text style={styles.neonCloseBtnText}>Kapat</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.neonSaveBtn, isUpdatingProfile && { opacity: 0.65 }]}
                      onPress={handleSave}
                      activeOpacity={0.75}
                      disabled={isUpdatingProfile}
                    >
                      <Text style={styles.neonSaveBtnText}>
                        {isUpdatingProfile ? 'Kaydediliyor...' : 'Kaydet'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  </ScrollView>
                </View>

                {/* Liste Açıldığında Pano Boyutunu Değiştirmeden Üst Katmana Açılan & Arka Planı Kilitleyen Katman */}
                {activeDropdown !== null || isDurationOpen ? (
                  <>
                    <Pressable
                      style={styles.dropdownOverlayBackdrop}
                      onPress={() => {
                        setActiveDropdown(null);
                        setIsDurationOpen(false);
                      }}
                    />

                    <View style={[styles.overlayDropdownCard, { top: dropdownTop }]}>
                      <View style={styles.dropdownFloatingHeader}>
                        <Text style={styles.dropdownHeaderTitle}>
                          {activeDropdown === 'goal'
                            ? 'Ana Hedefinizi Seçin'
                            : activeDropdown === 'level'
                              ? 'Antrenman Seviyenizi Seçin'
                              : 'Ortalama Seans Süresi Seçin'}
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            setActiveDropdown(null);
                            setIsDurationOpen(false);
                          }}
                          hitSlop={10}
                        >
                          <CloseIcon size={14} color={colors.cyan} />
                        </TouchableOpacity>
                      </View>

                      <ScrollView
                        nestedScrollEnabled
                        bounces={false}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        style={styles.overlayDropdownScroll}
                      >
                        {activeDropdown === 'goal'
                          ? GOAL_CHOICES.map((item, idx) => {
                              const isSelected = formGoal.toLowerCase() === item.key.toLowerCase();
                              return (
                                <React.Fragment key={item.key}>
                                  <TouchableOpacity
                                    style={[
                                      styles.dropdownMenuItem,
                                      isSelected && styles.dropdownMenuItemActive,
                                    ]}
                                    onPress={() => {
                                      setFormGoal(item.key);
                                      setActiveDropdown(null);
                                    }}
                                    activeOpacity={0.75}
                                  >
                                    <View style={{ flex: 1, paddingRight: 6 }}>
                                      <Text
                                        style={[
                                          styles.dropdownMenuTitle,
                                          isSelected && { color: colors.cyan },
                                        ]}
                                      >
                                        {item.label}
                                      </Text>
                                      <Text style={styles.dropdownMenuDesc}>{item.desc}</Text>
                                    </View>
                                    {isSelected && <CheckCircleFill size={16} color={colors.cyan} />}
                                  </TouchableOpacity>
                                  {idx < GOAL_CHOICES.length - 1 && (
                                    <View style={styles.dropdownDivider} />
                                  )}
                                </React.Fragment>
                              );
                            })
                          : null}

                        {activeDropdown === 'level'
                          ? LEVEL_CHOICES.map((item, idx) => {
                              const isSelected =
                                formFitnessLevel.toLowerCase() === item.key.toLowerCase();
                              return (
                                <React.Fragment key={item.key}>
                                  <TouchableOpacity
                                    style={[
                                      styles.dropdownMenuItem,
                                      isSelected && styles.dropdownMenuItemActive,
                                    ]}
                                    onPress={() => {
                                      setFormFitnessLevel(item.key);
                                      setActiveDropdown(null);
                                    }}
                                    activeOpacity={0.75}
                                  >
                                    <View style={{ flex: 1, paddingRight: 6 }}>
                                      <Text
                                        style={[
                                          styles.dropdownMenuTitle,
                                          isSelected && { color: colors.cyan },
                                        ]}
                                      >
                                        {item.label}
                                      </Text>
                                      <Text style={styles.dropdownMenuDesc}>{item.desc}</Text>
                                    </View>
                                    {isSelected && <CheckCircleFill size={16} color={colors.cyan} />}
                                  </TouchableOpacity>
                                  {idx < LEVEL_CHOICES.length - 1 && (
                                    <View style={styles.dropdownDivider} />
                                  )}
                                </React.Fragment>
                              );
                            })
                          : null}

                        {isDurationOpen
                          ? [30, 45, 60, 75, 90, 120].map((mins, idx) => {
                              const isSelected = formSessionTimeMins === mins;
                              return (
                                <React.Fragment key={mins}>
                                  <TouchableOpacity
                                    style={[
                                      styles.durationOptionRow,
                                      isSelected && styles.durationOptionRowActive,
                                    ]}
                                    onPress={() => {
                                      setFormSessionTimeMins(mins);
                                      setIsDurationOpen(false);
                                    }}
                                    activeOpacity={0.75}
                                  >
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                      <Text
                                        style={[
                                          styles.durationOptionText,
                                          isSelected && styles.durationOptionTextActive,
                                        ]}
                                      >
                                        {mins} dakika
                                      </Text>
                                      {mins === 60 && (
                                        <View style={styles.recBadge}>
                                          <Text style={styles.recBadgeText}>Önerilen</Text>
                                        </View>
                                      )}
                                    </View>
                                    {isSelected && <CheckCircleFill size={16} color={colors.cyan} />}
                                  </TouchableOpacity>
                                  {idx < 5 && <View style={styles.dropdownDivider} />}
                                </React.Fragment>
                              );
                            })
                          : null}
                      </ScrollView>
                    </View>
                  </>
                ) : null}
              </View>
            </KeyboardAvoidingView>
            <TopNeonToast
              visible={toastState.visible}
              title={toastState.title}
              message={toastState.message}
              tone={toastState.tone}
              onDismiss={dismissToast}
            />
          </View>
        </Modal>
      ) : null}

      <TopNeonToast
        visible={toastState.visible && !isEditModalVisible}
        title={toastState.title}
        message={toastState.message}
        tone={toastState.tone}
        onDismiss={dismissToast}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  headerCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.3,
  },
  headerRightSpacer: {
    width: 40,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 36,
  },
  topUserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D1222',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 2,
  },
  topAvatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  topAvatarText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  topAvatarImage: {
    width: '100%',
    height: '100%',
  },
  topUserInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  topNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topUsername: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  topEmail: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  topCardEditBtn: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textDim,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 18,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  cardBox: {
    backgroundColor: '#0D1222',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  combinedInfoCard: {
    backgroundColor: '#0D1222',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 14,
  },
  innerSectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.textDim,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  innerSectionTitleNoMargin: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.textDim,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  innerSectionDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginTop: 14,
    marginBottom: 14,
  },
  innerSectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  inlineMeasurementDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  inlineMeasurementDateText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.textDim,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  leftInfoWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  roundIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  purpleRoundIcon: {
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  cyanRoundIcon: {
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  emeraldRoundIcon: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  amberRoundIcon: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  rowValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  rowDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginVertical: 10,
  },
  trendChartCard: {
    backgroundColor: '#0D1222',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderRadius: 18,
    padding: 15,
    marginBottom: 10,
  },
  trendChartHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  trendChartTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  trendChartTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  trendChartSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: 2,
  },
  periodPickerWrap: {
    position: 'relative',
    zIndex: 50,
  },
  periodSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(192, 132, 252, 0.12)',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.35)',
  },
  periodSelectBtnActive: {
    backgroundColor: 'rgba(192, 132, 252, 0.22)',
    borderColor: '#C084FC',
  },
  periodSelectBtnText: {
    color: '#C084FC',
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  periodSelectChevron: {
    color: '#C084FC',
    fontSize: 10,
    fontWeight: '800',
    marginLeft: 2,
  },
  periodDropdownMenu: {
    position: 'absolute',
    top: 34,
    right: 0,
    backgroundColor: '#0F1528',
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(139, 92, 246, 0.45)',
    padding: 5,
    minWidth: 112,
    zIndex: 60,
  },
  periodDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  periodDropdownItemActive: {
    backgroundColor: 'rgba(192, 132, 252, 0.14)',
  },
  periodDropdownItemText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.textMuted,
  },
  periodDropdownItemTextActive: {
    color: '#DDD6FE',
    fontWeight: '800',
  },
  periodDropdownDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#C084FC',
  },
  metricSwitchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  metricSwitchCard: {
    flex: 1,
    backgroundColor: '#090D18',
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  metricSwitchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  metricSwitchLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.textMuted,
  },
  activeMetricDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  metricSwitchValRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 6,
  },
  metricSwitchVal: {
    fontSize: 15.5,
    fontWeight: '900',
  },
  metricSwitchSub: {
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.textDim,
  },
  trendChartCanvasWrap: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  trendYAxisCol: {
    width: 28,
    justifyContent: 'space-between',
    paddingVertical: 12,
    alignItems: 'flex-end',
  },
  trendAxisTickText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textDim,
  },
  trendSvgArea: {
    flex: 1,
    minWidth: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  trendXAxisRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 36,
    paddingRight: 4,
    marginTop: 2,
    marginBottom: 10,
  },
  trendXAxisText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.textDim,
  },
  trendChartFootNote: {
    fontSize: 11,
    color: colors.textDim,
    lineHeight: 16,
    textAlign: 'center',
  },
  twoColsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  analysisCardCol: {
    flex: 1,
    backgroundColor: '#0D1222',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    overflow: 'hidden',
  },
  analysisCompactTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 6,
  },
  analysisCompactLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  analysisIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analysisCardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.3,
  },
  analysisCardValue: {
    fontSize: 19,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: -0.3,
  },
  bmiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    borderRadius: 7,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    marginTop: 2,
    maxWidth: '100%',
  },
  bmrBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderColor: 'rgba(139, 92, 246, 0.28)',
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    marginTop: 2,
    maxWidth: '100%',
  },
  badgeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  bmiBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  bmrBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.purpleLight,
    letterSpacing: 0.2,
  },
  autoNoteText: {
    fontSize: 11.5,
    color: colors.textDim,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  centerModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 5, 12, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  centerModalWrap: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
  },
  centerModalCard: {
    position: 'relative',
    overflow: 'hidden',
    width: '100%',
    maxHeight: Dimensions.get('window').height * 0.84,
    backgroundColor: '#0C101C',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.4)',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
  },
  modalScrollWrap: {
    flexShrink: 1,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  modalHeaderIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.purpleBg,
    borderWidth: 1.5,
    borderColor: colors.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  modalDesc: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    lineHeight: 16,
  },
  modalSubheading: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textDim,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 10,
    marginBottom: 8,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 10,
  },
  genderCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  genderCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 8,
    width: '100%',
  },
  genderText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  metricInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricInputCol: {
    flex: 1,
    minWidth: 0,
  },
  inputLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 6,
  },
  inputNeonDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
  },
  labelUnit: {
    fontSize: 9.5,
    color: colors.textDim,
    fontWeight: '400',
  },
  metricTextInput: {
    backgroundColor: colors.itemBg,
    borderRadius: 13,
    paddingVertical: 10,
    paddingHorizontal: 2,
    color: colors.text,
    fontSize: 15.5,
    fontWeight: '800',
    borderWidth: 1.5,
    textAlign: 'center',
  },
  inputAmber: {
    borderColor: 'rgba(245, 158, 11, 0.35)',
    backgroundColor: 'rgba(245, 158, 11, 0.05)',
  },
  inputCyan: {
    borderColor: 'rgba(56, 189, 248, 0.35)',
    backgroundColor: 'rgba(56, 189, 248, 0.05)',
  },
  inputEmerald: {
    borderColor: 'rgba(16, 185, 129, 0.35)',
    backgroundColor: 'rgba(16, 185, 129, 0.05)',
  },
  inputPurple: {
    borderColor: 'rgba(168, 85, 247, 0.35)',
    backgroundColor: 'rgba(168, 85, 247, 0.05)',
  },
  /* ─── Antrenman Tercihleri & Seçiciler ─── */
  prefTwoColsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  prefBoxCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#101524',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  prefBoxColActive: {
    borderColor: colors.cyan,
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
  },
  prefBoxLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 4,
  },
  prefBoxValue: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  dropdownOverlayBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(4, 7, 15, 0.62)',
    zIndex: 20,
  },
  overlayDropdownCard: {
    position: 'absolute',
    left: 14,
    right: 14,
    maxHeight: 225,
    zIndex: 30,
    backgroundColor: '#11182C',
    borderWidth: 1.5,
    borderColor: 'rgba(56, 189, 248, 0.5)',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 8,
    overflow: 'hidden',
  },
  overlayDropdownScroll: {
    maxHeight: 175,
  },
  dropdownFloatingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: 4,
  },
  dropdownHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.cyan,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: 2,
  },
  dropdownMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  dropdownMenuItemActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
  },
  dropdownMenuTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  dropdownMenuDesc: {
    fontSize: 10.5,
    color: colors.textMuted,
    marginTop: 1,
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginVertical: 1,
  },
  weeklyGoalLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.purpleLight,
    marginTop: 14,
    marginBottom: 10,
  },
  weeklyDaysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayPillBtn: {
    flex: 1,
    height: 44,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPillBtnPurpleActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1.5,
    borderColor: '#A855F7',
  },
  dayPillText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#94A3B8',
  },
  dayPillTextPurpleActive: {
    color: '#C084FC',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 0.3,
  },
  durationOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  durationOptionRowActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
  },
  durationOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  durationOptionTextActive: {
    fontWeight: '800',
    color: colors.cyan,
  },
  recBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  recBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.emeraldLight,
  },
  durationTriggerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#101524',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  durationTriggerCardActive: {
    borderColor: colors.cyan,
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
  },
  durationTriggerLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 2,
  },
  durationTriggerValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    flexWrap: 'wrap',
  },
  durationTriggerMainVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  durationTriggerHint: {
    fontSize: 11,
    fontStyle: 'italic',
    color: colors.textDim,
  },

  /* ─── Aksiyon Butonları (Temizle & Kaydet - Şık Transparan Neon Stili) ─── */
  modalActionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 22,
    marginBottom: 10,
  },
  neonCloseBtn: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    backgroundColor: 'rgba(148, 163, 184, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonCloseBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.3,
  },
  neonSaveBtn: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.6)',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonSaveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.3,
  },
});
