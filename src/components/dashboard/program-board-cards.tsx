import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  ArrowRightIcon,
  BoltMiniIcon,
  ClipboardPlanIcon,
  FlameMiniIcon,
  FlaskMiniIcon,
  ShieldMiniIcon,
  SparkBurstIcon,
  TargetMiniIcon,
  TrendMiniIcon,
} from '@/components/dashboard/dashboard-icons';
import type {
  MonthCellEntry,
  MonthDayCellData,
  WeekScheduleItem,
} from '@/lib/dashboard-schedule';

export const WeekPage = React.memo(function WeekPage({
  schedule,
  width,
  pageIndex,
  scrollX,
  cascadeTrigger,
  isCascadeTarget,
}: {
  schedule: WeekScheduleItem[];
  width: number;
  pageIndex: number;
  scrollX: Animated.Value;
  cascadeTrigger: number;
  isCascadeTarget: boolean;
}) {
  const [cardAnims] = useState(() =>
    Array.from({ length: 7 }, () => new Animated.Value(1))
  );
  const lastTriggerRef = useRef(0);

  useEffect(() => {
    if (cascadeTrigger <= 0 || cascadeTrigger === lastTriggerRef.current) {
      return;
    }
    lastTriggerRef.current = cascadeTrigger;

    if (!isCascadeTarget) {
      cardAnims.forEach((anim) => {
        anim.stopAnimation();
        anim.setValue(1);
      });
      return;
    }

    cardAnims.forEach((anim) => {
      anim.stopAnimation();
      anim.setValue(0);
    });

    const composite = Animated.stagger(
      55,
      cardAnims.map((anim) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 360,
          easing: Easing.bezier(0.25, 1, 0.5, 1),
          useNativeDriver: Platform.OS !== 'web',
        })
      )
    );
    composite.start();

    return () => {
      composite.stop();
    };
  }, [cascadeTrigger, isCascadeTarget, cardAnims]);

  const inputRange = [(pageIndex - 1) * width, pageIndex * width, (pageIndex + 1) * width];
  const pageOpacity = scrollX.interpolate({
    inputRange,
    outputRange: [0.45, 1, 0.45],
    extrapolate: 'clamp',
  });
  const pageScale = scrollX.interpolate({
    inputRange,
    outputRange: [0.955, 1, 0.955],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ width, paddingHorizontal: 5 }}>
      <Animated.View
        style={[
          styles.weekBoard,
          {
            opacity: pageOpacity,
            transform: [{ scale: pageScale }],
          },
        ]}
      >
        {schedule.map((item, idx) => {
          const isToday = item.status === 'today';
          const isDone = item.status === 'done';
          const isMissed = item.status === 'missed';
          const isRest = item.status === 'rest';
          const cardAnim = cardAnims[idx];
          const cardTranslateY = cardAnim
            ? cardAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-18, 0],
              })
            : 0;

          return (
            <Animated.View
              key={`${item.dateIso}-${idx}`}
              style={[
                styles.programCard,
                isDone && styles.cardDone,
                isMissed && styles.cardMissed,
                isRest && styles.cardRest,
                isToday && styles.cardToday,
                cardAnim
                  ? {
                      opacity: cardAnim,
                      transform: [{ translateY: cardTranslateY }],
                    }
                  : null,
              ]}
            >
              <View style={styles.cardTopRow}>
                <View
                  style={[
                    styles.dateBox,
                    isDone && styles.dateBoxDone,
                    isMissed && styles.dateBoxMissed,
                    isRest && styles.dateBoxRest,
                    isToday && styles.dateBoxToday,
                  ]}
                >
                  <Text style={styles.dateBoxNum}>{item.dayNum}</Text>
                  <Text style={styles.dateBoxName}>{item.dayName}</Text>
                </View>

                <View style={styles.cardCopy}>
                  <Text style={styles.cardTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                    {item.title}
                  </Text>
                  <Text style={styles.cardSub} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                </View>

                {item.badgeText.trim().length > 0 ? (
                  <View
                    style={[
                      styles.statusBadge,
                      isDone && styles.statusBadgeDone,
                      isMissed && styles.statusBadgeMissed,
                      isRest && styles.statusBadgeRest,
                      isToday && styles.statusBadgeToday,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        isDone && styles.statusBadgeTextDone,
                        isMissed && styles.statusBadgeTextMissed,
                        isRest && styles.statusBadgeTextRest,
                        isToday && styles.statusBadgeTextToday,
                      ]}
                    >
                      {item.badgeText}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Animated.View>
          );
        })}
      </Animated.View>
    </View>
  );
});

