import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { formatDurationHuman } from '@/components/workout/workout-timer-bar';
import { AppColors, Spacing } from '@/constants/theme';
import { formatTrDate } from '@/lib/rpe';
import { formatVolume } from '@/lib/volume';
import { useAppTheme } from '@/providers/theme-provider';

// ─────────────────────────────────────────────────────────────────────────────
// 1. Ortak SVG İkonlar
// ─────────────────────────────────────────────────────────────────────────────

export function SuccessCheckIcon({
  size = 28,
  color = '#34D399',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="9.5" strokeWidth="1.9" stroke={color} />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.4"
        d="M8.5 12.3l2.4 2.4 4.8-5.1"
      />
    </Svg>
  );
}

function DeleteTrashIcon({ size = 22, color = '#EF4444' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CautionTriangleIcon({ size = 18, color = '#F87171' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function FlameMiniIcon({ size = 14, color = '#C084FC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 2.5c1.5 3 4.5 4.7 4.5 8.2a4.5 4.5 0 01-9 0c0-1.9.8-3.6 2-4.8.2 1.5 1 2.4 2 2.9-.2-2-.1-4.1.5-6.3z"
      />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 21.5a6.5 6.5 0 006.5-6.5c0-4.2-3.5-7.2-6.5-10-3 2.8-6.5 5.8-6.5 10a6.5 6.5 0 006.5 6.5z"
      />
    </Svg>
  );
}

function NotePencilIcon({ size = 13, color = '#94A3B8' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"
      />
    </Svg>
  );
}

function AlertExclamationIcon({ size = 26, color = '#F59E0B' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="10" strokeWidth="2" stroke={color} />
      <Line x1="12" y1="8" x2="12" y2="12.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      <Circle cx="12" cy="16.2" r="1.1" fill={color} />
    </Svg>
  );
}

function DumbbellAlertIcon({ size = 26, color = '#C084FC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M6 5v14M18 5v14M3 8v8M21 8v8M6 12h12"
      />
      <Circle cx="12" cy="12" r="2.5" fill={color} />
    </Svg>
  );
}

function AlertCalendarIcon({ size = 26, color = '#C084FC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
      <Line x1="12" y1="13" x2="12" y2="15.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      <Circle cx="12" cy="18" r="0.9" fill={color} />
    </Svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Ortak Neon Zümrüt Başarı Kabuğu (SuccessSummaryModal)
// ─────────────────────────────────────────────────────────────────────────────

export type SuccessSummaryModalProps = {
  visible: boolean;
  eyebrowText: string;
  title: string;
  message: string;
  onClose: () => void;
  buttonText?: string;
  buttonAccessibilityLabel?: string;
  buttonAlign?: 'full' | 'left' | 'right';
  children: React.ReactNode;
};

/**
 * Kayıt/güncelleme işlemlerinden sonra açılan neon zümrüt temalı ortak başarı panosu kabuğu.
 */
export function SuccessSummaryModal({
  visible,
  eyebrowText,
  title,
  message,
  onClose,
  buttonText = 'Tamam',
  buttonAccessibilityLabel = 'Tamam',
  buttonAlign = 'full',
  children,
}: SuccessSummaryModalProps) {
  const { theme, isCyborg } = useAppTheme();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={successShellStyles.overlay} onPress={onClose}>
        <Pressable
          style={[
            successShellStyles.card,
            {
              backgroundColor: isCyborg ? '#0D111E' : theme.surface,
              shadowColor: isCyborg ? '#10B981' : '#000000',
              shadowOpacity: isCyborg ? 0.25 : 0.5,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Neon Zümrüt Başarı İkonu */}
          <View style={successShellStyles.iconCircle}>
            <SuccessCheckIcon size={28} color="#34D399" />
          </View>

          {/* Durum Etiketi */}
          <View style={successShellStyles.eyebrowPill}>
            <Text style={successShellStyles.eyebrowText} numberOfLines={1}>
              {eyebrowText}
            </Text>
          </View>

          {/* Başlık ve Açıklama */}
          <Text style={successShellStyles.title}>{title}</Text>
          <Text style={successShellStyles.message}>{message}</Text>

          {/* Özet İçerik Alanı */}
          {children}

          {/* Neon Zümrüt Tamam Butonu */}
          <TouchableOpacity
            style={
              buttonAlign === 'right'
                ? successShellStyles.neonBtnRight
                : buttonAlign === 'left'
                ? successShellStyles.neonBtnLeft
                : successShellStyles.neonBtn
            }
            onPress={onClose}
            activeOpacity={0.78}
            accessibilityRole="button"
            accessibilityLabel={buttonAccessibilityLabel}
          >
            <Text style={successShellStyles.neonBtnText}>{buttonText}</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export const successSummaryStyles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 9,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  statVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F1F5F9',
  },
  statValHighlight: {
    fontSize: 12,
    fontWeight: '800',
    color: '#34D399',
  },
});

const successShellStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 345,
    backgroundColor: '#0D111E',
    borderRadius: 22,
    borderWidth: 1.8,
    borderColor: 'rgba(16, 185, 129, 0.55)',
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1.8,
    borderColor: '#34D399',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  eyebrowPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.32)',
    marginBottom: 10,
    maxWidth: '100%',
  },
  eyebrowText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#34D399',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: -0.3,
    marginBottom: 6,
    textAlign: 'center',
  },
  message: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 18,
    paddingHorizontal: 4,
  },
  neonBtn: {
    width: '100%',
    height: 46,
    borderRadius: 13,
    borderWidth: 1.8,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  neonBtnLeft: {
    alignSelf: 'flex-start',
    paddingHorizontal: 28,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  neonBtnRight: {
    alignSelf: 'flex-end',
    paddingHorizontal: 28,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  neonBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#6EE7B7',
    letterSpacing: 0.4,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Antrenman Kayıt Başarı Panosu (WorkoutSaveSuccessModal)
// ─────────────────────────────────────────────────────────────────────────────

export type WorkoutSaveSuccessModalProps = {
  visible: boolean;
  isEditing?: boolean;
  sessionType?: string | null;
  durationSeconds: number;
  exerciseCount: number;
  totalSetsCount: number;
  totalVolume: number;
  onClose: () => void;
};

/**
 * Antrenman kaydedildikten veya güncellendikten sonra ekranın ortasında açılan
 * neon zümrüt temalı tebrik ve özet panosu.
 */
export function WorkoutSaveSuccessModal({
  visible,
  isEditing = false,
  sessionType,
  durationSeconds,
  exerciseCount,
  totalSetsCount,
  totalVolume,
  onClose,
}: WorkoutSaveSuccessModalProps) {
  const cleanSession = sessionType?.trim();
  const eyebrowText = cleanSession
    ? `${cleanSession.toLocaleUpperCase('tr-TR')} · ${isEditing ? 'GÜNCELLENDİ' : 'TAMAMLANDI'}`
    : isEditing
    ? 'KAYIT GÜNCELLENDİ'
    : 'ANTRENMAN TAMAMLANDI';

  const message = isEditing
    ? 'Antrenmanınız başarıyla güncellendi.'
    : 'Antrenmanınız başarıyla kaydedildi.';

  return (
    <SuccessSummaryModal
      visible={visible}
      eyebrowText={eyebrowText}
      title="Tebrikler! 💪"
      message={message}
      onClose={onClose}
      buttonAccessibilityLabel="Tamam, antrenman geçmişine git"
    >
      {/* Mini Özet Şeridi */}
      <View style={successSummaryStyles.statsRow}>
        <View style={successSummaryStyles.statBox}>
          <Text style={successSummaryStyles.statLabel} numberOfLines={1}>
            SÜRE
          </Text>
          <Text style={successSummaryStyles.statVal} numberOfLines={1}>
            {formatDurationHuman(durationSeconds)}
          </Text>
        </View>

        <View style={successSummaryStyles.statBox}>
          <Text style={successSummaryStyles.statLabel} numberOfLines={1}>
            HAREKET
          </Text>
          <Text style={successSummaryStyles.statVal} numberOfLines={1}>
            {exerciseCount} / {totalSetsCount} set
          </Text>
        </View>

        <View style={successSummaryStyles.statBox}>
          <Text style={successSummaryStyles.statLabel} numberOfLines={1}>
            HACİM
          </Text>
          <Text style={successSummaryStyles.statValHighlight} numberOfLines={1}>
            {totalVolume > 0 ? formatVolume(totalVolume) : 'V.A.'}
          </Text>
        </View>
      </View>
    </SuccessSummaryModal>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Beslenme Kayıt Başarı Panosu (NutritionSaveSuccessModal)
// ─────────────────────────────────────────────────────────────────────────────

export type NutritionSaveSuccessModalProps = {
  visible: boolean;
  isUpdating?: boolean;
  dateIso: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  notes?: string;
  onClose: () => void;
};

/**
 * Beslenme verileri kaydedildikten veya güncellendikten sonra açılan
 * makro özeti ve günün notunu gösteren neon zümrüt başarı panosu.
 */
export function NutritionSaveSuccessModal({
  visible,
  isUpdating = false,
  dateIso,
  calories,
  protein,
  carbs,
  fat,
  notes,
  onClose,
}: NutritionSaveSuccessModalProps) {
  const formattedDate = formatTrDate(dateIso);
  const eyebrowText = `${formattedDate} · ${
    isUpdating ? 'BESLENME GÜNCELLENDİ' : 'BESLENME KAYDEDİLDİ'
  }`;
  const message = isUpdating
    ? 'Günlük beslenme verileriniz başarıyla güncellendi.'
    : 'Günlük beslenme verileriniz başarıyla kaydedildi.';
  const cleanNotes = notes?.trim() ?? '';

  const macroBoxes = [
    { key: 'protein', label: 'PROTEİN', value: protein, color: '#FB7185' },
    { key: 'carbs', label: 'KARBONHİDRAT', value: carbs, color: '#FBBF24' },
    { key: 'fat', label: 'YAĞ', value: fat, color: '#38BDF8' },
  ] as const;

  return (
    <SuccessSummaryModal
      visible={visible}
      eyebrowText={eyebrowText}
      title="Harika! 🥗"
      message={message}
      onClose={onClose}
      buttonAccessibilityLabel="Tamam, beslenme özetini kapat"
    >
      {/* Toplam Kalori Vurgu Şeridi */}
      <View style={nutritionStyles.calorieRow}>
        <View style={nutritionStyles.calorieLeft}>
          <FlameMiniIcon size={15} color="#C084FC" />
          <Text style={nutritionStyles.calorieLabel} numberOfLines={1}>
            TOPLAM KALORİ
          </Text>
        </View>
        <Text style={nutritionStyles.calorieVal} numberOfLines={1}>
          {calories.toLocaleString('tr-TR')} kcal
        </Text>
      </View>

      {/* 3 Sütunlu Özet Makro Kartları */}
      <View style={successSummaryStyles.statsRow}>
        {macroBoxes.map((box) => (
          <View key={box.key} style={successSummaryStyles.statBox}>
            <Text
              style={[successSummaryStyles.statLabel, { color: box.color }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {box.label}
            </Text>
            <Text style={successSummaryStyles.statVal} numberOfLines={1}>
              {box.value.toLocaleString('tr-TR')} g
            </Text>
          </View>
        ))}
      </View>

      {/* Günün Notu Bölümü */}
      <View style={nutritionStyles.noteCard}>
        <View style={nutritionStyles.noteHeader}>
          <NotePencilIcon size={12} color="#94A3B8" />
          <Text style={nutritionStyles.noteTitle} numberOfLines={1}>
            GÜNÜN NOTU
          </Text>
        </View>
        <Text
          style={cleanNotes ? nutritionStyles.noteBody : nutritionStyles.notePlaceholder}
          numberOfLines={4}
        >
          {cleanNotes || 'Not eklenmedi.'}
        </Text>
      </View>
    </SuccessSummaryModal>
  );
}

const nutritionStyles = StyleSheet.create({
  calorieRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(192, 132, 252, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.28)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  calorieLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  calorieLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#CBD5E1',
    letterSpacing: 0.6,
  },
  calorieVal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#C084FC',
    fontVariant: ['tabular-nums'],
  },
  noteCard: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  noteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  noteTitle: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  noteBody: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#E2E8F0',
    fontWeight: '500',
  },
  notePlaceholder: {
    fontSize: 12,
    lineHeight: 17,
    color: '#64748B',
    fontStyle: 'italic',
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. Profil Kayıt Başarı Panosu (ProfileSaveSuccessModal)
// ─────────────────────────────────────────────────────────────────────────────

export type ProfileSaveSuccessModalProps = {
  visible: boolean;
  displayName: string;
  username?: string | null;
  email?: string | null;
  avatarUri?: string | null;
  nicknameChanged: boolean;
  avatarChanged: boolean;
  onClose: () => void;
};

/**
 * Profil bilgileri (takma ad ve avatar) kaydedildikten sonra ekranın ortasında
 * açılan neon zümrüt temalı profil özeti ve başarı panosu.
 */
export function ProfileSaveSuccessModal({
  visible,
  displayName,
  username,
  email,
  avatarUri,
  nicknameChanged,
  avatarChanged,
  onClose,
}: ProfileSaveSuccessModalProps) {
  const cleanName = displayName.trim() || username?.trim() || 'Sporcu';
  const cleanAvatarUri = avatarUri?.trim() || null;
  const initials = cleanName.slice(0, 2).toUpperCase();
  const handleText = username?.trim() ? `@${username.trim()}` : '';
  const metaLine = [handleText, email?.trim() || ''].filter(Boolean).join(' · ');

  const avatarValueText = avatarChanged
    ? cleanAvatarUri
      ? 'Yeni Fotoğraf'
      : 'Kaldırıldı'
    : cleanAvatarUri
    ? 'Özel Fotoğraf'
    : 'Baş Harf';

  const summaryBoxes = [
    {
      key: 'nickname',
      label: 'TAKMA AD',
      value: cleanName,
      changed: nicknameChanged,
      subLabel: nicknameChanged ? 'Güncellendi' : 'Korundu',
    },
    {
      key: 'avatar',
      label: 'PROFİL FOTOĞRAFI',
      value: avatarValueText,
      changed: avatarChanged,
      subLabel: avatarChanged ? 'Güncellendi' : 'Korundu',
    },
  ] as const;

  return (
    <SuccessSummaryModal
      visible={visible}
      eyebrowText="PROFİL GÜNCELLENDİ"
      title="Harika! ✨"
      message="Profil bilgileriniz başarıyla kaydedildi."
      onClose={onClose}
      buttonAccessibilityLabel="Tamam, profil ekranına dön"
    >
      {/* Güncel Profil Kimlik Kartı */}
      <View style={profileSaveStyles.profileCard}>
        <View style={profileSaveStyles.avatarRing}>
          {cleanAvatarUri ? (
            <Image
              source={{ uri: cleanAvatarUri }}
              style={profileSaveStyles.avatarImage}
              contentFit="cover"
            />
          ) : (
            <Text style={profileSaveStyles.avatarInitials}>{initials}</Text>
          )}
        </View>

        <View style={profileSaveStyles.identityCol}>
          <Text style={profileSaveStyles.identityName} numberOfLines={1}>
            {cleanName}
          </Text>
          {metaLine ? (
            <Text style={profileSaveStyles.identityMeta} numberOfLines={1}>
              {metaLine}
            </Text>
          ) : null}
        </View>

        <View style={profileSaveStyles.activeBadge}>
          <View style={profileSaveStyles.activeDot} />
          <Text style={profileSaveStyles.activeBadgeText} numberOfLines={1}>
            Güncel
          </Text>
        </View>
      </View>

      {/* 2 Sütunlu Değişiklik Özeti */}
      <View style={successSummaryStyles.statsRow}>
        {summaryBoxes.map((box) => (
          <View key={box.key} style={successSummaryStyles.statBox}>
            <Text
              style={successSummaryStyles.statLabel}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {box.label}
            </Text>
            <Text
              style={
                box.changed ? successSummaryStyles.statValHighlight : successSummaryStyles.statVal
              }
              numberOfLines={1}
            >
              {box.value}
            </Text>
            <Text
              style={[profileSaveStyles.statSubLabel, box.changed && profileSaveStyles.statSubLabelActive]}
              numberOfLines={1}
            >
              {box.subLabel}
            </Text>
          </View>
        ))}
      </View>
    </SuccessSummaryModal>
  );
}

const profileSaveStyles = StyleSheet.create({
  profileCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.28)',
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  avatarRing: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
    borderWidth: 1.5,
    borderColor: 'rgba(52, 211, 153, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 23,
  },
  avatarInitials: {
    fontSize: 16,
    fontWeight: '900',
    color: '#C084FC',
    letterSpacing: 0.5,
  },
  identityCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  identityName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  identityMeta: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.34)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#34D399',
  },
  statSubLabel: {
    marginTop: 2,
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
  },
  statSubLabelActive: {
    color: 'rgba(52, 211, 153, 0.85)',
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. Kişisel Bilgiler Güncelleme Başarı Panosu (PersonalInfoSaveSuccessModal)
// ─────────────────────────────────────────────────────────────────────────────

export type PersonalInfoSaveSuccessModalProps = {
  visible: boolean;
  gender: 'male' | 'female';
  age: number | null;
  height: number | null;
  weight: number | null;
  targetWeight: number | null;
  goalLabel: string;
  fitnessLevelLabel: string;
  daysPerWeek: number;
  sessionTimeMins: number;
  onClose: () => void;
};

function formatKgValue(val: number | null): string {
  if (val === null || !Number.isFinite(val) || val <= 0) return '—';
  const rounded = Math.round(val * 10) / 10;
  return `${String(rounded).replace('.', ',')} kg`;
}

/**
 * Kişisel bilgiler ve hedefler güncellendikten sonra ekranın ortasında
 * açılan neon zümrüt temalı biyometri ve antrenman özeti panosu.
 */
export function PersonalInfoSaveSuccessModal({
  visible,
  gender,
  age,
  height,
  weight,
  targetWeight,
  goalLabel,
  fitnessLevelLabel,
  daysPerWeek,
  sessionTimeMins,
  onClose,
}: PersonalInfoSaveSuccessModalProps) {
  const measurementBoxes = [
    {
      key: 'height',
      label: 'BOY',
      value: height && height > 0 ? `${Math.round(height)} cm` : '—',
      color: '#38BDF8',
      highlight: false,
    },
    {
      key: 'weight',
      label: 'KİLO',
      value: formatKgValue(weight),
      color: '#34D399',
      highlight: true,
    },
    {
      key: 'target',
      label: 'HEDEF KİLO',
      value: formatKgValue(targetWeight),
      color: '#FBBF24',
      highlight: false,
    },
  ] as const;

  const scheduleBoxes = [
    {
      key: 'profile',
      label: 'YAŞ & CİNSİYET',
      value: `${age && age > 0 ? `${age} yaş` : '—'} · ${gender === 'female' ? 'Kadın' : 'Erkek'}`,
    },
    {
      key: 'tempo',
      label: 'HAFTALIK TEMPO',
      value: `${daysPerWeek} gün · ${sessionTimeMins} dk`,
    },
  ] as const;

  return (
    <SuccessSummaryModal
      visible={visible}
      eyebrowText="KİŞİSEL BİLGİLER GÜNCELLENDİ"
      title="Harika! 🎯"
      message="Kişisel bilgileriniz başarıyla güncellendi."
      onClose={onClose}
      buttonAccessibilityLabel="Tamam, kişisel bilgiler özetini kapat"
    >
      {/* Hedef & Seviye Vurgu Kartı */}
      <View style={personalInfoStyles.goalCard}>
        <View style={personalInfoStyles.goalLeft}>
          <Text style={personalInfoStyles.goalLabel} numberOfLines={1}>
            ANTRENMAN HEDEFİ
          </Text>
          <Text style={personalInfoStyles.goalValue} numberOfLines={1}>
            {goalLabel}
          </Text>
        </View>
        <View style={personalInfoStyles.levelPill}>
          <Text style={personalInfoStyles.levelPillText} numberOfLines={1}>
            {fitnessLevelLabel}
          </Text>
        </View>
      </View>

      {/* 3 Sütunlu Fiziksel Ölçüm Şeridi */}
      <View style={successSummaryStyles.statsRow}>
        {measurementBoxes.map((box) => (
          <View key={box.key} style={successSummaryStyles.statBox}>
            <Text
              style={[successSummaryStyles.statLabel, { color: box.color }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {box.label}
            </Text>
            <Text
              style={
                box.highlight ? successSummaryStyles.statValHighlight : successSummaryStyles.statVal
              }
              numberOfLines={1}
            >
              {box.value}
            </Text>
          </View>
        ))}
      </View>

      {/* 2 Sütunlu Yaş / Tempo Özeti */}
      <View style={successSummaryStyles.statsRow}>
        {scheduleBoxes.map((box) => (
          <View key={box.key} style={successSummaryStyles.statBox}>
            <Text
              style={successSummaryStyles.statLabel}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {box.label}
            </Text>
            <Text style={successSummaryStyles.statVal} numberOfLines={1}>
              {box.value}
            </Text>
          </View>
        ))}
      </View>
    </SuccessSummaryModal>
  );
}

const personalInfoStyles = StyleSheet.create({
  goalCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: 'rgba(192, 132, 252, 0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.28)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  goalLeft: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  goalLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: 0.6,
  },
  goalValue: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  levelPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.34)',
  },
  levelPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#34D399',
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. Kalıcı Silme Onay Panosu (DangerConfirmModal)
// ─────────────────────────────────────────────────────────────────────────────

export type DangerConfirmModalProps = {
  visible: boolean;
  title: string;
  subtitle: string;
  highlightText?: string;
  descriptionText: string;
  warningText: string;
  previewCard?: React.ReactNode;
  cancelText?: string;
  confirmText?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * Kalıcı silme işlemleri için bulanık arka planlı, kırmızı vurgu panolu ortak onay modalı.
 */
export function DangerConfirmModal({
  visible,
  title,
  subtitle,
  highlightText,
  descriptionText,
  warningText,
  previewCard,
  cancelText = 'Vazgeç',
  confirmText = 'Evet, Sil',
  busy = false,
  onCancel,
  onConfirm,
}: DangerConfirmModalProps) {
  const { theme, isCyborg } = useAppTheme();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={busy ? undefined : onCancel}
    >
      <Pressable style={dangerStyles.backdrop} onPress={busy ? undefined : onCancel}>
        {/* Arka Planı Bulanıklaştıran Katman (BlurView) */}
        <BlurView
          intensity={Platform.OS === 'ios' ? 35 : 25}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            dangerStyles.backdropTint,
            { backgroundColor: isCyborg ? 'rgba(5, 8, 20, 0.72)' : 'rgba(4, 5, 8, 0.80)' },
          ]}
          pointerEvents="none"
        />

        {/* Ortadaki Silme Onay Panosu Kartı */}
        <Pressable
          style={[
            dangerStyles.card,
            {
              backgroundColor: isCyborg ? '#0F1528' : theme.surface,
              shadowColor: isCyborg ? '#EF4444' : '#000000',
              shadowOpacity: isCyborg ? 0.28 : 0.55,
            },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Üst Kısım: Kırmızı İkon Kutusu + Başlık & Alt Başlık */}
          <View style={dangerStyles.headerRow}>
            <View style={dangerStyles.iconBox}>
              <DeleteTrashIcon size={22} color="#EF4444" />
            </View>
            <View style={dangerStyles.headerTextBox}>
              <Text style={dangerStyles.title}>{title}</Text>
              <Text style={dangerStyles.subtitle}>{subtitle}</Text>
            </View>
          </View>

          <View style={dangerStyles.divider} />

          {/* Detay Metni */}
          <Text style={dangerStyles.description}>
            {highlightText ? <Text style={dangerStyles.highlight}>{highlightText}</Text> : null}
            {descriptionText}
          </Text>

          {/* Opsiyonel Kayıt Önizleme Kartı (DOMS / Sakatlık vb.) */}
          {previewCard ? <View style={dangerStyles.previewWrap}>{previewCard}</View> : null}

          {/* Kesikli Çizgili Uyarı Kutusu */}
          <View style={dangerStyles.warningBox}>
            <CautionTriangleIcon size={18} color="#F87171" />
            <Text style={dangerStyles.warningText}>{warningText}</Text>
          </View>

          {/* Aksiyon Butonları */}
          <View style={dangerStyles.buttonsRow}>
            <TouchableOpacity
              style={[dangerStyles.cancelBtn, busy && dangerStyles.btnDisabled]}
              onPress={onCancel}
              disabled={busy}
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel={cancelText}
            >
              <Text style={dangerStyles.cancelBtnText} numberOfLines={1}>
                {cancelText}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                dangerStyles.confirmBtn,
                !isCyborg && { shadowOpacity: 0 },
                busy && dangerStyles.btnDisabled,
              ]}
              onPress={onConfirm}
              disabled={busy}
              activeOpacity={0.78}
              accessibilityRole="button"
              accessibilityLabel={confirmText}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FB7185" />
              ) : (
                <Text style={dangerStyles.confirmBtnText} numberOfLines={1}>
                  {confirmText}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const dangerStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  backdropTint: {
    backgroundColor: 'rgba(5, 8, 20, 0.72)',
  },
  card: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: '#0F1528',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    padding: 22,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextBox: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 11.5,
    color: '#94A3B8',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    marginBottom: 14,
  },
  description: {
    fontSize: 13,
    color: '#CBD5E1',
    lineHeight: 19,
    marginBottom: 14,
  },
  highlight: {
    color: '#F87171',
    fontWeight: '700',
  },
  previewWrap: {
    marginBottom: 14,
  },
  warningBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderStyle: 'dashed',
    borderRadius: 11,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 18,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#FCA5A5',
    lineHeight: 16,
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
  },
  cancelBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 10.5,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 92,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
  },
  confirmBtn: {
    backgroundColor: 'rgba(244, 63, 94, 0.14)',
    borderWidth: 1.4,
    borderColor: 'rgba(244, 63, 94, 0.65)',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 10.5,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
    shadowColor: '#F43F5E',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FB7185',
    letterSpacing: 0.2,
  },
  btnDisabled: {
    opacity: 0.65,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 8. Standart Onay Diyaloğu (ConfirmDialog)
// ─────────────────────────────────────────────────────────────────────────────

export type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  confirmTone?: 'default' | 'success' | 'destructive';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Standart onay / çıkış / iptal diyaloğu. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmText = 'Evet',
  cancelText = 'Vazgeç',
  destructive = false,
  confirmTone,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { theme, isCyborg } = useAppTheme();

  if (!visible) return null;

  const resolvedTone = confirmTone ?? (destructive ? 'destructive' : 'default');
  const isDestructive = resolvedTone === 'destructive';
  const isSuccess = resolvedTone === 'success';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <TouchableWithoutFeedback onPress={busy ? undefined : onCancel}>
        <View style={confirmDialogStyles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                confirmDialogStyles.content,
                {
                  backgroundColor: isCyborg ? '#0F1528' : theme.surface,
                  borderColor: isCyborg ? 'rgba(139, 92, 246, 0.35)' : theme.borderStrong,
                },
              ]}
            >
              <Text style={confirmDialogStyles.title}>{title}</Text>
              <Text style={confirmDialogStyles.message}>{message}</Text>

              <View style={confirmDialogStyles.actions}>
                <TouchableOpacity
                  style={[confirmDialogStyles.button, confirmDialogStyles.cancelButton]}
                  onPress={onCancel}
                  disabled={busy}
                  activeOpacity={0.7}
                >
                  <Text style={confirmDialogStyles.cancelText}>{cancelText}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    confirmDialogStyles.button,
                    isDestructive
                      ? confirmDialogStyles.destructiveButton
                      : isSuccess
                        ? [confirmDialogStyles.successButton, !isCyborg && { shadowOpacity: 0 }]
                        : confirmDialogStyles.confirmButton,
                  ]}
                  onPress={onConfirm}
                  disabled={busy}
                  activeOpacity={0.7}
                >
                  {busy ? (
                    <ActivityIndicator
                      size="small"
                      color={isDestructive ? '#FB7185' : isSuccess ? '#34D399' : '#fff'}
                    />
                  ) : (
                    <Text
                      style={[
                        confirmDialogStyles.confirmText,
                        isDestructive && confirmDialogStyles.destructiveText,
                        isSuccess && confirmDialogStyles.successText,
                      ]}
                    >
                      {confirmText}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const confirmDialogStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  content: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#0F1528',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    padding: 22,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 15,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.2,
  },
  message: {
    fontSize: 14,
    color: '#94A3B8',
    lineHeight: 22,
    marginBottom: 6,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  button: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 13,
    minWidth: 92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  cancelText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#94A3B8',
  },
  confirmButton: {
    backgroundColor: AppColors.primary,
  },
  destructiveButton: {
    backgroundColor: 'rgba(244, 63, 94, 0.10)',
    borderWidth: 1.2,
    borderColor: 'rgba(244, 63, 94, 0.40)',
  },
  successButton: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1.5,
    borderColor: '#10B981',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 4,
  },
  confirmText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#fff',
  },
  destructiveText: {
    color: '#FB7185',
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  successText: {
    color: '#34D399',
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 9. Antrenmanı Bitir Onay Panosu (FinishWorkoutDialog)
// ─────────────────────────────────────────────────────────────────────────────

export type FinishWorkoutDialogProps = {
  visible: boolean;
  workoutDate?: string;
  durationSeconds: number;
  exerciseCount: number;
  totalSetsCount: number;
  totalVolume: number;
  note?: string;
  gymName?: string | null;
  onPressGym?: () => void;
  isEditing?: boolean;
  isSaving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

function formatFallbackDotDate(): string {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${d}.${m}.${now.getFullYear()}`;
}

/** Antrenmanı veritabanına kaydetmeden önce süre, hareket, hacim ve salon özetini gösteren onay diyaloğu. */
export function FinishWorkoutDialog({
  visible,
  workoutDate,
  durationSeconds,
  exerciseCount,
  totalSetsCount,
  totalVolume,
  note,
  gymName,
  onPressGym,
  isEditing = false,
  isSaving,
  onConfirm,
  onCancel,
}: FinishWorkoutDialogProps) {
  const { theme, isCyborg } = useAppTheme();

  if (!visible) return null;

  const displayDate = workoutDate?.trim() || formatFallbackDotDate();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={isSaving ? undefined : onCancel}
    >
      <TouchableWithoutFeedback onPress={isSaving ? undefined : onCancel}>
        <View style={finishDialogStyles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                finishDialogStyles.content,
                {
                  backgroundColor: isCyborg ? '#0F1528' : theme.surface,
                  borderColor: isCyborg ? 'rgba(139, 92, 246, 0.35)' : theme.borderStrong,
                },
              ]}
            >
              {/* Başlık & Statik Tarih */}
              <View style={finishDialogStyles.header}>
                <Text style={finishDialogStyles.title}>
                  {isEditing ? 'Antrenmanı Güncelle' : 'Antrenmanı Bitir'}
                </Text>
                <Text style={finishDialogStyles.subtitle}>{displayDate}</Text>
              </View>

              <View style={finishDialogStyles.divider} />

              {/* Antrenman Özeti Kartı */}
              <View style={finishDialogStyles.summaryCard}>
                <View style={finishDialogStyles.summaryItem}>
                  <Text style={finishDialogStyles.summaryLabel}>Antrenman Süresi:</Text>
                  <Text style={finishDialogStyles.summaryValueHighlight}>
                    {formatDurationHuman(durationSeconds)}
                  </Text>
                </View>

                <View style={finishDialogStyles.summaryItem}>
                  <Text style={finishDialogStyles.summaryLabel}>Egzersiz & Set:</Text>
                  <Text style={finishDialogStyles.summaryValue}>
                    {exerciseCount} hareket, {totalSetsCount} set
                  </Text>
                </View>

                {totalVolume > 0 && (
                  <View style={finishDialogStyles.summaryItem}>
                    <Text style={finishDialogStyles.summaryLabel}>Toplam Hacim:</Text>
                    <Text style={finishDialogStyles.summaryValue}>
                      {formatVolume(totalVolume)}
                    </Text>
                  </View>
                )}

                <View style={finishDialogStyles.summaryItem}>
                  <Text style={finishDialogStyles.summaryLabel}>Salon:</Text>
                  {onPressGym ? (
                    <TouchableOpacity onPress={onPressGym} activeOpacity={0.7}>
                      <Text style={finishDialogStyles.summaryValueGym}>
                        📍 {gymName || 'Belirtilmedi'} ▾
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={finishDialogStyles.summaryValue}>
                      📍 {gymName || 'Belirtilmedi'}
                    </Text>
                  )}
                </View>

                {note ? (
                  <View style={finishDialogStyles.noteItem}>
                    <Text style={finishDialogStyles.noteCombined}>
                      <Text style={finishDialogStyles.summaryLabel}>Günün Notu: </Text>
                      <Text style={finishDialogStyles.noteText}>&ldquo;{note}&rdquo;</Text>
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text style={finishDialogStyles.desc}>
                {isEditing
                  ? 'Yaptığınız değişiklikler kaydedilecek; geçmiş sayfanız, kişisel rekorlarınız ve grafikleriniz otomatik olarak güncellenecektir.'
                  : 'Antrenmanı tamamlayıp kaydettikten sonra geçmiş sayfanız ve grafikleriniz otomatik olarak güncellenecektir.'}
              </Text>

              {/* Aksiyon Butonları (Neon Çerçeveli, İkonsuz) */}
              <View style={finishDialogStyles.actions}>
                <TouchableOpacity
                  style={[finishDialogStyles.button, finishDialogStyles.cancelButton]}
                  onPress={onCancel}
                  disabled={isSaving}
                  activeOpacity={0.7}
                >
                  <Text style={finishDialogStyles.cancelText}>Vazgeç</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[finishDialogStyles.button, finishDialogStyles.confirmButton]}
                  onPress={onConfirm}
                  disabled={isSaving}
                  activeOpacity={0.8}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color="#34D399" />
                  ) : (
                    <Text style={finishDialogStyles.confirmText}>
                      {isEditing ? 'Değişiklikleri Kaydet' : 'Bitir ve Kaydet'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const finishDialogStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.four,
  },
  content: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#0F1528',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    padding: 22,
  },
  header: {
    gap: 3,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 12,
    color: AppColors.muted,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 14,
  },
  summaryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    padding: 12,
    gap: 8,
    marginBottom: 12,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12.5,
    color: AppColors.muted,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  summaryValueGym: {
    fontSize: 13,
    fontWeight: '800',
    color: '#C084FC',
  },
  summaryValueHighlight: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#34D399',
  },
  noteItem: {
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  noteCombined: {
    lineHeight: 18,
  },
  noteText: {
    fontSize: 12.5,
    color: '#CBD5E1',
    fontStyle: 'italic',
  },
  desc: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 18,
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  button: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    minWidth: 85,
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#94A3B8',
  },
  confirmButton: {
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1.6,
    borderColor: '#10B981',
    flex: 1,
  },
  confirmText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#34D399',
    letterSpacing: -0.1,
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// 10. Neon Uyarı & Doğrulama Panoları (WorkoutValidationModal & FutureDateModal)
// ─────────────────────────────────────────────────────────────────────────────

type NeonNoticeTheme = {
  cardBg?: string;
  cardBorderColor: string;
  circleBg: string;
  circleBorder: string;
  pillBg?: string;
  pillBorderColor?: string;
  pillTextColor?: string;
  iconMarginBottom: number;
  titleLetterSpacing: number;
  messageMarginBottom: number;
  messagePaddingH: number;
  btnHeight: number;
  btnRadius: number;
  btnBorderWidth: number;
  btnBorderColor: string;
  btnBg: string;
  btnTextColor: string;
  btnFontSize: number;
  btnLetterSpacing: number;
  btnUppercase: boolean;
};

const AMBER_NOTICE_THEME: NeonNoticeTheme = {
  cardBg: '#0D111E',
  cardBorderColor: 'rgba(245, 158, 11, 0.55)',
  circleBg: 'rgba(245, 158, 11, 0.16)',
  circleBorder: '#F59E0B',
  pillBg: 'rgba(245, 158, 11, 0.14)',
  pillBorderColor: 'rgba(245, 158, 11, 0.42)',
  pillTextColor: '#FCD34D',
  iconMarginBottom: 14,
  titleLetterSpacing: -0.3,
  messageMarginBottom: 20,
  messagePaddingH: 4,
  btnHeight: 44,
  btnRadius: 12,
  btnBorderWidth: 1.8,
  btnBorderColor: '#F59E0B',
  btnBg: 'rgba(245, 158, 11, 0.18)',
  btnTextColor: '#FDE68A',
  btnFontSize: 13.5,
  btnLetterSpacing: 0.4,
  btnUppercase: false,
};

const PURPLE_NOTICE_THEME: NeonNoticeTheme = {
  cardBg: '#0D111E',
  cardBorderColor: 'rgba(168, 85, 247, 0.55)',
  circleBg: 'rgba(168, 85, 247, 0.16)',
  circleBorder: '#C084FC',
  pillBg: 'rgba(168, 85, 247, 0.14)',
  pillBorderColor: 'rgba(192, 132, 252, 0.42)',
  pillTextColor: '#D8B4FE',
  iconMarginBottom: 12,
  titleLetterSpacing: -0.2,
  messageMarginBottom: 22,
  messagePaddingH: 8,
  btnHeight: 46,
  btnRadius: 13,
  btnBorderWidth: 2,
  btnBorderColor: '#C084FC',
  btnBg: 'rgba(168, 85, 247, 0.22)',
  btnTextColor: '#E9D5FF',
  btnFontSize: 14,
  btnLetterSpacing: 0.8,
  btnUppercase: true,
};

const RED_NOTICE_THEME: NeonNoticeTheme = {
  cardBg: '#0F0A14',
  cardBorderColor: '#EF4444',
  circleBg: 'rgba(239, 68, 68, 0.16)',
  circleBorder: '#F43F5E',
  pillBg: 'rgba(239, 68, 68, 0.14)',
  pillBorderColor: 'rgba(244, 63, 94, 0.42)',
  pillTextColor: '#FB7185',
  iconMarginBottom: 12,
  titleLetterSpacing: -0.3,
  messageMarginBottom: 20,
  messagePaddingH: 4,
  btnHeight: 45,
  btnRadius: 13,
  btnBorderWidth: 1.8,
  btnBorderColor: '#EF4444',
  btnBg: 'rgba(239, 68, 68, 0.22)',
  btnTextColor: '#FFE4E6',
  btnFontSize: 14,
  btnLetterSpacing: 0.3,
  btnUppercase: false,
};

function NeonNoticeModal({
  visible,
  onClose,
  eyebrowText,
  title,
  message,
  icon,
  theme,
  actionLabel = 'Tamam',
  onAction,
  showCancel = false,
  cancelLabel = 'Vazgeç',
  inlineOverlay = false,
}: {
  visible: boolean;
  onClose: () => void;
  eyebrowText?: string;
  title: string;
  message: string;
  icon: React.ReactNode;
  theme: NeonNoticeTheme;
  actionLabel?: string;
  onAction?: () => void;
  showCancel?: boolean;
  cancelLabel?: string;
  inlineOverlay?: boolean;
}) {
  const { theme: appTheme, isCyborg } = useAppTheme();

  if (!visible) return null;

  const handlePressAction = () => {
    if (onAction) {
      onAction();
    } else {
      onClose();
    }
  };

  const content = (
    <Pressable
      style={[
        neonNoticeStyles.overlay,
        inlineOverlay && [StyleSheet.absoluteFill, neonNoticeStyles.inlineOverlay],
      ]}
      onPress={onClose}
    >
      <Pressable
        style={[
          neonNoticeStyles.card,
          {
            backgroundColor: isCyborg ? (theme.cardBg ?? '#0D111E') : appTheme.surface,
            borderColor: theme.cardBorderColor,
          },
        ]}
        onPress={(e) => e.stopPropagation()}
      >
        {/* Neon İkon Yuvarlağı */}
        <View
          style={[
            neonNoticeStyles.iconCircle,
            {
              backgroundColor: theme.circleBg,
              borderColor: theme.circleBorder,
              marginBottom: theme.iconMarginBottom,
            },
          ]}
        >
          {icon}
        </View>

        {/* Neden Etiketi */}
        {eyebrowText ? (
          <View
            style={[
              neonNoticeStyles.eyebrowPill,
              {
                backgroundColor: theme.pillBg ?? theme.circleBg,
                borderColor: theme.pillBorderColor ?? theme.circleBorder,
              },
            ]}
          >
            <Text
              style={[
                neonNoticeStyles.eyebrowText,
                { color: theme.pillTextColor ?? theme.btnTextColor },
              ]}
              numberOfLines={1}
            >
              {eyebrowText}
            </Text>
          </View>
        ) : null}

        {/* Başlık ve Mesaj */}
        <Text style={[neonNoticeStyles.title, { letterSpacing: theme.titleLetterSpacing }]}>
          {title}
        </Text>
        <Text
          style={[
            neonNoticeStyles.message,
            {
              marginBottom: theme.messageMarginBottom,
              paddingHorizontal: theme.messagePaddingH,
            },
          ]}
        >
          {message}
        </Text>

        {/* Şık Neon Buton Alanı */}
        <View style={neonNoticeStyles.btnRow}>
          {showCancel && (
            <TouchableOpacity
              style={neonNoticeStyles.cancelBtn}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={neonNoticeStyles.cancelBtnText}>{cancelLabel}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              neonNoticeStyles.neonBtn,
              {
                height: theme.btnHeight,
                borderRadius: theme.btnRadius,
                borderWidth: theme.btnBorderWidth,
                borderColor: theme.btnBorderColor,
                backgroundColor: theme.btnBg,
              },
              showCancel ? { flex: 1.6 } : { width: '100%' },
            ]}
            onPress={handlePressAction}
            activeOpacity={0.75}
          >
            <Text
              style={[
                neonNoticeStyles.neonBtnText,
                {
                  color: theme.btnTextColor,
                  fontSize: theme.btnFontSize,
                  letterSpacing: theme.btnLetterSpacing,
                },
                theme.btnUppercase && neonNoticeStyles.uppercaseText,
              ]}
            >
              {actionLabel}
            </Text>
          </TouchableOpacity>
        </View>
      </Pressable>
    </Pressable>
  );

  if (inlineOverlay) {
    return content;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {content}
    </Modal>
  );
}

const neonNoticeStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  inlineOverlay: {
    zIndex: 1200,
  },
  eyebrowPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 10,
    maxWidth: '100%',
  },
  eyebrowText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  card: {
    width: '100%',
    maxWidth: 330,
    backgroundColor: '#0D111E',
    borderRadius: 20,
    borderWidth: 1.8,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
    color: '#F8FAFC',
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 13,
    lineHeight: 19,
    color: '#94A3B8',
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#94A3B8',
  },
  neonBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonBtnText: {
    fontWeight: '900',
  },
  uppercaseText: {
    textTransform: 'uppercase',
  },
});

export type WorkoutValidationModalProps = {
  visible: boolean;
  onClose: () => void;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  showCancel?: boolean;
  cancelLabel?: string;
  type?: 'warning' | 'info';
};

/** Antrenman doğrulama veya dikkat gerektiren durumlar için neon amber uyarı panosu. */
export function WorkoutValidationModal({
  visible,
  onClose,
  title,
  message,
  actionLabel = 'Tamam',
  onAction,
  showCancel = false,
  cancelLabel = 'Vazgeç',
}: WorkoutValidationModalProps) {
  const lowerTitle = title.toLocaleLowerCase('tr-TR');
  const isDumbbell = lowerTitle.includes('egzersiz') || lowerTitle.includes('hareket');

  return (
    <NeonNoticeModal
      visible={visible}
      onClose={onClose}
      title={title}
      message={message}
      theme={AMBER_NOTICE_THEME}
      actionLabel={actionLabel}
      onAction={onAction}
      showCancel={showCancel}
      cancelLabel={cancelLabel}
      icon={
        isDumbbell ? (
          <DumbbellAlertIcon size={26} color="#F59E0B" />
        ) : (
          <AlertExclamationIcon size={26} color="#F59E0B" />
        )
      }
    />
  );
}

export type CustomProgramScheduleRow = {
  day: string;
  session: string;
  isRest: boolean;
};

export type CustomProgramSaveSuccessModalProps = {
  visible: boolean;
  weekCount: number;
  trainingDaysCount: number;
  restDaysCount: number;
  scheduleRows: CustomProgramScheduleRow[];
  onClose: () => void;
};

/**
 * Özel program kaydedildikten sonra ekranın ortasında açılan
 * neon zümrüt temalı başarı ve kısa program özeti panosu.
 */
export function CustomProgramSaveSuccessModal({
  visible,
  weekCount,
  trainingDaysCount,
  restDaysCount,
  scheduleRows,
  onClose,
}: CustomProgramSaveSuccessModalProps) {
  return (
    <SuccessSummaryModal
      visible={visible}
      eyebrowText="ÖZEL PROGRAM KAYDEDİLDİ"
      title="Başarılı! 🎉"
      message="Özel programınız başarıyla kaydedildi."
      buttonText="Tamam"
      buttonAlign="right"
      buttonAccessibilityLabel="Tamam, önceki ekrana dön"
      onClose={onClose}
    >
      {/* 3 Kutulu Program Özeti */}
      <View style={successSummaryStyles.statsRow}>
        <View style={successSummaryStyles.statBox}>
          <Text style={successSummaryStyles.statLabel} numberOfLines={1}>
            DÖNGÜ
          </Text>
          <Text style={successSummaryStyles.statVal} numberOfLines={1}>
            {weekCount} Hafta
          </Text>
        </View>

        <View style={successSummaryStyles.statBox}>
          <Text style={successSummaryStyles.statLabel} numberOfLines={1}>
            ANTRENMAN
          </Text>
          <Text style={successSummaryStyles.statValHighlight} numberOfLines={1}>
            {trainingDaysCount}/7 Gün
          </Text>
        </View>

        <View style={successSummaryStyles.statBox}>
          <Text style={successSummaryStyles.statLabel} numberOfLines={1}>
            DİNLENME
          </Text>
          <Text style={successSummaryStyles.statVal} numberOfLines={1}>
            {restDaysCount} Gün
          </Text>
        </View>
      </View>

      {scheduleRows.length > 0 ? (
        <View style={customProgramSaveStyles.previewBox}>
          <Text style={customProgramSaveStyles.previewLabel}>PROGRAM ÖZETİ</Text>
          <View style={customProgramSaveStyles.rowsCol}>
            {scheduleRows.map((row, idx) => (
              <View
                key={`${row.day}-${idx}`}
                style={[
                  customProgramSaveStyles.scheduleRow,
                  idx < scheduleRows.length - 1 && customProgramSaveStyles.scheduleRowBorder,
                ]}
              >
                <Text style={customProgramSaveStyles.dayText}>{row.day}</Text>
                <Text
                  style={[
                    customProgramSaveStyles.sessionText,
                    row.isRest && customProgramSaveStyles.sessionTextRest,
                  ]}
                  numberOfLines={1}
                >
                  {row.session}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </SuccessSummaryModal>
  );
}

const customProgramSaveStyles = StyleSheet.create({
  previewBox: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.22)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 10,
    gap: 6,
  },
  previewLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#34D399',
    letterSpacing: 0.6,
  },
  rowsCol: {
    width: '100%',
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
    gap: 10,
  },
  scheduleRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  dayText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  sessionText: {
    flex: 1,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '800',
    color: '#34D399',
  },
  sessionTextRest: {
    color: '#64748B',
    fontWeight: '600',
  },
});

/** Ekran ortasında açılan genel amaçlı kırmızı/amber/mor neon hata ve uyarı panosu. */
export type AppNoticeTone = 'error' | 'warning' | 'info';

export type AppNoticeModalProps = {
  visible: boolean;
  tone?: AppNoticeTone;
  eyebrowText?: string;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  showCancel?: boolean;
  cancelLabel?: string;
  onClose: () => void;
  inlineOverlay?: boolean;
};

export function AppNoticeModal({
  visible,
  tone = 'error',
  eyebrowText,
  title,
  message,
  actionLabel = 'Tamam',
  onAction,
  showCancel = false,
  cancelLabel = 'Vazgeç',
  onClose,
  inlineOverlay = false,
}: AppNoticeModalProps) {
  const theme =
    tone === 'warning'
      ? AMBER_NOTICE_THEME
      : tone === 'info'
      ? PURPLE_NOTICE_THEME
      : RED_NOTICE_THEME;

  const icon =
    tone === 'warning' ? (
      <AlertExclamationIcon size={26} color="#F59E0B" />
    ) : tone === 'info' ? (
      <AlertExclamationIcon size={26} color="#C084FC" />
    ) : (
      <CautionTriangleIcon size={26} color="#FB7185" />
    );

  return (
    <NeonNoticeModal
      visible={visible}
      onClose={onClose}
      eyebrowText={eyebrowText}
      title={title}
      message={message}
      theme={theme}
      actionLabel={actionLabel}
      onAction={onAction}
      showCancel={showCancel}
      cancelLabel={cancelLabel}
      icon={icon}
      inlineOverlay={inlineOverlay}
    />
  );
}

export type FutureDateModalProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
};

/** Gelecek tarih seçiminde açılan neon mor uyarı panosu. */
export function FutureDateModal({
  visible,
  onClose,
  title = 'Geçersiz Tarih',
  message = 'Gelecek bir tarih için antrenman kaydı oluşturulamaz. Lütfen bugün veya geçmiş bir tarih seçin.',
}: FutureDateModalProps) {
  return (
    <NeonNoticeModal
      visible={visible}
      onClose={onClose}
      title={title}
      message={message}
      theme={PURPLE_NOTICE_THEME}
      actionLabel="TAMAM"
      icon={<AlertCalendarIcon size={26} color="#C084FC" />}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hesabınız Silindi Panosu (AccountDeletedModal)
// ─────────────────────────────────────────────────────────────────────────────

export type AccountDeletedModalProps = {
  visible: boolean;
  message?: string;
  onConfirm: () => void;
};

/** Hesap kalıcı olarak silindikten sonra açılan kırmızı neon çerçeveli bilgilendirme panosu. */
export function AccountDeletedModal({
  visible,
  message = 'Hesabınız, antrenman geçmişiniz ve tüm kişisel verileriniz kalıcı olarak silindi.',
  onConfirm,
}: AccountDeletedModalProps) {
  const { theme, isCyborg } = useAppTheme();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onConfirm}
      statusBarTranslucent
    >
      <Pressable style={accountDeletedStyles.overlay} onPress={onConfirm}>
        <Pressable
          style={[
            accountDeletedStyles.card,
            { backgroundColor: isCyborg ? '#0F0A14' : theme.surface },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={accountDeletedStyles.iconCircle}>
            <DeleteTrashIcon size={26} color="#FB7185" />
          </View>

          <View style={accountDeletedStyles.eyebrowPill}>
            <Text style={accountDeletedStyles.eyebrowText} numberOfLines={1}>
              HESAP KALICI OLARAK SİLİNDİ
            </Text>
          </View>

          <Text style={accountDeletedStyles.title}>Hesabınız Silindi</Text>
          <Text style={accountDeletedStyles.message}>{message}</Text>

          <View style={accountDeletedStyles.noticeStrip}>
            <CautionTriangleIcon size={17} color="#FB7185" />
            <Text style={accountDeletedStyles.noticeText}>
              Oturumunuz sonlandırılacak ve giriş ekranına yönlendirileceksiniz.
            </Text>
          </View>

          <TouchableOpacity
            style={accountDeletedStyles.confirmBtn}
            onPress={onConfirm}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Giriş Ekranına Dön"
          >
            <Text style={accountDeletedStyles.confirmBtnText}>Giriş Ekranına Dön</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const accountDeletedStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(4, 6, 12, 0.84)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 345,
    backgroundColor: '#0F0A14',
    borderRadius: 22,
    borderWidth: 1.8,
    borderColor: '#EF4444',
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderWidth: 1.8,
    borderColor: '#F43F5E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  eyebrowPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.42)',
    marginBottom: 10,
    maxWidth: '100%',
  },
  eyebrowText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FB7185',
    letterSpacing: 0.7,
  },
  title: {
    fontSize: 21,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: -0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  noticeStrip: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.10)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.30)',
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#FECDD3',
    lineHeight: 17,
  },
  confirmBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    borderWidth: 1.8,
    borderColor: '#EF4444',
    backgroundColor: 'rgba(239, 68, 68, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#FFE4E6',
    letterSpacing: 0.3,
  },
});
