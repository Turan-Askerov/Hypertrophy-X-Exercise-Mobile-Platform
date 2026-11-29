import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import {
  SuccessSummaryModal,
  successSummaryStyles,
} from '@/components/ui/success-summary-modal';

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
      <View style={styles.profileCard}>
        <View style={styles.avatarRing}>
          {cleanAvatarUri ? (
            <Image
              source={{ uri: cleanAvatarUri }}
              style={styles.avatarImage}
              contentFit="cover"
            />
          ) : (
            <Text style={styles.avatarInitials}>{initials}</Text>
          )}
        </View>

        <View style={styles.identityCol}>
          <Text style={styles.identityName} numberOfLines={1}>
            {cleanName}
          </Text>
          {metaLine ? (
            <Text style={styles.identityMeta} numberOfLines={1}>
              {metaLine}
            </Text>
          ) : null}
        </View>

        <View style={styles.activeBadge}>
          <View style={styles.activeDot} />
          <Text style={styles.activeBadgeText} numberOfLines={1}>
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
              style={box.changed ? successSummaryStyles.statValHighlight : successSummaryStyles.statVal}
              numberOfLines={1}
            >
              {box.value}
            </Text>
            <Text
              style={[styles.statSubLabel, box.changed && styles.statSubLabelActive]}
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

const styles = StyleSheet.create({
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
