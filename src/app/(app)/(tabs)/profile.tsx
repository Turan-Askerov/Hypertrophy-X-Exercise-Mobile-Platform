import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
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
import Svg, { Path, Circle, Rect } from 'react-native-svg';

import { authApi } from '@/api/auth';
import { useAuth } from '@/auth/auth-provider';
import { ProfileAvatarViewerModal } from '@/components/profile/profile-avatar-viewer-modal';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AccountDeletedModal, AppNoticeModal, ConfirmDialog } from '@/components/ui/alert-panels';
import { ModernSwitch } from '@/components/ui/modern-switch';
import { Skeleton } from '@/components/ui/skeleton';
import { TopNeonToast, type TopNeonToastTone } from '@/components/ui/top-neon-toast';
import { Spacing } from '@/constants/theme';
import { useExercises } from '@/hooks/use-exercises';
import { useExpertData } from '@/hooks/use-expert';
import { useUser } from '@/hooks/use-user';
import { useWorkouts } from '@/hooks/use-workouts';
import { useFeedback } from '@/providers/feedback-provider';
import { calculateRpgState } from '@/lib/rpg';
import { formatTrDate } from '@/lib/rpe';
import { getUserErrorInfo, getUserErrorMessage } from '@/lib/user-error';

// ─── Renk Token'ları (Geçmiş & Beslenme Sayfaları ile Birebir Uyumlu Cyber Dark) ───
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

  // Mor / Vurgu (Cyber Dark / Neon Violet)
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleDark: '#7C3AED',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(139, 92, 246, 0.35)',

  // Ağırlık / Başarı (Yeşil / Emerald)
  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.35)',

  // RIR / Rozet (Amber / Turuncu)
  amber: '#F59E0B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.12)',
  amberBorder: 'rgba(245, 158, 11, 0.3)',

  // Cyan / Tekrar
  cyan: '#38BDF8',
  cyanBg: 'rgba(56, 189, 248, 0.12)',
  cyanBorder: 'rgba(56, 189, 248, 0.3)',

  // Rose / Pembe
  rose: '#FB7185',
  roseBg: 'rgba(251, 113, 133, 0.12)',
  roseBorder: 'rgba(251, 113, 133, 0.3)',

  // Hata / Eylemler
  danger: '#EF4444',
  dangerBg: 'rgba(239, 68, 68, 0.12)',
  dangerBorder: 'rgba(239, 68, 68, 0.35)',

  // Modal Sheet
  modalSheetBg: '#0F1424',
  modalHandle: '#334155',
};

// ─── SVG İkonları ───

function BackIcon({ color = colors.text, size = 20 }: { color?: string; size?: number }) {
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
        d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
      />
    </Svg>
  );
}

function ChevronRightIcon({ color = colors.textDim, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
    </Svg>
  );
}

function UserIcon({ color = colors.purpleLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </Svg>
  );
}

function BellIcon({ color = colors.purpleLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
      />
    </Svg>
  );
}

function SoundIcon({ color = colors.emeraldLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M11 5L6 9H2v6h4l5 4V5z"
      />
    </Svg>
  );
}

function TrophyIcon({ color = colors.amberLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 21h8m-4-4v4M5 4h14v4a7 7 0 01-14 0V4z" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 6H3a2 2 0 00-2 2v1a4 4 0 004 4h0m14-7h2a2 2 0 012 2v1a4 4 0 01-4 4h0" />
    </Svg>
  );
}

function ExpertPulseIcon({ color = colors.emeraldLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M3 12h4l3-7 4 14 3-7h4"
      />
    </Svg>
  );
}

function DumbbellIcon({ color = colors.cyan, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 5v14M18 5v14M2 9v6M22 9v6M6 12h12" />
    </Svg>
  );
}

function ScaleIcon({ color = colors.purpleLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 6l9-4 9 4M12 2v20M5 18h14M6 18l-3-7h6l-3 7zm12 0l-3-7h6l-3 7z" />
    </Svg>
  );
}

function RulerIcon({ color = colors.cyan, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="2" y="7" width="20" height="10" rx="2" strokeWidth="2" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 7v4M10 7v3M14 7v4M18 7v3" />
    </Svg>
  );
}

function GlobeIcon({ color = colors.cyan, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="10" strokeWidth="2" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
    </Svg>
  );
}

function MoonIcon({ color = colors.amberLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
      />
    </Svg>
  );
}

function SunIcon({ color = colors.amberLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="5" strokeWidth="2" />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
      />
    </Svg>
  );
}

function SystemThemeIcon({ color = colors.cyan, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="5" y="2" width="14" height="20" rx="3" strokeWidth="2" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01" />
    </Svg>
  );
}

function ThemePaletteIcon({ color = colors.purpleLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
      />
    </Svg>
  );
}

function MailIcon({ color = colors.purpleLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="3" y="5" width="18" height="14" rx="2" strokeWidth="2" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7l9 6 9-6" />
    </Svg>
  );
}

function InfoIcon({ color = colors.textDim, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="10" strokeWidth="2" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 16v-4m0-4h.01" />
    </Svg>
  );
}

function ShieldIcon({ color = colors.emeraldLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </Svg>
  );
}

function LogoutIcon({ color = colors.amberLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </Svg>
  );
}

function TrashIcon({ color = colors.danger, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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

function SummaryFlameIcon({ color = '#34D399', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"
      />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M9.879 16.121A3 3 0 1012.015 11L11 14H9.879z"
      />
    </Svg>
  );
}

function TrendingUpIcon({ color = '#C084FC', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.4"
        d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
      />
    </Svg>
  );
}

function CheckCircleFill({ size = 20, color = colors.purpleLight }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" fill={color} />
      <Path stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="M8 12l2.5 2.5L16 9" />
    </Svg>
  );
}

function RadioUnchecked({ size = 20, color = 'rgba(255, 255, 255, 0.2)' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" />
    </Svg>
  );
}

function SeedlingIcon({ size = 20, color = colors.emeraldLight }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 22V12m0 0a5 5 0 015-5h2a5 5 0 01-5 5zm0 0a5 5 0 00-5-5H5a5 5 0 005 5z" />
    </Svg>
  );
}

function LightningIcon({ size = 20, color = colors.purpleLight }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </Svg>
  );
}

function MuscleIcon({ size = 20, color = colors.purpleLight }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 19v-2a4 4 0 014-4h8a4 4 0 014 4v2M12 3a4 4 0 100 8 4 4 0 000-8z" />
    </Svg>
  );
}

function FlameIcon({ size = 20, color = colors.danger }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </Svg>
  );
}

function BoltIcon({ size = 20, color = colors.cyan }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
    </Svg>
  );
}

// ─── Sabit Seçenekler ───

const FITNESS_LEVELS = [
  {
    key: 'Beginner',
    title: 'Başlangıç Seviyesi',
    badge: '0 - 1 Yıl',
    desc: 'Temel bileşik hareket kalıpları, form stabilitesi ve nöromüsküler adaptasyon.',
    icon: SeedlingIcon,
    accent: colors.emeraldLight,
  },
  {
    key: 'Intermediate',
    title: 'Orta Seviye',
    badge: '1 - 3 Yıl',
    desc: 'Aşamalı aşırı yüklenme (progressive overload), hacim döngüleri ve hipertrofi.',
    icon: LightningIcon,
    accent: colors.purpleLight,
  },
  {
    key: 'Advanced',
    title: 'İleri Seviye (Elite)',
    badge: '3+ Yıl',
    desc: 'Yüksek yoğunluklu setler, RPE/RIR hassasiyeti, plato aşımı ve mikro döngüler.',
    icon: TrophyIcon,
    accent: colors.amberLight,
  },
] as const;

const GOAL_OPTIONS = [
  {
    key: 'hypertrophy',
    title: 'Kas Odaklı (Hipertrofi)',
    badge: 'Lif Büyümesi',
    desc: 'Mekanik gerilim ve metabolik stres ile hedef kas lifi mikroyırtığı ve optimum büyüme.',
    icon: MuscleIcon,
    accent: colors.purpleLight,
  },
  {
    key: 'bulk',
    title: 'Hacim & Kütle (Bulk)',
    badge: 'MAV Hacim',
    desc: 'Kontrollü kalori fazlası ve maksimum hipertrofi hacmi ile net kas kütlesi inşası.',
    icon: DumbbellIcon,
    accent: colors.cyan,
  },
  {
    key: 'cut',
    title: 'Definasyon & Yağ Yakımı (Cut)',
    badge: 'MEV Yağ Yakımı',
    desc: 'Kalori açığında kas kütlesini azami seviyede koruyan minimum etkili hacim.',
    icon: FlameIcon,
    accent: colors.danger,
  },
  {
    key: 'strength',
    title: 'Maksimal Güç (Kuvvet)',
    badge: '1RM & MSS',
    desc: 'Düşük tekrar, yüksek yoğunluklu nöromüsküler patlayıcı kuvvet adaptasyonu.',
    icon: BoltIcon,
    accent: colors.cyan,
  },
  {
    key: 'maintain',
    title: 'Form Koruma & Rekomp',
    badge: 'MV Denge',
    desc: 'Yorulma birikimi olmadan mevcut kas kütlesini koruma ve metabolik zindelik.',
    icon: ShieldIcon,
    accent: colors.emeraldLight,
  },
] as const;

// RPG & XP hesaplaması Web ile 1:1 uyumlu ortak `src/lib/rpg.ts` modülüne taşındı.
// Gelecek planı (Seçenek 2 — Backend API merkezileştirme) notu `src/lib/rpg.ts` ve `docs/` altındadır.

function normalizeFitnessLevel(raw?: string | null): string {
  if (!raw) return 'Intermediate';
  const l = raw.toLowerCase();
  if (l.includes('adv') || l.includes('ileri')) return 'Advanced';
  if (l.includes('inter') || l.includes('orta')) return 'Intermediate';
  if (l.includes('beg') || l.includes('başlangıç') || l.includes('baslangic')) return 'Beginner';
  return 'Intermediate';
}

function normalizeGoal(raw?: string | null): string {
  if (!raw) return 'hypertrophy';
  const g = raw.toLowerCase();
  if (g.includes('hypertrophy') || g.includes('kas')) return 'hypertrophy';
  if (g.includes('bulk') || g.includes('kilo alma')) return 'bulk';
  if (g.includes('cut') || g.includes('yağ') || g.includes('yag')) return 'cut';
  if (g.includes('strength') || g.includes('güç') || g.includes('guc')) return 'strength';
  if (g.includes('maintain') || g.includes('koruma')) return 'maintain';
  return g;
}

// ─── Ayar Satırı Bileşeni (Görseldeki Yuvarlatılmış Pill Tasarımı) ───

type SettingItemProps = {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  valueBadge?: string;
  onPress?: () => void;
  destructive?: boolean;
  rightElement?: React.ReactNode;
};

