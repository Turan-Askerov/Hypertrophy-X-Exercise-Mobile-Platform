import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  SuccessSummaryModal,
  successSummaryStyles,
} from '@/components/ui/success-summary-modal';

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
      <View style={styles.goalCard}>
        <View style={styles.goalLeft}>
          <Text style={styles.goalLabel} numberOfLines={1}>
            ANTRENMAN HEDEFİ
          </Text>
          <Text style={styles.goalValue} numberOfLines={1}>
            {goalLabel}
          </Text>
        </View>
        <View style={styles.levelPill}>
          <Text style={styles.levelPillText} numberOfLines={1}>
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
              style={box.highlight ? successSummaryStyles.statValHighlight : successSummaryStyles.statVal}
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

const styles = StyleSheet.create({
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
