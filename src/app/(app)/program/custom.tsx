import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  CustomProgramSaveSuccessModal,
  type CustomProgramScheduleRow,
} from '@/components/ui/alert-panels';
import { useProgram } from '@/hooks/use-program';
import { useUser } from '@/hooks/use-user';
import { useFeedback } from '@/providers/feedback-provider';
import { safeEntering, safeExiting, safeLayout } from '@/lib/motion';
import {
  DEFAULT_WEEKLY_SCHEDULE,
  WEEKDAYS,
  alignCustomWeekToProfileDays,
  buildDefaultWeeklySchedule,
  clampDaysPerWeek,
  isRestDayLabel,
  parseCustomProgramWeeks,
} from '@/lib/custom-program';
import type { CustomDay } from '@/types/program';

// ─── Renk Token'ları ───
const colors = {
  background: '#080B14',
  cardBg: '#101524',
  cardBgInner: '#0C101C',
  itemBg: '#121829',
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  cardBorderHover: 'rgba(139, 92, 246, 0.35)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',

  // Mor / Neon Violet
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleDark: '#7C3AED',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(139, 92, 246, 0.35)',

  // Yeşil / Emerald
  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.4)',

  // Cyan / Bilgi
  cyan: '#06B6D4',
  cyanBg: 'rgba(6, 182, 212, 0.12)',
  cyanBorder: 'rgba(6, 182, 212, 0.35)',

  // Danger
  danger: '#EF4444',
  dangerBg: 'rgba(239, 68, 68, 0.12)',
  dangerBorder: 'rgba(239, 68, 68, 0.35)',
};

const DEFAULT_DAYS: CustomDay[] = DEFAULT_WEEKLY_SCHEDULE;

const QUICK_SESSION_TYPES = [
  'Push',
  'Pull',
  'Legs',
  'Üst Vücut',
  'Alt Vücut',
  'Full Body',
  'Göğüs & Kol',
  'Sırt & Omuz',
  'Kardiyo',
];

