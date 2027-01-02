export const APP_THEME_IDS = ['cyborg', 'dark', 'light'] as const;

export type AppThemeId = (typeof APP_THEME_IDS)[number];

export type SelectableAppThemeId = 'cyborg' | 'dark';

export const DEFAULT_APP_THEME_ID: SelectableAppThemeId = 'cyborg';

export const APP_THEME_LABELS: Record<AppThemeId, string> = {
  cyborg: 'Cyborg',
  dark: 'Koyu',
  light: 'Açık',
};

export type AppThemeOptionMeta = {
  id: AppThemeId;
  title: string;
  subtitle: string;
  badge: string;
  selectable: boolean;
  comingSoon: boolean;
};

export const APP_THEME_OPTIONS: readonly AppThemeOptionMeta[] = [
  {
    id: 'cyborg',
    title: 'Cyborg Tema',
    subtitle: 'Derin siber lacivert & neon mor vurgular',
    badge: 'Varsayılan',
    selectable: true,
    comingSoon: false,
  },
  {
    id: 'dark',
    title: 'Koyu Tema',
    subtitle: 'Saf obsidyen siyahı & sade grafit yüzeyler',
    badge: 'Obsidyen',
    selectable: true,
    comingSoon: false,
  },
  {
    id: 'light',
    title: 'Açık Tema',
    subtitle: 'Aydınlık ortamlar için ferah beyaz arayüz',
    badge: 'Yakında Gelecek',
    selectable: false,
    comingSoon: true,
  },
] as const;

export function isAppThemeSelectable(id: unknown): id is SelectableAppThemeId {
  return id === 'cyborg' || id === 'dark';
}

/**
 * Kaydedilmiş veya dışarıdan gelen tema değerini güvenli biçimde
 * aktif seçilebilir temaya ('cyborg' | 'dark') daraltır.
 * 'light' (Yakında Gelecek), eski 'Sistem' veya geçersiz değerler 'cyborg' döner.
 */
export function resolveSelectableAppThemeId(raw: unknown): SelectableAppThemeId {
  if (raw === 'dark' || raw === 'Koyu') {
    return 'dark';
  }
  if (raw === 'cyborg' || raw === 'Cyborg') {
    return 'cyborg';
  }
  return DEFAULT_APP_THEME_ID;
}

export type AppThemeTokens = {
  id: SelectableAppThemeId;
  statusBarStyle: 'light' | 'dark';

  // Yüzeyler
  background: string;
  surface: string;
  surfaceAlt: string;
  surfaceInner: string;
  surfaceElevated: string;
  itemBg: string;
  inputBg: string;
  trackBg: string;
  modalSheetBg: string;
  tabBarBg: string;
  subtleFill: string;

  // Kenarlıklar & Gölgeler
  border: string;
  borderSoft: string;
  borderStrong: string;
  sheetTopBorder: string;
  sheetSideBorder: string;
  sheetShadowColor: string;
  sheetShadowOpacity: number;
  handleColor: string;
  handleGlowOpacity: number;

  // Metinler
  text: string;
  textSecondary: string;
  textDim: string;
  onPrimary: string;

  // Birincil Marka Vurgusu
  primary: string;
  primaryLight: string;
  primaryDark: string;
  primaryBg: string;
  primaryActiveBg: string;
  primaryBorder: string;
  primaryActiveBorder: string;

  // Alt Sekme Çubuğu
  tabActive: string;
  tabInactive: string;

  // Semantik Durum & İkon Vurguları
  emerald: string;
  emeraldLight: string;
  emeraldBg: string;
  emeraldBorder: string;

  amber: string;
  amberLight: string;
  amberBg: string;
  amberBorder: string;

  cyan: string;
  cyanLight: string;
  cyanBg: string;
  cyanBorder: string;

  pink: string;
  pinkLight: string;
  pinkBg: string;
  pinkBorder: string;

  rose: string;
  roseLight: string;
  roseBg: string;
  roseBorder: string;

  danger: string;
  dangerLight: string;
  dangerBg: string;
  dangerBorder: string;
};

/**
 * CYBORG TEMA — Uygulamanın mevcut imza siber-lacivert ve neon mor görünümü.
 */
