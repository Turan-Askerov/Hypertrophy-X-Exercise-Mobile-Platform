import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

function WarningIcon({ color = '#C084FC', size = 24 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.1}
        d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01"
      />
    </Svg>
  );
}

function SlidersIcon({ color = '#E9D5FF', size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.2}
        d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"
      />
    </Svg>
  );
}

interface ExpertPreferencesGateCardProps {
  onGoToPreferences: () => void;
}

export function ExpertPreferencesGateCard({ onGoToPreferences }: ExpertPreferencesGateCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.iconCircle}>
        <WarningIcon color="#C084FC" size={24} />
      </View>

      <Text style={styles.title}>Tercihler Eksik</Text>
      <Text style={styles.message}>
        Salon aletleri ve Kişisel Alet seçimlerini girmeniz gereklidir!
      </Text>

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.prefsActionBtn}
          onPress={onGoToPreferences}
          activeOpacity={0.82}
        >
          <SlidersIcon color="#E9D5FF" size={14} />
          <Text style={styles.prefsActionBtnText}>Tercihlerim</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

interface ExpertPreferencesGateModalProps {
  visible: boolean;
  onClose: () => void;
  onGoToPreferences: () => void;
}

export function ExpertPreferencesGateModal({
  visible,
  onClose,
  onGoToPreferences,
}: ExpertPreferencesGateModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.modalWrap} onPress={(e) => e.stopPropagation()}>
          <ExpertPreferencesGateCard onGoToPreferences={onGoToPreferences} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 7, 16, 0.80)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  modalWrap: {
    width: '100%',
    maxWidth: 360,
  },
  card: {
    width: '100%',
    backgroundColor: '#0F1526',
    borderRadius: 20,
    borderWidth: 1.4,
    borderColor: 'rgba(168, 85, 247, 0.45)',
    padding: 20,
    gap: 12,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  message: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#E2E8F0',
    textAlign: 'center',
    lineHeight: 20,
  },
  actionRow: {
    width: '100%',
    marginTop: 6,
  },
  prefsActionBtn: {
    width: '100%',
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderWidth: 1.5,
    borderColor: '#A855F7',
  },
  prefsActionBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#E9D5FF',
    letterSpacing: 0.2,
  },
});
