import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  SuccessSummaryModal,
  successSummaryStyles,
} from '@/components/ui/success-summary-modal';
import { formatTrDate } from '@/lib/rpe';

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
  const eyebrowText = `${formattedDate} · ${isUpdating ? 'BESLENME GÜNCELLENDİ' : 'BESLENME KAYDEDİLDİ'}`;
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
      <View style={styles.calorieRow}>
        <View style={styles.calorieLeft}>
          <FlameMiniIcon size={15} color="#C084FC" />
          <Text style={styles.calorieLabel} numberOfLines={1}>
            TOPLAM KALORİ
          </Text>
        </View>
        <Text style={styles.calorieVal} numberOfLines={1}>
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
      <View style={styles.noteCard}>
        <View style={styles.noteHeader}>
          <NotePencilIcon size={12} color="#94A3B8" />
          <Text style={styles.noteTitle} numberOfLines={1}>
            GÜNÜN NOTU
          </Text>
        </View>
        <Text
          style={cleanNotes ? styles.noteBody : styles.notePlaceholder}
          numberOfLines={4}
        >
          {cleanNotes || 'Not eklenmedi.'}
        </Text>
      </View>
    </SuccessSummaryModal>
  );
}

const styles = StyleSheet.create({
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
