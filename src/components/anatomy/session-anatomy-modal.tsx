import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, FadeOut, useReducedMotion, ZoomIn } from 'react-native-reanimated';

import type { SessionAnatomyData } from '@/lib/anatomy-map';
import { safeEntering, safeExiting } from '@/lib/motion';

import { FlippableAnatomyBody } from './flippable-anatomy-body';

export interface SessionAnatomyModalProps {
  visible: boolean;
  sessionTitle: string;
  exerciseCount: number;
  totalSets: number;
  anatomy: SessionAnatomyData;
  gender: 'male' | 'female';
  initialSide: 'front' | 'back';
  onClose: () => void;
}

export const SessionAnatomyModal = React.memo(function SessionAnatomyModal({
  visible,
  sessionTitle,
  exerciseCount,
  totalSets,
  anatomy,
  gender,
  initialSide,
  onClose,
}: SessionAnatomyModalProps) {
  const reducedMotion = useReducedMotion();
  const [activeSide, setActiveSide] = useState<'front' | 'back'>(initialSide);

  useEffect(() => {
    if (visible) {
      setActiveSide(initialSide);
    }
  }, [initialSide, visible]);

  if (!visible) return null;

  const subtitle = anatomy.isRest
    ? 'Dinlenme ve Toparlanma Günü'
    : `${exerciseCount} Egzersiz, ${totalSets} Set`;

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <Animated.View
          entering={safeEntering(reducedMotion, FadeIn.duration(180))}
          exiting={safeExiting(reducedMotion, FadeOut.duration(140))}
          style={styles.backdrop}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        <Animated.View
          entering={safeEntering(
            reducedMotion,
            ZoomIn.duration(220).easing(Easing.bezier(0.16, 1, 0.3, 1))
          )}
          exiting={safeExiting(reducedMotion, FadeOut.duration(130))}
          style={styles.card}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={2}>
              {sessionTitle}
            </Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Interactive 3D Flippable Stage */}
            <View style={styles.stageCard}>
              <FlippableAnatomyBody
                bodyData={anatomy.bodyData}
                gender={gender}
                side={activeSide}
                scale={0.66}
                width={200}
                height={272}
                onSideChange={setActiveSide}
              />
              <Text style={styles.swipeHint}>↔ Ön / Arka görmek için çevir</Text>
            </View>

            {/* Anterior / Posterior Switcher */}
            <View style={styles.switcherRow}>
              <TouchableOpacity
                style={[
                  styles.switchPill,
                  activeSide === 'front' && styles.switchPillActive,
                ]}
                activeOpacity={0.8}
                onPress={() => setActiveSide('front')}
              >
                <Text
                  style={[
                    styles.switchPillText,
                    activeSide === 'front' && styles.switchPillTextActive,
                  ]}
                >
                  Ön (Anterior)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.switchPill,
                  activeSide === 'back' && styles.switchPillActive,
                ]}
                activeOpacity={0.8}
                onPress={() => setActiveSide('back')}
              >
                <Text
                  style={[
                    styles.switchPillText,
                    activeSide === 'back' && styles.switchPillTextActive,
                  ]}
                >
                  Arka (Posterior)
                </Text>
              </TouchableOpacity>
            </View>

            {/* Unified Muscle Breakdown Card */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>HEDEF KAS GRUPLARI</Text>

              {anatomy.isRest ? (
                <View style={styles.restNoteBox}>
                  <Text style={styles.restNoteText}>
                    Bugün aktif dinlenme ve toparlanma günü. Kas onarımı, uyku ve dengeli
                    beslenmeye odaklanabilirsin.
                  </Text>
                </View>
              ) : (
                <>
                  {anatomy.primarySummary.length > 0 && (
                    <View style={styles.groupRow}>
                      <View style={styles.labelWrap}>
                        <View style={[styles.colorDot, { backgroundColor: '#E64532' }]} />
                        <Text style={styles.rowLabel}>Ana Kaslar (Birincil)</Text>
                      </View>
                      <View style={styles.chipWrap}>
                        {anatomy.primarySummary.map((item) => (
                          <View key={item.key} style={styles.primaryChip}>
                            <Text style={styles.primaryChipText}>
                              {item.labelTr} · {item.sets} set
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}

                  {anatomy.secondarySummary.length > 0 && (
                    <View
                      style={[
                        styles.groupRow,
                        anatomy.primarySummary.length > 0 && styles.groupDivider,
                      ]}
                    >
                      <View style={styles.labelWrap}>
                        <View style={[styles.colorDot, { backgroundColor: '#E8833A' }]} />
                        <Text style={styles.rowLabel}>İkincil Kaslar (Destek)</Text>
                      </View>
                      <View style={styles.chipWrap}>
                        {anatomy.secondarySummary.map((item) => (
                          <View key={item.key} style={styles.secondaryChip}>
                            <Text style={styles.secondaryChipText}>
                              {item.labelTr} · {item.sets} set
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                </>
              )}
            </View>
          </ScrollView>
        </Animated.View>
      </GestureHandlerRootView>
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
    height: 304,
    borderRadius: 18,
    backgroundColor: '#131A2E',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 6,
    paddingBottom: 8,
  },
  swipeHint: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  switcherRow: {
    flexDirection: 'row',
    gap: 8,
  },
  switchPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: 'rgba(19, 26, 46, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchPillActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
    borderColor: 'rgba(167, 139, 250, 0.55)',
  },
  switchPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#94A3B8',
  },
  switchPillTextActive: {
    color: '#EDE9FE',
  },
  sectionCard: {
    backgroundColor: 'rgba(19, 26, 46, 0.86)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.14)',
    padding: 13,
    gap: 10,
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
  restNoteBox: {
    paddingVertical: 4,
  },
  restNoteText: {
    fontSize: 12.5,
    lineHeight: 19,
    color: '#CBD5E1',
  },
});
