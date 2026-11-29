import React from 'react';
import { Text, View } from 'react-native';

import {
  SuccessSummaryModal,
  successSummaryStyles,
} from '@/components/ui/success-summary-modal';
import { formatDurationHuman } from '@/components/workout/workout-timer-bar';
import { formatVolume } from '@/lib/volume';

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
