import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  AlertCircleIcon,
  type ProgressExerciseOption,
  themeStyles,
} from '@/components/progress/progress-theme';

const INITIAL_VISIBLE_ROWS = 36;
const VISIBLE_ROWS_STEP = 48;

type GroupedExerciseSection = {
  group: string;
  items: ProgressExerciseOption[];
};

type DropdownFlatRow =
  | { kind: 'header'; key: string; group: string }
  | { kind: 'item'; key: string; item: ProgressExerciseOption };

const ExerciseDropdownRow = React.memo(function ExerciseDropdownRow({
  item,
  isSelected,
  onSelect,
}: {
  item: ProgressExerciseOption;
  isSelected: boolean;
  onSelect: (item: ProgressExerciseOption) => void;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.exerciseDropdownItem,
        isSelected && styles.exerciseDropdownItemActive,
      ]}
      onPress={() => onSelect(item)}
      activeOpacity={0.7}
    >
      <View style={styles.dropdownItemLeft}>
        <Text
          numberOfLines={1}
          style={[
            styles.exerciseDropdownItemText,
            isSelected && styles.exerciseDropdownItemTextActive,
          ]}
        >
          {item.name}
        </Text>
        {item.bw && (
          <View style={styles.dropdownBwBadge}>
            <Text style={styles.dropdownBwBadgeText}>Vücut Ağırlığı</Text>
          </View>
        )}
        {item.weighted && !item.bw && (
          <View style={styles.dropdownWeightedBadge}>
            <Text style={styles.dropdownWeightedBadgeText}>Ağırlıklı</Text>
          </View>
        )}
      </View>

      {isSelected && (
        <View style={styles.exerciseDropdownCheckWrap}>
          <Text style={styles.exerciseDropdownCheckText}>✓</Text>
        </View>
      )}
    </TouchableOpacity>
  );
});

