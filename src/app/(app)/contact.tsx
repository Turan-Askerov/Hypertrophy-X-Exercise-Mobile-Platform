import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import {
  BackIcon,
  FeatureRequestIcon,
  HelpIcon,
} from '@/components/support/support-message-screen';

// ─── Renk Sabitleri (Cyber Dark Tasarım Dili) ───
const colors = {
  background: '#080B14',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.12)',
  amberBorder: 'rgba(245, 158, 11, 0.3)',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.35)',
  roseLight: '#FB7185',
  roseBg: 'rgba(244, 63, 94, 0.14)',
  roseBorder: 'rgba(244, 63, 94, 0.35)',
};

function ChevronRightIcon({ color = colors.textDim, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
    </Svg>
  );
}

function BugIcon({ color = colors.roseLight, size = 22 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
      />
      <Circle cx="12" cy="7" r="1" fill={color} />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l-3 1m3-4L2 9m17 4l3 1m-3-4l3-1" />
    </Svg>
  );
}

// ─── Bize Ulaşın Ana Ekranı ───
export default function ContactScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Üst Başlık & Geri Dön Butonu */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.headerCircleBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          hitSlop={10}
        >
          <BackIcon size={20} color="#F8FAFC" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bize Ulaşın</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Karşılama & Bilgilendirme Kartı */}
        <View style={styles.introCard}>
          <View style={styles.introGlow} />
          <Text style={styles.introTitle}>Hypertrophy-X Destek & Geri Bildirim</Text>
          <Text style={styles.introDesc}>
            Uygulamayı geliştirmemize yardımcı olmak, yeni bir özellik istemek veya yaşadığınız bir sorunu iletmek için aşağıdaki seçeneklerden birini belirleyin.
          </Text>
        </View>

        {/* 3 Seçenek Listesi */}
        <View style={styles.optionsWrap}>
          {/* 1. SEÇENEK: ÖZELLİK İSTEĞİ */}
          <TouchableOpacity
            style={styles.optionCard}
            activeOpacity={0.75}
            onPress={() => router.push('/(app)/feature-request' as any)}
          >
            <View style={[styles.optionIconBox, { backgroundColor: colors.amberBg, borderColor: colors.amberBorder }]}>
              <FeatureRequestIcon size={22} color={colors.amberLight} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.optionTitle}>Özellik İsteği</Text>
                <View style={[styles.badge, { backgroundColor: colors.amberBg, borderColor: colors.amberBorder }]}>
                  <Text style={[styles.badgeText, { color: colors.amberLight }]}>Öneri</Text>
                </View>
              </View>
              <Text style={styles.optionDesc}>
                Uygulamada görmek istediğiniz yeni bir özellik veya egzersiz aracı önerin
              </Text>
            </View>
            <ChevronRightIcon color={colors.amberLight} size={18} />
          </TouchableOpacity>

          {/* 2. SEÇENEK: HATA RAPORU */}
          <TouchableOpacity
            style={[styles.optionCard, styles.optionCardBug]}
            activeOpacity={0.75}
            onPress={() => router.push('/(app)/bug-report' as any)}
          >
            <View style={[styles.optionIconBox, { backgroundColor: colors.roseBg, borderColor: colors.roseBorder }]}>
              <BugIcon size={22} color={colors.roseLight} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[styles.optionTitle, { color: colors.text }]}>Hata Raporu</Text>
                <View style={[styles.badge, { backgroundColor: colors.roseBg, borderColor: colors.roseBorder }]}>
                  <Text style={[styles.badgeText, { color: colors.roseLight }]}>Sorun Bildir</Text>
                </View>
              </View>
              <Text style={styles.optionDesc}>
                Karşılaştığınız teknik aksaklığı tarif edip adım adım hata bildirimi oluşturun
              </Text>
            </View>
            <ChevronRightIcon color={colors.roseLight} size={18} />
          </TouchableOpacity>

          {/* 3. SEÇENEK: YARDIM ALIN */}
          <TouchableOpacity
            style={styles.optionCard}
            activeOpacity={0.75}
            onPress={() => router.push('/(app)/help-support' as any)}
          >
            <View style={[styles.optionIconBox, { backgroundColor: colors.emeraldBg, borderColor: colors.emeraldBorder }]}>
              <HelpIcon size={22} color={colors.emeraldLight} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.optionTitle}>Yardım Alın</Text>
                <View style={[styles.badge, { backgroundColor: colors.emeraldBg, borderColor: colors.emeraldBorder }]}>
                  <Text style={[styles.badgeText, { color: colors.emeraldLight }]}>Destek</Text>
                </View>
              </View>
              <Text style={styles.optionDesc}>
                Hesap, antrenman veya kullanım hakkında destek ekibimizle iletişime geçin
              </Text>
            </View>
            <ChevronRightIcon color={colors.emeraldLight} size={18} />
          </TouchableOpacity>
        </View>

        {/* Bilgilendirme Notu */}
        <View style={styles.footerNoteBox}>
          <Text style={styles.footerNoteTitle}>⏱️ Yanıt Süresi</Text>
          <Text style={styles.footerNoteDesc}>
            Geri bildirimler ve hata raporları incelenerek ortalama 24-48 saat içinde değerlendirilir.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  headerCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: 0.3,
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  introCard: {
    backgroundColor: '#101524',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    overflow: 'hidden',
    position: 'relative',
  },
  introGlow: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
  },
  introTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  introDesc: {
    fontSize: 12.5,
    color: colors.textMuted,
    lineHeight: 18,
  },
  optionsWrap: {
    gap: 12,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#101524',
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
  },
  optionCardBug: {
    borderColor: 'rgba(244, 63, 94, 0.25)',
  },
  optionIconBox: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  optionDesc: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 3,
    lineHeight: 16,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  footerNoteBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  footerNoteTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textDim,
    marginBottom: 4,
  },
  footerNoteDesc: {
    fontSize: 12,
    color: colors.textDim,
    lineHeight: 16,
  },
});
