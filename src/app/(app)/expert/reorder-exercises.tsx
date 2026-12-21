import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useLocalSearchParams } from 'expo-router';

import { expertApi } from '@/api/expert';
import {
  ExpertReorderShell,
  ModernReorderList,
  useRecommendationReorder,
} from '@/components/expert/modern-reorder-list';
import { DangerConfirmModal } from '@/components/ui/alert-panels';
import { ExerciseThumbnail } from '@/components/workout/exercise-thumbnail';
import { useExercises } from '@/hooks/use-exercises';
import { getUserErrorMessage } from '@/lib/user-error';
import {
  RECOMMENDATION_WEEKDAYS,
  computeDayTrackingState,
  formatExerciseMuscleLabels,
  moveExerciseInDay,
  normalizeRecommendationWeeks,
  removeExerciseFromDay,
} from '@/lib/expert-recommendation';
import type { ExerciseAlternativeItem } from '@/types/expert';

function RefreshIcon({ color = '#38BDF8', size = 13 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.2}
        d="M4 4v5h5M20 20v-5h-5M5.6 15a8 8 0 0013.4 1.6M18.4 9A8 8 0 005 7.4"
      />
    </Svg>
  );
}

function CloseIcon({ color = '#FB7185', size = 13 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.3} d="M18 6L6 18M6 6l12 12" />
    </Svg>
  );
}

function CheckIcon({ color = '#38BDF8', size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
    </Svg>
  );
}