function BackIcon({ color = colors.text, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function SaveIcon({ color = colors.emeraldLight, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
        d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2zM17 21v-8H7v8M7 3v5h8"
      />
    </Svg>
  );
}

export default function CustomProgramBuilderScreen() {
  const router = useRouter();
  const { user } = useUser();
  const { saveCustomProgram, isSaving } = useProgram();
  const { showToast, showErrorNotice } = useFeedback();

  const profileDaysPerWeek = clampDaysPerWeek(user?.days_per_week) ?? 4;

  // Kullanıcının mevcut programını haftalık düzen ve textbox değerleriyle yükle
  const { weeks: loadedWeeks } = useMemo(() => {
    const parsed = parseCustomProgramWeeks(user?.custom_split);
    if (!parsed.hasCustomProgram) {
      return {
        weeks: [
          buildDefaultWeeklySchedule(profileDaysPerWeek).map((day) => ({
            day: day.day,
            type: day.type,
            focus: day.focus,
            isRest: day.isRest,
          })),
        ],
      };
    }
    return { weeks: parsed.weeks };
  }, [user?.custom_split, profileDaysPerWeek]);
  const loadedSplitSignature = useMemo(() => JSON.stringify(loadedWeeks), [loadedWeeks]);

  const hasEditedRef = useRef(false);
  const lastSyncedSignatureRef = useRef(loadedSplitSignature);

  const [weeks, setWeeks] = useState<CustomDay[][]>(() => loadedWeeks);
  const [activeWeekIndex, setActiveWeekIndex] = useState(0);

  const reducedMotion = useReducedMotion();
  const prevWeekRef = useRef<number>(activeWeekIndex);
  const weekShiftX = useSharedValue(0);
  const weekOpacity = useSharedValue(1);

  useEffect(() => {
    if (prevWeekRef.current === activeWeekIndex) return;
    const dir = activeWeekIndex > prevWeekRef.current ? 1 : -1;
    prevWeekRef.current = activeWeekIndex;
    weekShiftX.set(reducedMotion ? 0 : dir * 14);
    weekOpacity.set(0);
    const shiftEasing = Easing.bezier(0.23, 1, 0.32, 1);
    weekShiftX.set(withTiming(0, { duration: 450, easing: shiftEasing }));
    weekOpacity.set(withTiming(1, { duration: reducedMotion ? 200 : 450, easing: shiftEasing }));
  }, [activeWeekIndex, reducedMotion, weekOpacity, weekShiftX]);

  const weekShiftAnimStyle = useAnimatedStyle(() => ({
    opacity: weekOpacity.get(),
    transform: [{ translateX: weekShiftX.get() }],
  }));

  // Kullanıcı henüz değişiklik yapmadıysa sunucudan gelen güncel programı textbox'lara yansıt
  useEffect(() => {
    if (hasEditedRef.current) return;
    if (lastSyncedSignatureRef.current === loadedSplitSignature) return;
    lastSyncedSignatureRef.current = loadedSplitSignature;
    setWeeks(loadedWeeks);
    setActiveWeekIndex((prev) => Math.min(prev, Math.max(0, loadedWeeks.length - 1)));
  }, [loadedWeeks, loadedSplitSignature]);

  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const daysListY = useRef<number>(0);
  const dayCardY = useRef<{ [key: number]: number }>({});
  const [keyboardHeight, setKeyboardHeight] = useState<number>(0);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const scrollToInput = (dayIndex: number, field: 'type' | 'focus') => {
    setTimeout(
      () => {
        const cardTop = daysListY.current + (dayCardY.current[dayIndex] ?? 0);
        const fieldOffset = field === 'type' ? 50 : 160;
        const targetY = Math.max(0, cardTop + fieldOffset - 80);
        scrollRef.current?.scrollTo({ y: targetY, animated: true });
      },
      Platform.OS === 'ios' ? 80 : 120
    );
  };

  const currentWeek = weeks[activeWeekIndex] ?? DEFAULT_DAYS;
  const activeRestCount = currentWeek.filter((d) => Boolean(d?.isRest) || isRestDayLabel(d?.type)).length;
  const activeTrainingCount = Math.max(0, WEEKDAYS.length - activeRestCount);
  const profileRestCount = Math.max(0, WEEKDAYS.length - profileDaysPerWeek);
  const isAlignedWithProfile = activeTrainingCount === profileDaysPerWeek;

  const handleAlignWeekToProfile = () => {
    hasEditedRef.current = true;
    const aligned = alignCustomWeekToProfileDays(currentWeek, profileDaysPerWeek);
    setWeeks((prevWeeks) => {
      const nextWeeks = [...prevWeeks];
      nextWeeks[activeWeekIndex] = aligned;
      return nextWeeks;
    });
    showToast({
      tone: 'success',
      title: 'Profile Göre Ayarlandı',
      message: `Bu hafta ${profileDaysPerWeek} antrenman ve ${profileRestCount} dinlenme günü olarak düzenlendi. Kaydetmeyi unutma.`,
    });
  };

  const handleUpdateDay = (dayIndex: number, updated: Partial<CustomDay>) => {
    hasEditedRef.current = true;
    setWeeks((prevWeeks) => {
      const nextWeeks = [...prevWeeks];
      const nextWeek = [...(nextWeeks[activeWeekIndex] ?? DEFAULT_DAYS)];
      nextWeek[dayIndex] = { ...nextWeek[dayIndex], ...updated };
      nextWeeks[activeWeekIndex] = nextWeek;
      return nextWeeks;
    });
  };

  const handleToggleRest = (dayIndex: number) => {
    hasEditedRef.current = true;
    const dayData = currentWeek[dayIndex];
    const isCurrentlyRest = dayData?.isRest ?? true;
    const hasCustomType = Boolean(dayData?.type?.trim()) && !isRestDayLabel(dayData?.type);
    const hasCustomFocus =
      Boolean(dayData?.focus?.trim()) &&
      dayData?.focus !== 'Toparlanma' &&
      dayData?.focus !== 'Dinlenme' &&
      dayData?.focus !== 'Dinlenme & Toparlanma';

    handleUpdateDay(dayIndex, {
      isRest: !isCurrentlyRest,
      type: !isCurrentlyRest
        ? 'Dinlenme'
        : hasCustomType
        ? dayData.type
        : 'Push',
      focus: !isCurrentlyRest
        ? 'Toparlanma'
        : hasCustomFocus
        ? dayData.focus
        : 'Göğüs, Omuz',
    });
  };

  const handleAddWeek = () => {
    hasEditedRef.current = true;
    const copy = currentWeek.map((d, i) => ({ ...d, day: WEEKDAYS[i] }));
    const nextIdx = weeks.length;
    setWeeks((prevWeeks) => [...prevWeeks, copy]);
    setActiveWeekIndex(nextIdx);
  };

  const handleRemoveWeek = (weekIdx: number) => {
    if (weeks.length <= 1) {
      showToast({
        tone: 'warning',
        title: 'Sınır Uyarısı',
        message: 'En az 1 haftalık program bulunmalıdır.',
      });
      return;
    }
    hasEditedRef.current = true;
    setWeeks((prevWeeks) => prevWeeks.filter((_, i) => i !== weekIdx));
    setActiveWeekIndex(Math.max(0, weekIdx - 1));
  };

  const [saveSuccessSummary, setSaveSuccessSummary] = useState<{
    weekCount: number;
    trainingDaysCount: number;
    restDaysCount: number;
    scheduleRows: CustomProgramScheduleRow[];
  } | null>(null);

  const handleSave = async () => {
    if (!user) return;
    try {
      await saveCustomProgram({
        program: weeks,
      });
      lastSyncedSignatureRef.current = JSON.stringify(weeks);
      hasEditedRef.current = false;

      const firstWeek = weeks[0] ?? [];
      let trainingDaysCount = 0;
      let restDaysCount = 0;
      const scheduleRows: CustomProgramScheduleRow[] = [];

      firstWeek.forEach((d, idx) => {
        const isRest = Boolean(d?.isRest) || isRestDayLabel(d?.type);
        if (isRest) {
          restDaysCount += 1;
        } else {
          trainingDaysCount += 1;
        }
        scheduleRows.push({
          day: WEEKDAYS[idx] || String(d?.day || `Gün ${idx + 1}`),
          session: isRest ? 'Dinlenme' : String(d?.type || 'Antrenman').trim() || 'Antrenman',
          isRest,
        });
      });

      setSaveSuccessSummary({
        weekCount: weeks.length,
        trainingDaysCount,
        restDaysCount,
        scheduleRows,
      });
    } catch (err: unknown) {
      showErrorNotice(err, {
        title: 'Program Kaydedilemedi',
        fallbackMessage:
          'Özel programın kaydedilirken bir sorun oluştu. Bağlantını kontrol edip tekrar dene.',
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Üst Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backCircleBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
            hitSlop={10}
            accessibilityLabel="Geri Dön"
          >
            <BackIcon size={20} color={colors.text} />
          </TouchableOpacity>

          <View style={styles.titleGroup}>
            <Text style={styles.screenTitle}>Kendi Programını Yaz</Text>
            <Text style={styles.screenSubtitle}>Kişisel Split & Kas Dağılımı</Text>
          </View>

          <View style={{ width: 38 }} />
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scrollArea}
          contentContainerStyle={[
            styles.scrollContent,
            keyboardHeight > 0 && { paddingBottom: keyboardHeight + 100 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Açıklama Kartı */}
          <View style={styles.infoBanner}>
            <View style={styles.infoBannerDot} />
            <Text style={styles.infoBannerText}>
              Haftanın her günü için antrenman tipinizi ve hedef kaslarınızı dilediğiniz gibi
              özelleştirin. Dinlenmek istediğiniz günlerde anahtarı kapalı tutun.
            </Text>
          </View>

          {/* Profil Hedefi Uyum Satırı */}
          <View style={styles.profileSyncCard}>
            <View style={styles.profileSyncMeta}>
              <Text style={styles.profileSyncTitle}>
                Profil hedefi: {profileDaysPerWeek} antrenman · {profileRestCount} dinlenme
              </Text>
              <Text
                style={[
                  styles.profileSyncSubtitle,
                  !isAlignedWithProfile && styles.profileSyncSubtitleWarn,
                ]}
              >
                Bu hafta: {activeTrainingCount} antrenman · {activeRestCount} dinlenme
              </Text>
            </View>

            {!isAlignedWithProfile ? (
              <TouchableOpacity
                style={styles.profileSyncBtn}
                onPress={handleAlignWeekToProfile}
                activeOpacity={0.75}
              >
                <Text style={styles.profileSyncBtnText}>Profile Uydur</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.profileSyncBadge}>
                <Text style={styles.profileSyncBadgeText}>Uyumlu ✓</Text>
              </View>
            )}
          </View>

          {/* Hafta Sekmeleri */}
          <View style={styles.weeksBarWrapper}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.weeksScrollView}>
              {weeks.map((_, idx) => {
                const isSelected = activeWeekIndex === idx;
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[styles.weekPill, isSelected && styles.selectedWeekPill]}
                    onPress={() => setActiveWeekIndex(idx)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.weekPillText, isSelected && styles.selectedWeekPillText]}>
                      {idx + 1}. Hafta
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                style={styles.addWeekPill}
                onPress={handleAddWeek}
                activeOpacity={0.75}
              >
                <Text style={styles.addWeekPillText}>+ Hafta Ekle</Text>
              </TouchableOpacity>
            </ScrollView>

            {weeks.length > 1 && (
              <TouchableOpacity
                style={styles.removeWeekBtn}
                onPress={() => handleRemoveWeek(activeWeekIndex)}
                activeOpacity={0.7}
              >
                <Text style={styles.removeWeekText}>Bu Haftayı Sil</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Gün Kartları Listesi */}
          <Animated.View
            style={[styles.daysList, weekShiftAnimStyle]}
            onLayout={(e) => {
              daysListY.current = e.nativeEvent.layout.y;
            }}
          >
            {WEEKDAYS.map((dayName, idx) => {
              const dayData = currentWeek[idx] ?? {
                day: dayName,
                type: 'Dinlenme',
                focus: 'Toparlanma',
                isRest: true,
              };

              return (
                <Animated.View
                  key={dayName}
                  layout={safeLayout(
                    reducedMotion,
                    LinearTransition.duration(280).easing(Easing.bezier(0.25, 1, 0.5, 1))
                  )}
                  onLayout={(e) => {
                    dayCardY.current[idx] = e.nativeEvent.layout.y;
                  }}
                  style={[
                    styles.dayCard,
                    dayData.isRest ? styles.restDayCard : styles.activeDayCard,
                  ]}
                >
                  {/* Gün Başlığı ve Durum */}
                  <View style={styles.dayHeader}>
                    <View style={styles.dayTitleRow}>
                      <View
                        style={[
                          styles.dayDot,
                          { backgroundColor: dayData.isRest ? colors.textDim : colors.emeraldLight },
                        ]}
                      />
                      <Text style={styles.dayTitle}>{dayName}</Text>
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.restToggle,
                        dayData.isRest ? styles.restToggleActive : styles.workoutToggleActive,
                      ]}
                      onPress={() => handleToggleRest(idx)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.restToggleText,
                          dayData.isRest
                            ? styles.restToggleTextDim
                            : styles.restToggleTextGreen,
                        ]}
                      >
                        {dayData.isRest ? '💤 Dinlenme' : '🔥 Antrenman'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {!dayData.isRest ? (
                    <Animated.View
                      entering={safeEntering(
                        reducedMotion,
                        FadeIn.duration(220).easing(Easing.bezier(0.25, 1, 0.5, 1))
                      )}
                      exiting={safeExiting(
                        reducedMotion,
                        FadeOut.duration(160).easing(Easing.bezier(0.25, 1, 0.5, 1))
                      )}
                      style={styles.dayInputsContainer}
                    >
                      {/* Oturum Tipi */}
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>OTURUM TİPİ</Text>
                        <TextInput
                          style={styles.input}
                          value={dayData.type ?? ''}
                          onChangeText={(text) => handleUpdateDay(idx, { type: text })}
                          onFocus={() => scrollToInput(idx, 'type')}
                          placeholder="Örn: Push, Pull, Göğüs-Biceps"
                          placeholderTextColor={colors.textDim}
                        />

                        {/* Hızlı Seçim Çipleri */}
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          style={styles.chipsScroll}
                          contentContainerStyle={styles.chipsContainer}
                        >
                          {QUICK_SESSION_TYPES.map((qType) => (
                            <TouchableOpacity
                              key={qType}
                              style={[
                                styles.chip,
                                dayData.type === qType && styles.chipActive,
                              ]}
                              onPress={() => handleUpdateDay(idx, { type: qType })}
                              activeOpacity={0.7}
                            >
                              <Text
                                style={[
                                  styles.chipText,
                                  dayData.type === qType && styles.chipTextActive,
                                ]}
                              >
                                {qType}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                      </View>

                      {/* Odak Kaslar */}
                      <View style={styles.inputGroup}>
                        <Text style={styles.inputLabel}>ODAK KASLAR / NOTLAR</Text>
                        <TextInput
                          style={styles.input}
                          value={dayData.focus ?? ''}
                          onChangeText={(text) => handleUpdateDay(idx, { focus: text })}
                          onFocus={() => scrollToInput(idx, 'focus')}
                          placeholder="Örn: Göğüs, Omuz, Triceps"
                          placeholderTextColor={colors.textDim}
                        />
                      </View>
                    </Animated.View>
                  ) : (
                    <Animated.View
                      entering={safeEntering(
                        reducedMotion,
                        FadeIn.duration(220).easing(Easing.bezier(0.25, 1, 0.5, 1))
                      )}
                      exiting={safeExiting(
                        reducedMotion,
                        FadeOut.duration(160).easing(Easing.bezier(0.25, 1, 0.5, 1))
                      )}
                      style={styles.restDayInfoBox}
                    >
                      <Text style={styles.restText}>
                        Toparlanma ve kas onarımı için ayrılmış dinlenme günü.
                      </Text>
                    </Animated.View>
                  )}
                </Animated.View>
              );
            })}
          </Animated.View>

          {/* En Altta Büyük Kaydet Butonu (Yeşil Neon Çerçeveli) */}
          <TouchableOpacity
            style={[styles.bottomSaveBtn, isSaving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.8}
          >
            <SaveIcon size={20} color={colors.emeraldLight} />
            <Text style={styles.bottomSaveBtnText}>
              {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <CustomProgramSaveSuccessModal
        visible={saveSuccessSummary !== null}
        weekCount={saveSuccessSummary?.weekCount ?? 1}
        trainingDaysCount={saveSuccessSummary?.trainingDaysCount ?? 0}
        restDaysCount={saveSuccessSummary?.restDaysCount ?? 7}
        scheduleRows={saveSuccessSummary?.scheduleRows ?? []}
        onClose={() => {
          setSaveSuccessSummary(null);
          router.back();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  backCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleGroup: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  screenTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  screenSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: 1,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    marginBottom: 16,
  },
  infoBannerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.purpleLight,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 17,
  },
  profileSyncCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
    backgroundColor: colors.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginBottom: 16,
  },
  profileSyncMeta: {
    flex: 1,
    gap: 2,
  },
  profileSyncTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.text,
  },
  profileSyncSubtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.emeraldLight,
  },
  profileSyncSubtitleWarn: {
    color: '#FBBF24',
  },
  profileSyncBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: colors.purpleBg,
    borderWidth: 1,
    borderColor: colors.purpleBorder,
  },
  profileSyncBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.purpleLight,
  },
  profileSyncBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.emeraldBg,
    borderWidth: 1,
    borderColor: colors.emeraldBorder,
  },
  profileSyncBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.emeraldLight,
  },
  weeksBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 8,
  },
  weeksScrollView: {
    flex: 1,
  },
  weekPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.cardBg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginRight: 8,
  },
  selectedWeekPill: {
    backgroundColor: colors.purpleBg,
    borderColor: colors.purpleLight,
  },
  weekPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.textMuted,
  },
  selectedWeekPillText: {
    color: colors.purpleLight,
    fontWeight: '700',
  },
  addWeekPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginRight: 8,
  },
  addWeekPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textDim,
  },
  removeWeekBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  removeWeekText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.danger,
  },
  daysList: {
    gap: 12,
    marginBottom: 20,
  },
  dayCard: {
    backgroundColor: colors.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
  },
  activeDayCard: {
    borderColor: 'rgba(139, 92, 246, 0.25)',
  },
  restDayCard: {
    backgroundColor: colors.cardBgInner,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    opacity: 0.85,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  dayTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  restToggle: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  restToggleActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  workoutToggleActive: {
    backgroundColor: colors.emeraldBg,
    borderColor: colors.emeraldBorder,
  },
  restToggleText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  restToggleTextDim: {
    color: colors.textMuted,
  },
  restToggleTextGreen: {
    color: colors.emeraldLight,
  },
  dayInputsContainer: {
    marginTop: 12,
    gap: 10,
  },
  inputGroup: {
    gap: 5,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textDim,
    letterSpacing: 0.8,
  },
  input: {
    backgroundColor: colors.cardBgInner,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: colors.text,
  },
  chipsScroll: {
    marginTop: 4,
  },
  chipsContainer: {
    gap: 6,
  },
  chip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  chipActive: {
    backgroundColor: colors.purpleBg,
    borderColor: colors.purpleLight,
  },
  chipText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
  },
  chipTextActive: {
    color: colors.purpleLight,
    fontWeight: '700',
  },
  restDayInfoBox: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.04)',
  },
  restText: {
    fontSize: 12,
    color: colors.textDim,
    fontStyle: 'italic',
  },
  bottomSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.emeraldBg,
    borderWidth: 1.5,
    borderColor: colors.emeraldBorder,
    marginTop: 8,
    marginBottom: 24,
    shadowColor: colors.emerald,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 0,
  },
  bottomSaveBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.emeraldLight,
    letterSpacing: 0.3,
  },
});
