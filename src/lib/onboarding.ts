import type { DetailedMuscleCatalogItem } from '@/types/expert';
import type { User } from '@/types/user';

export type OnboardingGender = 'male' | 'female';
export type OnboardingFitnessLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type OnboardingGoalKey = 'bulk' | 'hypertrophy' | 'cut' | 'strength' | 'maintain';
export type ExpertPrimaryGoalKey = 'hypertrophy' | 'strength' | 'fat_loss' | 'maintenance';

export function needsAthleteOnboarding(user: User | null | undefined): boolean {
  if (!user) return false;
  if (Boolean(user.is_admin) || user.role?.toLowerCase() === 'admin') {
    return false;
  }
  return !user.age || user.age <= 0;
}

export function mapOnboardingGoalToExpertPrimaryGoal(
  goal: OnboardingGoalKey,
): ExpertPrimaryGoalKey {
  switch (goal) {
    case 'cut':
      return 'fat_loss';
    case 'strength':
      return 'strength';
    case 'maintain':
      return 'maintenance';
    case 'bulk':
    case 'hypertrophy':
    default:
      return 'hypertrophy';
  }
}

export function calculateOnboardingBmi(
  weightKg: number,
  heightCm: number,
): { bmi: number; label: string; color: string } | null {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm)) return null;
  if (weightKg <= 0 || heightCm <= 0) return null;

  const heightMeters = heightCm / 100;
  const rawBmi = weightKg / (heightMeters * heightMeters);
  const bmi = Math.round(rawBmi * 10) / 10;

  if (bmi < 18.5) {
    return { bmi, label: 'Zayıf', color: '#38BDF8' };
  }
  if (bmi < 25) {
    return { bmi, label: 'Normal', color: '#34D399' };
  }
  if (bmi < 30) {
    return { bmi, label: 'Fazla Kilolu', color: '#FBBF24' };
  }
  return { bmi, label: 'Obez', color: '#FB7185' };
}

export type OnboardingFitnessLevelOption = {
  key: OnboardingFitnessLevel;
  title: string;
  badge: string;
  desc: string;
  accent: string;
};

export const ONBOARDING_FITNESS_LEVELS: readonly OnboardingFitnessLevelOption[] = [
  {
    key: 'Beginner',
    title: 'Başlangıç Seviyesi',
    badge: '0 - 1 Yıl',
    desc: 'Temel bileşik hareket kalıpları, form stabilitesi ve nöromüsküler adaptasyon.',
    accent: '#34D399',
  },
  {
    key: 'Intermediate',
    title: 'Orta Seviye',
    badge: '1 - 3 Yıl',
    desc: 'Aşamalı aşırı yüklenme (progressive overload), hacim döngüleri ve hipertrofi.',
    accent: '#C084FC',
  },
  {
    key: 'Advanced',
    title: 'İleri Seviye (Elite)',
    badge: '3+ Yıl',
    desc: 'Yüksek yoğunluklu setler, RPE/RIR hassasiyeti, plato aşımı ve mikro döngüler.',
    accent: '#FBBF24',
  },
] as const;

export type OnboardingGoalOption = {
  key: OnboardingGoalKey;
  title: string;
  badge: string;
  desc: string;
  accent: string;
};

export const ONBOARDING_GOAL_OPTIONS: readonly OnboardingGoalOption[] = [
  {
    key: 'bulk',
    title: 'Hacim & Kütle (Bulk)',
    badge: 'MAV Hacim',
    desc: 'Kontrollü kalori fazlası ve maksimum hipertrofi hacmi ile net kas kütlesi inşası.',
    accent: '#38BDF8',
  },
  {
    key: 'hypertrophy',
    title: 'Kas Odaklı (Hipertrofi)',
    badge: 'Lif Büyümesi',
    desc: 'Mekanik gerilim ve metabolik stres ile hedef kas lifi mikroyırtığı ve optimum büyüme.',
    accent: '#C084FC',
  },
  {
    key: 'cut',
    title: 'Definasyon & Yağ Yakımı (Cut)',
    badge: 'MEV Yağ Yakımı',
    desc: 'Kalori açığında kas kütlesini azami seviyede koruyan minimum etkili hacim.',
    accent: '#FB7185',
  },
  {
    key: 'strength',
    title: 'Maksimal Güç (Kuvvet)',
    badge: '1RM & MSS',
    desc: 'Düşük tekrar, yüksek yoğunluklu nöromüsküler patlayıcı kuvvet adaptasyonu.',
    accent: '#38BDF8',
  },
  {
    key: 'maintain',
    title: 'Form Koruma & Rekomp',
    badge: 'MV Denge',
    desc: 'Yorulma birikimi olmadan mevcut kas kütlesini koruma ve metabolik zindelik.',
    accent: '#34D399',
  },
] as const;