export const CYBORG_THEME: AppThemeTokens = {
  id: 'cyborg',
  statusBarStyle: 'light',

  background: '#080B14',
  surface: '#101524',
  surfaceAlt: '#0F1528',
  surfaceInner: '#0C101C',
  surfaceElevated: '#161E33',
  itemBg: '#121829',
  inputBg: '#161E33',
  trackBg: '#1E2538',
  modalSheetBg: '#0C101C',
  tabBarBg: '#080B14',
  subtleFill: 'rgba(255, 255, 255, 0.05)',

  border: 'rgba(255, 255, 255, 0.08)',
  borderSoft: 'rgba(255, 255, 255, 0.05)',
  borderStrong: 'rgba(139, 92, 246, 0.35)',
  sheetTopBorder: '#C084FC',
  sheetSideBorder: 'rgba(139, 92, 246, 0.35)',
  sheetShadowColor: '#8B5CF6',
  sheetShadowOpacity: 0.35,
  handleColor: '#C084FC',
  handleGlowOpacity: 0.8,

  text: '#F8FAFC',
  textSecondary: '#94A3B8',
  textDim: '#64748B',
  onPrimary: '#FFFFFF',

  primary: '#8B5CF6',
  primaryLight: '#C084FC',
  primaryDark: '#7C3AED',
  primaryBg: 'rgba(139, 92, 246, 0.14)',
  primaryActiveBg: 'rgba(139, 92, 246, 0.28)',
  primaryBorder: 'rgba(139, 92, 246, 0.35)',
  primaryActiveBorder: 'rgba(139, 92, 246, 0.60)',

  tabActive: '#C084FC',
  tabInactive: '#94A3B8',

  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.35)',

  amber: '#F59E0B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.12)',
  amberBorder: 'rgba(245, 158, 11, 0.30)',

  cyan: '#38BDF8',
  cyanLight: '#7DD3FC',
  cyanBg: 'rgba(56, 189, 248, 0.12)',
  cyanBorder: 'rgba(56, 189, 248, 0.30)',

  pink: '#EC4899',
  pinkLight: '#F472B6',
  pinkBg: 'rgba(236, 72, 153, 0.12)',
  pinkBorder: 'rgba(236, 72, 153, 0.28)',

  rose: '#F43F5E',
  roseLight: '#FB7185',
  roseBg: 'rgba(251, 113, 133, 0.12)',
  roseBorder: 'rgba(251, 113, 133, 0.30)',

  danger: '#EF4444',
  dangerLight: '#F87171',
  dangerBg: 'rgba(239, 68, 68, 0.12)',
  dangerBorder: 'rgba(239, 68, 68, 0.35)',
};

/**
 * KOYU TEMA — Örnek fitness uygulamasından kalibre edilen saf obsidyen siyahı
 * ve nötr grafit yüzeyler. Parlayan neon çerçeve ve mor gölgeler kaldırılırken
 * Hypertrophy-X'in özgün ikon/rozet renk kimliği korunur.
 */
export const DARK_THEME: AppThemeTokens = {
  id: 'dark',
  statusBarStyle: 'light',

  background: '#07080C',
  surface: '#121318',
  surfaceAlt: '#15161C',
  surfaceInner: '#0D0E13',
  surfaceElevated: '#1C1D24',
  itemBg: '#17181F',
  inputBg: '#1B1C23',
  trackBg: '#25262E',
  modalSheetBg: '#101116',
  tabBarBg: '#090A0E',
  subtleFill: 'rgba(255, 255, 255, 0.045)',

  border: 'rgba(255, 255, 255, 0.07)',
  borderSoft: 'rgba(255, 255, 255, 0.045)',
  borderStrong: 'rgba(255, 255, 255, 0.13)',
  sheetTopBorder: 'rgba(255, 255, 255, 0.12)',
  sheetSideBorder: 'rgba(255, 255, 255, 0.07)',
  sheetShadowColor: '#000000',
  sheetShadowOpacity: 0.55,
  handleColor: '#3F414B',
  handleGlowOpacity: 0,

  text: '#F4F4F6',
  textSecondary: '#9CA3AF',
  textDim: '#6B7280',
  onPrimary: '#FFFFFF',

  primary: '#8B5CF6',
  primaryLight: '#A78BFA',
  primaryDark: '#7C3AED',
  primaryBg: 'rgba(139, 92, 246, 0.11)',
  primaryActiveBg: 'rgba(139, 92, 246, 0.20)',
  primaryBorder: 'rgba(167, 139, 250, 0.24)',
  primaryActiveBorder: 'rgba(167, 139, 250, 0.42)',

  tabActive: '#A78BFA',
  tabInactive: '#6B7280',

  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.11)',
  emeraldBorder: 'rgba(16, 185, 129, 0.25)',

  amber: '#F59E0B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.10)',
  amberBorder: 'rgba(245, 158, 11, 0.25)',

  cyan: '#38BDF8',
  cyanLight: '#7DD3FC',
  cyanBg: 'rgba(56, 189, 248, 0.10)',
  cyanBorder: 'rgba(56, 189, 248, 0.25)',

  pink: '#EC4899',
  pinkLight: '#F472B6',
  pinkBg: 'rgba(236, 72, 153, 0.10)',
  pinkBorder: 'rgba(236, 72, 153, 0.24)',

  rose: '#F43F5E',
  roseLight: '#FB7185',
  roseBg: 'rgba(244, 63, 94, 0.10)',
  roseBorder: 'rgba(244, 63, 94, 0.25)',

  danger: '#EF4444',
  dangerLight: '#F87171',
  dangerBg: 'rgba(239, 68, 68, 0.10)',
  dangerBorder: 'rgba(239, 68, 68, 0.28)',
};