const EXPERT_BOARD_FEATURES = [
  {
    key: 'vol',
    title: 'Bilimsel Hacim',
    sub: 'Optimal set',
    color: '#38BDF8',
    bg: 'rgba(56, 189, 248, 0.1)',
    border: 'rgba(56, 189, 248, 0.28)',
    icon: <FlaskMiniIcon size={14} color="#38BDF8" />,
  },
  {
    key: 'doms',
    title: 'Ağrı & Kısıt',
    sub: 'DOMS duyarlı',
    color: '#34D399',
    bg: 'rgba(16, 185, 129, 0.1)',
    border: 'rgba(52, 211, 153, 0.28)',
    icon: <ShieldMiniIcon size={14} color="#34D399" />,
  },
  {
    key: 'prog',
    title: 'Periyotlama',
    sub: 'Aşırı yüklenme',
    color: '#C084FC',
    bg: 'rgba(139, 92, 246, 0.1)',
    border: 'rgba(192, 132, 252, 0.28)',
    icon: <TrendMiniIcon size={14} color="#C084FC" />,
  },
] as const;

const CUSTOM_BOARD_FEATURES = [
  {
    key: 'free',
    title: 'Serbest Kurgu',
    sub: 'Günlük eşleşme',
    color: '#C084FC',
    bg: 'rgba(139, 92, 246, 0.1)',
    border: 'rgba(192, 132, 252, 0.28)',
    icon: <BoltMiniIcon size={14} color="#C084FC" />,
  },
  {
    key: 'streak',
    title: 'Haftalık Seri',
    sub: 'Kesintisiz takip',
    color: '#FBBF24',
    bg: 'rgba(245, 158, 11, 0.1)',
    border: 'rgba(251, 191, 36, 0.28)',
    icon: <FlameMiniIcon size={14} color="#FBBF24" />,
  },
  {
    key: 'live',
    title: 'Canlı Takip',
    sub: 'Durum kartları',
    color: '#38BDF8',
    bg: 'rgba(56, 189, 248, 0.1)',
    border: 'rgba(56, 189, 248, 0.28)',
    icon: <TargetMiniIcon size={14} color="#38BDF8" />,
  },
] as const;

