import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  GestureDetector,
  ScrollView as GestureScrollView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Reanimated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import { EmptyState } from '@/components/ui/empty-state';
import { Radius, Spacing } from '@/constants/theme';
import { EXPERT_DATA_QUERY_KEY, useExpertData } from '@/hooks/use-expert';
import { normalizeRecommendationWeeks } from '@/lib/expert-recommendation';
import { getUserErrorMessage } from '@/lib/user-error';
import type { ExpertDataState, RecommendationWeek } from '@/types/expert';

const DEFAULT_CARD_HEIGHT = 68;
const DEFAULT_CARD_GAP = 10;
const DEFAULT_PADDING = 12;

function DragGripIcon({ color = '#94A3B8', size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.2}
        d="M5 7h14M5 12h14M5 17h14"
      />
    </Svg>
  );
}

function BackIcon({ color = '#F8FAFC', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function buildPositionsMap(keys: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (let i = 0; i < keys.length; i += 1) {
    map[keys[i]] = i;
  }
  return map;
}

function haveSameKeySet(prevKeys: string[], nextKeys: string[]): boolean {
  if (prevKeys.length !== nextKeys.length) return false;
  const set = new Set(prevKeys);
  if (set.size !== nextKeys.length) return false;
  for (let i = 0; i < nextKeys.length; i += 1) {
    if (!set.has(nextKeys[i])) return false;
  }
  return true;
}

export interface ModernReorderListProps<T> {
  items: T[];
  keyExtractor: (item: T, index: number) => string;
  renderContent: (item: T, index: number) => React.ReactNode;
  onReorder: (fromIndex: number, toIndex: number) => void;
  cardHeight?: number;
  cardGap?: number;
  contentPadding?: number;
}

type ModernReorderRowProps<T> = {
  itemKey: string;
  item: T;
  slotIndex: number;
  count: number;
  cardHeight: number;
  slotHeight: number;
  contentPadding: number;
  positionsSv: SharedValue<Record<string, number>>;
  activeKeySv: SharedValue<string>;
  activeStartSlotSv: SharedValue<number>;
  activeDragYSv: SharedValue<number>;
  dragScaleSv: SharedValue<number>;
  isElevatedSv: SharedValue<number>;
  isSettlingSv: SharedValue<number>;
  setScrollLocked: (locked: boolean) => void;
  onDropCommit: (fromIndex: number, toIndex: number) => void;
  renderContent: (item: T, index: number) => React.ReactNode;
};

function ModernReorderRowInner<T>({
  itemKey,
  item,
  slotIndex,
  count,
  cardHeight,
  slotHeight,
  contentPadding,
  positionsSv,
  activeKeySv,
  activeStartSlotSv,
  activeDragYSv,
  dragScaleSv,
  isElevatedSv,
  isSettlingSv,
  setScrollLocked,
  onDropCommit,
  renderContent,
}: ModernReorderRowProps<T>) {
  const canDrag = count > 1;

  const panGesture = usePanGesture({
    enabled: canDrag,
    activeOffsetY: [-2, 2],
    shouldCancelWhenOutside: false,
    hitSlop: { top: 6, bottom: 6, left: 6, right: 6 },
    onBegin: () => {
      'worklet';
      if (!canDrag || isSettlingSv.get() === 1) return;
      scheduleOnRN(setScrollLocked, true);
    },
    onActivate: () => {
      'worklet';
      if (!canDrag || isSettlingSv.get() === 1) return;
      const positions = positionsSv.get();
      const startSlot = positions[itemKey] ?? slotIndex;
      activeKeySv.set(itemKey);
      activeStartSlotSv.set(startSlot);
      activeDragYSv.set(0);
      isElevatedSv.set(1);
      dragScaleSv.set(withTiming(1.03, { duration: 90, easing: Easing.out(Easing.cubic) }));
    },
    onUpdate: (e) => {
      'worklet';
      if (activeKeySv.get() !== itemKey || isSettlingSv.get() === 1) return;

      const startSlot = activeStartSlotSv.get();
      const maxTop = Math.max(0, (count - 1) * slotHeight);
      const rawTop = startSlot * slotHeight + e.translationY;
      const clampedTop = Math.max(-12, Math.min(maxTop + 12, rawTop));
      activeDragYSv.set(clampedTop - startSlot * slotHeight);

      const targetSlot = Math.max(0, Math.min(count - 1, Math.round(clampedTop / slotHeight)));
      const positions = positionsSv.get();
      const currentSlot = positions[itemKey] ?? startSlot;

      if (targetSlot !== currentSlot) {
        const nextPositions: Record<string, number> = {};
        const keys = Object.keys(positions);
        for (let i = 0; i < keys.length; i += 1) {
          const k = keys[i];
          const s = positions[k];
          if (k === itemKey) {
            nextPositions[k] = targetSlot;
          } else if (currentSlot < targetSlot && s > currentSlot && s <= targetSlot) {
            nextPositions[k] = s - 1;
          } else if (currentSlot > targetSlot && s >= targetSlot && s < currentSlot) {
            nextPositions[k] = s + 1;
          } else {
            nextPositions[k] = s;
          }
        }
        positionsSv.set(nextPositions);
      }
    },
    onDeactivate: () => {
      'worklet';
      if (activeKeySv.get() !== itemKey || isSettlingSv.get() === 1) return;
      isElevatedSv.set(0);
      isSettlingSv.set(1);

      const fromSlot = activeStartSlotSv.get();
      const positions = positionsSv.get();
      const finalSlot = positions[itemKey] ?? fromSlot;
      const targetDragY = (finalSlot - fromSlot) * slotHeight;

      dragScaleSv.set(withTiming(1, { duration: 110, easing: Easing.out(Easing.cubic) }));
      activeDragYSv.set(
        withTiming(
          targetDragY,
          { duration: 140, easing: Easing.out(Easing.cubic) },
          () => {
            'worklet';
            activeKeySv.set('');
            activeDragYSv.set(0);
            isSettlingSv.set(0);
            scheduleOnRN(onDropCommit, fromSlot, finalSlot);
          }
        )
      );
    },
    onFinalize: () => {
      'worklet';
      if (isSettlingSv.get() === 0) {
        if (activeKeySv.get() === itemKey) {
          isElevatedSv.set(0);
          activeKeySv.set('');
          activeDragYSv.set(0);
          dragScaleSv.set(1);
        }
        scheduleOnRN(setScrollLocked, false);
      }
    },
  });

  const animatedCardStyle = useAnimatedStyle(() => {
    const activeKey = activeKeySv.get();
    const isActive = activeKey === itemKey;
    const elevated = isActive && isElevatedSv.get() === 1;

    if (isActive) {
      const y = activeStartSlotSv.get() * slotHeight + activeDragYSv.get();
      return {
        transform: [{ translateY: y }, { scale: dragScaleSv.get() }],
        zIndex: 999,
        elevation: elevated ? 8 : 2,
        borderColor: elevated ? '#C084FC' : 'rgba(139, 92, 246, 0.28)',
        backgroundColor: elevated ? '#161C32' : '#0E1322',
      };
    }

    const slot = positionsSv.get()[itemKey] ?? slotIndex;
    const targetY = slot * slotHeight;

    return {
      transform: [
        {
          translateY:
            activeKey === ''
              ? targetY
              : withTiming(targetY, { duration: 130, easing: Easing.out(Easing.cubic) }),
        },
        { scale: 1 },
      ],
      zIndex: 1,
      elevation: 0,
      borderColor: 'rgba(139, 92, 246, 0.22)',
      backgroundColor: '#0E1322',
    };
  }, [itemKey, slotHeight, slotIndex]);

  const animatedGripStyle = useAnimatedStyle(() => {
    const isActive = activeKeySv.get() === itemKey && isElevatedSv.get() === 1;
    return {
      backgroundColor: isActive ? 'rgba(139, 92, 246, 0.20)' : 'transparent',
    };
  }, [itemKey]);

  return (
    <Reanimated.View
      style={[
        styles.card,
        {
          height: cardHeight,
          top: contentPadding,
          left: contentPadding,
          right: contentPadding,
        },
        animatedCardStyle,
      ]}
    >
      <View style={styles.cardBody}>{renderContent(item, slotIndex)}</View>

      <GestureDetector gesture={panGesture}>
        <Reanimated.View style={[styles.dragHandleBox, animatedGripStyle]}>
          <DragGripIcon color={canDrag ? '#C084FC' : '#475569'} size={18} />
        </Reanimated.View>
      </GestureDetector>
    </Reanimated.View>
  );
}

const ModernReorderRow = React.memo(ModernReorderRowInner) as typeof ModernReorderRowInner;

export function ModernReorderList<T>({
  items,
  keyExtractor,
  renderContent,
  onReorder,
  cardHeight = DEFAULT_CARD_HEIGHT,
  cardGap = DEFAULT_CARD_GAP,
  contentPadding = DEFAULT_PADDING,
}: ModernReorderListProps<T>) {
  const [scrollLocked, setScrollLocked] = useState(false);

  const incomingEntries = useMemo(
    () =>
      items.map((item, idx) => ({
        key: keyExtractor(item, idx),
        item,
        slotIndex: idx,
      })),
    [items, keyExtractor]
  );

  const incomingKeys = useMemo(() => incomingEntries.map((e) => e.key), [incomingEntries]);
  const [stableKeys, setStableKeys] = useState<string[]>(incomingKeys);
  if (!haveSameKeySet(stableKeys, incomingKeys)) {
    setStableKeys(incomingKeys);
  }

  const positionsSv = useSharedValue<Record<string, number>>(buildPositionsMap(incomingKeys));
  const activeKeySv = useSharedValue<string>('');
  const activeStartSlotSv = useSharedValue<number>(0);
  const activeDragYSv = useSharedValue<number>(0);
  const dragScaleSv = useSharedValue<number>(1);
  const isElevatedSv = useSharedValue<number>(0);
  const isSettlingSv = useSharedValue<number>(0);

  // Anahtar kümesi değiştiğinde konum haritasını sıfırla; aynı küme içinde yalnız boşta ise eşitle
  useEffect(() => {
    positionsSv.set(buildPositionsMap(stableKeys));
    activeKeySv.set('');
    activeDragYSv.set(0);
    dragScaleSv.set(1);
    isElevatedSv.set(0);
    isSettlingSv.set(0);
  }, [
    stableKeys,
    positionsSv,
    activeKeySv,
    activeDragYSv,
    dragScaleSv,
    isElevatedSv,
    isSettlingSv,
  ]);

  useEffect(() => {
    if (!haveSameKeySet(stableKeys, incomingKeys)) return;
    if (activeKeySv.get() === '' && isSettlingSv.get() === 0) {
      const currentPos = positionsSv.get();
      let differs = false;
      for (let i = 0; i < incomingKeys.length; i += 1) {
        if (currentPos[incomingKeys[i]] !== i) {
          differs = true;
          break;
        }
      }
      if (differs) {
        positionsSv.set(buildPositionsMap(incomingKeys));
      }
    }
  }, [incomingKeys, stableKeys, positionsSv, activeKeySv, isSettlingSv]);

  useEffect(() => {
    return () => {
      setScrollLocked(false);
    };
  }, []);

  const entryByKey = useMemo(() => {
    const map = new Map<string, { item: T; slotIndex: number }>();
    for (let i = 0; i < incomingEntries.length; i += 1) {
      map.set(incomingEntries[i].key, {
        item: incomingEntries[i].item,
        slotIndex: incomingEntries[i].slotIndex,
      });
    }
    return map;
  }, [incomingEntries]);

  const slotHeight = cardHeight + cardGap;
  const totalContentHeight =
    stableKeys.length > 0
      ? stableKeys.length * cardHeight + (stableKeys.length - 1) * cardGap + contentPadding * 2
      : 0;

  const handleDropCommit = (fromIndex: number, toIndex: number) => {
    setScrollLocked(false);
    if (
      fromIndex >= 0 &&
      toIndex >= 0 &&
      fromIndex !== toIndex &&
      fromIndex < items.length &&
      toIndex < items.length
    ) {
      onReorder(fromIndex, toIndex);
    }
  };

  return (
    <GestureScrollView
      style={styles.list}
      contentContainerStyle={{ paddingBottom: 16 }}
      showsVerticalScrollIndicator={false}
      scrollEnabled={!scrollLocked}
    >
      <View style={{ height: totalContentHeight, position: 'relative' }}>
        {stableKeys.map((key) => {
          const entry = entryByKey.get(key);
          if (!entry) return null;
          return (
            <ModernReorderRow
              key={key}
              itemKey={key}
              item={entry.item}
              slotIndex={entry.slotIndex}
              count={incomingEntries.length}
              cardHeight={cardHeight}
              slotHeight={slotHeight}
              contentPadding={contentPadding}
              positionsSv={positionsSv}
              activeKeySv={activeKeySv}
              activeStartSlotSv={activeStartSlotSv}
              activeDragYSv={activeDragYSv}
              dragScaleSv={dragScaleSv}
              isElevatedSv={isElevatedSv}
              isSettlingSv={isSettlingSv}
              setScrollLocked={setScrollLocked}
              onDropCommit={handleDropCommit}
              renderContent={renderContent}
            />
          );
        })}
      </View>
    </GestureScrollView>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  card: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E1322',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.22)',
    paddingLeft: 12,
  },
  cardBody: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  dragHandleBox: {
    width: 52,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: '#0C101D',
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
  headerTitleWrap: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
    gap: 2,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A855F7',
  },
  headerSpacer: {
    width: 38,
  },
  hintBanner: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.06)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(139, 92, 246, 0.15)',
  },
  hintText: {
    fontSize: 11.5,
    color: '#94A3B8',
    lineHeight: 16,
  },
  errorBanner: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(244, 63, 94, 0.35)',
  },
  errorBannerText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FB7185',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.four,
  },
  bottomBar: {
    backgroundColor: '#0C101D',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: Spacing.four,
    paddingTop: 12,
    paddingBottom: 16,
  },
  doneBtnBottom: {
    height: 48,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1.5,
    borderColor: '#A855F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnTextBottom: {
    fontSize: 15,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: 0.3,
  },
});