export const APP_THEMES: Record<SelectableAppThemeId, AppThemeTokens> = {
  cyborg: CYBORG_THEME,
  dark: DARK_THEME,
};

export function getAppThemeTokens(themeId: unknown): AppThemeTokens {
  return APP_THEMES[resolveSelectableAppThemeId(themeId)];
}

/**
 * Ekranlarda kullanılan ortak `colors` sözlüğünü aktif tema token'larından üretir.
 * Cyborg modunda mevcut ekran sabitleriyle birebir aynı değerleri verirken,
 * Koyu modda obsidyen/grafit yüzeylere ve parlamasız nötr kenarlıklara geçer.
 */
export function buildSubScreenColors(theme: AppThemeTokens) {
  const isCyborg = theme.id === 'cyborg';
  return {
    isCyborg,
    background: theme.background,
    bg: theme.background,
    cardBg: theme.surface,
    surfaceAlt: theme.surfaceAlt,
    cardBgInner: theme.surfaceInner,
    surfaceElevated: theme.surfaceElevated,
    itemBg: theme.itemBg,
    inputBg: isCyborg ? theme.surfaceInner : theme.inputBg,
    trackBg: theme.trackBg,
    subtleFill: theme.subtleFill,

    cardBorder: theme.border,
    border: theme.border,
    divider: theme.borderSoft,
    cardBorderHover: theme.borderStrong,

    text: theme.text,
    textMuted: theme.textSecondary,
    muted: theme.textSecondary,
    textDim: theme.textDim,
    dim: theme.textDim,
    onPrimary: theme.onPrimary,

    purple: theme.primary,
    purpleLight: theme.primaryLight,
    purpleDark: theme.primaryDark,
    purpleGlow: isCyborg ? '#A855F7' : '#000000',
    purpleBg: theme.primaryBg,
    purpleActiveBg: theme.primaryActiveBg,
    purpleBorder: theme.primaryBorder,
    purpleActiveBorder: theme.primaryActiveBorder,

    emerald: theme.emerald,
    emeraldLight: theme.emeraldLight,
    emeraldBg: theme.emeraldBg,
    emeraldBorder: theme.emeraldBorder,

    amber: theme.amber,
    amberLight: theme.amberLight,
    amberBg: theme.amberBg,
    amberBorder: theme.amberBorder,

    cyan: theme.cyan,
    cyanLight: theme.cyanLight,
    cyanBg: theme.cyanBg,
    cyanBorder: theme.cyanBorder,

    pink: theme.pink,
    pinkLight: theme.pinkLight,
    pinkBg: theme.pinkBg,
    pinkBorder: theme.pinkBorder,

    rose: theme.rose,
    roseLight: theme.roseLight,
    roseBg: theme.roseBg,
    roseBorder: theme.roseBorder,

    danger: theme.danger,
    dangerLight: theme.dangerLight,
    dangerBg: theme.dangerBg,
    dangerBorder: theme.dangerBorder,

    modalSheetBg: theme.modalSheetBg,
    modalHandle: theme.handleColor,
    sheetTopBorder: theme.sheetTopBorder,
    sheetSideBorder: theme.sheetSideBorder,
    sheetShadowColor: theme.sheetShadowColor,
    sheetShadowOpacity: theme.sheetShadowOpacity,
    handleGlowOpacity: theme.handleGlowOpacity,
  };
}

export type SubScreenColors = ReturnType<typeof buildSubScreenColors>;
