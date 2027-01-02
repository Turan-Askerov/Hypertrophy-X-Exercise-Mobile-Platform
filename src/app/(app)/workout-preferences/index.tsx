import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';

import { useExpertData } from '@/hooks/use-expert';
import { buildSubScreenColors, type SubScreenColors } from '@/lib/app-theme';
import { useAppTheme } from '@/providers/theme-provider';

type PrefsIndexStyles = ReturnType<typeof createStyles>;

// ─── İkonlar (bug-report.tsx standardı) ───
function BackIcon({ color = '#F8FAFC', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function ChevronRightIcon({ color = '#64748B', size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
    </Svg>
  );
}

function BuildingIcon({ color = '#38BDF8', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M3 21h18M3 7v14M21 7v14M9 21V11M15 21V11M9 7h6M12 3l9 4H3l9-4z"
      />
    </Svg>
  );
}

function DumbbellIcon({ color = '#C084FC', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M6 5v14M18 5v14M2 9v6M22 9v6M6 12h12"
      />
    </Svg>
  );
}

function SlidersIcon({ color = '#F59E0B', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"
      />
    </Svg>
  );
}

function TargetIcon({ color = '#34D399', size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
      <Circle cx="12" cy="12" r="6" stroke={color} strokeWidth="2" />
      <Circle cx="12" cy="12" r="2" stroke={color} strokeWidth="2" />
    </Svg>
  );
}

function InfoIcon({ color = '#C084FC', size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 16v-4M12 8h.01" />
    </Svg>
  );
}

// ─── Menü Kart Elemanı (Profile Tarzı) ───
interface CategoryItemProps {
  icon: React.ReactNode;
  iconBg: string;
  iconBorder: string;
  title: string;
  subtitle: string;
  badge?: string;
  badgeColor?: 'purple' | 'cyan' | 'emerald' | 'amber';
  onPress: () => void;
  isLast?: boolean;
  colors: SubScreenColors;
  styles: PrefsIndexStyles;
}

function CategoryItem({
  icon,
  iconBg,
  iconBorder,
  title,
  subtitle,
  badge,
  badgeColor = 'purple',
  onPress,
  isLast = false,
  colors,
  styles,
}: CategoryItemProps) {
  const getBadgeStyle = () => {
    switch (badgeColor) {
      case 'cyan':
        return { bg: colors.cyanBg, border: colors.cyanBorder, text: colors.cyanLight };
      case 'emerald':
        return { bg: colors.emeraldBg, border: colors.emeraldBorder, text: colors.emeraldLight };
      case 'amber':
        return { bg: colors.amberBg, border: colors.amberBorder, text: colors.amber };
      default:
        return { bg: colors.purpleBg, border: colors.purpleBorder, text: colors.purpleLight };
    }
  };

  const badgeStyle = getBadgeStyle();

  return (
    <TouchableOpacity
      style={[styles.itemContainer, !isLast && styles.itemBorderBottom]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.itemLeft}>
        <View style={[styles.iconBox, { backgroundColor: iconBg, borderColor: iconBorder }]}>
          {icon}
        </View>
        <View style={styles.itemContent}>
          <View style={styles.itemTitleRow}>
            <Text style={styles.itemTitle} numberOfLines={1}>
              {title}
            </Text>
          </View>
          <Text style={styles.itemSubtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>
      </View>

      <View style={styles.itemRight}>
        {badge ? (
          <View
            style={[
              styles.countBadge,
              { backgroundColor: badgeStyle.bg, borderColor: badgeStyle.border },
            ]}
          >
            <Text style={[styles.countBadgeText, { color: badgeStyle.text }]}>{badge}</Text>
          </View>
        ) : null}
        <ChevronRightIcon size={18} color={colors.textDim} />
      </View>
    </TouchableOpacity>
  );
}

export default function WorkoutPreferencesScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const colors = useMemo(() => buildSubScreenColors(theme), [theme]);
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { expertData, isLoading, isRefetching, refetch } = useExpertData();

  const gyms = expertData?.gyms || [];
  const defaultGym = gyms.find((g) => g.is_default);
  const preferredExerciseIds = expertData?.preferred_exercise_ids || [];
  const avoidExerciseIds = expertData?.avoid_exercise_ids || [];
  const preferredEquipment = expertData?.preferred_equipment || [];
  const targetMuscles = React.useMemo(
    () => expertData?.target_muscles?.priority_muscles || [],
    [expertData?.target_muscles?.priority_muscles]
  );
  const detailedMusclesCatalog = React.useMemo(
    () => expertData?.catalog?.detailed_muscles || [],
    [expertData?.catalog?.detailed_muscles]
  );

  const targetMusclesLabel = React.useMemo(() => {
    if (targetMuscles.length === 0) return 'Maksimum 3 odak kas grubu seç';
    const map = new Map<string, string>();
    detailedMusclesCatalog.forEach((m: any) => {
      if (typeof m === 'object' && m.id && m.label) {
        map.set(m.id, m.label);
      }
    });
    return targetMuscles.map((id) => map.get(id) || id).join(', ');
  }, [targetMuscles, detailedMusclesCatalog]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Üst Başlık Barı (bug-report.tsx standardı) */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.headerBackBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          hitSlop={12}
        >
          <BackIcon size={22} color={colors.text} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Antrenman Tercihleri</Text>

        <View style={styles.headerRightSpace} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor={colors.purple}
            colors={[colors.purple]}
          />
        }
      >
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.purple} />
            <Text style={styles.loadingText}>Tercihler yükleniyor...</Text>
          </View>
        ) : (
          /* Profil Sayfası Tarzı Kart Listesi */
          <View style={styles.groupCard}>
            {/* 1. Kayıtlı Salonlar */}
            <CategoryItem
              colors={colors}
              styles={styles}
              icon={<BuildingIcon size={20} color={colors.cyan} />}
              iconBg={colors.cyanBg}
              iconBorder={colors.cyanBorder}
              title="Kayıtlı Salonlar"
              subtitle={
                gyms.length > 0
                  ? `Varsayılan: ${defaultGym?.name || 'Seçilmedi'} (${gyms.length} salon)`
                  : 'Henüz salon eklenmedi'
              }
              badge={gyms.length > 0 ? `${gyms.length} Salon` : undefined}
              badgeColor="cyan"
              onPress={() => router.push('/(app)/workout-preferences/gyms' as any)}
            />

            {/* 2. Tercih Edilen Hareketler */}
            <CategoryItem
              colors={colors}
              styles={styles}
              icon={<DumbbellIcon size={20} color={colors.purpleLight} />}
              iconBg={colors.purpleBg}
              iconBorder={colors.purpleBorder}
              title="Tercih Edilen Hareketler"
              subtitle={
                preferredExerciseIds.length > 0 || avoidExerciseIds.length > 0
                  ? `${preferredExerciseIds.length} tercih · ${avoidExerciseIds.length} önerilmesin`
                  : 'Öncelikli veya önerilmeyen egzersizler'
              }
              badge={
                preferredExerciseIds.length > 0
                  ? `${preferredExerciseIds.length} Seçildi`
                  : undefined
              }
              badgeColor="purple"
              onPress={() => router.push('/(app)/workout-preferences/exercises' as any)}
            />

            {/* 3. Ekipmanlar ve Makineler */}
            <CategoryItem
              colors={colors}
              styles={styles}
              icon={<SlidersIcon size={20} color={colors.amber} />}
              iconBg={colors.amberBg}
              iconBorder={colors.amberBorder}
              title="Ekipmanlar ve Makineler"
              subtitle={
                preferredEquipment.length > 0
                  ? `${preferredEquipment.length} özel ekipman seçili`
                  : defaultGym
                  ? `Varsayılan salon (${defaultGym.name}) temel alınıyor`
                  : 'Tüm ekipmanlar kullanılabilir'
              }
              badge={
                preferredEquipment.length > 0 ? `${preferredEquipment.length} Özel` : undefined
              }
              badgeColor="amber"
              onPress={() => router.push('/(app)/workout-preferences/equipment' as any)}
            />

            {/* 4. Öncelikli Hedef Kaslar */}
            <CategoryItem
              colors={colors}
              styles={styles}
              icon={<TargetIcon size={20} color={colors.emeraldLight} />}
              iconBg={colors.emeraldBg}
              iconBorder={colors.emeraldBorder}
              title="Öncelikli Hedef Kaslar"
              subtitle={targetMusclesLabel}
              badge={`${targetMuscles.length}/3`}
              badgeColor="emerald"
              isLast
              onPress={() => router.push('/(app)/workout-preferences/goals' as any)}
            />
          </View>
        )}
        {/* Bilgilendirme Notu */}
        <View style={styles.infoBanner}>
          <View style={styles.infoIconWrapper}>
            <InfoIcon size={20} color={colors.purpleLight} />
          </View>
          <View style={styles.infoTextWrapper}>
            <Text style={styles.infoTitle}>Kişiselleştirilmiş Antrenman Motoru</Text>
            <Text style={styles.infoSubtitle}>
              Bilimsel Analiz ve Uzman Önerisi sistemini kullanabilmeniz için{' '}
              <Text style={styles.highlightText}>
                salon aletleri ve kişisel alet seçimlerinizi
              </Text>{' '}
              eksiksiz girmeniz zorunludur.
            </Text>
          </View>
        </View>

        {/* Alt Açıklama Kutusu */}
        <View style={styles.footerTipCard}>
          <Text style={styles.footerTipTitle}>Nasıl Çalışır?</Text>
          <Text style={styles.footerTipText}>
            • <Text style={styles.footerTipBold}>Kayıtlı Salonlar:</Text> Farklı antrenman mekanlarını
            ekipman listesiyle kaydedip tek tıkla varsayılan yapabilirsin.
          </Text>
          <Text style={styles.footerTipText}>
            • <Text style={styles.footerTipBold}>Hareket Tercihleri:</Text> Sevdiğin hareketleri önceliklendir,
            yapmak istemediklerini &quot;Önerme&quot; olarak işaretle.
          </Text>
          <Text style={styles.footerTipText}>
            • <Text style={styles.footerTipBold}>Ekipman Tercihleri:</Text> Salonundaki veya evindeki özel makineleri
            seçtiğinde sistem sadece o olanakları içeren varyasyonları kurgular.
          </Text>
          <Text style={styles.footerTipText}>
            • <Text style={styles.footerTipBold}>Hedef Kaslar:</Text> Belirlediğin en fazla 3 kas grubu
            programında öncelikli set hacmine kavuşur.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: SubScreenColors) {
  return StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerBackBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.2,
  },
  headerRightSpace: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 16,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.purpleBg,
    borderWidth: 1,
    borderColor: colors.purpleBorder,
    borderRadius: 14,
    padding: 14,
    gap: 12,
  },
  infoIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.purpleBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  infoTextWrapper: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    gap: 4,
  },
  infoTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.purpleLight,
  },
  infoSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 17,
    flexWrap: 'wrap',
  },
  highlightText: {
    color: colors.amber,
    fontWeight: '700',
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  groupCard: {
    backgroundColor: colors.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  itemBorderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
    marginRight: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
    gap: 3,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.2,
  },
  itemSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 16,
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  footerTipCard: {
    backgroundColor: colors.isCyborg ? 'rgba(16, 21, 36, 0.6)' : colors.cardBgInner,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: 16,
    gap: 8,
  },
  footerTipTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  footerTipText: {
    fontSize: 12,
    color: colors.textDim,
    lineHeight: 18,
  },
  footerTipBold: {
    color: colors.textMuted,
    fontWeight: '600',
  },
  });
}
