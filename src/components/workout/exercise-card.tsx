import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOut,
  LinearTransition,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';

import { ExerciseOptionsSheet } from '@/components/workout/exercise-options-sheet';
import { ExerciseThumbnail } from '@/components/workout/exercise-thumbnail';
import { SetRow } from '@/components/workout/set-row';
import { SupersetPickerSheet } from '@/components/workout/superset-picker-sheet';
import { getSupersetTheme } from '@/constants/superset';
import { AppColors, Radius, Spacing } from '@/constants/theme';
import { formatVolume, exerciseVolume } from '@/lib/volume';
import {
  generateSetId,
  getWorkoutDraftStore,
  type WorkoutDraftSlot,
} from '@/lib/workout-draft';
import type { ExerciseEntry, SetData } from '@/types/workout';

export type ExerciseCardProps = {
  entry: ExerciseEntry;
  index: number;
  draftSlot?: WorkoutDraftSlot;
  onUpdate: (index: number, updated: ExerciseEntry) => void;
  onRemove: (index: number) => void;
  onTriggerRestTimer?: () => void;
};

export const ExerciseCard = React.memo(function ExerciseCard({
  entry,
  index,
  draftSlot = 'create',
  onUpdate,
  onRemove,
  onTriggerRestTimer,
}: ExerciseCardProps) {
  const router = useRouter();
  const draftStore = getWorkoutDraftStore(draftSlot);
  const [optionsSheetVisible, setOptionsSheetVisible] = useState(false);
  const [supersetSheetVisible, setSupersetSheetVisible] = useState(false);

  const sets = entry.sets_data;

  const handleSetChange = useCallback(
    (setIdx: number, updatedSet: SetData) => {
      const currentSets = entry.sets_data ?? [];
      const oldSet = currentSets[setIdx];
      if (!oldSet) return;

      const nextSets = currentSets.map((s) => ({ ...s }));
      nextSets[setIdx] = {
        ...updatedSet,
        _id: oldSet._id || updatedSet._id || generateSetId(),
      };

      // Web sürümündeki otomatik yayılım (auto-propagation) mantığı:
      // Bir sette (özellikle 1. sette) ağırlık, tekrar veya RİR değiştirildiğinde;
      // alttaki henüz özel değer girilmemiş (eski değerle aynı veya boş/0 olan) setler de aynı değere güncellenir.
      const weightChanged = updatedSet.weight_kg !== oldSet.weight_kg;
      const repsChanged = updatedSet.reps !== oldSet.reps;
      const rirChanged = updatedSet.rir !== oldSet.rir;

      for (let i = setIdx + 1; i < nextSets.length; i++) {
        if (weightChanged) {
          if (nextSets[i].weight_kg === oldSet.weight_kg || nextSets[i].weight_kg === 0) {
            nextSets[i].weight_kg = updatedSet.weight_kg;
          }
        }
        if (repsChanged) {
          if (nextSets[i].reps === oldSet.reps || nextSets[i].reps === 0) {
            nextSets[i].reps = updatedSet.reps;
          }
        }
        if (rirChanged) {
          if (nextSets[i].rir === oldSet.rir || nextSets[i].rir === null) {
            nextSets[i].rir = updatedSet.rir;
          }
        }
      }

      onUpdate(index, { ...entry, sets_data: nextSets });
    },
    [entry, index, onUpdate]
  );

  const handleAddSet = useCallback(() => {
    const currentSets = entry.sets_data ?? [];
    const lastSet = currentSets[currentSets.length - 1];
    const newSet: SetData = {
      weight_kg: lastSet?.weight_kg ?? 0,
      reps: lastSet?.reps ?? 0,
      rir: lastSet?.rir ?? null,
      _id: generateSetId(),
    };
    onUpdate(index, { ...entry, sets_data: [...currentSets, newSet] });
  }, [entry, index, onUpdate]);

  const handleDeleteSet = useCallback(
    (setIdx: number) => {
      const currentSets = entry.sets_data ?? [];
      if (currentSets.length <= 1) {
        const currentId = currentSets[0]?._id || generateSetId();
        onUpdate(index, {
          ...entry,
          sets_data: [{ weight_kg: 0, reps: 0, rir: null, _id: currentId }],
        });
        return;
      }
      const nextSets = currentSets.filter((_, i) => i !== setIdx);
      onUpdate(index, { ...entry, sets_data: nextSets });
    },
    [entry, index, onUpdate]
  );

  const totalVolume = exerciseVolume(sets ?? [], entry.is_bodyweight);
  const supersetTheme = getSupersetTheme(entry.superset_id);

  const handleReorder = useCallback(() => {
    router.push({
      pathname: '/(app)/workout/reorder',
      params: { draftSlot },
    });
  }, [draftSlot, router]);

  const handleReplace = useCallback(() => {
    router.push({
      pathname: '/(app)/workout/add-exercise',
      params: { mode: 'replace', replaceIndex: String(index), draftSlot },
    });
  }, [draftSlot, index, router]);

  const handleLinkSuperset = useCallback(
    (targetIndex: number) => {
      draftStore.linkSuperset(index, targetIndex);
    },
    [draftStore, index]
  );

  const handleUnlinkSuperset = useCallback(() => {
    draftStore.unlinkSuperset(index);
  }, [draftStore, index]);

  const handleRemoveThisExercise = useCallback(() => {
    onRemove(index);
  }, [index, onRemove]);

  return (
    <Animated.View
      layout={LinearTransition.duration(260).easing(Easing.bezier(0.25, 1, 0.5, 1))}
      style={styles.card}
    >
      {/* ─── KART BAŞLIĞI ─── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {/* Animasyonlu GIF / Egzersiz Görsel Çerçevesi (Tıklanınca Animasyon Paneli Açılır) */}
          <ExerciseThumbnail
            exerciseId={entry.exercise_id}
            exerciseName={entry.exercise_name}
          />

          {/* Egzersiz Adı & Kas Grubu & Süperset Etiketi */}
          <View style={styles.titleInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {entry.exercise_name}
              </Text>
              <View style={styles.muscleBadge}>
                <Text style={styles.muscleText}>{entry.muscle_group}</Text>
              </View>
              {entry.is_bodyweight && (
                <View style={styles.bwBadge}>
                  <Text style={styles.bwBadgeText}>V.A.</Text>
                </View>
              )}
            </View>

            {/* Süperset Etiketi (Hareket Adının Hemen Altında: SÜPERSET A, SÜPERSET B vb.) */}
            {supersetTheme && (
              <View style={styles.supersetTagRow}>
                <View
                  style={[
                    styles.supersetTag,
                    {
                      backgroundColor: supersetTheme.bg,
                      borderColor: supersetTheme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.supersetTagText,
                      { color: supersetTheme.text },
                    ]}
                  >
                    {supersetTheme.label}
                  </Text>
                </View>
              </View>
            )}

            {totalVolume > 0 && (
              <Text style={styles.volumeText}>
                Hacim: {formatVolume(totalVolume)}
              </Text>
            )}
          </View>
        </View>

        {/* Sağ: Dikey 3 Nokta Butonu (⋮) */}
        <TouchableOpacity
          onPress={() => setOptionsSheetVisible(true)}
          style={styles.moreBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.moreIcon}>⋮</Text>
        </TouchableOpacity>
      </View>

      {/* ─── SÜTUN BAŞLIKLARI ŞERİDİ (SET | AĞIRLIK (KG) / YÜK | TEKRAR | RIR | İŞLEM) ─── */}
      <View style={styles.tableHeaderStrip}>
        <Text style={[styles.headerLabel, styles.setCol]}>SET</Text>
        <Text style={[styles.headerLabel, styles.weightCol]}>
          {entry.is_bodyweight ? 'YÜK' : 'AĞIRLIK (KG)'}
        </Text>
        <Text style={[styles.headerLabel, styles.repsCol]}>TEKRAR</Text>
        <Text style={[styles.headerLabel, styles.rirCol]}>RIR</Text>
        <Text style={[styles.headerLabel, styles.actionCol]}>İŞLEM</Text>
      </View>

      {/* ─── SET SATIRLARI ─── */}
      <Animated.View
        layout={LinearTransition.duration(260).easing(Easing.bezier(0.25, 1, 0.5, 1))}
        style={styles.setsList}
      >
        {(sets ?? []).map((set, setIdx) => {
          const setId = set._id || `set_${entry.exercise_id}_${setIdx}`;
          return (
            <Animated.View
              key={setId}
              entering={FadeInDown.duration(260).easing(Easing.bezier(0.25, 1, 0.5, 1))}
              exiting={FadeOut.duration(200).easing(Easing.in(Easing.quad))}
              layout={LinearTransition.duration(260).easing(Easing.bezier(0.25, 1, 0.5, 1))}
            >
              <SetRow
                index={setIdx}
                set={set}
                isBodyweight={entry.is_bodyweight}
                onChange={handleSetChange}
                onDelete={handleDeleteSet}
                onAddSet={handleAddSet}
                onComplete={onTriggerRestTimer}
              />
            </Animated.View>
          );
        })}
      </Animated.View>

      {/* ─── 3 NOKTA ALTTAN AÇILAN SEÇENEK PANOSU ─── */}
      {optionsSheetVisible ? (
        <ExerciseOptionsSheet
          visible
          exerciseName={entry.exercise_name}
          muscleGroup={entry.muscle_group}
          isSuperset={Boolean(entry.superset_id)}
          supersetTheme={supersetTheme}
          onClose={() => setOptionsSheetVisible(false)}
          onReorder={handleReorder}
          onReplace={handleReplace}
          onAddSuperset={() => setSupersetSheetVisible(true)}
          onRemoveSuperset={handleUnlinkSuperset}
          onRemove={handleRemoveThisExercise}
        />
      ) : null}

      {/* ─── SÜPERSET SEÇİM PANOSU ─── */}
      {supersetSheetVisible ? (
        <SupersetPickerSheet
          visible
          currentExerciseIndex={index}
          currentExerciseName={entry.exercise_name}
          exercises={draftStore.getSnapshot().exercises}
          onClose={() => setSupersetSheetVisible(false)}
          onSelectTarget={handleLinkSuperset}
        />
      ) : null}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0D101C',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.22)',
    padding: Spacing.two + 4,
    marginBottom: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumbnailFrame: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#101424',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    overflow: 'hidden',
  },
  titleInfo: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  muscleBadge: {
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  muscleText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#C084FC',
  },
  bwBadge: {
    backgroundColor: 'rgba(53, 214, 159, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(53, 214, 159, 0.35)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  bwBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#35D69F',
  },
  supersetTagRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  supersetTag: {
    backgroundColor: 'rgba(236, 72, 153, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(236, 72, 153, 0.45)',
    paddingHorizontal: 8,
    paddingVertical: 1.5,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  supersetTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#F472B6',
    letterSpacing: 0.5,
  },
  volumeText: {
    fontSize: 11,
    fontWeight: '600',
    color: AppColors.muted,
  },
  moreBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreIcon: {
    fontSize: 18,
    color: '#CBD5E1',
    fontWeight: '800',
    lineHeight: 20,
  },
  tableHeaderStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161B2E',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 6,
    marginBottom: 4,
  },
  headerLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  setCol: {
    width: '12%',
    textAlign: 'left',
    paddingLeft: 4,
  },
  weightCol: {
    width: '26%',
  },
  repsCol: {
    width: '24%',
  },
  rirCol: {
    width: '18%',
  },
  actionCol: {
    width: '20%',
  },
  setsList: {
    marginTop: 2,
  },
});