export function useRecommendationReorder() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    expertData,
    reorderRecommendationMutation,
    replaceRecommendationExerciseMutation,
  } = useExpertData();
  const recommendation = expertData?.recommendation ?? null;
  const userCreatedAt = expertData?.user?.created_at ?? null;

  const remoteWeeks = useMemo(
    () => normalizeRecommendationWeeks(recommendation),
    [recommendation]
  );

  const [localWeeks, setLocalWeeks] = useState<RecommendationWeek[]>(remoteWeeks);
  const hasPendingLocalChangesRef = useRef(false);
  const pendingQueueRef = useRef<RecommendationWeek[] | null>(null);
  const isFlushingRef = useRef(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!hasPendingLocalChangesRef.current && !isFlushingRef.current) {
      setLocalWeeks(remoteWeeks);
    }
  }, [remoteWeeks]);

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)/analyze' as never);
    }
  };

  const flushSaveQueue = async () => {
    if (isFlushingRef.current) return;
    isFlushingRef.current = true;
    setSaveError(null);

    try {
      while (pendingQueueRef.current) {
        const payloadWeeks = pendingQueueRef.current;
        pendingQueueRef.current = null;
        await reorderRecommendationMutation.mutateAsync({ weeks: payloadWeeks });
      }
      hasPendingLocalChangesRef.current = false;
    } catch (err: unknown) {
      const msg = getUserErrorMessage(err, 'Sıralama kaydedilemedi.');
      setSaveError(msg);
      hasPendingLocalChangesRef.current = false;
    } finally {
      isFlushingRef.current = false;
    }
  };

  const commitWeeksChange = (nextWeeks: RecommendationWeek[]) => {
    hasPendingLocalChangesRef.current = true;
    setLocalWeeks(nextWeeks);

    // Ana ekrana anında yansıması için önbelleği iyimser güncelle
    queryClient.setQueryData<ExpertDataState | undefined>(EXPERT_DATA_QUERY_KEY, (prev) => {
      if (!prev?.recommendation) return prev;
      return {
        ...prev,
        recommendation: {
          ...prev.recommendation,
          weeks: nextWeeks,
        },
      };
    });

    pendingQueueRef.current = nextWeeks;
    void flushSaveQueue();
  };

  const syncLocalWeeks = (nextWeeks: RecommendationWeek[]) => {
    hasPendingLocalChangesRef.current = false;
    setLocalWeeks(nextWeeks);
  };

  return {
    recommendation,
    userCreatedAt,
    localWeeks,
    saveError,
    setSaveError,
    handleGoBack,
    commitWeeksChange,
    syncLocalWeeks,
    replaceRecommendationExerciseMutation,
  };
}

export interface ExpertReorderShellProps {
  title: string;
  subtitle: string;
  hintText: string;
  saveError: string | null;
  isEmpty: boolean;
  emptyTitle: string;
  emptyDescription: string;
  onGoBack: () => void;
  children: React.ReactNode;
}

export function ExpertReorderShell({
  title,
  subtitle,
  hintText,
  saveError,
  isEmpty,
  emptyTitle,
  emptyDescription,
  onGoBack,
  children,
}: ExpertReorderShellProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={onGoBack}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
            accessibilityLabel="Geri dön"
          >
            <BackIcon color="#F8FAFC" size={20} />
          </TouchableOpacity>

          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {title}
            </Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>

          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.hintBanner}>
          <Text style={styles.hintText}>{hintText}</Text>
        </View>

        {saveError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{saveError}</Text>
          </View>
        ) : null}

        {isEmpty ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              title={emptyTitle}
              description={emptyDescription}
              actionLabel="Geri Dön"
              onAction={onGoBack}
            />
          </View>
        ) : (
          children
        )}

        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.doneBtnBottom} onPress={onGoBack} activeOpacity={0.8}>
            <Text style={styles.doneBtnTextBottom}>Bitti</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
