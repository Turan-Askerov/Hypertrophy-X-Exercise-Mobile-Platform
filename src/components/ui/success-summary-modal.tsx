import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

export function SuccessCheckIcon({
  size = 28,
  color = '#34D399',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="9.5" strokeWidth="1.9" stroke={color} />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.4"
        d="M8.5 12.3l2.4 2.4 4.8-5.1"
      />
    </Svg>
  );
}

export type SuccessSummaryModalProps = {
  visible: boolean;
  eyebrowText: string;
  title: string;
  message: string;
  onClose: () => void;
  buttonText?: string;
  buttonAccessibilityLabel?: string;
  children: React.ReactNode;
};

/**
 * Kayıt/güncelleme işlemlerinden sonra açılan neon zümrüt temalı ortak başarı panosu kabuğu.
 */
export function SuccessSummaryModal({
  visible,
  eyebrowText,
  title,
  message,
  onClose,
  buttonText = 'Tamam',
  buttonAccessibilityLabel = 'Tamam',
  children,
}: SuccessSummaryModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          {/* Neon Zümrüt Başarı İkonu */}
          <View style={styles.iconCircle}>
            <SuccessCheckIcon size={28} color="#34D399" />
          </View>

          {/* Durum Etiketi */}
          <View style={styles.eyebrowPill}>
            <Text style={styles.eyebrowText} numberOfLines={1}>
              {eyebrowText}
            </Text>
          </View>

          {/* Başlık ve Açıklama */}
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {/* Özet İçerik Alanı */}
          {children}

          {/* Neon Zümrüt Tamam Butonu */}
          <TouchableOpacity
            style={styles.neonBtn}
            onPress={onClose}
            activeOpacity={0.78}
            accessibilityRole="button"
            accessibilityLabel={buttonAccessibilityLabel}
          >
            <Text style={styles.neonBtnText}>{buttonText}</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export const successSummaryStyles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 9,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  statVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F1F5F9',
  },
  statValHighlight: {
    fontSize: 12,
    fontWeight: '800',
    color: '#34D399',
  },
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 345,
    backgroundColor: '#0D111E',
    borderRadius: 22,
    borderWidth: 1.8,
    borderColor: 'rgba(16, 185, 129, 0.55)',
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1.8,
    borderColor: '#34D399',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  eyebrowPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.32)',
    marginBottom: 10,
    maxWidth: '100%',
  },
  eyebrowText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#34D399',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: -0.3,
    marginBottom: 6,
    textAlign: 'center',
  },
  message: {
    fontSize: 13.5,
    lineHeight: 19,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 18,
    paddingHorizontal: 4,
  },
  neonBtn: {
    width: '100%',
    height: 46,
    borderRadius: 13,
    borderWidth: 1.8,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  neonBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#6EE7B7',
    letterSpacing: 0.4,
  },
});
