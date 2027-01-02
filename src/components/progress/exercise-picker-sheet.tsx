import { Image } from 'expo-image';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  type GestureResponderEvent,
  Keyboard,
  type ListRenderItemInfo,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import {
  AlertCircleIcon,
  C,
  DumbbellIcon,
  SearchIcon,
  themeStyles,
} from '@/components/progress/progress-theme';
import { getExerciseMedia } from '@/lib/exercise-media';
import {
  PROGRESS_PICKER_ALL_GROUP,
  type ProgressExerciseOption,
  type ProgressPickerFlatRow,
  computeExerciseSheetKeyboardLayout,
  filterAndGroupProgressExercises,
  getAvailableProgressMuscleGroups,
} from '@/lib/progress-exercise-picker';

export type ExercisePickerBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  exercises: readonly ProgressExerciseOption[];
  recentExercises: readonly ProgressExerciseOption[];
  selectedExerciseId: string;
  selectedExerciseLower: string;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  onSelectExercise: (item: ProgressExerciseOption) => void;
  onRetry: () => void;
};

function ExerciseLoadBadge({ bw, weighted }: { bw: boolean; weighted: boolean }) {
  if (bw) {
    return (
      <View style={styles.badgeBw}>
        <Text style={styles.badgeBwText}>Vücut Ağırlığı</Text>
      </View>
    );
  }
  if (weighted) {
    return (
      <View style={styles.badgeWeighted}>
        <Text style={styles.badgeWeightedText}>Ağırlıklı</Text>
      </View>
    );
  }
  return null;
}

const PickerThumb = React.memo(function PickerThumb({
  item,
  size,
  onPreview,
  enablePreview,
}: {
  item: ProgressExerciseOption;
  size: number;
  onPreview?: (item: ProgressExerciseOption) => void;
  enablePreview?: boolean;
}) {
  const media = getExerciseMedia(item.id, item.name);
  const borderRadius = Math.max(8, Math.round(size * 0.24));

  const handlePress = useCallback(
    (e: GestureResponderEvent) => {
      e.stopPropagation();
      if (media && onPreview) {
        Keyboard.dismiss();
        onPreview(item);
      }
    },
    [item, media, onPreview]
  );

  if (!media) {
    return (
      <View
        style={[
          styles.thumbFallback,
          { width: size, height: size, borderRadius },
        ]}
      >
        <DumbbellIcon size={Math.round(size * 0.42)} color="#64748B" />
      </View>
    );
  }

  if (enablePreview && onPreview) {
    return (
      <TouchableOpacity
        style={[
          styles.thumbFrame,
          { width: size, height: size, borderRadius },
        ]}
        onPress={handlePress}
        activeOpacity={0.78}
        hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        accessibilityRole="button"
        accessibilityLabel={`${item.name} görselini büyüt`}
      >
        <Image
          source={media.thumb}
          contentFit="contain"
          cachePolicy="memory-disk"
          recyclingKey={media.id}
          style={styles.thumbImg}
        />
      </TouchableOpacity>
    );
  }

  return (
    <View
      style={[
        styles.thumbFrame,
        { width: size, height: size, borderRadius },
      ]}
    >
      <Image
        source={media.thumb}
        contentFit="contain"
        cachePolicy="memory-disk"
        recyclingKey={media.id}
        style={styles.thumbImg}
      />
    </View>
  );
});

