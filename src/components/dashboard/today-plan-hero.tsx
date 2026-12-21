import React from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ArrowRightIcon } from '@/components/dashboard/dashboard-icons';
import { HomeAnatomyCard } from '@/components/dashboard/home-anatomy-card';
import type { SessionAnatomyData } from '@/lib/anatomy-map';
import type { HeroExerciseItem } from '@/lib/dashboard-schedule';

export const EmptyTodayPlanCard = React.memo(function EmptyTodayPlanCard({
  onOpenPool,
}: {
  onOpenPool: () => void;
}) {
  return (
    <View style={styles.emptyTodayCard}>
      <View style={styles.emptyTodayTopRow}>
        <View style={styles.eyebrowRow}>
          <Text style={styles.eyebrowStar}>✦</Text>
          <Text style={styles.eyebrowText}>BUGÜNÜN PLANI</Text>
        </View>
        <View style={styles.emptyTodayBadge}>
          <Text style={styles.emptyTodayBadgeText}>BAŞLANGIÇ</Text>
        </View>
      </View>

      <Text style={styles.emptyTodayTitle}>Henüz Aktif Bir Programın Yok</Text>
      <Text style={styles.emptyTodayDesc}>
        Bugünün antrenman seansı ve egzersiz detayları, bir program oluşturduğun anda burada
        otomatik görünür. Kendi özel programını yazabilir veya uzman sistemden program
        üretebilirsin.
      </Text>

      <View style={styles.emptyTodayHintsRow}>
        <View style={styles.emptyTodayHintPill}>
          <View style={[styles.emptyTodayHintDot, { backgroundColor: '#C084FC' }]} />
          <Text style={styles.emptyTodayHintText}>Özel Split</Text>
        </View>
        <View style={[styles.emptyTodayHintPill, styles.emptyTodayHintPillCyan]}>
          <View style={[styles.emptyTodayHintDot, { backgroundColor: '#38BDF8' }]} />
          <Text style={[styles.emptyTodayHintText, { color: '#BAE6FD' }]}>Uzman Önerisi</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.emptyTodayCtaBtn}
        activeOpacity={0.82}
        accessibilityRole="button"
        onPress={onOpenPool}
      >
        <Text style={styles.emptyTodayCtaText}>Program Havuzuna Git</Text>
        <ArrowRightIcon size={16} color="#F3E8FF" />
      </TouchableOpacity>
    </View>
  );
});

export type TodayPlanHeroCardProps = {
  title: string;
  infoSentence: string;
  isRest: boolean;
  isDone: boolean;
  anatomy: SessionAnatomyData;
  gender: 'male' | 'female';
  exerciseCount: number;
  totalSets: number;
  totalRepsLabel: string;
  exercisesList: HeroExerciseItem[];
  isHeroOpen: boolean;
  isHeroMounted: boolean;
  detailHeight: Animated.AnimatedInterpolation<number>;
  heroFadeAnim: Animated.Value;
  heroDriftAnim: Animated.Value;
  onMeasureDetailHeight: (height: number) => void;
  onToggleDetail: () => void;
  onPressStart: () => void;
};

