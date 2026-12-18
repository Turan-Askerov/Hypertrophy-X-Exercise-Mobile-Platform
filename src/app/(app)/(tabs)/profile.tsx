import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { authApi } from '@/api/auth';
import { API_BASE_URL } from '@/config/env';
import { useAuth } from '@/auth/auth-provider';
import { ProfileAvatarViewerModal } from '@/components/profile/profile-avatar-viewer-modal';
import {
  AboutBottomSheetModal,
  ThemeBottomSheetModal,
  UnitsBottomSheetModal,
} from '@/components/profile/profile-settings-modals';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AccountDeletedModal, AppNoticeModal, ConfirmDialog } from '@/components/ui/alert-panels';
import { ModernSwitch } from '@/components/ui/modern-switch';
import { Skeleton } from '@/components/ui/skeleton';
import { TopNeonToast, type TopNeonToastTone } from '@/components/ui/top-neon-toast';
import { Spacing } from '@/constants/theme';
import { useExercises } from '@/hooks/use-exercises';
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

const SettingItem = React.memo(function SettingItem({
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
            <Feather
              name="chevron-right"
              size={18}
              color={destructive ? '#ef4444' : '#64748b'}
            />
          </>
        )}
      </View>
    </TouchableOpacity>
  );
});

export default function ProfileScreen() {
  const router = useRouter();
  const { signOut, state: authState } = useAuth();
  const { workouts } = useWorkouts();
  const { exercises: catalogExercises } = useExercises();
  const {
    user,
    loading,
    error,
    refetch,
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
    'units' | 'language' | 'theme' | 'about' | 'deleteAccount' | null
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
      }),
    [workouts, catalogExercises, user]
  );

  // ─── Dinamik Kullanıcı Antrenman & Devamlılık İstatistikleri ───
  const workoutStats = useMemo(() => {
    const list = Array.isArray(workouts) ? workouts : [];
    const totalCount = list.length;

    // 1. Bu Hafta tamamlanan seanslar (O(N) string aralığı karşılaştırması)
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diffToMonday = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const pad = (n: number) => String(n).padStart(2, '0');
    const toIsoDay = (d: Date) =>
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const mondayIso = toIsoDay(monday);
    const sundayIso = toIsoDay(sunday);

    let thisWeekCount = 0;
    for (const w of list) {
      if (!w || !w.date) continue;
      const dateKey = String(w.date).trim().slice(0, 10);
      if (dateKey.length === 10 && dateKey >= mondayIso && dateKey <= sundayIso) {
        thisWeekCount++;
      }
    }

    // 2. Devamlılık Yüzdesi: Üyelik başlangıcından (user.created_at) bu yana kaçırılan antrenmanlara göre
    let consistencyRate = 0;
    if (user?.created_at && totalCount > 0) {
      const regDate = new Date(user.created_at);
      if (!isNaN(regDate.getTime())) {
        const diffMs = Math.max(0, now.getTime() - regDate.getTime());
        const elapsedDays = Math.max(1, diffMs / (1000 * 60 * 60 * 24));
        const elapsedWeeks = Math.max(1, elapsedDays / 7);
        const targetDaysPerWeek = Number(user.days_per_week) || 4;
        const totalTarget = elapsedWeeks * targetDaysPerWeek;

        if (totalTarget > 0) {
          consistencyRate = Math.min(100, Math.max(0, Math.round((totalCount / totalTarget) * 100)));
        }
      }
    }

    return {
      thisWeekCount,
      totalCount,
      consistencyRate,
    };
  }, [workouts, user]);

  // Seviye Rozet Bilgisi
  const levelBadgeInfo =
    rpgState.currentLevel >= 6
      ? { label: 'Elit Atlet', color: colors.amberLight }
      : rpgState.currentLevel >= 3
        ? { label: 'İleri Seviye', color: colors.purpleLight }
        : { label: 'Başlangıç Atlet', color: colors.emeraldLight };

  const rawAvatarUrl = user?.avatar_url;
  const avatarUri = useMemo(() => {
    if (!rawAvatarUrl) return null;
    const trimmed = rawAvatarUrl.trim();
    return trimmed.length > 0 ? trimmed : null;
  }, [rawAvatarUrl]);

  const avatarSource = useMemo(
    () => (avatarUri ? { uri: avatarUri } : null),
    [avatarUri]
  );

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
              <Feather name="chevron-left" size={20} color={colors.text} />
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
          <Feather name="edit-2" size={17} color={colors.purpleLight} />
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
              {avatarSource ? (
                <Image
                  source={avatarSource}
                  style={styles.avatarImageFill}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  recyclingKey={`profile-avatar-${user.id}`}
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
                <Feather name="calendar" size={20} color="#C084FC" />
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
                <Feather name="zap" size={20} color="#34D399" />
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
                <Feather name="trending-up" size={20} color="#C084FC" />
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
            icon={<Feather name="user" size={19} color={colors.purpleLight} />}
            title="Kişisel Bilgiler"
            onPress={() => router.push('/(app)/personal-info' as any)}
          />
          <SettingItem
            icon={<Feather name="shield" size={19} color={colors.emeraldLight} />}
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
            icon={<Feather name="bell" size={19} color={colors.purpleLight} />}
            title="Bildirimler"
            subtitle="Aylık rapor ve e-posta bildirim tercihleri"
            onPress={() => router.push('/(app)/notifications' as any)}
          />
          <SettingItem
            icon={<Feather name="volume-2" size={19} color={colors.emeraldLight} />}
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
            icon={<Feather name="sliders" size={19} color={colors.cyan} />}
            title="Antrenman Tercihleri"
            subtitle="Kayıtlı salonlar, hareketler ve ekipmanlar"
            onPress={() => router.push('/(app)/workout-preferences' as any)}
          />
          <SettingItem
            icon={<Feather name="activity" size={19} color={colors.emeraldLight} />}
            title="Uzman Sistemi & Analiz"
            subtitle="Kas ağrısı (DOMS), sakatlık durumu ve önerilen split"
            onPress={() => router.push('/(app)/analyze' as any)}
          />
          <SettingItem
            icon={<Feather name="bar-chart-2" size={19} color={colors.purpleLight} />}
            title="Birimler"
            subtitle="Ağırlık ve vücut ölçüleri"
            valueBadge={`${weightUnit} · ${bodyMeasurementUnit}`}
            onPress={() => setActiveModal('units')}
          />
          <SettingItem
            icon={<Feather name="globe" size={19} color={colors.cyan} />}
            title="Dil"
            subtitle="Uygulama arayüz dili"
            valueBadge={language}
            onPress={() => setActiveModal('language')}
          />
          <SettingItem
            icon={<Feather name="moon" size={19} color={colors.amberLight} />}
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
            icon={<Feather name="mail" size={19} color={colors.purpleLight} />}
            title="Bize Ulaşın"
            subtitle="Destek ekibi ve iletişim"
            onPress={() => router.push('/(app)/contact' as any)}
          />
          <SettingItem
            icon={<Feather name="shield" size={19} color={colors.cyan} />}
            title="Gizlilik Politikası"
            subtitle="Veri güvenliği ve gizlilik bildirimi"
            onPress={() => {
              WebBrowser.openBrowserAsync(`${API_BASE_URL}/privacy`).catch((err) => {
                showErrorNotice(err, {
                  title: 'Bağlantı Açılamadı',
                  fallbackMessage: 'Gizlilik politikası sayfası şu anda açılamadı. Lütfen tekrar dene.',
                });
              });
            }}
          />
          <SettingItem
            icon={<Feather name="info" size={19} color={colors.textDim} />}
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
            icon={<Feather name="log-out" size={19} color={colors.amberLight} />}
            title="Oturumu Kapat"
            subtitle="Bu cihazdaki sporcu oturumunu sonlandır"
            onPress={() => setLogoutConfirmVisible(true)}
          />
          <SettingItem
            icon={<Feather name="trash-2" size={19} color={colors.rose} />}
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
                <Feather name="trash-2" size={19} color={colors.purpleLight} />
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
          avatarUri={avatarUri}
          displayName={user.nickname?.trim() || user.username}
          username={user.username}
          onClose={() => setAvatarViewerVisible(false)}
          onEditPress={() => router.push('/profile-edit')}
        />
      ) : null}

      {/* 12. HESAP SİLİNDİ KIRMIZI NEON PANOSU */}
      {accountDeletedModal.visible ? (
        <AccountDeletedModal
          visible
          message={accountDeletedModal.message}
          onConfirm={() => {
            setAccountDeletedModal({ visible: false, message: '' });
            signOut();
          }}
        />
      ) : null}

      {activeModal !== 'deleteAccount' ? (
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
  modalBackdropTap: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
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
  modalActionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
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
