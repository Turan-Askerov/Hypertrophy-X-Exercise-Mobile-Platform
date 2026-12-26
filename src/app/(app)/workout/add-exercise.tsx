import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  FadeIn,
  FadeInUp,
  FadeOut,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { ExerciseThumbnail } from '@/components/workout/exercise-thumbnail';
import { Colors, Radius, Spacing, Typography } from '@/constants/theme';
import { useExercises } from '@/hooks/use-exercises';
import { useFeedback } from '@/providers/feedback-provider';
import {
  clearExpertExercisePickerContext,
  getExpertExercisePickerContext,
} from '@/lib/exercise-picker-bridge';
import { getSessionCatalogCandidates } from '@/lib/expert-recommendation';
import { safeEntering, safeExiting } from '@/lib/motion';
import { fastLowerTR } from '@/lib/tr-text';
import { getUserErrorMessage } from '@/lib/user-error';
import { getWorkoutDraftStore } from '@/lib/workout-draft';
import type { Exercise } from '@/types/exercise';

const EXPERT_RECOMMENDED_FILTER = '__expert_recommended__';

function BackIcon({ color = '#F8FAFC', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

type ExerciseCatalogRowProps = {
  item: Exercise;
  isAlreadyInDraft: boolean;
  isSelected: boolean;
  isReplaceMode: boolean;
  isExpertMode: boolean;
  isInitiallyInDay: boolean;
  isSystemRecommended: boolean;
  onPress: (item: Exercise) => void;
};

const ExerciseCatalogRow = React.memo(function ExerciseCatalogRow({
  item,
  isAlreadyInDraft,
  isSelected,
  isReplaceMode,
  isExpertMode,
  isInitiallyInDay,
  isSystemRecommended,
  onPress,
}: ExerciseCatalogRowProps) {
  const isMarkedForRemoval = isExpertMode && isInitiallyInDay && !isSelected;
  const isBw = Boolean(
    item.is_bodyweight || item.bw || item.analysis?.load_mode === 'bodyweight'
  );
  const lowerName = isBw ? '' : fastLowerTR(item.name);
  const isWeighted = Boolean(
    !isBw &&
      (item.weighted ||
        item.analysis?.load_mode === 'bodyweight_plus_external' ||
        item.id.includes('weighted') ||
        lowerName.includes('ağırlıklı') ||
        lowerName.includes('weighted'))
  );

  return (
    <TouchableOpacity
      style={[
        styles.itemCard,
        isSelected && styles.itemCardSelected,
        isMarkedForRemoval && styles.itemCardRemoved,
        isAlreadyInDraft && styles.itemCardDisabled,
      ]}
      onPress={() => onPress(item)}
      activeOpacity={0.75}
    >
      <View style={styles.itemLeftGroup}>
        {/* Sol: Egzersiz Görsel Çerçevesi (Büyütülmüş 60x60 — Tıklanınca Animasyon Paneli Açılır) */}
        <ExerciseThumbnail
          exercise={item}
          exerciseId={item.id}
          exerciseName={item.name}
          size={60}
        />

        {/* Egzersiz Bilgileri */}
        <View style={styles.itemInfo}>
          <Text
            style={[
              styles.itemName,
              isSelected && styles.itemNameSelected,
              isMarkedForRemoval && styles.itemNameRemoved,
              isAlreadyInDraft && styles.itemNameDisabled,
            ]}
          >
            {item.name}
          </Text>
          <View style={styles.itemMeta}>
            {item.muscle || item.muscle_group ? (
              <View style={styles.muscleBadge}>
                <Text style={styles.muscleBadgeText}>
                  {item.muscle || item.muscle_group}
                </Text>
              </View>
            ) : null}
            {isSystemRecommended ? (
              <View style={styles.systemRecTag}>
                <Text style={styles.systemRecTagText}>Sistem Önerisi</Text>
              </View>
            ) : null}
            {isExpertMode && isInitiallyInDay ? (
              <View style={isSelected ? styles.inProgramTag : styles.removedProgramTag}>
                <Text
                  style={isSelected ? styles.inProgramTagText : styles.removedProgramTagText}
                >
                  {isSelected ? 'Programda' : 'Çıkarılacak'}
                </Text>
              </View>
            ) : null}
            {isBw ? (
              <View style={styles.bwTag}>
                <Text style={styles.bwTagText}>Vücut Ağırlığı</Text>
              </View>
            ) : isWeighted ? (
              <View style={styles.weightedTag}>
                <Text style={styles.weightedTagText}>Ağırlıklı</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {/* Sağ Taraf: Ekli, Değiştirme Modunda 'Seç', Uzman/Çoklu Seçimde ✓ / − / + */}
      {isAlreadyInDraft ? (
        <View style={styles.alreadyAddedBadge}>
          <Text style={styles.alreadyAddedText}>Ekli</Text>
        </View>
      ) : isReplaceMode ? (
        <View style={styles.replaceTag}>
          <Text style={styles.replaceTagText}>Seç</Text>
        </View>
      ) : (
        <Text
          style={[
            styles.addIcon,
            isSelected && styles.addIconSelected,
            isMarkedForRemoval && styles.removeIcon,
          ]}
        >
          {isSelected ? '✓' : isMarkedForRemoval ? '−' : '+'}
        </Text>
      )}
    </TouchableOpacity>
  );
});

export default function AddExerciseScreen() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { showToast } = useFeedback();
  const params = useLocalSearchParams<{
    mode?: string;
    replaceIndex?: string;
    draftSlot?: string;
    source?: string;
  }>();
  const isExpertMode = params.source === 'expert';
  const [expertCtx] = useState(() => (isExpertMode ? getExpertExercisePickerContext() : null));
  const draftStore = getWorkoutDraftStore(params.draftSlot);
  const fallbackRoute = isExpertMode
    ? '/(app)/expert/recommendation'
    : params.draftSlot === 'edit'
      ? '/(app)/history'
      : '/(app)/(tabs)/workout';
  const isReplaceMode = !isExpertMode && params.mode === 'replace';
  const replaceIndex = params.replaceIndex ? parseInt(params.replaceIndex, 10) : -1;

  const { exercises, muscleGroups, loading, error, refetch } = useExercises();

  useEffect(() => {
    return () => {
      if (isExpertMode) {
        clearExpertExercisePickerContext();
      }
    };
  }, [isExpertMode]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(() =>
    isExpertMode ? EXPERT_RECOMMENDED_FILTER : null
  );
  const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([]);
  const [expertInitDone, setExpertInitDone] = useState(false);
  const flatListRef = useRef<FlatList<Exercise>>(null);

  const resolvedInitialExpertExercises = useMemo<Exercise[]>(() => {
    if (!isExpertMode || !expertCtx) return [];
    const byId = new Map<string, Exercise>();
    const byCanonical = new Map<string, Exercise>();
    const byName = new Map<string, Exercise>();
    for (const ex of exercises) {
      byId.set(String(ex.id), ex);
      if (ex.canonical_exercise_id) {
        byCanonical.set(String(ex.canonical_exercise_id), ex);
      }
      byName.set(fastLowerTR(ex.name), ex);
    }

    const seenResolvedIds = new Set<string>();
    const resolved: Exercise[] = [];
    for (const existing of expertCtx.existingExercises) {
      const existingId = String(existing.id || '').trim();
      const matched =
        (existingId ? byId.get(existingId) || byCanonical.get(existingId) : undefined) ||
        byName.get(fastLowerTR(existing.name));

      const entry: Exercise = matched ?? {
        id: existingId || existing.name,
        canonical_exercise_id: existingId || existing.name,
        name: existing.name,
        muscle: '',
        muscle_group: '',
        display_muscle_groups: [],
        is_bodyweight: false,
        bw: false,
        weighted: false,
      };
      if (seenResolvedIds.has(entry.id)) continue;
      seenResolvedIds.add(entry.id);
      resolved.push(entry);
    }
    return resolved;
  }, [isExpertMode, expertCtx, exercises]);

  if (isExpertMode && expertCtx && !loading && !error && !expertInitDone) {
    setExpertInitDone(true);
    setSelectedExercises(resolvedInitialExpertExercises);
  }

  const initialExpertIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const ex of resolvedInitialExpertExercises) {
      set.add(ex.id);
      if (ex.canonical_exercise_id) {
        set.add(ex.canonical_exercise_id);
      }
    }
    return set;
  }, [resolvedInitialExpertExercises]);

  const draftExerciseIdSet = useMemo(() => {
    if (isExpertMode) return new Set<string>();
    const excludeIdx = isReplaceMode ? replaceIndex : -1;
    const ids = new Set<string>();
    const current = draftStore.getSnapshot().exercises;
    for (let idx = 0; idx < current.length; idx++) {
      if (excludeIdx >= 0 && idx === excludeIdx) continue;
      const e = current[idx];
      if (e.exercise_id) ids.add(e.exercise_id);
      if (e.canonical_exercise_id) ids.add(e.canonical_exercise_id);
    }
    return ids;
  }, [draftStore, isExpertMode, isReplaceMode, replaceIndex]);

  const selectedIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const e of selectedExercises) {
      set.add(e.id);
      if (isExpertMode && e.canonical_exercise_id) {
        set.add(e.canonical_exercise_id);
      }
    }
    return set;
  }, [isExpertMode, selectedExercises]);

  const { addedCount, removedCount } = useMemo(() => {
    if (!isExpertMode) return { addedCount: 0, removedCount: 0 };
    let added = 0;
    for (const ex of selectedExercises) {
      const isInitial =
        initialExpertIdSet.has(ex.id) ||
        Boolean(ex.canonical_exercise_id && initialExpertIdSet.has(ex.canonical_exercise_id));
      if (!isInitial) added += 1;
    }
    let removed = 0;
    for (const initialEx of resolvedInitialExpertExercises) {
      const stillSelected =
        selectedIdSet.has(initialEx.id) ||
        Boolean(
          initialEx.canonical_exercise_id && selectedIdSet.has(initialEx.canonical_exercise_id)
        );
      if (!stillSelected) removed += 1;
    }
    return { addedCount: added, removedCount: removed };
  }, [isExpertMode, selectedExercises, initialExpertIdSet, resolvedInitialExpertExercises, selectedIdSet]);

  const hasChanges = addedCount > 0 || removedCount > 0;
  const hasSelection = selectedExercises.length > 0;
  const isConfirmActive = isExpertMode ? hasChanges : hasSelection;
  const selectionProgress = useSharedValue(isConfirmActive ? 1 : 0);

  useEffect(() => {
    const target = isConfirmActive ? 1 : 0;
    if (reducedMotion) {
      selectionProgress.set(target);
      return;
    }
    selectionProgress.set(
      withTiming(target, {
        duration: 220,
        easing: ReanimatedEasing.bezier(0.25, 0.1, 0.25, 1),
      })
    );
  }, [isConfirmActive, reducedMotion, selectionProgress]);

  const animatedBtnStyle = useAnimatedStyle(() => {
    const progress = selectionProgress.get();
    const borderColor = interpolateColor(
      progress,
      [0, 1],
      ['rgba(255, 255, 255, 0.12)', '#10B981']
    );

    const backgroundColor = interpolateColor(
      progress,
      [0, 1],
      ['rgba(255, 255, 255, 0.04)', 'rgba(16, 185, 129, 0.16)']
    );

    return {
      borderColor,
      backgroundColor,
    };
  });

  const isInDraftSet = useCallback(
    (exercise: Exercise): boolean =>
      !isExpertMode &&
      (draftExerciseIdSet.has(exercise.id) ||
        Boolean(
          exercise.canonical_exercise_id && draftExerciseIdSet.has(exercise.canonical_exercise_id)
        )),
    [draftExerciseIdSet, isExpertMode]
  );

  const systemRecommendedIdSet = useMemo(() => {
    if (!isExpertMode || !expertCtx || exercises.length === 0) return new Set<string>();
    const allRecs = getSessionCatalogCandidates({
      exercisesCatalog: exercises,
      existingIds: new Set(),
      existingExercises: expertCtx.existingExercises,
      dayType: expertCtx.dayType,
      dayFocus: expertCtx.dayFocus,
      query: '',
      showAllMuscles: true,
      expertData: expertCtx.expertData,
      maxResults: exercises.length,
    });
    const set = new Set<string>();
    for (const candidate of allRecs.candidates) {
      if (candidate.isSystemRecommended) {
        set.add(candidate.exercise.id);
      }
    }
    return set;
  }, [isExpertMode, expertCtx, exercises]);

  const expertSessionCandidates = useMemo(() => {
    if (!isExpertMode || !expertCtx || exercises.length === 0) return [];
    return getSessionCatalogCandidates({
      exercisesCatalog: exercises,
      existingIds: new Set(),
      existingExercises: expertCtx.existingExercises,
      dayType: expertCtx.dayType,
      dayFocus: expertCtx.dayFocus,
      query: searchQuery,
      showAllMuscles: false,
      expertData: expertCtx.expertData,
      maxResults: 80,
    }).candidates;
  }, [isExpertMode, expertCtx, exercises, searchQuery]);

  const filteredExercises = useMemo(() => {
    const q = fastLowerTR(searchQuery.trim());
    const matchesSearch = (ex: Exercise) =>
      !q ||
      fastLowerTR(ex.name).includes(q) ||
      fastLowerTR(ex.muscle_group).includes(q) ||
      fastLowerTR(ex.muscle).includes(q);

    if (isExpertMode && selectedMuscle === EXPERT_RECOMMENDED_FILTER) {
      const pinnedExisting = resolvedInitialExpertExercises.filter(matchesSearch);
      const pinnedIds = new Set(pinnedExisting.map((e) => e.id));
      const candidateExercises: Exercise[] = [];
      for (const candidate of expertSessionCandidates) {
        if (!pinnedIds.has(candidate.exercise.id)) {
          candidateExercises.push(candidate.exercise);
        }
      }
      return [...pinnedExisting, ...candidateExercises];
    }

    const baseMatches = exercises.filter((ex) => {
      const matchesMuscle =
        !selectedMuscle ||
        selectedMuscle === EXPERT_RECOMMENDED_FILTER ||
        ex.muscle === selectedMuscle ||
        ex.muscle_group === selectedMuscle ||
        ex.display_muscle_groups?.includes(selectedMuscle);
      if (!matchesMuscle) return false;
      return matchesSearch(ex);
    });

    if (isExpertMode && selectedMuscle === null) {
      const catalogIdSet = new Set(exercises.map((e) => e.id));
      const fallbackOnly = resolvedInitialExpertExercises.filter(
        (ex) => !catalogIdSet.has(ex.id) && matchesSearch(ex)
      );
      return [...fallbackOnly, ...baseMatches];
    }

    return baseMatches;
  }, [
    exercises,
    searchQuery,
    selectedMuscle,
    isExpertMode,
    resolvedInitialExpertExercises,
    expertSessionCandidates,
  ]);

  const listExtraData = useMemo(
    () => [selectedIdSet, systemRecommendedIdSet, initialExpertIdSet] as const,
    [selectedIdSet, systemRecommendedIdSet, initialExpertIdSet]
  );

  const handleSelectMuscle = useCallback(
    (group: string | null) => {
      if (isExpertMode && group === EXPERT_RECOMMENDED_FILTER) {
        setSelectedMuscle(EXPERT_RECOMMENDED_FILTER);
      } else if (group === null) {
        setSelectedMuscle(null);
      } else {
        setSelectedMuscle((prev) =>
          prev === group ? (isExpertMode ? EXPERT_RECOMMENDED_FILTER : null) : group
        );
      }
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
    },
    [isExpertMode]
  );

  const handleItemPress = useCallback(
    (item: Exercise) => {
      if (isReplaceMode) {
        if (isInDraftSet(item)) {
          showToast({
            tone: 'warning',
            title: 'Egzersiz Zaten Ekli',
            message: `"${item.name}" zaten antrenman listenizde bulunuyor. Başka bir egzersiz seçiniz.`,
          });
          return;
        }
        if (replaceIndex >= 0) {
          draftStore.replaceExercise(replaceIndex, item);
        }
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace(fallbackRoute);
        }
        return;
      }

      if (isInDraftSet(item)) {
        showToast({
          tone: 'warning',
          title: 'Egzersiz Zaten Ekli',
          message: `"${item.name}" zaten antrenman listenizde bulunuyor. Aynı hareket birden fazla eklenemez.`,
        });
        return;
      }

      setSelectedExercises((prev) => {
        const exists = prev.some(
          (e) =>
            e.id === item.id ||
            Boolean(
              isExpertMode &&
                item.canonical_exercise_id &&
                e.canonical_exercise_id === item.canonical_exercise_id
            )
        );
        return exists
          ? prev.filter(
              (e) =>
                e.id !== item.id &&
                !(
                  isExpertMode &&
                  item.canonical_exercise_id &&
                  e.canonical_exercise_id === item.canonical_exercise_id
                )
            )
          : [...prev, item];
      });
    },
    [draftStore, fallbackRoute, isExpertMode, isInDraftSet, isReplaceMode, replaceIndex, router, showToast]
  );

  const handleConfirmSelection = () => {
    if (isExpertMode) {
      if (!hasChanges || !expertCtx) return;
      const onConfirm = expertCtx.onConfirm;
      const nextSelection = selectedExercises;
      clearExpertExercisePickerContext();
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace(fallbackRoute);
      }
      void onConfirm(nextSelection);
      return;
    }

    if (selectedExercises.length === 0) return;
    draftStore.addExercises(selectedExercises);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(fallbackRoute);
    }
  };

  const expertConfirmText =
    addedCount > 0 && removedCount > 0
      ? 'Değişiklikleri Kaydet'
      : addedCount > 0
        ? 'Egzersizleri Ekle'
        : removedCount > 0
          ? 'Egzersizleri Çıkar'
          : 'Hareket Seç veya Çıkar';

  const expertDeltaBadgeText =
    addedCount > 0 && removedCount > 0
      ? `+${addedCount} / -${removedCount}`
      : addedCount > 0
        ? `+${addedCount}`
        : removedCount > 0
          ? `-${removedCount}`
          : '';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.container}>
        {/* Başlık ve Geri */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => (router.canGoBack() ? router.back() : router.replace(fallbackRoute))}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
            accessibilityLabel="Geri dön"
          >
            <BackIcon color="#F8FAFC" size={20} />
          </TouchableOpacity>
          <View style={styles.headerTitleCol}>
            <Text style={styles.title} numberOfLines={1}>
              {isReplaceMode
                ? 'Egzersizi Değiştir'
                : isExpertMode
                  ? 'Hareket Ekle / Çıkar'
                  : 'Egzersiz Seç'}
            </Text>
            {isExpertMode && expertCtx?.title ? (
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {expertCtx.title}
              </Text>
            ) : null}
          </View>
          {!isReplaceMode && (
            <View style={styles.counterBadge}>
              <Text style={styles.counterBadgeText}>
                {isExpertMode
                  ? `${selectedExercises.length} Hareket`
                  : `${selectedExercises.length} Seçili`}
              </Text>
            </View>
          )}
          {isReplaceMode && <View style={{ width: 38 }} />}
        </View>

        {/* Arama Çubuğu */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Egzersiz ara (örn: Bench Press, Squat)..."
            placeholderTextColor={Colors.light.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
        </View>

        {/* Kas Grubu Filtreleri */}
        <View style={styles.filtersWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersScroll}
          >
            {isExpertMode && (
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  selectedMuscle === EXPERT_RECOMMENDED_FILTER && styles.selectedFilterChip,
                ]}
                onPress={() => handleSelectMuscle(EXPERT_RECOMMENDED_FILTER)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.filterText,
                    selectedMuscle === EXPERT_RECOMMENDED_FILTER && styles.selectedFilterText,
                  ]}
                >
                  ⭐ Seans Önerileri
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.filterChip,
                selectedMuscle === null && styles.selectedFilterChip,
              ]}
              onPress={() => handleSelectMuscle(null)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedMuscle === null && styles.selectedFilterText,
                ]}
              >
                Tümü
              </Text>
            </TouchableOpacity>

            {muscleGroups.map((group) => {
              const isSelected = selectedMuscle === group;
              return (
                <TouchableOpacity
                  key={group}
                  style={[
                    styles.filterChip,
                    isSelected && styles.selectedFilterChip,
                  ]}
                  onPress={() => handleSelectMuscle(group)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filterText,
                      isSelected && styles.selectedFilterText,
                    ]}
                  >
                    {group}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Egzersiz Listesi (Eski Liste Tasarımı + Sağda + İkonu) */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <Skeleton height={56} style={styles.skeletonItem} />
            <Skeleton height={56} style={styles.skeletonItem} />
            <Skeleton height={56} style={styles.skeletonItem} />
            <Skeleton height={56} style={styles.skeletonItem} />
          </View>
        ) : error ? (
          <EmptyState
            title="Katalog yüklenemedi"
            description={getUserErrorMessage(
              error,
              'Egzersiz listesi yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.'
            )}
            actionLabel="Tekrar Dene"
            onAction={refetch}
          />
        ) : (
          <FlatList
            ref={flatListRef}
            data={filteredExercises}
            extraData={listExtraData}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            initialNumToRender={16}
            maxToRenderPerBatch={12}
            windowSize={7}
            ListEmptyComponent={
              <Reanimated.View entering={safeEntering(reducedMotion, FadeInUp.duration(200))}>
                <EmptyState
                  title="Egzersiz bulunamadı"
                  description="Arama kriterinize uygun bir hareket mevcut değil."
                />
              </Reanimated.View>
            }
            renderItem={({ item }) => (
              <ExerciseCatalogRow
                item={item}
                isAlreadyInDraft={isInDraftSet(item)}
                isSelected={
                  selectedIdSet.has(item.id) ||
                  Boolean(
                    isExpertMode &&
                      item.canonical_exercise_id &&
                      selectedIdSet.has(item.canonical_exercise_id)
                  )
                }
                isReplaceMode={isReplaceMode}
                isExpertMode={isExpertMode}
                isInitiallyInDay={
                  isExpertMode &&
                  (initialExpertIdSet.has(item.id) ||
                    Boolean(
                      item.canonical_exercise_id &&
                        initialExpertIdSet.has(item.canonical_exercise_id)
                    ))
                }
                isSystemRecommended={isExpertMode && systemRecommendedIdSet.has(item.id)}
                onPress={handleItemPress}
              />
            )}
          />
        )}

        {/* ─── ALT YAPIŞKAN: TOPLU SEÇİMİ ONAYLAMA BUTONU (Yalnızca Çoklu Seçim Modunda) ─── */}
        {!isReplaceMode && (
          <View style={styles.bottomBar}>
            <TouchableOpacity
              onPress={handleConfirmSelection}
              disabled={!isConfirmActive}
              activeOpacity={0.82}
              style={styles.confirmTouchable}
            >
              <Reanimated.View style={[styles.confirmBtn, animatedBtnStyle]}>
                {isConfirmActive ? (
                  <Reanimated.View
                    key="active"
                    entering={safeEntering(reducedMotion, FadeIn.duration(200))}
                    exiting={safeExiting(reducedMotion, FadeOut.duration(150))}
                    style={styles.confirmContentRow}
                  >
                    <Text style={styles.confirmBtnTextActive}>
                      {isExpertMode ? expertConfirmText : 'Egzersizleri Ekle'}
                    </Text>
                    <Reanimated.View
                      key={
                        isExpertMode
                          ? `delta-${addedCount}-${removedCount}`
                          : `count-${selectedExercises.length}`
                      }
                      entering={safeEntering(reducedMotion, ZoomIn.duration(180))}
                      style={styles.confirmCountBadge}
                    >
                      <Text style={styles.confirmCountBadgeText}>
                        {isExpertMode ? expertDeltaBadgeText : selectedExercises.length}
                      </Text>
                    </Reanimated.View>
                  </Reanimated.View>
                ) : (
                  <Reanimated.View
                    key="idle"
                    entering={safeEntering(reducedMotion, FadeIn.duration(200))}
                    exiting={safeExiting(reducedMotion, FadeOut.duration(150))}
                    style={styles.confirmContentRow}
                  >
                    <Text style={styles.confirmBtnTextDisabled}>
                      {isExpertMode ? 'Hareket Seç veya Çıkar' : 'Egzersizleri Seç'}
                    </Text>
                  </Reanimated.View>
                )}
              </Reanimated.View>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#080B14',
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: '#0A0D18',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  title: {
    fontSize: Typography.heading - 2,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A78BFA',
    marginTop: 1,
  },
  counterBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  counterBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#34D399',
  },
  searchContainer: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  searchInput: {
    backgroundColor: '#101524',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    fontSize: Typography.label,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  filtersWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    paddingBottom: Spacing.two,
  },
  filtersScroll: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  filterChip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 7,
    borderRadius: Radius.lg,
    backgroundColor: '#101524',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  selectedFilterChip: {
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderColor: '#C084FC',
  },
  filterText: {
    fontSize: Typography.small,
    fontWeight: '700',
    color: '#94A3B8',
  },
  selectedFilterText: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: 90,
  },
  // Eski liste kart tasarımı (temiz, düz, gölgesiz)
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: Spacing.three,
    backgroundColor: '#101524',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: Spacing.two,
  },
  itemCardSelected: {
    borderColor: '#10B981', // Neon Yeşil Çerçeve
    borderWidth: 1.5,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  itemCardRemoved: {
    borderColor: 'rgba(248, 113, 113, 0.5)',
    borderWidth: 1.3,
    backgroundColor: 'rgba(239, 68, 68, 0.06)',
  },
  itemCardDisabled: {
    opacity: 0.65,
    borderColor: 'rgba(255, 255, 255, 0.04)',
    backgroundColor: '#0c101c',
  },
  itemNameDisabled: {
    color: '#94A3B8',
  },
  itemNameRemoved: {
    color: '#FCA5A5',
  },
  alreadyAddedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.28)',
  },
  alreadyAddedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  itemLeftGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  replaceTag: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1.2,
    borderColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  replaceTagText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#34D399',
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemName: {
    fontSize: Typography.body,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  itemNameSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  systemRecTag: {
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.45)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  systemRecTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#DDD6FE',
  },
  inProgramTag: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.42)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inProgramTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#34D399',
  },
  removedProgramTag: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.45)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removedProgramTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FCA5A5',
  },
  muscleBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  muscleBadgeText: {
    fontSize: 10.5,
    color: '#94A3B8',
    fontWeight: '700',
  },
  bwTag: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bwTagText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#34D399',
    letterSpacing: 0.2,
  },
  weightedTag: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.45)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weightedTagText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#38BDF8',
    letterSpacing: 0.2,
  },
  // Sağdaki + ikonu (normalde mor, seçildiğinde yeşil)
  addIcon: {
    fontSize: 24,
    color: '#C084FC',
    fontWeight: '600',
    paddingLeft: Spacing.two,
  },
  addIconSelected: {
    color: '#10B981',
    fontWeight: '800',
  },
  removeIcon: {
    color: '#F87171',
    fontWeight: '800',
  },
  loadingContainer: {
    padding: Spacing.three,
    gap: Spacing.two,
  },
  skeletonItem: {
    marginBottom: Spacing.two,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0C101D',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  confirmTouchable: {
    width: '100%',
  },
  confirmBtn: {
    height: 48,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  confirmContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmBtnTextActive: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#34D399',
    letterSpacing: -0.1,
  },
  confirmBtnTextDisabled: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: -0.1,
  },
  confirmCountBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    borderWidth: 1.2,
    borderColor: '#34D399',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCountBadgeText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: '#34D399',
  },
});
