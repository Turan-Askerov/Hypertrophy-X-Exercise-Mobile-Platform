import { Image } from 'expo-image';
import { memo } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useReducedMotion, ZoomIn } from 'react-native-reanimated';

import {
  formatCategoryTr,
  formatEquipmentTr,
  formatFatigueTr,
  formatHeaderMuscleTr,
  formatLevelTr,
  formatLoadModeTr,
  formatMovementPatternTr,
  formatMuscleTr,
  getExerciseFormTips,
} from '@/lib/exercise-info';
import type { ExerciseMediaAsset } from '@/lib/exercise-media';
import { safeEntering, safeExiting } from '@/lib/motion';
import { useAppTheme } from '@/providers/theme-provider';
import type { Exercise } from '@/types/exercise';

export interface ExerciseDemoModalProps {
  exercise: Exercise | null;
  fallbackName?: string | null;
  media: ExerciseMediaAsset | null;
  onClose: () => void;
}

export const ExerciseDemoModal = memo(function ExerciseDemoModal({
  exercise,
  fallbackName,
  media,
  onClose,
}: ExerciseDemoModalProps) {
  const reducedMotion = useReducedMotion();
  const { theme, isCyborg } = useAppTheme();
  const title = exercise?.name || fallbackName || 'Egzersiz';
  const analysis = exercise?.analysis;
  const categoryInfo = formatCategoryTr(exercise?.category);
  const movementPattern = formatMovementPatternTr(analysis?.movement_pattern);
  const headerMuscle = formatHeaderMuscleTr(
    analysis?.primary_muscles,
    exercise?.muscle || exercise?.muscle_group
  );
  const subtitleText = [headerMuscle, movementPattern, categoryInfo?.full]
    .filter(Boolean)
    .join(', ');

  const primaryMuscles = (analysis?.primary_muscles ?? []).map(formatMuscleTr);
  const secondaryMuscles = (analysis?.secondary_muscles ?? []).map(formatMuscleTr);
  const equipmentLabels = formatEquipmentTr(analysis?.equipment);
  const levelLabel = formatLevelTr(analysis?.minimum_level);
  const fatigueLabel = formatFatigueTr(analysis?.fatigue_cost);
  const loadModeLabel = formatLoadModeTr(analysis?.load_mode, exercise?.is_bodyweight);
  const sideLabel =
    analysis?.unilateral === true
      ? 'Tek Taraflı'
      : analysis?.unilateral === false
        ? 'Çift Taraflı'
        : null;
  const formTips = getExerciseFormTips(exercise?.canonical_exercise_id ?? exercise?.id ?? media?.id);

  const hasMuscles = primaryMuscles.length > 0 || secondaryMuscles.length > 0;
  const levelFatigueChips = [
    levelLabel ? `${levelLabel} Seviye` : null,
    fatigueLabel ? `${fatigueLabel} Yorgunluk` : null,
  ].filter((v): v is string => Boolean(v));
  const loadSideChips = [sideLabel, loadModeLabel].filter((v): v is string => Boolean(v));

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {/* Backdrop */}
        <Animated.View
          entering={safeEntering(reducedMotion, FadeIn.duration(180))}
          exiting={safeExiting(reducedMotion, FadeOut.duration(140))}
          style={[
            styles.backdrop,
            !isCyborg && { backgroundColor: 'rgba(3, 4, 7, 0.84)' },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        {/* Centered Panel */}
        <Animated.View
          entering={safeEntering(
            reducedMotion,
            ZoomIn.duration(220).easing(Easing.bezier(0.16, 1, 0.3, 1))
          )}
          exiting={safeExiting(reducedMotion, FadeOut.duration(130))}
          style={[
            styles.card,
            !isCyborg && {
              backgroundColor: theme.modalSheetBg,
              borderColor: theme.borderStrong,
            },
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              !isCyborg && { borderBottomColor: theme.border },
            ]}
          >
            <Text style={[styles.title, !isCyborg && { color: theme.text }]} numberOfLines={2}>
              {title}
            </Text>
            {subtitleText ? (
              <Text style={[styles.subtitle, !isCyborg && { color: theme.textSecondary }]}>
                {subtitleText}
              </Text>
            ) : null}
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* 16:9 Side-by-Side Static Anatomical Form Stage */}
            {media ? (
              <View
                style={[
                  styles.stageCard,
                  !isCyborg && {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Image
                  source={media.preview}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  style={styles.previewImage}
                />
              </View>
            ) : null}

            {/* Unified Card: HEDEF KAS GRUPLARI + GENEL BİLGİ */}
            <View
              style={[
                styles.sectionCard,
                !isCyborg && {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              {hasMuscles && (
                <View style={styles.sectionBlock}>
                  <Text style={styles.sectionTitle}>HEDEF KAS GRUPLARI</Text>

                  {primaryMuscles.length > 0 && (
                    <View style={styles.groupRow}>
                      <View style={styles.labelWrap}>
                        <View style={[styles.colorDot, { backgroundColor: '#E64532' }]} />
                        <Text style={styles.rowLabel}>Ana Kaslar (Birincil)</Text>
                      </View>
                      <View style={styles.chipWrap}>
                        {primaryMuscles.map((label) => (
                          <View key={`p-${label}`} style={styles.primaryChip}>
                            <Text style={styles.primaryChipText}>{label}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}

                  {secondaryMuscles.length > 0 && (
                    <View
                      style={[
                        styles.groupRow,
                        primaryMuscles.length > 0 && styles.groupDivider,
                      ]}
                    >
                      <View style={styles.labelWrap}>
                        <View style={[styles.colorDot, { backgroundColor: '#E8833A' }]} />
                        <Text style={styles.rowLabel}>İkincil Kaslar (Destek)</Text>
                      </View>
                      <View style={styles.chipWrap}>
                        {secondaryMuscles.map((label) => (
                          <View key={`s-${label}`} style={styles.secondaryChip}>
                            <Text style={styles.secondaryChipText}>{label}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              )}

              <View
                style={[
                  styles.sectionBlock,
                  hasMuscles && styles.majorSectionDivider,
                ]}
              >
                <Text style={styles.sectionTitle}>GENEL BİLGİ</Text>

                {/* Hareket Türü */}
                <View style={styles.groupRow}>
                  <View style={styles.labelWrap}>
                    <View style={[styles.colorDot, { backgroundColor: '#A78BFA' }]} />
                    <Text style={styles.rowLabel}>Hareket Türü</Text>
                  </View>
                  <View style={styles.chipWrap}>
                    <View
                      style={
                        categoryInfo && !categoryInfo.isCompound
                          ? styles.emeraldChip
                          : styles.violetChip
                      }
                    >
                      <Text
                        style={
                          categoryInfo && !categoryInfo.isCompound
                            ? styles.emeraldChipText
                            : styles.violetChipText
                        }
                      >
                        {categoryInfo?.full ?? 'Belirtilmemiş'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Ekipman */}
                <View style={[styles.groupRow, styles.groupDivider]}>
                  <View style={styles.labelWrap}>
                    <View style={[styles.colorDot, { backgroundColor: '#38BDF8' }]} />
                    <Text style={styles.rowLabel}>Ekipman</Text>
                  </View>
                  <View style={styles.chipWrap}>
                    {(equipmentLabels.length > 0 ? equipmentLabels : ['Genel']).map((label) => (
                      <View key={`eq-${label}`} style={styles.cyanChip}>
                        <Text style={styles.cyanChipText}>{label}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Seviye & Yorgunluk */}
                {levelFatigueChips.length > 0 && (
                  <View style={[styles.groupRow, styles.groupDivider]}>
                    <View style={styles.labelWrap}>
                      <View style={[styles.colorDot, { backgroundColor: '#34D399' }]} />
                      <Text style={styles.rowLabel}>Seviye & Yorgunluk</Text>
                    </View>
                    <View style={styles.chipWrap}>
                      {levelFatigueChips.map((label) => (
                        <View key={`lf-${label}`} style={styles.emeraldChip}>
                          <Text style={styles.emeraldChipText}>{label}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Uygulama & Yük */}
                {loadSideChips.length > 0 && (
                  <View style={[styles.groupRow, styles.groupDivider]}>
                    <View style={styles.labelWrap}>
                      <View style={[styles.colorDot, { backgroundColor: '#818CF8' }]} />
                      <Text style={styles.rowLabel}>Uygulama & Yük</Text>
                    </View>
                    <View style={styles.chipWrap}>
                      {loadSideChips.map((label) => (
                        <View key={`ls-${label}`} style={styles.indigoChip}>
                          <Text style={styles.indigoChipText}>{label}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </View>

            {/* Concise Turkish Form Tips */}
            {formTips.length > 0 && (
              <View
                style={[
                  styles.sectionCard,
                  !isCyborg && {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={styles.sectionTitle}>TEKNİK İPUÇLARI</Text>
                <View style={styles.tipsList}>
                  {formTips.map((tip, idx) => (
                    <View key={`tip-${idx}`} style={styles.tipRow}>
                      <View style={styles.tipIndex}>
                        <Text style={styles.tipIndexText}>{idx + 1}</Text>
                      </View>
                      <Text style={styles.tipText}>{tip}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(3, 6, 15, 0.80)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '88%',
    backgroundColor: '#0E1324',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.22)',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 18,
  },
  header: {
    gap: 4,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.12)',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#94A3B8',
    lineHeight: 18,
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  stageCard: {
    width: '100%',
    aspectRatio: 16 / 9.5,
    borderRadius: 18,
    backgroundColor: '#131A2E',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.24)',
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  sectionCard: {
    backgroundColor: 'rgba(19, 26, 46, 0.86)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.14)',
    padding: 13,
    gap: 12,
  },
  sectionBlock: {
    gap: 10,
  },
  majorSectionDivider: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.16)',
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.7,
  },
  groupRow: {
    gap: 7,
  },
  groupDivider: {
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.10)',
  },
  labelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  primaryChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: 'rgba(230, 69, 50, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(230, 69, 50, 0.42)',
  },
  primaryChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FCA5A5',
  },
  secondaryChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: 'rgba(232, 131, 58, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(232, 131, 58, 0.38)',
  },
  secondaryChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FDBA74',
  },
  violetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.44)',
  },
  violetChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DDD6FE',
  },
  cyanChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.40)',
  },
  cyanChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7DD3FC',
  },
  emeraldChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.42)',
  },
  emeraldChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6EE7B7',
  },
  indigoChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: 'rgba(99, 102, 241, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(129, 140, 248, 0.42)',
  },
  indigoChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C7D2FE',
  },
  tipsList: {
    gap: 8,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  tipIndex: {
    width: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.36)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  tipIndexText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#DDD6FE',
  },
  tipText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#CBD5E1',
  },
});