export const TodayPlanHeroCard = React.memo(function TodayPlanHeroCard({
  title,
  infoSentence,
  isRest,
  isDone,
  anatomy,
  gender,
  exerciseCount,
  totalSets,
  totalRepsLabel,
  exercisesList,
  isHeroOpen,
  isHeroMounted,
  detailHeight,
  heroFadeAnim,
  heroDriftAnim,
  onMeasureDetailHeight,
  onToggleDetail,
  onPressStart,
}: TodayPlanHeroCardProps) {
  return (
    <View style={styles.heroCard}>
      <View style={styles.heroMainRow}>
        <View style={styles.heroLeft}>
          <View style={styles.eyebrowRow}>
            <Text style={styles.eyebrowStar}>✦</Text>
            <Text style={styles.eyebrowText}>
              {isDone ? 'BUGÜN TAMAMLANDI ✓' : 'BUGÜNÜN PLANI'}
            </Text>
          </View>
          <Text
            style={styles.heroTitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.72}
          >
            {title}
          </Text>
          <Text style={styles.heroDesc} numberOfLines={2}>
            {infoSentence}
          </Text>
        </View>

        <HomeAnatomyCard
          anatomy={anatomy}
          gender={gender}
          sessionTitle={title}
          exerciseCount={exerciseCount}
          totalSets={totalSets}
        />
      </View>

      {/* Mini 3 İstatistik */}
      <View style={styles.heroMetaRow}>
        <View style={[styles.miniMetaBox, styles.miniMetaEqual]}>
          <Text style={styles.miniMetaLabel} numberOfLines={1}>
            HAREKET
          </Text>
          <Text
            style={styles.miniMetaVal}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            {exerciseCount} Egzersiz
          </Text>
        </View>
        <View style={[styles.miniMetaBox, styles.miniMetaEqual]}>
          <Text style={styles.miniMetaLabel} numberOfLines={1}>
            TOPLAM SET
          </Text>
          <Text
            style={styles.miniMetaVal}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            {totalSets} Set
          </Text>
        </View>
        <View style={[styles.miniMetaBox, styles.miniMetaEqual]}>
          <Text style={styles.miniMetaLabel} numberOfLines={1}>
            TOPLAM TEKRAR
          </Text>
          <Text
            style={[styles.miniMetaVal, styles.miniMetaValAccent]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            {totalRepsLabel}
          </Text>
        </View>
      </View>

      <View style={styles.heroActionBar}>
        <TouchableOpacity
          style={styles.heroExpandBtn}
          activeOpacity={0.8}
          onPress={onToggleDetail}
        >
          <Text style={styles.heroExpandBtnText}>
            {isHeroOpen ? 'Detayları Kapat ▴' : 'Detayları Gör ▾'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.heroStartBtn, isDone && styles.heroStartBtnDone]}
          activeOpacity={0.85}
          onPress={onPressStart}
        >
          <Text style={styles.heroStartBtnText}>
            {isDone ? '✓ Kaydedildi' : '▶ Başlat'}
          </Text>
        </TouchableOpacity>
      </View>

      {isHeroMounted ? (
        <Animated.View
          style={{
            height: detailHeight,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <Animated.View
            onLayout={(e) => {
              const h = Math.ceil(e.nativeEvent.layout.height) + 14;
              if (h > 14) {
                onMeasureDetailHeight(h);
              }
            }}
            style={[
              styles.heroDetailContainer,
              {
                opacity: heroFadeAnim,
                transform: [{ translateY: heroDriftAnim }],
              },
            ]}
          >
            {exercisesList.map((ex) => (
              <View key={ex.index} style={styles.exerciseItem}>
                <View style={styles.exerciseIndexBadge}>
                  <Text style={styles.exerciseIndexText}>{ex.index}</Text>
                </View>
                <View style={styles.exerciseCopy}>
                  <Text style={styles.exerciseName}>{ex.name}</Text>
                  <Text style={styles.exerciseTarget}>{ex.target}</Text>
                </View>
                <View style={styles.exerciseValue}>
                  <Text style={styles.exerciseSetsVal}>{ex.sets}</Text>
                  <Text style={styles.exerciseRepsVal}>{ex.reps}</Text>
                </View>
              </View>
            ))}

            <View style={styles.detailNoteBox}>
              <Text style={styles.detailNoteText}>
                {isRest
                  ? '💧 Kas onarımı için gün boyu yeterli su tüketin, hafif yürüyüş yapın ve 7–9 saat uykuya özen gösterin.'
                  : '💡 Kontrollü negatif tekrarlar uygulayın. Set aralarında 90–120 saniye dinlenin.'}
              </Text>
            </View>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    backgroundColor: '#12182D',
    padding: 16,
    shadowColor: '#743BFF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 6,
  },
  heroMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroLeft: {
    flex: 1,
    minWidth: 0,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  eyebrowStar: {
    fontSize: 10,
    color: '#D0B9FF',
  },
  eyebrowText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D0B9FF',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginVertical: 2,
  },
  heroDesc: {
    fontSize: 11.5,
    color: '#C0B9D7',
    lineHeight: 16,
    marginTop: 2,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 6,
    marginTop: 14,
  },
  miniMetaBox: {
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    paddingVertical: 8,
    paddingHorizontal: 9,
    justifyContent: 'center',
    minHeight: 46,
  },
  miniMetaEqual: {
    flex: 1,
    minWidth: 0,
  },
  miniMetaLabel: {
    fontSize: 7.5,
    fontWeight: '700',
    color: '#A9A4BF',
    letterSpacing: 0.5,
  },
  miniMetaVal: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#F1F5F9',
    marginTop: 3,
  },
  miniMetaValAccent: {
    color: '#55D6FF',
  },
  heroActionBar: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  heroExpandBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.45)',
    backgroundColor: 'rgba(169, 139, 255, 0.15)',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroExpandBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#D0B9FF',
  },
  heroStartBtn: {
    backgroundColor: '#7049DF',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7049DF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 4,
  },
  heroStartBtnDone: {
    backgroundColor: '#35D69F',
    shadowColor: '#35D69F',
  },
  heroStartBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroDetailContainer: {
    position: 'absolute',
    top: 14,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 10,
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  exerciseIndexBadge: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: 'rgba(169, 139, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exerciseIndexText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#A98BFF',
  },
  exerciseCopy: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  exerciseTarget: {
    fontSize: 9.5,
    color: '#55D6FF',
    marginTop: 2,
    fontWeight: '500',
  },
  exerciseValue: {
    alignItems: 'flex-end',
  },
  exerciseSetsVal: {
    fontSize: 11,
    fontWeight: '800',
    color: '#55D6FF',
  },
  exerciseRepsVal: {
    fontSize: 9,
    color: '#D8CAFF',
    marginTop: 1,
  },
  detailNoteBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderLeftWidth: 2,
    borderLeftColor: '#A98BFF',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginTop: 10,
  },
  detailNoteText: {
    fontSize: 9,
    color: '#8E99B5',
    lineHeight: 13,
  },
  emptyTodayCard: {
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    backgroundColor: '#12182D',
    padding: 18,
  },
  emptyTodayTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  emptyTodayBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.42)',
  },
  emptyTodayBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: 0.7,
  },
  emptyTodayTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  emptyTodayDesc: {
    fontSize: 12.5,
    color: '#94A3B8',
    lineHeight: 18,
    marginBottom: 14,
  },
  emptyTodayHintsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  emptyTodayHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.32)',
  },
  emptyTodayHintPillCyan: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderColor: 'rgba(56, 189, 248, 0.32)',
  },
  emptyTodayHintDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  emptyTodayHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E9D5FF',
  },
  emptyTodayCtaBtn: {
    height: 44,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: 'rgba(192, 132, 252, 0.72)',
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyTodayCtaText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#F3E8FF',
  },
});