const ExercisePickerRow = React.memo(function ExercisePickerRow({
  item,
  isSelected,
  onSelect,
  onPreview,
}: {
  item: ProgressExerciseOption;
  isSelected: boolean;
  onSelect: (item: ProgressExerciseOption) => void;
  onPreview: (item: ProgressExerciseOption) => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.row, isSelected && styles.rowActive]}
      onPress={() => onSelect(item)}
      activeOpacity={0.72}
    >
      <PickerThumb item={item} size={46} onPreview={onPreview} enablePreview />

      <View style={styles.rowTextCol}>
        <Text
          numberOfLines={1}
          style={[styles.rowTitle, isSelected && styles.rowTitleActive]}
        >
          {item.name}
        </Text>
        <View style={styles.rowMetaRow}>
          <Text numberOfLines={1} style={styles.rowMuscleText}>
            {item.muscle}
          </Text>
          <ExerciseLoadBadge bw={item.bw} weighted={item.weighted} />
        </View>
      </View>

      {isSelected ? (
        <View style={styles.checkWrap}>
          <Text style={styles.checkText}>✓</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
});

export function ExercisePickerBottomSheet({
  visible,
  onClose,
  exercises,
  recentExercises,
  selectedExerciseId,
  selectedExerciseLower,
  isLoading,
  isError,
  errorMessage,
  onSelectExercise,
  onRetry,
}: ExercisePickerBottomSheetProps) {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState<string>(PROGRESS_PICKER_ALL_GROUP);
  const [previewItem, setPreviewItem] = useState<ProgressExerciseOption | null>(null);
  const [rootHeight, setRootHeight] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const isClosingSV = useSharedValue(false);

  const baseScreenHeight = Math.max(Dimensions.get('screen').height, windowHeight);
  const layout = computeExerciseSheetKeyboardLayout({
    baseScreenHeight,
    rootHeight,
    keyboardHeight,
    topInset: insets.top,
  });

  const sheetHeightSV = useSharedValue(layout.sheetHeight);
  const translateY = useSharedValue(layout.sheetHeight);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    sheetHeightSV.set(layout.sheetHeight);
  }, [sheetHeightSV, layout.sheetHeight]);

  useEffect(() => {
    if (!visible) return;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const h = e?.endCoordinates?.height ?? 0;
      setKeyboardHeight(Math.max(0, Math.round(h)));
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.get(),
  }));

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
  }));

  const openSheet = useCallback(() => {
    isClosingSV.set(false);

    if (reducedMotion) {
      translateY.set(0);
      backdropOpacity.set(1);
      return;
    }

    const startHeight = sheetHeightSV.get() || 600;
    translateY.set(startHeight);
    backdropOpacity.set(0);

    backdropOpacity.set(
      withTiming(1, {
        duration: 240,
        easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
      })
    );
    translateY.set(
      withSpring(0, {
        damping: 24,
        mass: 0.8,
        stiffness: 220,
      })
    );
  }, [backdropOpacity, isClosingSV, reducedMotion, sheetHeightSV, translateY]);

  const finishClose = useCallback(
    (afterClose?: () => void) => {
      isClosingSV.set(false);
      setPreviewItem(null);
      setKeyboardHeight(0);
      onClose();
      afterClose?.();
    },
    [isClosingSV, onClose]
  );

  const closeSheet = useCallback(
    (afterClose?: () => void) => {
      if (isClosingSV.get()) return;
      isClosingSV.set(true);
      Keyboard.dismiss();

      if (reducedMotion) {
        finishClose(afterClose);
        return;
      }

      const targetHeight = sheetHeightSV.get() || 600;
      backdropOpacity.set(
        withTiming(0, {
          duration: 180,
          easing: ReanimatedEasing.out(ReanimatedEasing.quad),
        })
      );
      translateY.set(
        withTiming(
          targetHeight,
          {
            duration: 220,
            easing: ReanimatedEasing.bezier(0.25, 0.1, 0.25, 1),
          },
          (finished) => {
            if (finished) {
              scheduleOnRN(finishClose, afterClose);
            }
          }
        )
      );
    },
    [backdropOpacity, finishClose, isClosingSV, reducedMotion, sheetHeightSV, translateY]
  );

  useEffect(() => {
    if (visible) {
      openSheet();
    }
  }, [visible, openSheet]);

  const snapBack = useCallback(() => {
    if (reducedMotion) {
      translateY.set(0);
      backdropOpacity.set(1);
      return;
    }
    translateY.set(
      withSpring(0, {
        damping: 22,
        mass: 0.8,
        stiffness: 240,
      })
    );
    backdropOpacity.set(
      withTiming(1, {
        duration: 160,
        easing: ReanimatedEasing.out(ReanimatedEasing.quad),
      })
    );
  }, [backdropOpacity, reducedMotion, translateY]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gs) => gs.dy > 2 || Math.abs(gs.dy) > 3,
        onMoveShouldSetPanResponderCapture: (_, gs) => gs.dy > 2 || Math.abs(gs.dy) > 3,
        onPanResponderGrant: () => {
          Keyboard.dismiss();
        },
        onPanResponderMove: (_, gs) => {
          if (gs.dy > 0) {
            translateY.set(gs.dy);
            const h = sheetHeightSV.get() || 600;
            backdropOpacity.set(Math.max(0.2, 1 - gs.dy / (h * 1.1)));
          } else {
            translateY.set(gs.dy * 0.18);
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy > 70 || gs.vy > 0.4) {
            closeSheet();
          } else {
            snapBack();
          }
        },
        onPanResponderTerminate: () => {
          snapBack();
        },
      }),
    [backdropOpacity, closeSheet, sheetHeightSV, snapBack, translateY]
  );

  const muscleGroups = useMemo(
    () => getAvailableProgressMuscleGroups(exercises),
    [exercises]
  );

  const resolvedActiveGroup = muscleGroups.includes(activeGroup)
    ? activeGroup
    : PROGRESS_PICKER_ALL_GROUP;

  const { flatRows, totalCount } = useMemo(
    () => filterAndGroupProgressExercises(exercises, searchQuery, resolvedActiveGroup),
    [exercises, searchQuery, resolvedActiveGroup]
  );

  const handleSelectItem = useCallback(
    (item: ProgressExerciseOption) => {
      closeSheet(() => onSelectExercise(item));
    },
    [closeSheet, onSelectExercise]
  );

  const handleOpenPreview = useCallback((item: ProgressExerciseOption) => {
    setPreviewItem(item);
  }, []);

  const handleClosePreview = useCallback(() => {
    setPreviewItem(null);
  }, []);

  const handleRequestClose = useCallback(() => {
    if (previewItem) {
      setPreviewItem(null);
      return;
    }
    closeSheet();
  }, [closeSheet, previewItem]);

  const handleClearFilters = useCallback(() => {
    setSearchQuery('');
    setActiveGroup(PROGRESS_PICKER_ALL_GROUP);
  }, []);

  const showRecentsStrip =
    searchQuery.trim().length === 0 &&
    resolvedActiveGroup === PROGRESS_PICKER_ALL_GROUP &&
    recentExercises.length > 0;

  const renderItem = useCallback(
    ({ item: row }: ListRenderItemInfo<ProgressPickerFlatRow>) => {
      if (row.kind === 'header') {
        return (
          <View style={styles.groupHeader}>
            <View style={styles.groupHeaderLeft}>
              <View style={styles.groupIndicator} />
              <Text style={styles.groupHeaderTitle}>{row.group.toUpperCase()}</Text>
            </View>
            <Text style={styles.groupHeaderCount}>{row.count}</Text>
          </View>
        );
      }

      const ex = row.item;
      const isSelected =
        ex.nameLower === selectedExerciseLower ||
        (selectedExerciseId.length > 0 && ex.id === selectedExerciseId);

      return (
        <ExercisePickerRow
          item={ex}
          isSelected={isSelected}
          onSelect={handleSelectItem}
          onPreview={handleOpenPreview}
        />
      );
    },
    [handleOpenPreview, handleSelectItem, selectedExerciseId, selectedExerciseLower]
  );

  const keyExtractor = useCallback((row: ProgressPickerFlatRow) => row.key, []);

  const listHeader = useMemo(() => {
    if (!showRecentsStrip) return null;
    return (
      <View style={styles.recentsSection}>
        <Text style={styles.recentsTitle}>SON SEÇİLENLER</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.recentsRow}
        >
          {recentExercises.map((ex) => {
            const isSelected =
              ex.nameLower === selectedExerciseLower ||
              (selectedExerciseId.length > 0 && ex.id === selectedExerciseId);
            return (
              <TouchableOpacity
                key={`recent-${ex.id || ex.nameLower}`}
                style={[styles.recentCard, isSelected && styles.recentCardActive]}
                onPress={() => handleSelectItem(ex)}
                activeOpacity={0.76}
              >
                <View style={styles.recentThumbWrap}>
                  <PickerThumb
                    item={ex}
                    size={50}
                    onPreview={handleOpenPreview}
                    enablePreview
                  />
                </View>
                <Text numberOfLines={2} style={styles.recentCardName}>
                  {ex.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  }, [
    handleOpenPreview,
    handleSelectItem,
    recentExercises,
    selectedExerciseId,
    selectedExerciseLower,
    showRecentsStrip,
  ]);

  const listEmpty = useMemo(() => {
    if (isLoading && exercises.length === 0) {
      return (
        <View style={[styles.emptyWrap, { gap: 10 }]}>
          <ActivityIndicator size="small" color={C.violet} />
          <Text style={styles.emptyText}>Egzersiz listesi yükleniyor...</Text>
        </View>
      );
    }

    if (isError && exercises.length === 0) {
      return (
        <View style={styles.emptyWrap}>
          <View style={themeStyles.errorNoticeIconWrap}>
            <AlertCircleIcon size={20} color="#F87171" />
          </View>
          <Text
            style={[
              styles.emptyText,
              {
                color: '#FCA5A5',
                textAlign: 'center',
                marginTop: 6,
                paddingHorizontal: 16,
              },
            ]}
          >
            {errorMessage}
          </Text>
          <TouchableOpacity style={themeStyles.errorNoticeRetryBtn} onPress={onRetry}>
            <Text style={themeStyles.errorNoticeRetryText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
      );
    }

    const hasActiveFilter =
      searchQuery.trim().length > 0 || resolvedActiveGroup !== PROGRESS_PICKER_ALL_GROUP;

    return (
      <View style={[styles.emptyWrap, { gap: 10 }]}>
        <Text style={styles.emptyText}>Eşleşen hareket bulunamadı</Text>
        {hasActiveFilter ? (
          <TouchableOpacity
            style={styles.clearFilterBtn}
            onPress={handleClearFilters}
            activeOpacity={0.76}
          >
            <Text style={styles.clearFilterBtnText}>Filtreyi Temizle</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }, [
    errorMessage,
    exercises.length,
    handleClearFilters,
    isError,
    isLoading,
    onRetry,
    resolvedActiveGroup,
    searchQuery,
  ]);

  const previewMedia = useMemo(
    () => (previewItem ? getExerciseMedia(previewItem.id, previewItem.name) : null),
    [previewItem]
  );

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleRequestClose}
      statusBarTranslucent
    >
      <View
        style={[
          styles.root,
          {
            paddingTop: layout.topSafeMargin,
            paddingBottom: layout.bottomKeyboardOffset,
          },
        ]}
        onLayout={(e) => {
          const h = Math.round(e.nativeEvent.layout.height);
          if (h > 0 && Math.abs(h - rootHeight) > 1) {
            setRootHeight(h);
          }
        }}
      >
        <Reanimated.View style={[styles.backdrop, backdropAnimStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => closeSheet()} />
        </Reanimated.View>

        <Reanimated.View
          style={[
            styles.sheet,
            { height: layout.sheetHeight, maxHeight: '100%' },
            sheetAnimStyle,
          ]}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - sheetHeightSV.get()) > 2) {
              sheetHeightSV.set(h);
            }
          }}
        >
          <View style={styles.flexOne}>
            {/* Sürükleme tutamacı ve başlık */}
            <View style={styles.headerChrome}>
              <View {...panResponder.panHandlers} style={styles.dragHandleZone}>
                <View style={styles.dragHandle} />
              </View>

              <View style={styles.headerRow}>
                <View {...panResponder.panHandlers} style={styles.headerTextCol}>
                  <Text style={styles.title}>Egzersiz Seç</Text>
                  <Text numberOfLines={1} style={styles.subtitle}>
                    Görsele dokunarak önizleyebilirsin · {totalCount} hareket
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => closeSheet()}
                  hitSlop={8}
                  activeOpacity={0.72}
                  accessibilityRole="button"
                  accessibilityLabel="Egzersiz seçiciyi kapat"
                >
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Sabit Arama Çubuğu */}
              <View style={styles.searchWrap}>
                <View style={styles.searchBox}>
                  <SearchIcon size={16} color={C.violet} />
                  <TextInput
                    style={styles.searchInput}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Hareket veya kas grubu ara..."
                    placeholderTextColor="#94A3B8"
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="search"
                  />
                  {searchQuery.length > 0 ? (
                    <TouchableOpacity
                      style={styles.searchClearBtn}
                      onPress={() => setSearchQuery('')}
                      hitSlop={8}
                      activeOpacity={0.72}
                    >
                      <Text style={styles.searchClearText}>✕</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              {/* Yatay Kas Grubu Filtre Çipleri */}
              <View style={styles.chipsBorderWrap}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={styles.chipsRow}
                >
                  {muscleGroups.map((group) => {
                    const active = resolvedActiveGroup === group;
                    return (
                      <TouchableOpacity
                        key={group}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setActiveGroup(group)}
                        activeOpacity={0.75}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {group}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </View>

            {/* Sanallaştırılmış Görselli Liste */}
            <FlatList
              style={styles.flexOne}
              data={flatRows}
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              ListHeaderComponent={listHeader ?? undefined}
              ListEmptyComponent={listEmpty}
              contentContainerStyle={[
                styles.listContent,
                {
                  paddingBottom: layout.isKeyboardOpen
                    ? 12
                    : Math.max(insets.bottom + 20, 28),
                },
              ]}
              showsVerticalScrollIndicator={true}
              indicatorStyle="white"
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              initialNumToRender={14}
              maxToRenderPerBatch={14}
              windowSize={7}
              removeClippedSubviews={Platform.OS === 'android'}
            />
          </View>

          {!layout.isKeyboardOpen ? (
            <View style={styles.sheetBottomExtension} pointerEvents="none" />
          ) : null}
        </Reanimated.View>

        {/* Sheet-İçi Büyük Görsel Önizleme Katmanı (İç içe Modal yok) */}
        {previewItem && previewMedia ? (
          <View style={styles.previewOverlay}>
            <Pressable style={StyleSheet.absoluteFill} onPress={handleClosePreview} />
            <View style={styles.previewCard}>
              <View style={styles.previewHeader}>
                <Text style={styles.previewGroupLabel}>
                  {previewItem.group.toUpperCase()}
                </Text>
                <TouchableOpacity
                  style={styles.previewCloseBtn}
                  onPress={handleClosePreview}
                  hitSlop={8}
                  activeOpacity={0.72}
                >
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.previewStage}>
                <Image
                  source={previewMedia.preview}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  style={styles.previewImg}
                />
              </View>

              <Text style={styles.previewTitle} numberOfLines={2}>
                {previewItem.name}
              </Text>
              <View style={styles.previewMetaRow}>
                <Text style={styles.previewMuscleText}>{previewItem.muscle}</Text>
                <ExerciseLoadBadge
                  bw={previewItem.bw}
                  weighted={previewItem.weighted}
                />
              </View>

              <TouchableOpacity
                style={styles.previewSelectBtn}
                onPress={() => handleSelectItem(previewItem)}
                activeOpacity={0.82}
              >
                <Text style={styles.previewSelectBtnText}>Bu Hareketi Seç</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  flexOne: {
    flex: 1,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7, 11, 24, 0.62)',
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(8px)' } as any) : {}),
  },
  sheet: {
    backgroundColor: '#0C101C',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 0,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    borderTopColor: C.violet,
    shadowColor: C.primaryDeep,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.38,
    shadowRadius: 16,
    elevation: 24,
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
  },
  headerChrome: {
    width: '100%',
  },
  dragHandleZone: {
    width: '100%',
    paddingTop: 10,
    paddingBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.violet,
    shadowColor: C.violet,
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 10,
  },
  headerTextCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '800',
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#161E33',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.42)',
    paddingHorizontal: 12,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 10,
    margin: 0,
  },
  searchClearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchClearText: {
    color: '#CBD5E1',
    fontSize: 10.5,
    fontWeight: '800',
  },
  chipsBorderWrap: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    paddingBottom: 10,
  },
  chipsRow: {
    paddingHorizontal: 16,
    gap: 7,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#151B2E',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  chipActive: {
    backgroundColor: 'rgba(168, 85, 247, 0.22)',
    borderColor: 'rgba(192, 132, 252, 0.65)',
  },
  chipText: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#E9D5FF',
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  recentsSection: {
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  recentsTitle: {
    color: '#94A3B8',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginBottom: 8,
  },
  recentsRow: {
    gap: 8,
    paddingBottom: 2,
  },
  recentCard: {
    width: 86,
    padding: 7,
    borderRadius: 13,
    backgroundColor: '#131A2E',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    alignItems: 'center',
  },
  recentCardActive: {
    backgroundColor: 'rgba(168, 85, 247, 0.18)',
    borderColor: 'rgba(192, 132, 252, 0.55)',
  },
  recentThumbWrap: {
    marginBottom: 6,
  },
  recentCardName: {
    color: '#F1F5F9',
    fontSize: 10.5,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 13.5,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingTop: 10,
    paddingBottom: 5,
    marginBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  groupHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  groupIndicator: {
    width: 3,
    height: 11,
    borderRadius: 1.5,
    backgroundColor: C.violet,
  },
  groupHeaderTitle: {
    color: C.violet,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  groupHeaderCount: {
    color: '#64748B',
    fontSize: 10.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 13,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  rowActive: {
    backgroundColor: 'rgba(192, 132, 252, 0.16)',
    borderColor: 'rgba(192, 132, 252, 0.36)',
  },
  thumbFrame: {
    backgroundColor: '#131A2E',
    borderWidth: 1.3,
    borderColor: 'rgba(167, 139, 250, 0.45)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  thumbFallback: {
    backgroundColor: '#101424',
    borderWidth: 1.3,
    borderStyle: 'dashed',
    borderColor: 'rgba(148, 163, 184, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  thumbImg: {
    width: '96%',
    height: '96%',
  },
  rowTextCol: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    color: '#F1F5F9',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  rowTitleActive: {
    color: '#EDE9FE',
    fontWeight: '800',
  },
  rowMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 3,
  },
  rowMuscleText: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontWeight: '500',
    flexShrink: 1,
  },
  badgeBw: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  badgeBwText: {
    color: '#FBBF24',
    fontSize: 9.5,
    fontWeight: '700',
  },
  badgeWeighted: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.35)',
  },
  badgeWeightedText: {
    color: '#60A5FA',
    fontSize: 9.5,
    fontWeight: '700',
  },
  checkWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(192, 132, 252, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkText: {
    color: '#E9D5FF',
    fontSize: 12,
    fontWeight: '900',
  },
  emptyWrap: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#94A3B8',
    fontSize: 13.5,
    fontWeight: '600',
  },
  clearFilterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(192, 132, 252, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.42)',
  },
  clearFilterBtnText: {
    color: '#E9D5FF',
    fontSize: 12,
    fontWeight: '700',
  },
  previewOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 50,
    backgroundColor: 'rgba(4, 7, 15, 0.80)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  previewCard: {
    width: '100%',
    maxWidth: 328,
    borderRadius: 22,
    backgroundColor: '#101524',
    borderWidth: 1.3,
    borderColor: 'rgba(192, 132, 252, 0.45)',
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.65,
    shadowRadius: 24,
    elevation: 30,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  previewGroupLabel: {
    color: C.violet,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  previewCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewStage: {
    width: '100%',
    height: 185,
    borderRadius: 14,
    backgroundColor: '#131A2E',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  previewImg: {
    width: '100%',
    height: '100%',
  },
  previewTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 12,
  },
  previewMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  previewMuscleText: {
    color: '#94A3B8',
    fontSize: 12.5,
    fontWeight: '500',
  },
  previewSelectBtn: {
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 13,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewSelectBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
