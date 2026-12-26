import React, { useCallback, useEffect, useMemo } from 'react';
import {
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { InstagramShimmerCards } from '@/components/progress/progress-shimmers';
import {
  C,
  ConnectionErrorNotice,
  EmptySessionsCard,
  ImprovementCompactList,
  TrendingUpIcon,
  themeStyles,
} from '@/components/progress/progress-theme';
import { type ImprovementCardData, buildImprovementGroups } from '@/lib/progress-chart';

export function AllImprovementsBottomSheetModal({
  visible,
  onClose,
  items,
  onPressGraph,
  onRetry,
  isLoading,
  isError,
  errorTitle,
  errorMessage,
}: {
  visible: boolean;
  onClose: () => void;
  items: ImprovementCardData[];
  onPressGraph: (name: string) => void;
  onRetry: () => void;
  isLoading?: boolean;
  isError?: boolean;
  errorTitle?: string;
  errorMessage?: string;
}) {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const estimatedSheetHeight = Math.max(500, Math.round(windowHeight * 0.74));

  const sheetHeightSV = useSharedValue(estimatedSheetHeight);
  const translateY = useSharedValue(estimatedSheetHeight);
  const backdropOpacity = useSharedValue(0);

  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.get(),
  }));

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
  }));

  const openSheet = useCallback(() => {
    const startHeight = sheetHeightSV.get() || estimatedSheetHeight;
    translateY.set(startHeight);
    backdropOpacity.set(0);

    backdropOpacity.set(
      withTiming(1, {
        duration: 250,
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
  }, [backdropOpacity, estimatedSheetHeight, sheetHeightSV, translateY]);

  const closeSheet = useCallback(() => {
    const targetHeight = sheetHeightSV.get() || estimatedSheetHeight;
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
            scheduleOnRN(onClose);
          }
        }
      )
    );
  }, [backdropOpacity, estimatedSheetHeight, onClose, sheetHeightSV, translateY]);

  useEffect(() => {
    if (visible) {
      openSheet();
    }
  }, [visible, openSheet]);

  const snapBack = useCallback(() => {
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
  }, [backdropOpacity, translateY]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onMoveShouldSetPanResponderCapture: (_, gestureState) => {
          return gestureState.dy > 1 || Math.abs(gestureState.dy) > 2;
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.set(gestureState.dy);
            const h = sheetHeightSV.get() || estimatedSheetHeight;
            const fade = Math.max(0.2, 1 - gestureState.dy / (h * 1.1));
            backdropOpacity.set(fade);
          } else {
            translateY.set(gestureState.dy * 0.18);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldDismiss = gestureState.dy > 70 || gestureState.vy > 0.4;
          if (shouldDismiss) {
            closeSheet();
          } else {
            snapBack();
          }
        },
        onPanResponderTerminate: () => {
          snapBack();
        },
      }),
    [backdropOpacity, closeSheet, estimatedSheetHeight, sheetHeightSV, snapBack, translateY]
  );

  const handleCardPress = useCallback(
    (exerciseName: string) => {
      closeSheet();
      onPressGraph(exerciseName);
    },
    [closeSheet, onPressGraph]
  );

  const groupedItems = useMemo(() => buildImprovementGroups(items), [items]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={closeSheet}
      statusBarTranslucent
    >
      <View style={styles.modalRootContainer}>
        <Reanimated.View style={[styles.modalBackdrop, backdropAnimStyle]}>
          <Pressable style={styles.modalBackdropTap} onPress={closeSheet} />
        </Reanimated.View>

        <Reanimated.View
          style={[styles.modalSheet, sheetAnimStyle]}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h > 0 && Math.abs(h - sheetHeightSV.get()) > 2) {
              sheetHeightSV.set(h);
            }
          }}
        >
          <View style={styles.modalDragZone}>
            <View {...panResponder.panHandlers} style={styles.modalDragHandleZone}>
              <View style={styles.modalDragHandle} />
            </View>

            <View style={styles.modalHeader}>
              <View {...panResponder.panHandlers} style={styles.modalHeaderLeft}>
                <View style={styles.modalHeaderIconWrap}>
                  <TrendingUpIcon size={18} color={C.violet} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Tüm Güç Artışları</Text>
                  <Text style={styles.modalSubtitle}>
                    Aşağı sürükleyerek kapatabilirsiniz
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={true}
            bounces={true}
          >
            {groupedItems.length === 0 ? (
              isLoading ? (
                <InstagramShimmerCards pageWidth={windowWidth - 32} />
              ) : isError ? (
                <ConnectionErrorNotice
                  title={errorTitle}
                  message={errorMessage}
                  onRetry={onRetry}
                />
              ) : (
                <EmptySessionsCard
                  title="Kayıtlı Seans Bulunamadı"
                  subtitle="Güç artışlarını görebilmek için henüz yeterli kayıtlı seans bulunmuyor. Antrenmanlarını kaydettikçe en iyi ilerlemelerin burada otomatik olarak listelenecektir."
                />
              )
            ) : (
              groupedItems.map((group, groupIndex) => (
                <View
                  key={group.id}
                  style={[
                    styles.modalImpGroupSection,
                    groupIndex === groupedItems.length - 1 && { marginBottom: 0 },
                  ]}
                >
                  <View style={styles.modalImpGroupHeader}>
                    <View style={styles.modalImpGroupHeaderLeft}>
                      <View style={[styles.prGroupDot, { backgroundColor: group.dotColor }]} />
                      <Text numberOfLines={1} style={styles.modalImpGroupTitle}>
                        {group.title}
                      </Text>
                    </View>
                    <Text style={styles.modalImpGroupCount}>{group.items.length}</Text>
                  </View>

                  <ImprovementCompactList
                    items={group.items}
                    maxVisible={group.items.length}
                    showThumbnails
                    onPressGraph={handleCardPress}
                  />
                </View>
              ))
            )}
          </ScrollView>

          <View style={styles.sheetBottomExtension} pointerEvents="none" />
        </Reanimated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRootContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7, 11, 24, 0.55)',
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(8px)' } as any) : {}),
  },
  modalBackdropTap: {
    ...StyleSheet.absoluteFill,
  },
  modalSheet: {
    backgroundColor: '#0C101C',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 0,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    borderTopColor: C.violet,
    height: '74%',
    shadowColor: C.primaryDeep,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 20,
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
    borderTopWidth: 0,
    borderBottomWidth: 0,
  },
  modalDragZone: {
    width: '100%',
    backgroundColor: 'transparent',
  },
  modalDragHandleZone: {
    width: '100%',
    paddingTop: 10,
    paddingBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDragHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.violet,
    shadowColor: C.violet,
    shadowOpacity: 0.8,
    shadowRadius: 6,
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  modalHeaderIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    color: C.text,
    fontSize: 18,
    fontWeight: '800',
  },
  modalSubtitle: {
    color: C.muted,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  modalScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 36,
  },
  modalImpGroupSection: {
    marginBottom: 14,
  },
  modalImpGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 6,
  },
  modalImpGroupHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  prGroupDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modalImpGroupTitle: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  modalImpGroupCount: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  // themeStyles içinden doğrudan stiller zaten ProgressTheme'de kullanılıyor; bu referans gereksiz olsaydı silinebilirdi.
});
void themeStyles;
