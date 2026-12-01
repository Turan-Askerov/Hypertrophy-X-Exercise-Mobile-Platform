import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { Radius, Spacing } from '@/constants/theme';

export type DayOptionsSheetProps = {
  visible: boolean;
  dayLabel: string;
  sessionTitle: string;
  accentColor?: string;
  canReorderExercises?: boolean;
  onClose: () => void;
  onOpenDayReorder: () => void;
  onOpenExerciseReorder: () => void;
};

export function DayOptionsSheet({
  visible,
  dayLabel,
  sessionTitle,
  accentColor = '#C084FC',
  canReorderExercises = false,
  onClose,
  onOpenDayReorder,
  onOpenExerciseReorder,
}: DayOptionsSheetProps) {
  const estimatedSheetHeight = canReorderExercises ? 320 : 250;
  const [translateY] = useState(() => new Animated.Value(estimatedSheetHeight));
  const [backdropAnim] = useState(() => new Animated.Value(0));

  const openSheet = useCallback(() => {
    translateY.setValue(estimatedSheetHeight);
    Animated.parallel([
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 24,
        mass: 0.8,
        stiffness: 260,
        useNativeDriver: false,
      }),
    ]).start();
  }, [backdropAnim, estimatedSheetHeight, translateY]);

  const closeSheet = useCallback(
    (afterClose?: () => void) => {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: false,
        }),
        Animated.timing(translateY, {
          toValue: estimatedSheetHeight,
          duration: 200,
          easing: Easing.in(Easing.quad),
          useNativeDriver: false,
        }),
      ]).start(() => {
        onClose();
        afterClose?.();
      });
    },
    [backdropAnim, estimatedSheetHeight, onClose, translateY]
  );

  useEffect(() => {
    if (visible) {
      openSheet();
    }
  }, [visible, openSheet]);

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
        onPanResponderGrant: () => {
          translateY.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            translateY.setValue(gestureState.dy);
            const fade = Math.max(0.2, 1 - gestureState.dy / (estimatedSheetHeight * 1.1));
            backdropAnim.setValue(fade);
          } else {
            translateY.setValue(Math.max(-24, gestureState.dy * 0.12));
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldDismiss = gestureState.dy > 60 || gestureState.vy > 0.4;
          if (shouldDismiss) {
            closeSheet();
          } else {
            Animated.parallel([
              Animated.spring(translateY, {
                toValue: 0,
                damping: 22,
                mass: 0.8,
                stiffness: 240,
                useNativeDriver: false,
              }),
              Animated.timing(backdropAnim, {
                toValue: 1,
                duration: 160,
                easing: Easing.out(Easing.quad),
                useNativeDriver: false,
              }),
            ]).start();
          }
        },
      }),
    [backdropAnim, closeSheet, estimatedSheetHeight, translateY]
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => closeSheet()}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => closeSheet()} />
        </Animated.View>

        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          {/* Sürüklenebilir Tutamaç & Başlık */}
          <View style={styles.dragArea} {...panResponder.panHandlers}>
            <View style={styles.handle} />

            <View style={styles.header}>
              <View style={styles.titleArea}>
                <Text style={styles.dayTitle} numberOfLines={1}>
                  {dayLabel}
                </Text>
                <View
                  style={[
                    styles.sessionBadge,
                    {
                      borderColor: `${accentColor}59`,
                      backgroundColor: `${accentColor}22`,
                    },
                  ]}
                >
                  <Text style={[styles.sessionBadgeText, { color: accentColor }]} numberOfLines={1}>
                    {sessionTitle}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Seçenekler */}
          <View style={styles.optionsList}>
            <TouchableOpacity
              style={styles.optionItem}
              onPress={() => closeSheet(onOpenDayReorder)}
              activeOpacity={0.75}
            >
              <View style={[styles.iconCircle, styles.reorderCircle]}>
                <Text style={styles.reorderIcon}>⇅</Text>
              </View>
              <View style={styles.optionTextCol}>
                <Text style={styles.optionLabel}>Sıralama</Text>
                <Text style={styles.optionDesc}>Haftalık gün sırasını sürükleyip düzenle</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>

            {canReorderExercises ? (
              <TouchableOpacity
                style={styles.optionItem}
                onPress={() => closeSheet(onOpenExerciseReorder)}
                activeOpacity={0.75}
              >
                <View style={[styles.iconCircle, styles.exerciseCircle]}>
                  <Text style={styles.exerciseIcon}>≡</Text>
                </View>
                <View style={styles.optionTextCol}>
                  <Text style={styles.optionLabel}>Hareketleri Sırala</Text>
                  <Text style={styles.optionDesc}>Bu gündeki hareketleri sırala, değiştir veya çıkar</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(4, 7, 15, 0.75)',
  },
  sheet: {
    backgroundColor: '#0D111E',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    borderBottomWidth: 0,
    paddingTop: 8,
    paddingBottom: 124,
    marginBottom: -92,
    paddingHorizontal: Spacing.four,
  },
  dragArea: {
    paddingTop: 4,
    paddingBottom: 4,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#8B5CF6',
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  titleArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  sessionBadge: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    borderRadius: 10,
    flexShrink: 0,
  },
  sessionBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 12,
  },
  optionsList: {
    gap: 10,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#101524',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  reorderCircle: {
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
    borderColor: 'rgba(139, 92, 246, 0.4)',
  },
  reorderIcon: {
    fontSize: 18,
    color: '#C084FC',
    fontWeight: '800',
  },
  exerciseCircle: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderColor: 'rgba(56, 189, 248, 0.38)',
  },
  exerciseIcon: {
    fontSize: 20,
    color: '#38BDF8',
    fontWeight: '800',
  },
  optionTextCol: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  optionDesc: {
    fontSize: 11,
    color: '#94A3B8',
  },
  chevron: {
    fontSize: 18,
    color: '#64748B',
    fontWeight: '700',
  },
});