function SettingItem({
  icon,
  title,
  subtitle,
  valueBadge,
  onPress,
  destructive = false,
  rightElement,
}: SettingItemProps) {
  return (
    <TouchableOpacity
      style={[styles.itemContainer, destructive && styles.destructiveItemContainer]}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={styles.itemLeft}>
        <View style={[styles.iconWrapper, destructive && styles.destructiveIconWrapper]}>
          {icon}
        </View>
        <View style={styles.textWrapper}>
          <Text style={[styles.itemTitle, destructive && styles.destructiveTitle]}>
            {title}
          </Text>
          {subtitle ? <Text style={styles.itemSubtitle}>{subtitle}</Text> : null}
        </View>
      </View>

      <View style={styles.itemRight}>
        {rightElement ? (
          rightElement
        ) : (
          <>
            {valueBadge ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{valueBadge}</Text>
              </View>
            ) : null}
            <ChevronRightIcon color={destructive ? '#ef4444' : '#64748b'} size={18} />
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ─── Otomatik Klavye Kaydırma Hesaplayıcı ───
function calculateAutoKeyboardShift(params: {
  keyboardScreenY?: number;
  keyboardHeight: number;
  containerLayoutY: number;
  containerHeight: number;
  sheetHeight: number;
  statusBarInset?: number;
}): number {
  const {
    keyboardScreenY = 0,
    keyboardHeight,
    containerLayoutY,
    containerHeight,
    sheetHeight,
    statusBarInset = 44,
  } = params;

  if (keyboardHeight <= 0) return 0;

  const screenH = Dimensions.get('screen').height;
  const windowH = Dimensions.get('window').height;
  const baseScreenHeight = Math.max(screenH, windowH);

  // 1. Android / Sistem adjustResize Kontrolü:
  const isAlreadyResizedBySystem = containerHeight <= baseScreenHeight - keyboardHeight * 0.7;
  if (isAlreadyResizedBySystem) {
    return 0;
  }

  // 2. Ekran Geometrisi:
  const actualKeyboardTop =
    keyboardScreenY > 0 && keyboardScreenY < baseScreenHeight
      ? keyboardScreenY
      : baseScreenHeight - keyboardHeight;

  const containerScreenBottom = containerLayoutY + containerHeight;
  const overlap = Math.max(0, containerScreenBottom - actualKeyboardTop);
  if (overlap <= 0) return 0;

  // 3. Tavan Güvenliği:
  const maxAllowedShift = Math.max(0, containerHeight - sheetHeight - statusBarInset);

  return Math.min(overlap, maxAllowedShift);
}

// ─── Sürüklenebilir Hakkında Alt Panosu ───
function AboutBottomSheetModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const estimatedSheetHeight = 360;
  const [sheetHeight, setSheetHeight] = useState(estimatedSheetHeight);

  const [translateY] = useState(() => new Animated.Value(estimatedSheetHeight));
  const [backdropAnim] = useState(() => new Animated.Value(0));

  const openSheet = useCallback(() => {
    translateY.setValue(sheetHeight || estimatedSheetHeight);
    backdropAnim.setValue(0);

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 24,
        mass: 0.8,
        stiffness: 220,
        restDisplacementThreshold: 0.1,
        restSpeedThreshold: 0.1,
        useNativeDriver: false,
      }),
    ]).start();
  }, [backdropAnim, estimatedSheetHeight, sheetHeight, translateY]);

  const closeSheet = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: sheetHeight || estimatedSheetHeight,
        duration: 220,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        useNativeDriver: false,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        onClose();
      }
    });
  }, [backdropAnim, estimatedSheetHeight, onClose, sheetHeight, translateY]);

  useEffect(() => {
    if (visible) {
      openSheet();
    }
  }, [visible, openSheet]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onPanResponderGrant: () => {
          translateY.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
            const fade = Math.max(0.2, 1 - gestureState.dy / (sheetHeight * 1.1));
            backdropAnim.setValue(fade);
          } else {
            translateY.setValue(gestureState.dy * 0.18);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldDismiss = gestureState.dy > 70 || gestureState.vy > 0.4;
          if (shouldDismiss) {
            closeSheet();
          } else {
            Animated.parallel([
              Animated.spring(translateY, {
                toValue: 0,
                damping: 22,
                mass: 0.8,
                stiffness: 240,
                useNativeDriver: false,
              }),
              Animated.timing(backdropAnim, {
                toValue: 1,
                duration: 160,
                easing: Easing.out(Easing.quad),
                useNativeDriver: false,
              }),
            ]).start();
          }
        },
      }),
    [backdropAnim, closeSheet, sheetHeight, translateY]
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeSheet}
      statusBarTranslucent
    >
      <View style={styles.modalRootContainer}>
        <Animated.View style={[styles.modalBackdrop, { opacity: backdropAnim }]}>
          <Pressable style={styles.modalBackdropTapInner} onPress={closeSheet} />
        </Animated.View>

        <Animated.View
          style={[
            styles.modalSheet,
            {
              transform: [{ translateY }],
            },
          ]}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - sheetHeight) > 2) {
              setSheetHeight(h);
            }
          }}
        >
          {/* Sürükleme Tutamaç Alanı */}
          <View {...panResponder.panHandlers} style={styles.modalDragHandleZone}>
            <View style={styles.modalHandle} />
          </View>

          {/* Başlık Satırı (Aynı zamanda sürüklenebilir) */}
          <View style={styles.modalHeaderRow}>
            <View {...panResponder.panHandlers} style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>Hypertrophy-X Hakkında</Text>
              <Text style={styles.modalDesc}>
                Aşağı sürükleyerek kapatabilirsiniz
              </Text>
            </View>
          </View>

          <Text style={{ fontSize: 13, color: colors.textMuted, lineHeight: 18, marginBottom: 14 }}>
            Hipertrofi odaklı bilimsel antrenman, RIR/RPE takibi, progresif aşırı yükleme ve hacim optimizasyon platformu.
          </Text>

          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Sürüm</Text>
            <Text style={styles.aboutVal}>v4.0.0 (Production)</Text>
          </View>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Framework</Text>
            <Text style={styles.aboutVal}>Expo SDK 58 / React Native</Text>
          </View>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Geliştirici</Text>
            <Text style={styles.aboutVal}>Turan Asgarlı</Text>
          </View>

          <View style={styles.sheetBottomExtension} pointerEvents="none" />
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Modern & Sürüklenebilir Tema Tercihi Alt Panosu ───
function ThemeBottomSheetModal({
  visible,
  onClose,
  currentTheme,
  onSelectTheme,
}: {
  visible: boolean;
  onClose: () => void;
  currentTheme: 'Koyu' | 'Açık' | 'Sistem';
  onSelectTheme: (theme: 'Koyu' | 'Açık' | 'Sistem') => void;
}) {
  const estimatedSheetHeight = 490;
  const [sheetHeight, setSheetHeight] = useState(estimatedSheetHeight);
  const [containerHeight, setContainerHeight] = useState(0);
  const [containerLayoutY, setContainerLayoutY] = useState(0);

  const [translateY] = useState(() => new Animated.Value(estimatedSheetHeight));
  const [backdropAnim] = useState(() => new Animated.Value(0));
  const [keyboardShiftAnim] = useState(() => new Animated.Value(0));

  const openSheet = useCallback(() => {
    translateY.setValue(sheetHeight || estimatedSheetHeight);
    backdropAnim.setValue(0);
    keyboardShiftAnim.setValue(0);

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 24,
        mass: 0.8,
        stiffness: 220,
        restDisplacementThreshold: 0.1,
        restSpeedThreshold: 0.1,
        useNativeDriver: false,
      }),
    ]).start();
  }, [backdropAnim, estimatedSheetHeight, keyboardShiftAnim, sheetHeight, translateY]);

  const closeSheet = useCallback(() => {
    Keyboard.dismiss();
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: sheetHeight || estimatedSheetHeight,
        duration: 220,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        useNativeDriver: false,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        onClose();
      }
    });
  }, [backdropAnim, estimatedSheetHeight, keyboardShiftAnim, onClose, sheetHeight, translateY]);

  useEffect(() => {
    if (visible) {
      openSheet();
    }
  }, [visible, openSheet]);

  // Klavye Dinamik Takipçi & Otomatik Hesaplama (Klavye Açıldığında Panoyu Klavyenin Üzerine Taşır)
  useEffect(() => {
    if (!visible) {
      keyboardShiftAnim.setValue(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: any) => {
      const kHeight = e?.endCoordinates?.height || 0;
      const kScreenY = e?.endCoordinates?.screenY;
      const duration = e?.duration || 220;

      const targetShift = calculateAutoKeyboardShift({
        keyboardScreenY: kScreenY,
        keyboardHeight: kHeight,
        containerLayoutY,
        containerHeight,
        sheetHeight,
        statusBarInset: 44,
      });

      Animated.timing(keyboardShiftAnim, {
        toValue: targetShift,
        duration: Math.max(160, duration),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const onHide = (e: any) => {
      const duration = e?.duration || 200;
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: Math.max(140, duration),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);

    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [containerHeight, containerLayoutY, keyboardShiftAnim, sheetHeight, visible]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onPanResponderGrant: () => {
          translateY.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
            const fade = Math.max(0.2, 1 - gestureState.dy / (sheetHeight * 1.1));
            backdropAnim.setValue(fade);
          } else {
            translateY.setValue(gestureState.dy * 0.18);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldDismiss = gestureState.dy > 70 || gestureState.vy > 0.4;
          if (shouldDismiss) {
            closeSheet();
          } else {
            Animated.parallel([
              Animated.spring(translateY, {
                toValue: 0,
                damping: 22,
                mass: 0.8,
                stiffness: 240,
                useNativeDriver: false,
              }),
              Animated.timing(backdropAnim, {
                toValue: 1,
                duration: 160,
                easing: Easing.out(Easing.quad),
                useNativeDriver: false,
              }),
            ]).start();
          }
        },
      }),
    [backdropAnim, closeSheet, sheetHeight, translateY]
  );

  const themeOptions: {
    id: 'Koyu' | 'Açık' | 'Sistem';
    title: string;
    subtitle: string;
    badge?: string;
    badgeBg?: string;
    badgeBorder?: string;
    badgeColor?: string;
    icon: () => React.ReactNode;
    iconBg: string;
    iconBorder: string;
    preview: () => React.ReactNode;
  }[] = [
    {
      id: 'Koyu',
      title: 'Koyu Tema',
      subtitle: 'OLED derin siyahı & neon mor vurgular',
      badge: 'Tavsiye Edilen',
      badgeBg: 'rgba(139, 92, 246, 0.14)',
      badgeBorder: 'rgba(139, 92, 246, 0.4)',
      badgeColor: colors.purpleLight,
      iconBg: colors.purpleBg,
      iconBorder: colors.purpleBorder,
      icon: () => <MoonIcon color={colors.purpleLight} size={22} />,
      preview: () => (
        <View style={themeModalStyles.previewDarkBox}>
          <View style={themeModalStyles.previewDarkHeader} />
          <View style={themeModalStyles.previewDarkLine1} />
          <View style={themeModalStyles.previewDarkLine2} />
        </View>
      ),
    },
    {
      id: 'Açık',
      title: 'Açık Tema',
      subtitle: 'Yüksek aydınlıkta maksimum netlik ve kontrast',
      badge: 'Yüksek Kontrast',
      badgeBg: 'rgba(245, 158, 11, 0.14)',
      badgeBorder: 'rgba(245, 158, 11, 0.35)',
      badgeColor: colors.amberLight,
      iconBg: 'rgba(245, 158, 11, 0.12)',
      iconBorder: 'rgba(245, 158, 11, 0.35)',
      icon: () => <SunIcon color={colors.amberLight} size={22} />,
      preview: () => (
        <View style={themeModalStyles.previewLightBox}>
          <View style={themeModalStyles.previewLightHeader} />
          <View style={themeModalStyles.previewLightLine1} />
          <View style={themeModalStyles.previewLightLine2} />
        </View>
      ),
    },
    {
      id: 'Sistem',
      title: 'Sistem Teması',
      subtitle: 'Cihaz ayarlarınızla otomatik senkronize olur',
      badge: 'Otomatik',
      badgeBg: 'rgba(56, 189, 248, 0.12)',
      badgeBorder: 'rgba(56, 189, 248, 0.35)',
      badgeColor: colors.cyan,
      iconBg: colors.cyanBg,
      iconBorder: colors.cyanBorder,
      icon: () => <SystemThemeIcon color={colors.cyan} size={22} />,
      preview: () => (
        <View style={themeModalStyles.previewSplitBox}>
          <View style={themeModalStyles.previewSplitLeft}>
            <View style={themeModalStyles.previewDarkHeader} />
            <View style={themeModalStyles.previewDarkLine1} />
          </View>
          <View style={themeModalStyles.previewSplitRight}>
            <View style={themeModalStyles.previewLightHeader} />
            <View style={themeModalStyles.previewLightLine1} />
          </View>
        </View>
      ),
    },
  ];

  const handleSelect = (id: 'Koyu' | 'Açık' | 'Sistem') => {
    onSelectTheme(id);
    setTimeout(() => {
      closeSheet();
    }, 180);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeSheet}
      statusBarTranslucent
    >
      <View
        style={styles.modalRootContainer}
        onLayout={(e) => {
          const { y, height } = e.nativeEvent.layout;
          setContainerLayoutY(y);
          setContainerHeight(height);
        }}
      >
        <Animated.View style={[styles.modalBackdrop, { opacity: backdropAnim }]}>
          <Pressable style={styles.modalBackdropTapInner} onPress={closeSheet} />
        </Animated.View>

        <Animated.View
          style={[
            styles.modalSheet,
            {
              transform: [
                {
                  translateY: Animated.subtract(translateY, keyboardShiftAnim),
                },
              ],
            },
          ]}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - sheetHeight) > 2) {
              setSheetHeight(h);
            }
          }}
        >
          {/* Sürükleme Tutamaç Alanı */}
          <View {...panResponder.panHandlers} style={styles.modalDragHandleZone}>
            <View style={styles.modalHandle} />
          </View>

          {/* Başlık Satırı */}
          <View style={styles.modalHeaderRow}>
            <View {...panResponder.panHandlers} style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ThemePaletteIcon size={20} color={colors.purpleLight} />
                <Text style={styles.modalTitle}>Tema Tercihi</Text>
              </View>
              <Text style={styles.modalDesc}>
                Uygulama arayüzünün görsel görünümünü seçin
              </Text>
            </View>
          </View>

          {/* Tema Seçenek Kartları */}
          <View style={{ gap: 10, marginTop: 4, marginBottom: 14 }}>
            {themeOptions.map((opt) => {
              const isSelected = currentTheme === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[
                    themeModalStyles.themeCard,
                    isSelected && themeModalStyles.themeCardSelected,
                  ]}
                  onPress={() => handleSelect(opt.id)}
                  activeOpacity={0.75}
                >
                  {/* İkon */}
                  <View
                    style={[
                      themeModalStyles.themeIconBox,
                      { backgroundColor: opt.iconBg, borderColor: opt.iconBorder },
                    ]}
                  >
                    {opt.icon()}
                  </View>

                  {/* Metinler */}
                  <View style={themeModalStyles.themeInfoCol}>
                    <View style={themeModalStyles.themeTitleRow}>
                      <Text style={themeModalStyles.themeTitle}>{opt.title}</Text>
                      {opt.badge ? (
                        <View
                          style={[
                            themeModalStyles.themeBadge,
                            {
                              backgroundColor: opt.badgeBg,
                              borderColor: opt.badgeBorder,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              themeModalStyles.themeBadgeText,
                              { color: opt.badgeColor },
                            ]}
                          >
                            {opt.badge}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={themeModalStyles.themeSubtitle} numberOfLines={2}>
                      {opt.subtitle}
                    </Text>
                  </View>

                  {/* Mini Önizleme Maketi */}
                  <View style={themeModalStyles.previewContainer}>
                    {opt.preview()}
                  </View>

                  {/* Radio Çemberi */}
                  <View
                    style={[
                      themeModalStyles.radioOuter,
                      isSelected && themeModalStyles.radioOuterSelected,
                    ]}
                  >
                    {isSelected ? <View style={themeModalStyles.radioInner} /> : null}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Alt Bilgi İpucu Kutusu */}
          <View style={themeModalStyles.tipBox}>
            <Text style={themeModalStyles.tipIcon}>💡</Text>
            <Text style={themeModalStyles.tipText}>
              {"Cyber Dark teması AMOLED ekranlarda %30'a kadar pil tasarrufu sağlar ve antrenman sırasında odaklanmanızı artırır."}
            </Text>
          </View>

          <View style={styles.sheetBottomExtension} pointerEvents="none" />
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Modern & Sürüklenebilir Birim Tercihleri Alt Panosu ───
function UnitsBottomSheetModal({
  visible,
  onClose,
  weightUnit,
  bodyMeasurementUnit,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  weightUnit: 'kg' | 'lbs';
  bodyMeasurementUnit: 'cm' | 'in';
  onSave: (units: {
    weight: 'kg' | 'lbs';
    body: 'cm' | 'in';
  }) => void;
}) {
  const estimatedSheetHeight = 310;
  const [sheetHeight, setSheetHeight] = useState(estimatedSheetHeight);
  const [containerHeight, setContainerHeight] = useState(0);
  const [containerLayoutY, setContainerLayoutY] = useState(0);

  // Yerel seçim state'leri
  const [selectedWeight, setSelectedWeight] = useState<'kg' | 'lbs'>(weightUnit);
  const [selectedBody, setSelectedBody] = useState<'cm' | 'in'>(bodyMeasurementUnit);

  const [translateY] = useState(() => new Animated.Value(estimatedSheetHeight));
  const [backdropAnim] = useState(() => new Animated.Value(0));
  const [keyboardShiftAnim] = useState(() => new Animated.Value(0));


  const openSheet = useCallback(() => {
    translateY.setValue(sheetHeight || estimatedSheetHeight);
    backdropAnim.setValue(0);
    keyboardShiftAnim.setValue(0);

    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 24,
        mass: 0.8,
        stiffness: 220,
        restDisplacementThreshold: 0.1,
        restSpeedThreshold: 0.1,
        useNativeDriver: false,
      }),
    ]).start();
  }, [backdropAnim, estimatedSheetHeight, keyboardShiftAnim, sheetHeight, translateY]);

  const closeSheet = useCallback(() => {
    Keyboard.dismiss();
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: sheetHeight || estimatedSheetHeight,
        duration: 220,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        useNativeDriver: false,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        onClose();
      }
    });
  }, [backdropAnim, estimatedSheetHeight, keyboardShiftAnim, onClose, sheetHeight, translateY]);

  useEffect(() => {
    if (visible) {
      openSheet();
    }
  }, [visible, openSheet]);

  // Klavye Dinamik Takipçi & Otomatik Hesaplama
  useEffect(() => {
    if (!visible) {
      keyboardShiftAnim.setValue(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (e: any) => {
      const kHeight = e?.endCoordinates?.height || 0;
      const kScreenY = e?.endCoordinates?.screenY;
      const duration = e?.duration || 220;

      const targetShift = calculateAutoKeyboardShift({
        keyboardScreenY: kScreenY,
        keyboardHeight: kHeight,
        containerLayoutY,
        containerHeight,
        sheetHeight,
        statusBarInset: 44,
      });

      Animated.timing(keyboardShiftAnim, {
        toValue: targetShift,
        duration: Math.max(160, duration),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const onHide = (e: any) => {
      const duration = e?.duration || 200;
      Animated.timing(keyboardShiftAnim, {
        toValue: 0,
        duration: Math.max(140, duration),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);

    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [containerHeight, containerLayoutY, keyboardShiftAnim, sheetHeight, visible]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onPanResponderGrant: () => {
          translateY.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
            const fade = Math.max(0.2, 1 - gestureState.dy / (sheetHeight * 1.1));
            backdropAnim.setValue(fade);
          } else {
            translateY.setValue(gestureState.dy * 0.18);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldDismiss = gestureState.dy > 70 || gestureState.vy > 0.4;
          if (shouldDismiss) {
            closeSheet();
          } else {
            Animated.parallel([
              Animated.spring(translateY, {
                toValue: 0,
                damping: 22,
                mass: 0.8,
                stiffness: 240,
                useNativeDriver: false,
              }),
              Animated.timing(backdropAnim, {
                toValue: 1,
                duration: 160,
                easing: Easing.out(Easing.quad),
                useNativeDriver: false,
              }),
            ]).start();
          }
        },
      }),
    [backdropAnim, closeSheet, sheetHeight, translateY]
  );

  const handleSave = () => {
    onSave({
      weight: selectedWeight,
      body: selectedBody,
    });
    closeSheet();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeSheet}
      statusBarTranslucent
    >
      <View
        style={styles.modalRootContainer}
        onLayout={(e) => {
          const { y, height } = e.nativeEvent.layout;
          setContainerLayoutY(y);
          setContainerHeight(height);
        }}
      >
        <Animated.View style={[styles.modalBackdrop, { opacity: backdropAnim }]}>
          <Pressable style={styles.modalBackdropTapInner} onPress={closeSheet} />
        </Animated.View>

        <Animated.View
          style={[
            styles.modalSheet,
            {
              transform: [
                {
                  translateY: Animated.subtract(translateY, keyboardShiftAnim),
                },
              ],
            },
          ]}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - sheetHeight) > 2) {
              setSheetHeight(h);
            }
          }}
        >
          {/* Sürükleme Tutamaç Alanı */}
          <View {...panResponder.panHandlers} style={styles.modalDragHandleZone}>
            <View style={styles.modalHandle} />
          </View>

          {/* Başlık Satırı */}
          <View style={styles.modalHeaderRow}>
            <View {...panResponder.panHandlers} style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <ScaleIcon size={20} color={colors.purpleLight} />
                <Text style={styles.modalTitle}>Birim Tercihleri</Text>
              </View>
              <Text style={styles.modalDesc}>
                Ağırlık ve vücut ölçüleri formatını seçin
              </Text>
            </View>
          </View>

          <View style={{ gap: 14, marginVertical: 6 }}>
            {/* 1. BÖLÜM: AĞIRLIK BİRİMİ */}
            <View style={unitsModalStyles.groupBlock}>
              <View style={unitsModalStyles.groupHeader}>
                <DumbbellIcon size={14} color={colors.amberLight} />
                <Text style={unitsModalStyles.groupTitle}>AĞIRLIK BİRİMİ</Text>
              </View>
              <View style={unitsModalStyles.optionsRow}>
                <TouchableOpacity
                  style={[
                    unitsModalStyles.unitBtn,
                    selectedWeight === 'kg' && unitsModalStyles.unitBtnSelected,
                  ]}
                  onPress={() => setSelectedWeight('kg')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      unitsModalStyles.unitBtnSymbol,
                      selectedWeight === 'kg' && unitsModalStyles.unitBtnSymbolSelected,
                    ]}
                  >
                    kg
                  </Text>
                  <Text
                    style={[
                      unitsModalStyles.unitBtnName,
                      selectedWeight === 'kg' && unitsModalStyles.unitBtnNameSelected,
                    ]}
                  >
                    Kilogram
                  </Text>
                  {selectedWeight === 'kg' ? (
                    <Text style={unitsModalStyles.unitBtnCheck}>✓</Text>
                  ) : null}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    unitsModalStyles.unitBtn,
                    selectedWeight === 'lbs' && unitsModalStyles.unitBtnSelected,
                  ]}
                  onPress={() => setSelectedWeight('lbs')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      unitsModalStyles.unitBtnSymbol,
                      selectedWeight === 'lbs' && unitsModalStyles.unitBtnSymbolSelected,
                    ]}
                  >
                    lbs
                  </Text>
                  <Text
                    style={[
                      unitsModalStyles.unitBtnName,
                      selectedWeight === 'lbs' && unitsModalStyles.unitBtnNameSelected,
                    ]}
                  >
                    Pound
                  </Text>
                  {selectedWeight === 'lbs' ? (
                    <Text style={unitsModalStyles.unitBtnCheck}>✓</Text>
                  ) : null}
                </TouchableOpacity>
              </View>
            </View>

            {/* 2. BÖLÜM: VÜCUT ÖLÇÜLERİ */}
            <View style={unitsModalStyles.groupBlock}>
              <View style={unitsModalStyles.groupHeader}>
                <RulerIcon size={14} color={colors.cyan} />
                <Text style={unitsModalStyles.groupTitle}>VÜCUT ÖLÇÜLERİ</Text>
              </View>
              <View style={unitsModalStyles.optionsRow}>
                <TouchableOpacity
                  style={[
                    unitsModalStyles.unitBtn,
                    selectedBody === 'cm' && unitsModalStyles.unitBtnSelected,
                  ]}
                  onPress={() => setSelectedBody('cm')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      unitsModalStyles.unitBtnSymbol,
                      selectedBody === 'cm' && unitsModalStyles.unitBtnSymbolSelected,
                    ]}
                  >
                    cm
                  </Text>
                  <Text
                    style={[
                      unitsModalStyles.unitBtnName,
                      selectedBody === 'cm' && unitsModalStyles.unitBtnNameSelected,
                    ]}
                  >
                    Santimetre
                  </Text>
                  {selectedBody === 'cm' ? (
                    <Text style={unitsModalStyles.unitBtnCheck}>✓</Text>
                  ) : null}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    unitsModalStyles.unitBtn,
                    selectedBody === 'in' && unitsModalStyles.unitBtnSelected,
                  ]}
                  onPress={() => setSelectedBody('in')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      unitsModalStyles.unitBtnSymbol,
                      selectedBody === 'in' && unitsModalStyles.unitBtnSymbolSelected,
                    ]}
                  >
                    in
                  </Text>
                  <Text
                    style={[
                      unitsModalStyles.unitBtnName,
                      selectedBody === 'in' && unitsModalStyles.unitBtnNameSelected,
                    ]}
                  >
                    İnç
                  </Text>
                  {selectedBody === 'in' ? (
                    <Text style={unitsModalStyles.unitBtnCheck}>✓</Text>
                  ) : null}
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Yeşil Kaydet Butonu (Vazgeç Yok) */}
          <View style={unitsModalStyles.actionBox}>
            <TouchableOpacity
              style={unitsModalStyles.saveBtnGreen}
              onPress={handleSave}
              activeOpacity={0.75}
            >
              <Text style={unitsModalStyles.saveBtnGreenText}>Kaydet</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sheetBottomExtension} pointerEvents="none" />
        </Animated.View>
      </View>
    </Modal>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const { signOut, state: authState } = useAuth();
  const { workouts } = useWorkouts();
  const { exercises: catalogExercises } = useExercises();
  const { expertData } = useExpertData();
  const {
    user,
    loading,
    error,
    refetch,
    updateProfile,
    requestDeleteAccount,
    isRequestingDeleteAccount,
    deleteAccount,
    isDeletingAccount,
  } = useUser();

  // Tercih Durumları
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [bodyMeasurementUnit, setBodyMeasurementUnit] = useState<'cm' | 'in'>('cm');
  const [themeMode, setThemeMode] = useState<'Koyu' | 'Açık' | 'Sistem'>('Koyu');
  const [language, setLanguage] = useState<'Türkçe' | 'English'>('Türkçe');

  // Antrenman Tercihleri
  const [restTimerSound, setRestTimerSound] = useState<boolean>(true);

  // Modal Durumları
  const [activeModal, setActiveModal] = useState<
    | 'fitnessLevel'
    | 'goal'
    | 'units'
    | 'language'
    | 'theme'
    | 'about'
    | 'deleteAccount'
    | null
  >(null);

  // Hesap Silme (Şifre & OTP Doğrulama) State'leri
  const [deleteStep, setDeleteStep] = useState<'password' | 'code'>('password');
  const [deletePassword, setDeletePassword] = useState('');
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'idle' | 'checking' | 'valid' | 'invalid' | 'rate_limited';
    message?: string;
  }>({ type: 'idle' });
  const lastCheckedPasswordRef = useRef<string>('');
  const verifyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [deleteOtpCode, setDeleteOtpCode] = useState('');
  const [deleteOtpToken, setDeleteOtpToken] = useState('');
  const [deleteMaskedEmail, setDeleteMaskedEmail] = useState('');
  const [logoutConfirmVisible, setLogoutConfirmVisible] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [avatarViewerVisible, setAvatarViewerVisible] = useState(false);
  const { showErrorNotice } = useFeedback();
  const [accountDeletedModal, setAccountDeletedModal] = useState<{
    visible: boolean;
    message: string;
  }>({ visible: false, message: '' });
  const [deleteModalNotice, setDeleteModalNotice] = useState<{
    visible: boolean;
    eyebrowText?: string;
    title: string;
    message: string;
  } | null>(null);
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
        normalized.durationMs ?? (tone === 'error' || tone === 'warning' ? 3600 : 3000);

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

  // Aktif kullanıcı adı (user veya auth oturumundan)
  const currentUsername = useMemo(() => {
    if (user?.username) return user.username.trim();
    if (authState?.status === 'signedIn' && authState.user?.username) {
      return authState.user.username.trim();
    }
    return '';
  }, [user, authState]);

  const resetDeleteModalState = useCallback(() => {
    if (verifyTimerRef.current) {
      clearTimeout(verifyTimerRef.current);
      verifyTimerRef.current = null;
    }
    setDeletePassword('');
    setIsPasswordValid(false);
    setIsVerifyingPassword(false);
    setPasswordFeedback({ type: 'idle' });
    lastCheckedPasswordRef.current = '';
    setDeleteOtpCode('');
    setDeleteOtpToken('');
    setDeleteMaskedEmail('');
    setDeleteStep('password');
    setDeleteModalNotice(null);
  }, []);

  useEffect(() => {
    return () => {
      if (verifyTimerRef.current) {
        clearTimeout(verifyTimerRef.current);
      }
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // RPG & XP Durumu (Web ile 1:1 uyumlu: kalibrasyon, overload XP, unvan ve kırmızı kartlı seri)
  const rpgState = useMemo(
    () =>
      calculateRpgState({
        workouts,
        exercises: catalogExercises,
        user,
        expertRecommendation: expertData?.recommendation,
      }),
    [workouts, catalogExercises, user, expertData?.recommendation]
  );

  // ─── Dinamik Kullanıcı Antrenman & Devamlılık İstatistikleri ───
  const workoutStats = useMemo(() => {
    const list = Array.isArray(workouts) ? workouts : [];
    const totalCount = list.length;

    // 1. Bu Hafta tamamlanan seanslar (Pazartesi 00:00 - Pazar 23:59 yerel saat aralığı)
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0: Pazar, 1: Pazartesi, ...
    const diffToMonday = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    const thisWeekCount = list.filter((w) => {
      if (!w || !w.date) return false;
      const dateStr = String(w.date).trim();
      const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`);
      return !isNaN(d.getTime()) && d >= monday && d <= sunday;
    }).length;

    // 2. Devamlılık Yüzdesi: Üyelik başlangıcından (user.created_at) bu yana kaçırılan antrenmanlara göre
    let hasConsistencyData = false;
    let consistencyRate = 0;

    if (user?.created_at) {
      const regDate = new Date(user.created_at);
      if (!isNaN(regDate.getTime())) {
        const diffMs = Math.max(0, now.getTime() - regDate.getTime());
        const elapsedDays = Math.max(1, diffMs / (1000 * 60 * 60 * 24));
        const elapsedWeeks = Math.max(1, elapsedDays / 7);
        const targetDaysPerWeek = Number(user.days_per_week) || 4;
        const totalTarget = elapsedWeeks * targetDaysPerWeek;

        if (totalTarget > 0 && totalCount > 0) {
          consistencyRate = Math.min(100, Math.max(0, Math.round((totalCount / totalTarget) * 100)));
          hasConsistencyData = true;
        }
      }
    }

    // 3. Veri bulunamıyorsa veya 0 ise BMI (Vücut Kitle İndeksi) yedeği
    let bmiValue: string | null = null;
    if (user?.height && user?.weight && user.height > 0 && user.weight > 0) {
      const heightM = user.height / 100;
      const bmiCalc = user.weight / (heightM * heightM);
      if (bmiCalc > 10 && bmiCalc < 80) {
        bmiValue = bmiCalc.toFixed(1);
      }
    }

    return {
      thisWeekCount,
      totalCount,
      hasConsistencyData,
      consistencyRate,
      bmiValue,
    };
  }, [workouts, user]);

  // Seviye Rozet Bilgisi
  const levelBadgeInfo =
    rpgState.currentLevel >= 6
      ? { label: 'Elit Atlet', color: colors.amberLight }
      : rpgState.currentLevel >= 3
        ? { label: 'İleri Seviye', color: colors.purpleLight }
        : { label: 'Başlangıç Atlet', color: colors.emeraldLight };

  // Seçili Seviye & Hedef Bilgisi
  const userFitness = normalizeFitnessLevel(user?.fitness_level);
  const userGoal = normalizeGoal(user?.goal);

  // Seviye Değiştir
  const handleSelectFitnessLevel = async (newLevel: string) => {
    if (!user) return;
    try {
      await updateProfile({
        fitness_level: newLevel,
      });
      setActiveModal(null);
    } catch (err: unknown) {
      const info = getUserErrorInfo(err, 'Seviye güncellenemedi.', 'Güncelleme Hatası');
      showToast({ tone: 'error', title: info.title, message: info.message });
    }
  };

  // Hedef Değiştir
  const handleSelectGoal = async (newGoal: string) => {
    if (!user) return;
    try {
      await updateProfile({
        goal: newGoal,
      });
      setActiveModal(null);
    } catch (err: unknown) {
      const info = getUserErrorInfo(err, 'Hedef güncellenemedi.', 'Güncelleme Hatası');
      showToast({ tone: 'error', title: info.title, message: info.message });
    }
  };

  // Çıkış Yap İşlemi
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      setLogoutConfirmVisible(false);
      router.replace('/(auth)/login');
    } catch (err) {
      console.error('Çıkış hatası:', err);
      setLogoutConfirmVisible(false);
      showErrorNotice(err, {
        title: 'Çıkış Yapılamadı',
        fallbackMessage: 'Oturum sonlandırılırken bir sorun oluştu. Lütfen tekrar dene.',
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  // 1. Adım: Şifre ile E-postaya OTP Doğrulama Kodu İsteme
  const handleRequestDeleteOtp = useCallback(async () => {
    Keyboard.dismiss();
    const cleanPassword = deletePassword.trim();
    if (!cleanPassword) {
      showToast({
        tone: 'warning',
        title: 'Eksik Bilgi',
        message: 'Hesabınızı silmek için lütfen mevcut şifrenizi girin.',
      });
      return;
    }

    try {
      const res = await requestDeleteAccount({
        password: cleanPassword,
      });
      setDeleteOtpToken(res.token);
      setDeleteMaskedEmail(res.masked_email || user?.email || 'kayıtlı e-posta adresinize');
      setDeleteStep('code');
      showToast('Doğrulama kodu gönderildi');
    } catch (err: unknown) {
      const info = getUserErrorInfo(
        err,
        'Mevcut şifreniz doğrulanamadı veya güvenlik kodu gönderilemedi.',
        'Doğrulama Hatası'
      );
      showToast({ tone: 'error', title: info.title, message: info.message });
    }
  }, [deletePassword, requestDeleteAccount, showToast, user]);

  // Şifreyi backend'e sorarak doğrulama çekirdek fonksiyonu
  const verifyPasswordCore = useCallback(
    async (pwd: string, andRequestOtp = false): Promise<boolean> => {
      const clean = pwd.trim();
      if (!clean) {
        setIsPasswordValid(false);
        setPasswordFeedback({ type: 'idle' });
        return false;
      }

      const usernameToUse = currentUsername;
      if (!usernameToUse) {
        setPasswordFeedback({
          type: 'invalid',
          message: 'Kullanıcı oturum bilgisi bulunamadı. Lütfen sayfayı yenileyin.',
        });
        return false;
      }

      setIsVerifyingPassword(true);
      setPasswordFeedback({
        type: 'checking',
        message: 'Şifreniz kontrol ediliyor...',
      });

      try {
        await authApi.login(usernameToUse, clean);
        lastCheckedPasswordRef.current = clean;
        setIsPasswordValid(true);
        setPasswordFeedback({
          type: 'valid',
          message: 'Mevcut şifreniz doğrulandı.',
        });

        if (andRequestOtp) {
          const res = await requestDeleteAccount({
            password: clean,
          });
          setDeleteOtpToken(res.token);
          setDeleteMaskedEmail(res.masked_email || user?.email || 'kayıtlı e-posta adresinize');
          setDeleteStep('code');
          showToast('Doğrulama kodu gönderildi');
        }
        return true;
      } catch (err: any) {
        lastCheckedPasswordRef.current = clean;
        setIsPasswordValid(false);
        const errMsg = String(err?.message || err?.info?.message || '');
        if (err?.status === 429 || errMsg.includes('Çok fazla') || errMsg.includes('429')) {
          setPasswordFeedback({
            type: 'rate_limited',
            message: 'Çok fazla deneme yapıldı. Lütfen biraz bekleyin.',
          });
        } else {
          setPasswordFeedback({
            type: 'invalid',
            message: 'Girdiğiniz şifre hatalı.',
          });
        }
        return false;
      } finally {
        setIsVerifyingPassword(false);
      }
    },
    [currentUsername, requestDeleteAccount, showToast, user]
  );

  // Şifre Girişini Dinamik Olarak Gerçek Şifreyle Doğrulama (Debounce)
  const handlePasswordChange = useCallback(
    (text: string) => {
      setDeletePassword(text);
      setIsPasswordValid(false);

      if (verifyTimerRef.current) {
        clearTimeout(verifyTimerRef.current);
        verifyTimerRef.current = null;
      }

      const trimmed = text.trim();
      if (!trimmed) {
        setIsVerifyingPassword(false);
        setPasswordFeedback({ type: 'idle' });
        lastCheckedPasswordRef.current = '';
        return;
      }

      setPasswordFeedback({
        type: 'checking',
        message: 'Şifreniz kontrol ediliyor...',
      });

      verifyTimerRef.current = setTimeout(() => {
        verifyPasswordCore(trimmed, false);
      }, 500);
    },
    [verifyPasswordCore]
  );

  // Klavyeden "Bitti" / Gönder Basıldığında Hızlı Doğrulama
  const handlePasswordSubmit = useCallback(async () => {
    Keyboard.dismiss();
    if (isPasswordValid) {
      handleRequestDeleteOtp();
      return;
    }

    const cleanPassword = deletePassword.trim();
    if (!cleanPassword) {
      return;
    }

    if (verifyTimerRef.current) {
      clearTimeout(verifyTimerRef.current);
      verifyTimerRef.current = null;
    }

    await verifyPasswordCore(cleanPassword, true);
  }, [deletePassword, isPasswordValid, handleRequestDeleteOtp, verifyPasswordCore]);

  // 2. Adım: OTP Kodu ve Şifre ile Hesabı Kalıcı Olarak Silme
  const handleDeleteAccount = async () => {
    Keyboard.dismiss();
    const cleanCode = deleteOtpCode.trim();
    if (cleanCode.length !== 6) {
      showToast({
        tone: 'warning',
        title: 'Geçersiz Kod',
        message: 'Lütfen e-postanıza gönderilen 6 haneli güvenlik kodunu girin.',
      });
      return;
    }

    try {
      const res = await deleteAccount({
        password: deletePassword.trim(),
        token: deleteOtpToken,
        code: cleanCode,
      });
      const deletedMessage = res.message || 'Hesabınız ve tüm verileriniz başarıyla silindi.';
      resetDeleteModalState();
      setActiveModal(null);
      setAccountDeletedModal({ visible: true, message: deletedMessage });
    } catch (err: unknown) {
      const info = getUserErrorInfo(
        err,
        'Doğrulama kodu geçersiz veya hesap silinemedi. Lütfen tekrar deneyin.',
        'Hesap Silinemedi'
      );
      setDeleteModalNotice({
        visible: true,
        eyebrowText: info.reasonLabel,
        title: 'Hesap Silinemedi',
        message: info.message,
      });
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.content}>
          <Skeleton height={140} />
          <Skeleton height={280} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !user) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.center}>
          <Text style={styles.errorText}>
            {getUserErrorMessage(
              error,
              'Profil verisi yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.'
            )}
          </Text>
          <Button onPress={refetch}>Tekrar Dene</Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* ─── Üst Başlık & Sağda Düzenle Kalemi (Görseldeki gibi) ─── */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          {router.canGoBack() ? (
            <TouchableOpacity
              style={styles.headerCircleBtn}
              onPress={() => router.back()}
              activeOpacity={0.7}
              hitSlop={10}
            >
              <BackIcon size={20} color={colors.text} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>
        <Text style={styles.headerTitle}>Profil</Text>
        <TouchableOpacity
          style={styles.headerCircleBtn}
          onPress={() => router.push('/(app)/profile-edit' as any)}
          activeOpacity={0.7}
          hitSlop={10}
          accessibilityLabel="Kişisel Bilgileri Güncelle"
        >
          <EditPencilIcon size={18} color={colors.purpleLight} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ═══════════════════════════════════════════════
            1. KULLANICI KARTI & RPG GELİŞİM SEVİYESİ
            (Kullanıcının isteği üzerine tam korunuyor)
           ═══════════════════════════════════════════════ */}
        <Card style={styles.userCard}>
          <View style={styles.userCardTopRow}>
            <TouchableOpacity
              style={styles.avatarCircle}
              onPress={() => setAvatarViewerVisible(true)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Profil fotoğrafını büyüt"
            >
              {user.avatar_url?.trim() ? (
                <Image
                  source={{ uri: user.avatar_url.trim() }}
                  style={styles.avatarImageFill}
                  contentFit="cover"
                />
              ) : (
                <Text style={styles.avatarText}>
                  {(user.nickname?.trim() || user.username || 'HX').slice(0, 2).toUpperCase()}
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.userInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.username}>{user.nickname?.trim() || user.username}</Text>
                <View style={[styles.levelBadge, { backgroundColor: `${levelBadgeInfo.color}20` }]}>
                  <Text style={[styles.levelBadgeText, { color: levelBadgeInfo.color }]}>
                    {levelBadgeInfo.label}
                  </Text>
                </View>
              </View>

              {user.nickname?.trim() && user.nickname.trim() !== user.username ? (
                <Text style={styles.handleSubtext}>@{user.username}</Text>
              ) : null}

              <Text style={styles.emailText}>{user.email || 'E-posta eklenmedi'}</Text>

              {user.created_at ? (
                <Text style={styles.dateSubtext}>
                  Üyelik: {formatTrDate(user.created_at)}
                </Text>
              ) : null}
            </View>
          </View>

          {/* XP & Gelişim Seviyesi Widget'ı */}
          <View style={styles.rpgCard}>
            <View style={styles.rpgTopRow}>
              <View>
                <Text style={styles.rpgLabel}>GELİŞİM SEVİYESİ</Text>
                <View style={styles.rpgTitleRow}>
                  <Text style={styles.rpgLevelTitle}>
                    {rpgState.isCalibrationComplete ? rpgState.levelTitle : '10 Kas Kalibrasyonu'}
                  </Text>
                  <View
                    style={[
                      styles.rpgLevelBadge,
                      !rpgState.isCalibrationComplete && styles.rpgLevelBadgeLocked,
                    ]}
                  >
                    <Text
                      style={[
                        styles.rpgLevelBadgeText,
                        !rpgState.isCalibrationComplete && styles.rpgLevelBadgeLockedText,
                      ]}
                    >
                      {rpgState.isCalibrationComplete ? `LVL ${rpgState.currentLevel}` : '🔒 KİLİTLİ'}
                    </Text>
                  </View>
                </View>
              </View>

              {rpgState.streakWeeks > 0 && (
                <View style={styles.rpgStreakPill}>
                  <Text style={styles.rpgStreakText}>🔥 {rpgState.streakWeeks} Hafta Seri</Text>
                </View>
              )}
            </View>

            <View style={styles.rpgProgressSection}>
              <View style={styles.rpgProgressHeader}>
                <Text style={styles.rpgProgressLabel}>
                  {rpgState.isCalibrationComplete
                    ? 'SEVİYE İLERLEMESİ'
                    : 'KALİBRASYON İLERLEMESİ'}
                </Text>
                <Text style={styles.rpgProgressValue}>
                  {rpgState.isCalibrationComplete
                    ? `${rpgState.xpInCurrentLevel} / ${rpgState.levelSize} XP (%${rpgState.progressPercent})`
                    : `${rpgState.completedCount} / ${rpgState.totalRequired} Kas (%${rpgState.calibrationPercent})`}
                </Text>
              </View>
              <View style={styles.rpgProgressBarTrack}>
                <View
                  style={[
                    styles.rpgProgressBarFill,
                    !rpgState.isCalibrationComplete && styles.rpgProgressBarFillLocked,
                    {
                      width: `${
                        rpgState.isCalibrationComplete
                          ? rpgState.progressPercent
                          : rpgState.calibrationPercent
                      }%`,
                    },
                  ]}
                />
              </View>
            </View>

            <View style={styles.rpgBottomRow}>
              <Text style={styles.rpgNextText}>
                {!rpgState.isCalibrationComplete
                  ? `🎯 Açılması için ${rpgState.totalRequired - rpgState.completedCount} kas kaldı`
                  : rpgState.nextTarget > rpgState.prevTarget && rpgState.xpLeft > 0
                  ? `🎯 Seviye ${rpgState.currentLevel + 1} için ${rpgState.xpLeft} XP kaldı`
                  : '👑 Maksimum seviyeye ulaştın!'}
              </Text>
              <Text style={styles.rpgTotalXpText}>
                {rpgState.isCalibrationComplete
                  ? `${rpgState.totalXP} XP Toplam`
                  : `${rpgState.completedCount}/${rpgState.totalRequired} Kas`}
              </Text>
            </View>
          </View>

          {/* ─── Bu Ayki Özetin Kart Bölümü (Fotoğraftaki Tasarım) ─── */}
          <View style={styles.monthlySummarySection}>
            <Text style={styles.monthlySummaryTitle}>Bu ayki özetin</Text>

            <View style={styles.monthlySummaryStatsRow}>
              {/* 1. Bu Hafta */}
              <TouchableOpacity
                style={styles.monthlySummaryStatCol}
                onPress={() => router.push('/(app)/history' as any)}
                activeOpacity={0.7}
                accessibilityLabel="Bu Hafta Antrenman Seansları"
              >
                <CalendarIcon size={22} color="#C084FC" />
                <Text style={styles.monthlySummaryStatLabel}>Bu Hafta</Text>
                <View style={styles.monthlySummaryValWrap}>
                  <Text style={styles.monthlySummaryStatNumber}>{workoutStats.thisWeekCount}</Text>
                  <Text style={styles.monthlySummaryStatUnit}>seans</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.monthlySummaryDivider} />

              {/* 2. Devamlılık */}
              <TouchableOpacity
                style={styles.monthlySummaryStatCol}
                onPress={() => router.push('/(app)/(tabs)/progress' as any)}
                activeOpacity={0.7}
                accessibilityLabel="Antrenman Devamlılık Oranı"
              >
                <SummaryFlameIcon size={22} color="#34D399" />
                <Text style={styles.monthlySummaryStatLabel}>Devamlılık</Text>
                <View style={styles.monthlySummaryValWrap}>
                  <Text style={styles.monthlySummaryStatNumber}>%{workoutStats.consistencyRate}</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.monthlySummaryDivider} />

              {/* 3. Toplam */}
              <TouchableOpacity
                style={styles.monthlySummaryStatCol}
                onPress={() => router.push('/(app)/history' as any)}
                activeOpacity={0.7}
                accessibilityLabel="Toplam Antrenman Seansları"
              >
                <TrendingUpIcon size={22} color="#C084FC" />
                <Text style={styles.monthlySummaryStatLabel}>Toplam</Text>
                <View style={styles.monthlySummaryValWrap}>
                  <Text style={styles.monthlySummaryStatNumber}>{workoutStats.totalCount}</Text>
                  <Text style={styles.monthlySummaryStatUnit}>seans</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* ═══════════════════════════════════════════════
            BÖLÜM 1: HESAP (Account)
           ═══════════════════════════════════════════════ */}
        <Text style={styles.sectionTitle}>Hesap</Text>
        <View style={styles.groupCard}>
          <SettingItem
            icon={<UserIcon color={colors.purpleLight} />}
            title="Kişisel Bilgiler"
            onPress={() => router.push('/(app)/personal-info' as any)}
          />
          <SettingItem
            icon={<ShieldIcon color={colors.emeraldLight} />}
            title="Hesap ve Güvenlik"
            onPress={() => router.push('/(app)/security' as any)}
          />
        </View>

        {/* ═══════════════════════════════════════════════
            BÖLÜM 2: BİLDİRİMLER (Notifications)
           ═══════════════════════════════════════════════ */}
        <Text style={styles.sectionTitle}>Bildirimler</Text>
        <View style={styles.groupCard}>
          <SettingItem
            icon={<BellIcon color={colors.purpleLight} />}
            title="Bildirimler"
            subtitle="Aylık rapor ve e-posta bildirim tercihleri"
            onPress={() => router.push('/(app)/notifications' as any)}
          />
          <SettingItem
            icon={<SoundIcon color={colors.emeraldLight} />}
            title="Sesler"
            subtitle="Dinlenme sayacı ses efektleri"
            onPress={() => setRestTimerSound((prev) => !prev)}
            rightElement={
              <ModernSwitch
                value={restTimerSound}
                onValueChange={setRestTimerSound}
              />
            }
          />
        </View>

        {/* ═══════════════════════════════════════════════
            BÖLÜM 3: TERCİHLER (Preferences)
           ═══════════════════════════════════════════════ */}
        <Text style={styles.sectionTitle}>Tercihler</Text>
        <View style={styles.groupCard}>
          <SettingItem
            icon={<DumbbellIcon color={colors.cyan} />}
            title="Antrenman Tercihleri"
            subtitle="Kayıtlı salonlar, hareketler ve ekipmanlar"
            onPress={() => router.push('/(app)/workout-preferences' as any)}
          />
          <SettingItem
            icon={<ExpertPulseIcon color={colors.emeraldLight} />}
            title="Uzman Sistemi & Analiz"
            subtitle="Kas ağrısı (DOMS), sakatlık durumu ve önerilen split"
            onPress={() => router.push('/(app)/analyze' as any)}
          />
          <SettingItem
            icon={<ScaleIcon color={colors.purpleLight} />}
            title="Birimler"
            subtitle="Ağırlık ve vücut ölçüleri"
            valueBadge={`${weightUnit} · ${bodyMeasurementUnit}`}
            onPress={() => setActiveModal('units')}
          />
          <SettingItem
            icon={<GlobeIcon color={colors.cyan} />}
            title="Dil"
            subtitle="Uygulama arayüz dili"
            valueBadge={language}
            onPress={() => setActiveModal('language')}
          />
          <SettingItem
            icon={<MoonIcon color={colors.amberLight} />}
            title="Tema"
            subtitle="Arayüz renk teması"
            valueBadge={themeMode}
            onPress={() => setActiveModal('theme')}
          />
        </View>

        {/* ═══════════════════════════════════════════════
            BÖLÜM 4: YARDIM VE DESTEK (Help & Support)
           ═══════════════════════════════════════════════ */}
        <Text style={styles.sectionTitle}>Yardım ve Destek</Text>
        <View style={styles.groupCard}>
          <SettingItem
            icon={<MailIcon color={colors.purpleLight} />}
            title="Bize Ulaşın"
            subtitle="Destek ekibi ve iletişim"
            onPress={() => router.push('/(app)/contact' as any)}
          />
          <SettingItem
            icon={<InfoIcon color={colors.textDim} />}
            title="Hakkında"
            subtitle="Hypertrophy-X v4.0.0 · Gizlilik & Şartlar"
            onPress={() => setActiveModal('about')}
          />
        </View>

        {/* ═══════════════════════════════════════════════
            BÖLÜM 5: OTURUM (Session)
           ═══════════════════════════════════════════════ */}
        <Text style={styles.sectionTitle}>Oturum</Text>
        <View style={styles.groupCard}>
          <SettingItem
            icon={<LogoutIcon color={colors.amberLight} />}
            title="Oturumu Kapat"
            subtitle="Bu cihazdaki sporcu oturumunu sonlandır"
            onPress={() => setLogoutConfirmVisible(true)}
          />
          <SettingItem
            icon={<TrashIcon color={colors.rose} />}
            title="Hesabı Kalıcı Olarak Sil"
            subtitle="Tüm verilerinizi ve geçmişinizi kalıcı olarak siler"
            onPress={() => {
              resetDeleteModalState();
              setActiveModal('deleteAccount');
            }}
          />
        </View>

        <Text style={styles.footerText}>
          Hypertrophy-X Pro Athlete Platform · v4.0 (Build 58)
        </Text>
      </ScrollView>

      {/* ═══════════════════════════════════════════════
          ETKİLEŞİMLİ MODAL PENCERELER (BOTTOM SHEETS)
         ═══════════════════════════════════════════════ */}

      {/* 1. DENEYİM SEVİYESİ MODALI */}
      {activeModal === 'fitnessLevel' ? (
        <Modal visible animationType="slide" transparent onRequestClose={() => setActiveModal(null)} statusBarTranslucent>
          <View style={styles.modalRootContainer}>
            <Pressable style={styles.modalBackdropTap} onPress={() => setActiveModal(null)} />
            <View style={styles.modalSheet}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Deneyim Seviyesi</Text>
                  <Text style={styles.modalDesc}>
                    Ağırlık antrenmanı tecrübenize uygun periyotlama ve set hacmini belirleyin.
                  </Text>
                </View>
              </View>

              <View style={{ gap: 10, marginTop: Spacing.one }}>
                {FITNESS_LEVELS.map((item) => {
                  const isSelected = userFitness === item.key;
                  const IconComp = item.icon;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.pickerCard,
                        isSelected && styles.pickerCardActive,
                        isSelected && { borderColor: item.accent },
                      ]}
                      activeOpacity={0.7}
                      onPress={() => handleSelectFitnessLevel(item.key)}
                    >
                      <View style={[styles.pickerIconWrap, { backgroundColor: `${item.accent}20` }]}>
                        <IconComp size={20} color={item.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={[styles.pickerCardTitle, isSelected && { color: colors.text }]}>
                            {item.title}
                          </Text>
                          <View style={[styles.badge, { borderColor: `${item.accent}40`, backgroundColor: `${item.accent}20` }]}>
                            <Text style={[styles.badgeText, { color: item.accent }]}>{item.badge}</Text>
                          </View>
                        </View>
                        <Text style={styles.pickerCardDesc}>{item.desc}</Text>
                      </View>
                      {isSelected ? (
                        <CheckCircleFill size={22} color={item.accent} />
                      ) : (
                        <RadioUnchecked size={22} color="rgba(255, 255, 255, 0.2)" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.sheetBottomExtension} pointerEvents="none" />
            </View>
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

      {/* 2. FİTNESS HEDEFİ MODALI */}
      {activeModal === 'goal' ? (
        <Modal visible animationType="slide" transparent onRequestClose={() => setActiveModal(null)} statusBarTranslucent>
          <View style={styles.modalRootContainer}>
            <Pressable style={styles.modalBackdropTap} onPress={() => setActiveModal(null)} />
            <View style={styles.modalSheet}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Fitness Hedefi</Text>
                  <Text style={styles.modalDesc}>
                    Antrenman hacmi, hedef tekrar aralıkları ve toparlanma hedefinize göre ayarlanır.
                  </Text>
                </View>
              </View>

              <View style={{ gap: 10, marginTop: Spacing.one }}>
                {GOAL_OPTIONS.map((item) => {
                  const isSelected = userGoal === item.key;
                  const IconComp = item.icon;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.pickerCard,
                        isSelected && styles.pickerCardActive,
                        isSelected && { borderColor: item.accent },
                      ]}
                      activeOpacity={0.7}
                      onPress={() => handleSelectGoal(item.key)}
                    >
                      <View style={[styles.pickerIconWrap, { backgroundColor: `${item.accent}20` }]}>
                        <IconComp size={20} color={item.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={[styles.pickerCardTitle, isSelected && { color: colors.text }]}>
                            {item.title}
                          </Text>
                          <View style={[styles.badge, { borderColor: `${item.accent}40`, backgroundColor: `${item.accent}20` }]}>
                            <Text style={[styles.badgeText, { color: item.accent }]}>{item.badge}</Text>
                          </View>
                        </View>
                        <Text style={styles.pickerCardDesc}>{item.desc}</Text>
                      </View>
                      {isSelected ? (
                        <CheckCircleFill size={22} color={item.accent} />
                      ) : (
                        <RadioUnchecked size={22} color="rgba(255, 255, 255, 0.2)" />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.sheetBottomExtension} pointerEvents="none" />
            </View>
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

      {/* 5. BİRİMLER MODALI (MODERN & SÜRÜKLE BIRAK & DİNAMİK KLAVYE) */}
      {activeModal === 'units' ? (
        <UnitsBottomSheetModal
          visible
          onClose={() => setActiveModal(null)}
          weightUnit={weightUnit}
          bodyMeasurementUnit={bodyMeasurementUnit}
          onSave={(newUnits) => {
            setWeightUnit(newUnits.weight);
            setBodyMeasurementUnit(newUnits.body);
          }}
        />
      ) : null}

      {/* 6. DİL MODALI */}
      {activeModal === 'language' ? (
        <Modal visible animationType="slide" transparent onRequestClose={() => setActiveModal(null)} statusBarTranslucent>
          <View style={styles.modalRootContainer}>
            <Pressable style={styles.modalBackdropTap} onPress={() => setActiveModal(null)} />
            <View style={styles.modalSheet}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Dil Seçimi</Text>
                  <Text style={styles.modalDesc}>Hypertrophy-X arayüzünde kullanmak istediğiniz dili belirleyin.</Text>
                </View>
              </View>

              <View style={{ gap: 8, marginTop: 4 }}>
                {(['Türkçe', 'English'] as const).map((lang) => (
                  <TouchableOpacity
                    key={lang}
                    style={[styles.modalRadioItem, language === lang && styles.modalRadioItemActive]}
                    onPress={() => {
                      setLanguage(lang);
                      setActiveModal(null);
                    }}
                  >
                    <Text style={[styles.modalRadioText, language === lang && styles.modalRadioTextActive]}>
                      {lang}
                    </Text>
                    {language === lang ? <Text style={styles.checkmarkText}>✓</Text> : null}
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.sheetBottomExtension} pointerEvents="none" />
            </View>
          </View>
        </Modal>
      ) : null}

      {/* 7. TEMA MODALI (MODERN & SÜRÜKLE BIRAK & DİNAMİK KLAVYE) */}
      {activeModal === 'theme' ? (
        <ThemeBottomSheetModal
          visible
          onClose={() => setActiveModal(null)}
          currentTheme={themeMode}
          onSelectTheme={(theme) => setThemeMode(theme)}
        />
      ) : null}

      {/* 8. HAKKINDA MODALI (SÜRÜKLE BIRAK DESTEKLİ) */}
      {activeModal === 'about' ? (
        <AboutBottomSheetModal
          visible
          onClose={() => setActiveModal(null)}
        />
      ) : null}

      {/* 9. HESAP SİLME KÜÇÜK PENCERESİ (MERKEZİ DİYALOG) */}
      {activeModal === 'deleteAccount' ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={() => {
            Keyboard.dismiss();
            resetDeleteModalState();
            setActiveModal(null);
          }}
          statusBarTranslucent
        >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.dialogOverlay}
        >
          <Pressable
            style={styles.modalBackdropTap}
            onPress={() => {
              Keyboard.dismiss();
              resetDeleteModalState();
              setActiveModal(null);
            }}
          />

          <View style={styles.deleteDialogCard}>
            <View style={styles.deleteDialogHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <TrashIcon size={20} color={colors.purpleLight} />
                <Text style={styles.deleteDialogTitle}>
                  Hesabı Kalıcı Olarak Sil
                </Text>
              </View>
            </View>

            {deleteStep === 'password' ? (
              <>
                <Text style={styles.modalDesc}>
                  Bu işlem kesinlikle geri alınamaz. Antrenman geçmişiniz, programlarınız ve tüm
                  verileriniz kalıcı olarak silinecektir. Devam etmek için mevcut şifrenizi girerek
                  kayıtlı e-posta adresinize güvenlik kodu talep edin.
                </Text>

                <View style={styles.passwordInputContainer}>
                  <TextInput
                    style={[
                      styles.modalInput,
                      styles.passwordInputWithIcon,
                      {
                        borderColor:
                          passwordFeedback.type === 'valid'
                            ? colors.emeraldLight
                            : passwordFeedback.type === 'invalid'
                            ? colors.danger
                            : passwordFeedback.type === 'rate_limited'
                            ? '#F59E0B'
                            : passwordFeedback.type === 'checking' || isVerifyingPassword
                            ? colors.purpleLight
                            : 'rgba(139, 92, 246, 0.35)',
                      },
                    ]}
                    placeholder="Mevcut Şifreniz"
                    placeholderTextColor={colors.textDim}
                    value={deletePassword}
                    onChangeText={handlePasswordChange}
                    onBlur={() => {
                      if (
                        deletePassword.trim().length >= 1 &&
                        !isPasswordValid &&
                        !isVerifyingPassword &&
                        deletePassword.trim() !== lastCheckedPasswordRef.current
                      ) {
                        verifyPasswordCore(deletePassword.trim(), false);
                      }
                    }}
                    secureTextEntry
                    returnKeyType="done"
                    onSubmitEditing={handlePasswordSubmit}
                    keyboardAppearance="dark"
                  />
                  <View style={styles.passwordValidationIconWrap} pointerEvents="none">
                    {passwordFeedback.type === 'checking' || isVerifyingPassword ? (
                      <ActivityIndicator size="small" color={colors.purpleLight} />
                    ) : passwordFeedback.type === 'valid' ? (
                      <Text style={styles.passwordValidCheck}>✓</Text>
                    ) : passwordFeedback.type === 'invalid' ? (
                      <Text style={[styles.passwordValidCheck, { color: colors.danger }]}>✕</Text>
                    ) : null}
                  </View>
                </View>

                {passwordFeedback.type === 'checking' || isVerifyingPassword ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4, marginBottom: 4 }}>
                    <ActivityIndicator size="small" color={colors.purpleLight} />
                    <Text style={{ fontSize: 12, color: colors.purpleLight, fontWeight: '600' }}>
                      Şifreniz kontrol ediliyor...
                    </Text>
                  </View>
                ) : passwordFeedback.type === 'valid' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4, marginBottom: 4 }}>
                    <Text style={{ fontSize: 12, color: colors.emeraldLight, fontWeight: '700' }}>
                      ✓ Mevcut şifreniz doğrulandı.
                    </Text>
                  </View>
                ) : passwordFeedback.type === 'invalid' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4, marginBottom: 4 }}>
                    <Text style={{ fontSize: 12, color: colors.danger, fontWeight: '600' }}>
                      ✕ {passwordFeedback.message || 'Girdiğiniz şifre hatalı.'}
                    </Text>
                  </View>
                ) : passwordFeedback.type === 'rate_limited' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4, marginBottom: 4 }}>
                    <Text style={{ fontSize: 12, color: '#F59E0B', fontWeight: '600' }}>
                      ⚠ {passwordFeedback.message || 'Çok fazla deneme yapıldı. Lütfen biraz bekleyin.'}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.modalActionButtons}>
                  <TouchableOpacity
                    style={styles.neonCancelBtn}
                    onPress={() => {
                      Keyboard.dismiss();
                      resetDeleteModalState();
                      setActiveModal(null);
                    }}
                    activeOpacity={0.7}
                    disabled={isRequestingDeleteAccount}
                  >
                    <Text style={styles.neonCancelBtnText}>Vazgeç</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.neonPurpleBtn,
                      (!isPasswordValid || isRequestingDeleteAccount || isVerifyingPassword) && { opacity: 0.5 },
                    ]}
                    onPress={() => {
                      if (isPasswordValid) {
                        handleRequestDeleteOtp();
                      } else if (deletePassword.trim().length >= 1) {
                        verifyPasswordCore(deletePassword.trim(), true);
                      }
                    }}
                    activeOpacity={0.7}
                    disabled={
                      (!isPasswordValid && deletePassword.trim().length < 1) ||
                      isRequestingDeleteAccount ||
                      isVerifyingPassword
                    }
                  >
                    {isRequestingDeleteAccount || isVerifyingPassword ? (
                      <ActivityIndicator size="small" color="#C084FC" />
                    ) : (
                      <Text style={styles.neonPurpleBtnText} numberOfLines={1}>
                        Doğrulama Kodu Al
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.modalDesc}>
                  Hesabınızı kalıcı olarak silmek için{' '}
                  <Text style={{ fontWeight: '700', color: colors.cyan }}>
                    {deleteMaskedEmail}
                  </Text>{' '}
                  adresinize gönderilen 6 haneli güvenlik kodunu girin.
                </Text>

                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      borderColor:
                        deleteOtpCode.trim().length === 6
                          ? colors.emeraldLight
                          : 'rgba(139, 92, 246, 0.35)',
                      textAlign: 'center',
                      fontSize: 22,
                      fontWeight: '800',
                      letterSpacing: 6,
                    },
                  ]}
                  placeholder="000000"
                  placeholderTextColor={colors.textDim}
                  value={deleteOtpCode}
                  onChangeText={(t) => setDeleteOtpCode(t.replace(/[^0-9]/g, '').slice(0, 6))}
                  keyboardType="number-pad"
                  maxLength={6}
                  returnKeyType="done"
                  onSubmitEditing={handleDeleteAccount}
                  keyboardAppearance="dark"
                />

                <TouchableOpacity
                  style={{ alignSelf: 'center', paddingVertical: 4 }}
                  onPress={() => setDeleteStep('password')}
                  disabled={isDeletingAccount}
                  hitSlop={8}
                >
                  <Text style={{ fontSize: 12, color: colors.purpleLight, fontWeight: '600' }}>
                    Kodu Tekrar Gönder
                  </Text>
                </TouchableOpacity>

                <View style={styles.modalActionButtons}>
                  <TouchableOpacity
                    style={styles.neonCancelBtn}
                    onPress={() => {
                      Keyboard.dismiss();
                      resetDeleteModalState();
                      setActiveModal(null);
                    }}
                    activeOpacity={0.7}
                    disabled={isDeletingAccount}
                  >
                    <Text style={styles.neonCancelBtnText}>Vazgeç</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.neonDangerBtn,
                      (deleteOtpCode.trim().length !== 6 || isDeletingAccount) && { opacity: 0.6 },
                    ]}
                    onPress={handleDeleteAccount}
                    activeOpacity={0.7}
                    disabled={deleteOtpCode.trim().length !== 6 || isDeletingAccount}
                  >
                    {isDeletingAccount ? (
                      <ActivityIndicator size="small" color="#EF4444" />
                    ) : (
                      <Text style={styles.neonDangerBtnText}>Hesabı Sil</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
          <TopNeonToast
            visible={toastState.visible}
            title={toastState.title}
            message={toastState.message}
            tone={toastState.tone}
            onDismiss={dismissToast}
          />
          <AppNoticeModal
            visible={Boolean(deleteModalNotice?.visible)}
            inlineOverlay
            tone="error"
            eyebrowText={deleteModalNotice?.eyebrowText}
            title={deleteModalNotice?.title ?? ''}
            message={deleteModalNotice?.message ?? ''}
            onClose={() => setDeleteModalNotice(null)}
          />
        </KeyboardAvoidingView>
      </Modal>
      ) : null}

      {/* 10. ÇIKIŞ ONAYI DİYALOĞU */}
      {logoutConfirmVisible ? (
        <ConfirmDialog
          visible
          title="Oturumu Kapat"
          message="Bu cihazdaki sporcu oturumunuzu sonlandırmak istediğinizden emin misiniz?"
          confirmText="Çıkış Yap"
          cancelText="Vazgeç"
          destructive
          busy={isLoggingOut}
          onConfirm={handleLogout}
          onCancel={() => setLogoutConfirmVisible(false)}
        />
      ) : null}

      {/* 11. INSTAGRAM TARZI PROFİL FOTOĞRAFI BÜYÜTME PANOSU */}
      {avatarViewerVisible ? (
        <ProfileAvatarViewerModal
          visible
          avatarUri={user.avatar_url}
          displayName={user.nickname?.trim() || user.username}
          username={user.username}
          onClose={() => setAvatarViewerVisible(false)}
          onEditPress={() => router.push('/profile-edit')}
        />
      ) : null}

      {/* 12. HESAP SİLİNDİ KIRMIZI NEON PANOSU */}
      <AccountDeletedModal
        visible={accountDeletedModal.visible}
        message={accountDeletedModal.message}
        onConfirm={() => {
          setAccountDeletedModal({ visible: false, message: '' });
          signOut();
        }}
      />

      {activeModal !== 'deleteAccount' &&
      activeModal !== 'fitnessLevel' &&
      activeModal !== 'goal' ? (
        <TopNeonToast
          visible={toastState.visible}
          title={toastState.title}
          message={toastState.message}
          tone={toastState.tone}
          onDismiss={dismissToast}
        />
      ) : null}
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
  },
  headerLeft: {
    width: 40,
  },
  headerCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: 0.3,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    gap: Spacing.three,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.two,
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
    textAlign: 'center',
  },

  // ─── 1. KULLANICI KARTI & RPG WIDGET'I ───
  userCard: {
    padding: 16,
    borderRadius: 24,
    backgroundColor: colors.cardBg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 14,
  },
  userCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.purpleBg,
    borderWidth: 2,
    borderColor: colors.purpleLight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImageFill: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  userInfo: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  username: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  handleSubtext: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.purpleLight,
  },
  levelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  levelBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  emailText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  dateSubtext: {
    fontSize: 11,
    color: colors.textDim,
    marginTop: 1,
  },

  // RPG Kartı
  rpgCard: {
    backgroundColor: colors.cardBgInner,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.purpleBorder,
    gap: 10,
  },
  rpgTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  rpgLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textDim,
    letterSpacing: 0.8,
  },
  rpgTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  rpgLevelTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  rpgLevelBadge: {
    backgroundColor: colors.purpleBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.purpleBorder,
  },
  rpgLevelBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.purpleLight,
  },
  rpgLevelBadgeLocked: {
    backgroundColor: colors.amberBg,
    borderColor: colors.amberBorder,
  },
  rpgLevelBadgeLockedText: {
    color: colors.amberLight,
  },
  rpgStreakPill: {
    backgroundColor: colors.dangerBg,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  rpgStreakText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F87171',
  },
  rpgProgressSection: {
    gap: 6,
  },
  rpgProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rpgProgressLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textDim,
    letterSpacing: 0.5,
  },
  rpgProgressValue: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
  },
  rpgProgressBarTrack: {
    height: 8,
    backgroundColor: '#1E2538',
    borderRadius: 4,
    overflow: 'hidden',
  },
  rpgProgressBarFill: {
    height: '100%',
    backgroundColor: colors.purpleLight,
    borderRadius: 4,
  },
  rpgProgressBarFillLocked: {
    backgroundColor: colors.amberLight,
  },
  rpgBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  rpgNextText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textDim,
  },
  rpgTotalXpText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.amberLight,
  },

  // ─── Bu Ayki Özetin Kart Bölümü (Fotoğraftaki Tasarım) ───
  monthlySummarySection: {
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  monthlySummaryTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textDim,
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  monthlySummaryStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthlySummaryStatCol: {
    flex: 1,
    alignItems: 'center',
  },
  monthlySummaryStatLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 6,
    marginBottom: 4,
  },
  monthlySummaryValWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  monthlySummaryStatNumber: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.text,
  },
  monthlySummaryStatUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  monthlySummaryDivider: {
    width: 1,
    height: 42,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },

  // ─── AYAR KARTLARI & PILL BİLEŞENLERİ ───
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: 0.3,
    marginTop: 6,
    marginBottom: 2,
  },
  groupCard: {
    backgroundColor: colors.cardBg,
    borderRadius: 24,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 8,
  },
  dangerCard: {
    borderColor: colors.dangerBorder,
    backgroundColor: '#150f14',
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.itemBg,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  destructiveItemContainer: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBorder,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  destructiveIconWrapper: {
    backgroundColor: colors.dangerBg,
  },
  textWrapper: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  destructiveTitle: {
    color: colors.danger,
  },
  itemSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    backgroundColor: colors.purpleBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.purpleBorder,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.purpleLight,
  },
  footerText: {
    fontSize: 11,
    color: colors.textDim,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 6,
  },

  // ─── MODAL BOTTOM SHEETS ───
  modalRootContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  modalBackdropTap: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  modalBackdropTapInner: {
    ...StyleSheet.absoluteFill,
  },
  modalDragHandleZone: {
    width: '100%',
    paddingTop: 8,
    paddingBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSheet: {
    backgroundColor: '#0C101C',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 36,
    maxHeight: '90%',
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 0,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    borderTopColor: colors.purpleLight,
    shadowColor: colors.purple,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 20,
  },
  sheetBottomExtension: {
    position: 'absolute',
    bottom: -1000,
    left: -1.5,
    right: -1.5,
    height: 1000,
    backgroundColor: '#0C101C',
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  modalHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.purpleLight,
    shadowColor: colors.purpleLight,
    shadowOpacity: 0.8,
    shadowRadius: 6,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalCloseButtonRed: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderColor: 'rgba(239, 68, 68, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 2,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  modalDesc: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 16,
    marginTop: 3,
  },
  modalSubheading: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textDim,
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 8,
  },
  neonCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 13,
    borderWidth: 1.2,
    borderColor: 'rgba(244, 63, 94, 0.35)',
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonCancelBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FB7185',
    letterSpacing: 0.3,
  },
  neonSaveBtn: {
    flex: 1.3,
    height: 44,
    borderRadius: 13,
    borderWidth: 1.2,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonSaveBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.3,
  },
  neonDangerBtn: {
    flex: 1.3,
    height: 44,
    borderRadius: 13,
    borderWidth: 1.2,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonDangerBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#EF4444',
    letterSpacing: 0.3,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 12,
  },
  genderCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.itemBg,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  genderCardActiveMale: {
    borderColor: colors.purpleLight,
    backgroundColor: colors.purpleBg,
  },
  genderCardActiveFemale: {
    borderColor: '#EC4899',
    backgroundColor: 'rgba(236, 72, 153, 0.12)',
  },
  genderText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  genderTextActive: {
    color: colors.text,
  },
  metricInputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricInputCol: {
    flex: 1,
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#cbd5e1',
  },
  labelUnit: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textDim,
  },
  metricTextInput: {
    backgroundColor: colors.itemBg,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    textAlign: 'center',
  },
  pillOptionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  smallPill: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.itemBg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  smallPillActive: {
    backgroundColor: colors.purple,
    borderColor: colors.purpleLight,
  },
  smallPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
  },
  smallPillTextActive: {
    color: colors.text,
  },
  modalActionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  pickerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.itemBg,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  pickerCardActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: colors.cardBorderHover,
  },
  pickerIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  pickerCardDesc: {
    fontSize: 12,
    color: colors.textDim,
    marginTop: 3,
    lineHeight: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  switchSubtitle: {
    fontSize: 12,
    color: colors.textDim,
    marginTop: 2,
  },
  modalRadioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.itemBg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  modalRadioItemActive: {
    borderColor: colors.purpleLight,
    backgroundColor: colors.purpleBg,
  },
  modalRadioText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  modalRadioTextActive: {
    color: colors.text,
  },
  checkmarkText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.purpleLight,
  },
  feedbackInput: {
    backgroundColor: colors.itemBg,
    borderRadius: 14,
    padding: 14,
    color: colors.text,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  aboutLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  aboutVal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  accountDetailBox: {
    backgroundColor: colors.itemBg,
    padding: 12,
    borderRadius: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  accountDetailLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textDim,
    textTransform: 'uppercase',
  },
  accountDetailVal: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  modalInput: {
    backgroundColor: colors.itemBg,
    borderRadius: 14,
    padding: 14,
    color: colors.text,
    fontSize: 15,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  dialogOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  deleteDialogCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#0C101C',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    padding: 20,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 20,
  },
  deleteDialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 2,
  },
  deleteDialogTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.2,
  },
  passwordInputContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInputWithIcon: {
    paddingRight: 42,
  },
  passwordValidationIconWrap: {
    position: 'absolute',
    right: 14,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  passwordValidCheck: {
    color: colors.emeraldLight,
    fontSize: 16,
    fontWeight: '800',
  },
  neonPurpleBtn: {
    flex: 1.5,
    height: 44,
    borderRadius: 13,
    borderWidth: 1.2,
    borderColor: 'rgba(139, 92, 246, 0.45)',
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  neonPurpleBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: 0.2,
  },
});

const themeModalStyles = StyleSheet.create({
  themeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBgInner,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: colors.cardBorder,
    padding: 12,
    gap: 12,
  },
  themeCardSelected: {
    backgroundColor: colors.purpleBg,
    borderColor: colors.purpleBorder,
  },
  themeIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  themeInfoCol: {
    flex: 1,
    marginRight: 6,
  },
  themeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  themeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  themeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
    borderWidth: 1,
  },
  themeBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  themeSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 16,
  },
  previewContainer: {
    flexShrink: 0,
    marginLeft: 6,
    marginRight: -4,
  },
  previewDarkBox: {
    width: 38,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#080B14',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.4)',
    padding: 3,
    justifyContent: 'space-between',
  },
  previewDarkHeader: {
    height: 3.5,
    width: '60%',
    backgroundColor: '#8B5CF6',
    borderRadius: 1.5,
  },
  previewDarkLine1: {
    height: 2.5,
    width: '80%',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 1,
  },
  previewDarkLine2: {
    height: 2.5,
    width: '45%',
    backgroundColor: '#10B981',
    borderRadius: 1,
  },
  previewLightBox: {
    width: 38,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 3,
    justifyContent: 'space-between',
  },
  previewLightHeader: {
    height: 3.5,
    width: '60%',
    backgroundColor: '#334155',
    borderRadius: 1.5,
  },
  previewLightLine1: {
    height: 2.5,
    width: '80%',
    backgroundColor: '#94A3B8',
    borderRadius: 1,
  },
  previewLightLine2: {
    height: 2.5,
    width: '45%',
    backgroundColor: '#64748B',
    borderRadius: 1,
  },
  previewSplitBox: {
    width: 38,
    height: 28,
    borderRadius: 6,
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  previewSplitLeft: {
    flex: 1,
    backgroundColor: '#080B14',
    padding: 3,
    justifyContent: 'space-between',
  },
  previewSplitRight: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 3,
    justifyContent: 'space-between',
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: colors.purple,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.purpleLight,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tipIcon: {
    fontSize: 16,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 17,
  },
});

const unitsModalStyles = StyleSheet.create({
  groupBlock: {
    marginBottom: 14,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  groupTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textDim,
    letterSpacing: 0.8,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  unitBtn: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardBgInner,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: colors.cardBorder,
    paddingHorizontal: 12,
    gap: 6,
  },
  unitBtnSelected: {
    backgroundColor: colors.purpleBg,
    borderColor: colors.purpleBorder,
  },
  unitBtnSymbol: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textDim,
  },
  unitBtnSymbolSelected: {
    color: colors.purpleLight,
  },
  unitBtnName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  unitBtnNameSelected: {
    color: colors.text,
  },
  unitBtnCheck: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.purpleLight,
    marginLeft: 2,
  },
  actionBox: {
    marginTop: 8,
    marginBottom: 4,
  },
  saveBtnGreen: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.emeraldBg,
    borderWidth: 1.2,
    borderColor: colors.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnGreenText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.emeraldLight,
  },
});