export const EmptyProgramBoardCard = React.memo(function EmptyProgramBoardCard({
  variant,
  onPrimaryPress,
  onSwitchSource,
}: {
  variant: 'custom' | 'expert';
  onPrimaryPress: () => void;
  onSwitchSource: () => void;
}) {
  const isExpert = variant === 'expert';
  const accent = isExpert ? '#38BDF8' : '#C084FC';
  const accentBorder = isExpert ? 'rgba(56, 189, 248, 0.45)' : 'rgba(192, 132, 252, 0.45)';
  const accentTint = isExpert ? 'rgba(56, 189, 248, 0.14)' : 'rgba(139, 92, 246, 0.14)';
  const ctaBg = isExpert ? 'rgba(56, 189, 248, 0.18)' : 'rgba(139, 92, 246, 0.22)';
  const ctaBorder = isExpert ? 'rgba(56, 189, 248, 0.7)' : 'rgba(192, 132, 252, 0.72)';
  const ctaText = isExpert ? '#E0F2FE' : '#F3E8FF';
  const features = isExpert ? EXPERT_BOARD_FEATURES : CUSTOM_BOARD_FEATURES;

  return (
    <View style={styles.emptySplitCard}>
      <View
        style={[
          styles.emptySplitIconBox,
          { backgroundColor: accentTint, borderColor: accentBorder },
        ]}
      >
        {isExpert ? (
          <SparkBurstIcon size={24} color="#38BDF8" />
        ) : (
          <ClipboardPlanIcon size={24} color="#C084FC" />
        )}
      </View>

      <View
        style={[
          styles.emptySplitTagPill,
          { backgroundColor: accentTint, borderColor: accentBorder },
        ]}
      >
        <View style={[styles.emptySplitTagDot, { backgroundColor: accent }]} />
        <Text style={[styles.emptySplitTagText, { color: accent }]}>
          {isExpert ? 'HİPERTROFİ UZMAN SİSTEMİ' : 'HAFTALIK ANTRENMAN PLANI'}
        </Text>
      </View>

      <Text style={styles.emptySplitTitle}>
        {isExpert ? 'Akıllı Uzman Split Programı Üret' : 'Kendi Özel Split Programını Oluştur'}
      </Text>

      <Text style={styles.emptySplitDesc}>
        {isExpert
          ? 'Seviyene, ekipmanlarına ve öncelikli kas hedeflerine göre bilimsel hacimli haftalık plan hazırla.'
          : 'Push/Pull/Legs veya bölgesel günlerini kurgula, dinlenme günlerini ve antrenman serini takip et.'}
      </Text>

      <View style={styles.emptySplitFeaturesRow}>
        {features.map((feat) => (
          <View
            key={feat.key}
            style={[
              styles.emptySplitFeatureItem,
              { backgroundColor: feat.bg, borderColor: feat.border },
            ]}
          >
            <View style={styles.emptySplitFeatureIconWrap}>{feat.icon}</View>
            <Text style={[styles.emptySplitFeatureTitle, { color: feat.color }]} numberOfLines={1}>
              {feat.title}
            </Text>
            <Text style={styles.emptySplitFeatureSub} numberOfLines={1}>
              {feat.sub}
            </Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={[
          styles.emptySplitCtaBtn,
          { backgroundColor: ctaBg, borderColor: ctaBorder },
        ]}
        activeOpacity={0.82}
        accessibilityRole="button"
        onPress={onPrimaryPress}
      >
        <Text style={[styles.emptySplitCtaText, { color: ctaText }]}>
          {isExpert ? 'Uzman Sisteminden Program Üret' : 'Hemen Özel Program Yaz'}
        </Text>
        <ArrowRightIcon size={16} color={ctaText} />
      </TouchableOpacity>

      <View style={styles.emptySplitSwitchRow}>
        <Text style={styles.emptySplitSwitchMuted}>
          {isExpert ? 'veya kendi planın için ' : 'veya '}
        </Text>
        <TouchableOpacity
          activeOpacity={0.75}
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          onPress={onSwitchSource}
        >
          <Text
            style={[
              styles.emptySplitSwitchLink,
              { color: isExpert ? '#C084FC' : '#38BDF8' },
            ]}
          >
            {isExpert ? 'Özel Programım' : 'Uzman Önerisi'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.emptySplitSwitchMuted}>
          {isExpert ? "'a dön" : ' kısmına geç'}
        </Text>
      </View>
    </View>
  );
});

const MonthDayCell = React.memo(function MonthDayCell({
  cell,
  isSelected,
  onSelect,
}: {
  cell: MonthDayCellData;
  isSelected: boolean;
  onSelect: (iso: string) => void;
}) {
  const [selectAnim] = useState(() => new Animated.Value(isSelected ? 1 : 0));
  const prevSelectedRef = useRef(isSelected);

  useEffect(() => {
    if (prevSelectedRef.current === isSelected) return;
    prevSelectedRef.current = isSelected;
    selectAnim.stopAnimation();
    Animated.timing(selectAnim, {
      toValue: isSelected ? 1 : 0,
      duration: 360,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [isSelected, selectAnim]);

  const cardScale = selectAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.07],
  });

  const selectedBorderColor =
    cell.isDone ? '#35D69F' :
    cell.isMissed ? '#FF7188' :
    cell.isRest ? '#F4C35C' :
    cell.isToday ? '#BFA7FF' :
    '#55D6FF';

  return (
    <TouchableOpacity
      style={styles.monthCell}
      activeOpacity={0.75}
      delayPressIn={0}
      onPress={() => onSelect(cell.cellIso)}
    >
      <Animated.View
        style={[
          styles.monthDot,
          cell.isToday && styles.dotToday,
          cell.isDone && styles.dotDone,
          cell.isMissed && styles.dotMissed,
          cell.isRest && styles.dotRest,
          { transform: [{ scale: cardScale }] },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.monthDotSelectedRing,
            {
              borderColor: selectedBorderColor,
              opacity: selectAnim,
            },
          ]}
        />
        <Text
          style={[
            styles.dotText,
            cell.isToday && styles.dotTextToday,
            isSelected && styles.dotTextSelected,
          ]}
        >
          {cell.day}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
});

export const MonthGridPage = React.memo(function MonthGridPage({
  cells,
  selectedIsoInMonth,
  width,
  pageIndex,
  scrollX,
  onSelectDay,
  shouldRenderCells = true,
}: {
  cells: MonthCellEntry[];
  selectedIsoInMonth: string | null;
  width: number;
  pageIndex: number;
  scrollX: Animated.Value;
  onSelectDay: (iso: string) => void;
  shouldRenderCells?: boolean;
}) {
  if (!shouldRenderCells) {
    return <View style={{ width, height: 270, paddingHorizontal: 4 }} />;
  }

  const inputRange = [(pageIndex - 1) * width, pageIndex * width, (pageIndex + 1) * width];
  const pageOpacity = scrollX.interpolate({
    inputRange,
    outputRange: [0.45, 1, 0.45],
    extrapolate: 'clamp',
  });
  const pageScale = scrollX.interpolate({
    inputRange,
    outputRange: [0.955, 1, 0.955],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ width, paddingHorizontal: 4 }}>
      <Animated.View
        style={[
          styles.animatedMonthGrid,
          {
            opacity: pageOpacity,
            transform: [{ scale: pageScale }],
          },
        ]}
      >
        {cells.map((cell) => {
          if (cell.kind === 'empty') {
            return <View key={cell.key} style={styles.monthCellEmpty} />;
          }
          return (
            <MonthDayCell
              key={cell.key}
              cell={cell}
              isSelected={selectedIsoInMonth === cell.cellIso}
              onSelect={onSelectDay}
            />
          );
        })}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  weekBoard: {
    gap: 6,
  },
  emptySplitCard: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  emptySplitIconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptySplitTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 10,
  },
  emptySplitTagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  emptySplitTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  emptySplitTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.2,
    marginBottom: 6,
  },
  emptySplitDesc: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 17.5,
    marginBottom: 14,
    paddingHorizontal: 6,
  },
  emptySplitFeaturesRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 7,
    width: '100%',
    marginBottom: 14,
  },
  emptySplitFeatureItem: {
    flex: 1,
    minWidth: 0,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 7,
    alignItems: 'center',
    gap: 3,
  },
  emptySplitFeatureIconWrap: {
    marginBottom: 2,
  },
  emptySplitFeatureTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySplitFeatureSub: {
    fontSize: 9,
    fontWeight: '600',
    color: '#94A3B8',
    textAlign: 'center',
  },
  emptySplitCtaBtn: {
    width: '100%',
    height: 44,
    borderRadius: 13,
    borderWidth: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptySplitCtaText: {
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  emptySplitSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 11,
  },
  emptySplitSwitchMuted: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  emptySplitSwitchLink: {
    fontSize: 11,
    fontWeight: '800',
  },
  programCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: '#11192F',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  cardToday: {
    borderColor: 'rgba(169, 139, 255, 0.45)',
    backgroundColor: 'rgba(169, 139, 255, 0.06)',
  },
  cardDone: {
    borderColor: 'rgba(53, 214, 159, 0.35)',
    backgroundColor: 'rgba(53, 214, 159, 0.04)',
  },
  cardMissed: {
    borderColor: 'rgba(255, 113, 136, 0.35)',
    backgroundColor: 'rgba(255, 113, 136, 0.04)',
  },
  cardRest: {
    borderColor: 'rgba(244, 195, 92, 0.35)',
    backgroundColor: 'rgba(244, 195, 92, 0.04)',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  dateBox: {
    width: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    backgroundColor: 'rgba(169, 139, 255, 0.08)',
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBoxDone: {
    borderColor: 'rgba(53, 214, 159, 0.4)',
    backgroundColor: 'rgba(53, 214, 159, 0.12)',
  },
  dateBoxMissed: {
    borderColor: 'rgba(255, 113, 136, 0.4)',
    backgroundColor: 'rgba(255, 113, 136, 0.12)',
  },
  dateBoxRest: {
    borderColor: 'rgba(244, 195, 92, 0.4)',
    backgroundColor: 'rgba(244, 195, 92, 0.12)',
  },
  dateBoxToday: {
    borderColor: 'rgba(169, 139, 255, 0.45)',
    backgroundColor: 'rgba(169, 139, 255, 0.12)',
  },
  dateBoxNum: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dateBoxName: {
    fontSize: 7.5,
    fontWeight: '700',
    color: '#8E99B5',
    marginTop: 0.5,
  },
  cardCopy: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cardSub: {
    fontSize: 9,
    color: '#8E99B5',
    marginTop: 1,
  },
  statusBadge: {
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(169, 139, 255, 0.35)',
    backgroundColor: 'rgba(169, 139, 255, 0.08)',
  },
  statusBadgeDone: {
    borderColor: 'rgba(53, 214, 159, 0.4)',
    backgroundColor: 'rgba(53, 214, 159, 0.12)',
  },
  statusBadgeMissed: {
    borderColor: 'rgba(255, 113, 136, 0.4)',
    backgroundColor: 'rgba(255, 113, 136, 0.12)',
  },
  statusBadgeRest: {
    borderColor: 'rgba(244, 195, 92, 0.4)',
    backgroundColor: 'rgba(244, 195, 92, 0.12)',
  },
  statusBadgeToday: {
    borderColor: 'rgba(169, 139, 255, 0.45)',
    backgroundColor: 'rgba(169, 139, 255, 0.12)',
  },
  statusBadgeText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#A98BFF',
  },
  statusBadgeTextDone: { color: '#35D69F' },
  statusBadgeTextMissed: { color: '#FF7188' },
  statusBadgeTextRest: { color: '#F4C35C' },
  statusBadgeTextToday: { color: '#BFA7FF' },
  animatedMonthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  monthCellEmpty: {
    width: '14.2857%',
    height: 38,
    marginBottom: 4,
  },
  monthCell: {
    width: '14.2857%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  monthDot: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: {
    borderColor: 'rgba(53, 214, 159, 0.4)',
    backgroundColor: 'rgba(53, 214, 159, 0.12)',
  },
  dotMissed: {
    borderColor: 'rgba(255, 113, 136, 0.4)',
    backgroundColor: 'rgba(255, 113, 136, 0.12)',
  },
  dotRest: {
    borderColor: 'rgba(244, 195, 92, 0.4)',
    backgroundColor: 'rgba(244, 195, 92, 0.12)',
  },
  dotToday: {
    borderColor: 'rgba(169, 139, 255, 0.45)',
    backgroundColor: 'rgba(169, 139, 255, 0.12)',
  },
  monthDotSelectedRing: {
    position: 'absolute',
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
    borderRadius: 8,
    borderWidth: 2,
  },
  dotText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  dotTextToday: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  dotTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