export const ONBOARDING_DETAILED_MUSCLES: readonly DetailedMuscleCatalogItem[] = [
  { id: 'chest', label: 'Göğüs', ui_group: 'Göğüs' },
  { id: 'lats', label: 'Latissimus (Kanat)', ui_group: 'Sırt' },
  { id: 'upper_back', label: 'Üst Sırt', ui_group: 'Sırt' },
  { id: 'traps', label: 'Trapez', ui_group: 'Sırt' },
  { id: 'spinal_erectors', label: 'Bel / Omurga Erektörleri', ui_group: 'Sırt' },
  { id: 'front_delts', label: 'Ön Omuz', ui_group: 'Omuz' },
  { id: 'side_delts', label: 'Yan Omuz', ui_group: 'Omuz' },
  { id: 'rear_delts', label: 'Arka Omuz', ui_group: 'Omuz' },
  { id: 'rotator_cuff', label: 'Rotator Cuff', ui_group: 'Omuz' },
  { id: 'biceps', label: 'Biceps (Pazu)', ui_group: 'Kollar' },
  { id: 'triceps', label: 'Triceps (Arka Kol)', ui_group: 'Kollar' },
  { id: 'forearms', label: 'Bilek Kasları', ui_group: 'Kollar' },
  { id: 'quadriceps', label: 'Quadriceps (Ön Bacak)', ui_group: 'Bacak' },
  { id: 'hamstrings', label: 'Hamstring (Arka Bacak)', ui_group: 'Bacak' },
  { id: 'glutes', label: 'Gluteus (Kalça)', ui_group: 'Bacak' },
  { id: 'calves', label: 'Calf (Baldır)', ui_group: 'Bacak' },
  { id: 'adductors', label: 'Adductors (İç Bacak)', ui_group: 'Bacak' },
  { id: 'core', label: 'Core / Karın', ui_group: 'Core' },
] as const;

export type OnboardingMusclePyramidTag = {
  id: string;
  label: string;
};

export const ONBOARDING_MUSCLE_PYRAMID_ROWS: readonly (readonly OnboardingMusclePyramidTag[])[] = [
  [{ id: 'chest', label: 'Göğüs' }],
  [
    { id: 'traps', label: 'Trapez' },
    { id: 'lats', label: 'Kanat' },
  ],
  [
    { id: 'front_delts', label: 'Ön Omuz' },
    { id: 'side_delts', label: 'Yan Omuz' },
    { id: 'rear_delts', label: 'Arka Omuz' },
  ],
  [
    { id: 'biceps', label: 'Biceps' },
    { id: 'triceps', label: 'Triceps' },
    { id: 'forearms', label: 'Bilek' },
    { id: 'core', label: 'Core' },
  ],
  [
    { id: 'spinal_erectors', label: 'Bel' },
    { id: 'upper_back', label: 'Üst Sırt' },
    { id: 'rotator_cuff', label: 'Rotator Cuff' },
    { id: 'glutes', label: 'Kalça' },
  ],
  [
    { id: 'quadriceps', label: 'Quadriceps' },
    { id: 'hamstrings', label: 'Hamstring' },
    { id: 'adductors', label: 'İç Bacak' },
    { id: 'calves', label: 'Baldır' },
  ],
] as const;

export const ONBOARDING_MUSCLE_LABELS: Record<string, string> = Object.fromEntries(
  ONBOARDING_MUSCLE_PYRAMID_ROWS.flat().map((item) => [item.id, item.label]),
);

export type OnboardingMusclePreset = {
  id: string;
  title: string;
  subtitle: string;
  muscles: string[];
  accent: string;
  tintBg: string;
};

export const ONBOARDING_MUSCLE_PRESETS: readonly OnboardingMusclePreset[] = [
  {
    id: 'v_taper',
    title: 'V-Taper',
    subtitle: 'Kanat · Yan Omuz · Göğüs',
    muscles: ['lats', 'side_delts', 'chest'],
    accent: '#C084FC',
    tintBg: 'rgba(139, 92, 246, 0.20)',
  },
  {
    id: 'arm_shoulder',
    title: 'Kol & Omuz',
    subtitle: 'Yan Omuz · Biceps · Triceps',
    muscles: ['side_delts', 'biceps', 'triceps'],
    accent: '#38BDF8',
    tintBg: 'rgba(56, 189, 248, 0.18)',
  },
  {
    id: 'lower_body',
    title: 'Alt Gövde',
    subtitle: 'Quad · Kalça · Hamstring',
    muscles: ['quadriceps', 'glutes', 'hamstrings'],
    accent: '#34D399',
    tintBg: 'rgba(16, 185, 129, 0.18)',
  },
] as const;