export default function ReorderRecommendationExercisesScreen() {
  const params = useLocalSearchParams<{ weekIndex?: string; dayIndex?: string }>();
  const parsedWeekIndex = Number.parseInt(String(params.weekIndex ?? '0'), 10);
  const parsedDayIndex = Number.parseInt(String(params.dayIndex ?? '0'), 10);

  const {
    recommendation,
    userCreatedAt,
    localWeeks,
    saveError,
    setSaveError,
    handleGoBack,
    commitWeeksChange,
    syncLocalWeeks,
    replaceRecommendationExerciseMutation,
  } = useRecommendationReorder();

  const [altModal, setAltModal] = useState<{
    slotId: string;
    sourceExerciseId: string;
    sourceName: string;
    loading: boolean;
    alternatives: ExerciseAlternativeItem[];
  } | null>(null);

  const [removeConfirm, setRemoveConfirm] = useState<{
    exIndex: number;
    exName: string;
  } | null>(null);

  const safeWeekIndex = Math.max(
    0,
    Math.min(
      Math.max(0, localWeeks.length - 1),
      Number.isFinite(parsedWeekIndex) ? parsedWeekIndex : 0
    )
  );
  const activeWeek = localWeeks[safeWeekIndex];
  const weekDays = Array.isArray(activeWeek?.days) ? activeWeek.days : [];

  const safeDayIndex = Math.max(
    0,
    Math.min(
      Math.max(0, weekDays.length - 1),
      Number.isFinite(parsedDayIndex) ? parsedDayIndex : 0
    )
  );
  const activeDay = weekDays[safeDayIndex];

  const computed = useMemo(
    () =>
      activeDay
        ? computeDayTrackingState(
            activeDay,
            safeDayIndex,
            safeWeekIndex,
            recommendation,
            [],
            'template',
            userCreatedAt
          )
        : null,
    [activeDay, safeDayIndex, safeWeekIndex, recommendation, userCreatedAt]
  );

  const exercises = computed && !computed.isRest ? computed.exercises : [];
  const dayLabel = RECOMMENDATION_WEEKDAYS[safeDayIndex] || computed?.slotLabel || 'Gün';
  const sessionTitle = computed?.displayTitle || 'Antrenman';
  const slotId = computed?.slotId || `week-${safeWeekIndex + 1}-day-${safeDayIndex + 1}`;
  const isReplacing = replaceRecommendationExerciseMutation.isPending;

  const { exercises: exercisesCatalog } = useExercises();
  const catalogById = useMemo(
    () => new Map(exercisesCatalog.map((e) => [String(e.id), e])),
    [exercisesCatalog]
  );

  const handleReorderExercises = (fromIndex: number, toIndex: number) => {
    commitWeeksChange(
      moveExerciseInDay(localWeeks, safeWeekIndex, safeDayIndex, fromIndex, toIndex)
    );
  };

  const handleOpenAlternatives = async (sourceExerciseId: string, sourceName: string) => {
    setSaveError(null);
    const excludeIds = exercises.map((ex) => ex.id);
    setAltModal({
      slotId,
      sourceExerciseId,
      sourceName,
      loading: true,
      alternatives: [],
    });

    try {
      const res = await expertApi.getExerciseAlternatives(sourceExerciseId, excludeIds);
      const list = res.alternatives ?? [];
      setAltModal((prev) =>
        prev && prev.sourceExerciseId === sourceExerciseId
          ? { ...prev, loading: false, alternatives: list }
          : prev
      );
    } catch (err: unknown) {
      const msg = getUserErrorMessage(err, 'Alternatifler yüklenemedi.');
      setSaveError(msg);
      setAltModal(null);
    }
  };

  const handleSelectAlternative = async (alt: ExerciseAlternativeItem) => {
    if (!altModal) return;
    setSaveError(null);
    try {
      const res = await replaceRecommendationExerciseMutation.mutateAsync({
        week_index: safeWeekIndex,
        slot_id: altModal.slotId,
        source_exercise_id: altModal.sourceExerciseId,
        alternative_exercise_id: alt.id,
      });
      if (res?.recommendation) {
        syncLocalWeeks(normalizeRecommendationWeeks(res.recommendation));
      }
      setAltModal(null);
    } catch (err: unknown) {
      const msg = getUserErrorMessage(err, 'Hareket değiştirilemedi.');
      setSaveError(msg);
    }
  };

  const handleConfirmRemoveExercise = () => {
    if (!removeConfirm) return;
    const nextWeeks = removeExerciseFromDay(
      localWeeks,
      safeWeekIndex,
      safeDayIndex,
      removeConfirm.exIndex
    );
    setRemoveConfirm(null);
    commitWeeksChange(nextWeeks);
  };

  return (
    <ExpertReorderShell
      title="Hareketleri Sırala"
      subtitle={`${dayLabel} · ${sessionTitle} · ${exercises.length} Har.`}
      hintText="Sıralamak için ≡ tutamacından sürükleyin; hareket değiştirmek veya çıkarmak için butonları kullanın."
      saveError={saveError}
      isEmpty={exercises.length === 0}
      emptyTitle="Sıralanacak hareket yok"
      emptyDescription="Bu antrenman gününde henüz sıralanacak hareket bulunmuyor."
      onGoBack={handleGoBack}
    >
      <ModernReorderList
        items={exercises}
        cardHeight={70}
        keyExtractor={(ex, idx) => ex.id || `${ex.name}-${idx}`}
        onReorder={handleReorderExercises}
        renderContent={(ex, idx) => (
          <>
            <View style={styles.orderBadgeBox}>
              <Text style={styles.orderBadgeText}>{idx + 1}</Text>
            </View>

            <View style={styles.itemInfo}>
              <Text style={styles.exerciseTitle} numberOfLines={1}>
                {ex.name}
              </Text>
              <View style={styles.metaRow}>
                <View style={styles.setsPill}>
                  <Text style={styles.setsPillText}>
                    {ex.sets} × {ex.reps}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.actionsCluster}>
              <TouchableOpacity
                style={styles.exAltBtn}
                onPress={() => void handleOpenAlternatives(ex.id, ex.name)}
                disabled={isReplacing}
                activeOpacity={0.75}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              >
                <RefreshIcon color="#38BDF8" size={13} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.exDelBtn}
                onPress={() => setRemoveConfirm({ exIndex: idx, exName: ex.name })}
                activeOpacity={0.75}
                hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              >
                <CloseIcon color="#FB7185" size={13} />
              </TouchableOpacity>
            </View>
          </>
        )}
      />

      {/* Alternatif Hareket Seç Modalı */}
      <Modal
        visible={altModal !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setAltModal(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setAltModal(null)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Alternatif Hareket Seç</Text>
              {altModal ? (
                <Text style={styles.modalExercisePill} numberOfLines={1}>
                  {altModal.sourceName}
                </Text>
              ) : null}
            </View>

            {altModal ? (
              altModal.loading ? (
                <View style={styles.modalLoadingBox}>
                  <ActivityIndicator size="small" color="#C084FC" />
                  <Text style={styles.modalDesc}>Uygun alternatifler aranıyor...</Text>
                </View>
              ) : altModal.alternatives.length === 0 ? (
                <Text style={styles.modalDesc}>
                  Bu hareket için uygun başka alternatif bulunamadı.
                </Text>
              ) : (
                <ScrollView style={styles.modalListScroll}>
                  {altModal.alternatives.map((alt, idx) => {
                    const isSystemRecommended = idx < 3;
                    const catalogMatch = catalogById.get(String(alt.id));
                    const fallbackPrimary =
                      alt.primary_muscle_labels && alt.primary_muscle_labels.length > 0
                        ? alt.primary_muscle_labels
                        : alt.muscle || alt.group
                          ? [alt.muscle || alt.group!]
                          : undefined;
                    const { primary, secondary } = formatExerciseMuscleLabels(
                      catalogMatch,
                      fallbackPrimary
                    );
                    const secondaryLabels =
                      secondary.length > 0
                        ? secondary
                        : (alt.secondary_muscle_labels ?? []).filter((m) => !primary.includes(m));
                    const muscleSummaryText = [
                      ...primary.slice(0, 1),
                      ...secondaryLabels.slice(0, 2),
                    ].join(' · ');

                    return (
                      <TouchableOpacity
                        key={alt.id}
                        style={[
                          styles.modalSelectRow,
                          isSystemRecommended && styles.modalSelectRowRecommended,
                        ]}
                        onPress={() => void handleSelectAlternative(alt)}
                        disabled={isReplacing}
                        activeOpacity={0.78}
                      >
                        <ExerciseThumbnail
                          exerciseId={alt.id}
                          exerciseName={alt.name}
                        />

                        <View style={styles.flexOne}>
                          <View style={styles.modalSelectTitleRow}>
                            <Text style={styles.modalSelectTitle} numberOfLines={1}>
                              {alt.name}
                            </Text>
                            {isSystemRecommended ? (
                              <View style={styles.systemRecBadge}>
                                <Text style={styles.systemRecBadgeText}>Sistem Önerisi</Text>
                              </View>
                            ) : null}
                          </View>
                          {muscleSummaryText ? (
                            <Text style={styles.modalSelectSub} numberOfLines={1}>
                              {muscleSummaryText}
                            </Text>
                          ) : null}
                        </View>
                        <CheckIcon color="#38BDF8" size={15} />
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Hareket Çıkarma Onay Modalı */}
      <DangerConfirmModal
        visible={removeConfirm !== null}
        title="Hareketi Programdan Çıkar"
        subtitle="Seans hacmi otomatik güncellenecek"
        highlightText={removeConfirm ? `"${removeConfirm.exName}"` : ''}
        descriptionText={
          removeConfirm
            ? ` hareketini ${dayLabel} seansından çıkarmak istediğine emin misin?`
            : ''
        }
        warningText="Bu seanstaki haftalık hacim ve set dağılımı otomatik olarak güncellenecektir."
        cancelText="Vazgeç"
        confirmText="Programdan Çıkar"
        onCancel={() => setRemoveConfirm(null)}
        onConfirm={handleConfirmRemoveExercise}
      />
    </ExpertReorderShell>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  orderBadgeBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(167, 139, 250, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#D8B4FE',
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  exerciseTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  setsPill: {
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    paddingHorizontal: 7.5,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  setsPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#C084FC',
  },
  actionsCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  exAltBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exDelBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 7, 16, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    backgroundColor: '#0F1526',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(139, 92, 246, 0.42)',
    padding: 18,
    gap: 12,
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    flexShrink: 0,
  },
  modalExercisePill: {
    flexShrink: 1,
    maxWidth: '48%',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.42)',
    fontSize: 11.5,
    fontWeight: '700',
    color: '#D8B4FE',
  },
  modalLoadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  modalDesc: {
    fontSize: 12.5,
    color: '#CBD5E1',
    lineHeight: 18,
  },
  modalListScroll: {
    maxHeight: 310,
  },
  modalSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 11,
    backgroundColor: '#0C101C',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 7,
  },
  modalSelectRowRecommended: {
    borderColor: 'rgba(16, 185, 129, 0.34)',
  },
  thumbnailFrame: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#101424',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    overflow: 'hidden',
    flexShrink: 0,
  },
  modalSelectTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalSelectTitle: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalSelectSub: {
    fontSize: 11.5,
    color: '#94A3B8',
    marginTop: 3,
  },
  systemRecBadge: {
    flexShrink: 0,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
  },
  systemRecBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#34D399',
  },
});