export const ExerciseDropdown = React.memo(function ExerciseDropdown({
  anim,
  groupedExercises,
  totalMatchingExercises,
  selectableCount,
  isExercisesLoading,
  isExercisesError,
  exercisesErrorMessage,
  selectedExerciseLower,
  selectedExerciseId,
  onSelectExercise,
  onRetry,
  topOffset,
}: {
  anim: Animated.Value;
  groupedExercises: GroupedExerciseSection[];
  totalMatchingExercises: number;
  selectableCount: number;
  isExercisesLoading: boolean;
  isExercisesError: boolean;
  exercisesErrorMessage: string;
  selectedExerciseLower: string;
  selectedExerciseId: string;
  onSelectExercise: (item: ProgressExerciseOption) => void;
  onRetry: () => void;
  topOffset?: number;
}) {
  const flatRows = useMemo<DropdownFlatRow[]>(() => {
    const rows: DropdownFlatRow[] = [];
    for (const section of groupedExercises) {
      rows.push({
        kind: 'header',
        key: `group-${section.group}`,
        group: section.group,
      });
      for (let itemIdx = 0; itemIdx < section.items.length; itemIdx += 1) {
        const item = section.items[itemIdx];
        rows.push({
          kind: 'item',
          key: `item-${section.group}-${item.id || item.name}-${itemIdx}`,
          item,
        });
      }
    }
    return rows;
  }, [groupedExercises]);

  const listSig =
    flatRows.length === 0
      ? '0'
      : `${flatRows.length}:${flatRows[0].key}:${flatRows[flatRows.length - 1].key}`;

  const [pagination, setPagination] = useState<{ listSig: string; limit: number }>(() => ({
    listSig,
    limit: INITIAL_VISIBLE_ROWS,
  }));

  const effectiveLimit =
    pagination.listSig === listSig ? pagination.limit : INITIAL_VISIBLE_ROWS;

  const visibleRows = useMemo(
    () => (flatRows.length > effectiveLimit ? flatRows.slice(0, effectiveLimit) : flatRows),
    [flatRows, effectiveLimit]
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (effectiveLimit >= flatRows.length) return;
      const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
      if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 180) {
        const nextLimit = Math.min(flatRows.length, effectiveLimit + VISIBLE_ROWS_STEP);
        setPagination({ listSig, limit: nextLimit });
      }
    },
    [effectiveLimit, flatRows.length, listSig]
  );

  return (
    <Animated.View
      style={[
        styles.exerciseDropdownContainer,
        topOffset !== undefined ? { top: topOffset } : null,
        {
          opacity: anim.interpolate({
            inputRange: [0, 0.35, 1],
            outputRange: [0, 0.85, 1],
          }),
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [-26, 0],
              }),
            },
            {
              scaleY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.88, 1],
              }),
            },
          ],
        },
      ]}
    >
      {totalMatchingExercises === 0 ? (
        isExercisesLoading && selectableCount === 0 ? (
          <View style={[styles.exerciseEmptyWrap, { gap: 8 }]}>
            <ActivityIndicator size="small" color="#C084FC" />
            <Text style={styles.exerciseEmptyText}>Egzersiz listesi yükleniyor...</Text>
          </View>
        ) : isExercisesError && selectableCount === 0 ? (
          <View style={styles.exerciseEmptyWrap}>
            <View style={themeStyles.errorNoticeIconWrap}>
              <AlertCircleIcon size={20} color="#F87171" />
            </View>
            <Text
              style={[
                styles.exerciseEmptyText,
                {
                  color: '#FCA5A5',
                  textAlign: 'center',
                  marginTop: 4,
                  paddingHorizontal: 12,
                },
              ]}
            >
              {exercisesErrorMessage}
            </Text>
            <TouchableOpacity style={themeStyles.errorNoticeRetryBtn} onPress={onRetry}>
              <Text style={themeStyles.errorNoticeRetryText}>Tekrar Dene</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.exerciseEmptyWrap}>
            <Text style={styles.exerciseEmptyText}>Eşleşen hareket bulunamadı</Text>
          </View>
        )
      ) : (
        <ScrollView
          style={styles.exerciseDropdownScroll}
          contentContainerStyle={styles.exerciseDropdownScrollContent}
          nestedScrollEnabled={true}
          showsVerticalScrollIndicator={true}
          persistentScrollbar={true}
          indicatorStyle="white"
          keyboardShouldPersistTaps="handled"
          bounces={false}
          overScrollMode="always"
          scrollEventThrottle={32}
          onScroll={handleScroll}
        >
          {visibleRows.map((row) => {
            if (row.kind === 'header') {
              return (
                <View key={row.key} style={styles.dropdownGroupHeader}>
                  <View style={styles.dropdownGroupIndicator} />
                  <Text style={styles.dropdownGroupHeaderText}>{row.group.toUpperCase()}</Text>
                </View>
              );
            }

            const ex = row.item;
            const isSelected =
              ex.nameLower === selectedExerciseLower ||
              (selectedExerciseId ? ex.id === selectedExerciseId : false);

            return (
              <ExerciseDropdownRow
                key={row.key}
                item={ex}
                isSelected={isSelected}
                onSelect={onSelectExercise}
              />
            );
          })}
        </ScrollView>
      )}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  exerciseDropdownContainer: {
    position: 'absolute',
    top: 112,
    left: 12,
    right: 12,
    maxHeight: 260,
    backgroundColor: '#0D1120',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.40)',
    borderRadius: 14,
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.65,
    shadowRadius: 16,
    elevation: 30,
    zIndex: 150,
  },
  exerciseDropdownScroll: {
    maxHeight: 248,
    ...(Platform.OS === 'web' ? { overflowY: 'auto' as const } : {}),
  },
  exerciseDropdownScrollContent: {
    paddingBottom: 8,
  },
  dropdownGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    marginBottom: 4,
  },
  dropdownGroupIndicator: {
    width: 3,
    height: 10,
    borderRadius: 1.5,
    backgroundColor: '#C084FC',
  },
  dropdownGroupHeaderText: {
    color: '#C084FC',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  exerciseDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 2,
  },
  exerciseDropdownItemActive: {
    backgroundColor: 'rgba(192, 132, 252, 0.16)',
  },
  dropdownItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  dropdownBwBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  dropdownBwBadgeText: {
    color: '#FBBF24',
    fontSize: 8.5,
    fontWeight: '700',
  },
  dropdownWeightedBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.35)',
  },
  dropdownWeightedBadgeText: {
    color: '#60A5FA',
    fontSize: 8.5,
    fontWeight: '700',
  },
  exerciseDropdownItemText: {
    color: '#CBD5E1',
    fontSize: 13.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  exerciseDropdownItemTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  exerciseDropdownCheckWrap: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#C084FC',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  exerciseDropdownCheckText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  exerciseEmptyWrap: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  exerciseEmptyText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
  },
});
