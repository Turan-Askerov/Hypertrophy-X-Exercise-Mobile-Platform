import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useAuth } from '@/auth/auth-provider';
import { ArrowRightIcon, BackArrowIcon } from '@/components/auth/auth-brand';
import { HorizontalRulerPicker } from '@/components/onboarding/horizontal-ruler-picker';
import {
  GenderCardIllustration,
  VerificationSuccessHero,
} from '@/components/onboarding/onboarding-illustrations';
import { useExpertData } from '@/hooks/use-expert';
import { useUser } from '@/hooks/use-user';
import { getUserErrorMessage } from '@/lib/user-error';
import {
  calculateOnboardingBmi,
  mapOnboardingGoalToExpertPrimaryGoal,
  ONBOARDING_FITNESS_LEVELS,
  ONBOARDING_GOAL_OPTIONS,
  ONBOARDING_MUSCLE_LABELS,
  ONBOARDING_MUSCLE_PRESETS,
  ONBOARDING_MUSCLE_PYRAMID_ROWS,
  type OnboardingFitnessLevel,
  type OnboardingGender,
  type OnboardingGoalKey,
} from '@/lib/onboarding';
import type { User } from '@/types/user';

const TOTAL_STEPS = 7;

const STEP_META: Record<number, { title: string; subtitle: string }> = {
  1: {
    title: 'Cinsiyetin nedir?',
    subtitle:
      'Metabolizma, kalori ve hacim önerilerini sana özel kalibre edebilmemiz için bilmemiz gerekiyor.',
  },
  2: {
    title: 'Kaç yaşındasın?',
    subtitle:
      'Yaşın bazal metabolizma hızını ve haftalık toparlanma kapasiteni belirlememize yardımcı olur.',
  },
  3: {
    title: 'Mevcut kilon nedir?',
    subtitle:
      'İstediğin zaman profilinden güncelleyebilirsin; ilk programını buna göre başlatacağız.',
  },
  4: {
    title: 'Boyun kaç?',
    subtitle:
      'Boy ve kilo verilerinle Vücut Kitle İndeksini ve günlük makro hedeflerini hesaplayacağız.',
  },
  5: {
    title: 'Deneyim seviyen nedir?',
    subtitle:
      'Yapay zekâ ve uzman sistemin senin için başlangıç hacmini ve haftalık günü ayarlamasını sağlar.',
  },
  6: {
    title: 'Ana hedefin nedir?',
    subtitle:
      'Hipertrofi, güç veya yağ yakımı hedefine göre set sayısı ve kalori dağılımını optimize ederiz.',
  },
  7: {
    title: 'Odak kas noktaların?',
    subtitle:
      'Üstten hızlı şablon seçebilir ya da piramitten en fazla 3 kas noktasına dokunabilirsin.',
  },
};

export default function OnboardingScreen() {
  const router = useRouter();
  const { clearVerifiedWelcome, updateSessionUser } = useAuth();
  const { updateProfile } = useUser();
  const { saveGoalsMutation } = useExpertData();
  const reducedMotion = useReducedMotion();

  const [step, setStep] = useState<number>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [completedUser, setCompletedUser] = useState<User | null>(null);

  // Toplanan kullanıcı bilgileri
  const [gender, setGender] = useState<OnboardingGender>('male');
  const [age, setAge] = useState<number>(24);
  const [weightKg, setWeightKg] = useState<number>(75);
  const [weightLbs, setWeightLbs] = useState<number>(165);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [heightCm, setHeightCm] = useState<number>(178);
  const [heightUnit, setHeightUnit] = useState<'cm' | 'm'>('cm');
  const [fitnessLevel, setFitnessLevel] = useState<OnboardingFitnessLevel>('Intermediate');
  const [daysPerWeek, setDaysPerWeek] = useState<number>(4);
  const [goal, setGoal] = useState<OnboardingGoalKey>('bulk');
  const [priorityMuscles, setPriorityMuscles] = useState<string[]>([
    'lats',
    'side_delts',
    'chest',
  ]);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const stepScrollRef = useRef<ScrollViewInstance>(null);

  // 120Hz adım geçiş animasyonu
  const contentOpacity = useSharedValue(1);
  const contentTranslateX = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion || step === 8) {
      contentOpacity.set(1);
      contentTranslateX.set(0);
      return;
    }
    contentOpacity.set(0);
    contentTranslateX.set(direction > 0 ? 22 : -22);
    contentOpacity.set(withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) }));
    contentTranslateX.set(withTiming(0, { duration: 240, easing: Easing.out(Easing.cubic) }));
  }, [contentOpacity, contentTranslateX, direction, reducedMotion, step]);

  const stepAnimatedStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.get(),
    transform: [{ translateX: contentTranslateX.get() }],
  }));

  const bmiPreview = useMemo(
    () => calculateOnboardingBmi(weightKg, heightCm),
    [heightCm, weightKg],
  );

  const goToStep = useCallback((nextStep: number, nextDir: 1 | -1) => {
    setErrorMsg(null);
    setDirection(nextDir);
    setStep(nextStep);
    requestAnimationFrame(() => {
      stepScrollRef.current?.scrollTo({ y: 0, animated: false });
    });
  }, []);

  const handleToggleMuscle = (id: string) => {
    setErrorMsg(null);
    setPriorityMuscles((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        setErrorMsg('En fazla 3 odak kas grubu seçebilirsin.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleApplyPreset = (muscles: string[]) => {
    setErrorMsg(null);
    setPriorityMuscles((prev) => {
      const alreadySame =
        prev.length === muscles.length && muscles.every((m) => prev.includes(m));
      return alreadySame ? [] : [...muscles];
    });
  };

  const handleCompleteOnboarding = async () => {
    if (isSaving) return;

    const expertGoal = mapOnboardingGoalToExpertPrimaryGoal(goal);
    if (expertGoal === 'hypertrophy' && priorityMuscles.length < 1) {
      setErrorMsg('Kas kazanımı / bulk hedefi için en az 1 odak kas noktası seçmelisin.');
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);
    try {
      const updatedUser = await updateProfile({
        gender,
        age,
        height: heightCm,
        weight: weightKg,
        fitness_level: fitnessLevel,
        goal,
        days_per_week: daysPerWeek,
      });

      await saveGoalsMutation.mutateAsync({
        primary_goal: expertGoal,
        priority_muscles: priorityMuscles,
        priority_note: '',
      });

      setCompletedUser(updatedUser);
      goToStep(8, 1);
    } catch (err: unknown) {
      const message = getUserErrorMessage(
        err,
        'Bilgilerin kaydedilirken bir hata oluştu. Bağlantını kontrol edip tekrar dene.'
      );
      setErrorMsg(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleStartApp = () => {
    clearVerifiedWelcome();
    if (completedUser) {
      updateSessionUser(completedUser);
    }
    router.replace('/(app)/(tabs)');
  };

  // ─── SON SAYFA: KURULUM TAMAMLANDI KUTLAMA EKRANI (LetsGetStartPage) ───
  if (step === 8) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.welcomeContainer}>
          <View style={styles.welcomeBody}>
            <VerificationSuccessHero />

            <Text style={styles.welcomeTitle}>
              <Text style={styles.welcomeTitleWhite}>Kurulum </Text>
              <Text style={styles.welcomeTitleAccent}>Tamamlandı!</Text>
            </Text>

            <Text style={styles.welcomeSubtitle}>
              Hesabın doğrulandı ve kişisel profilin başarıyla oluşturuldu. Antrenman yolculuğuna
              başlamaya hazırsın!
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleStartApp}
            activeOpacity={0.85}
            style={styles.pillPrimaryBtn}
          >
            <View style={styles.btnSideSpacer} />
            <Text style={styles.pillPrimaryBtnText}>Başla</Text>
            <View style={styles.btnArrowWrap}>
              <ArrowRightIcon color="#FFFFFF" size={19} />
            </View>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const currentMeta = STEP_META[step] ?? STEP_META[1];

  return (
    <SafeAreaView style={styles.safe}>
      {/* Üst İlerleme Çubuğu (giriş aşamaları*.png) */}
      <View style={styles.topHeader}>
        <Text style={styles.stepFraction}>
          {step}/{TOTAL_STEPS}
        </Text>

        <View style={styles.progressRow}>
          {step > 1 ? (
            <TouchableOpacity
              onPress={() => goToStep(step - 1, -1)}
              style={styles.navBackBtn}
              hitSlop={10}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Önceki adım"
            >
              <BackArrowIcon color="#F8FAFC" size={20} />
            </TouchableOpacity>
          ) : (
            <View style={styles.navBackPlaceholder} />
          )}

          <View style={styles.segmentsRow}>
            {Array.from({ length: TOTAL_STEPS }, (_, idx) => {
              const segStep = idx + 1;
              const isActive = segStep === step;
              const isCompleted = segStep < step;
              return (
                <View
                  key={segStep}
                  style={[
                    styles.progressSegment,
                    isCompleted && styles.progressSegmentCompleted,
                    isActive && styles.progressSegmentActive,
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.navBackPlaceholder} />
        </View>
      </View>

      {/* İçerik Alanı */}
      <ScrollView
        ref={stepScrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View style={[styles.stepInner, stepAnimatedStyle]}>
          <Text style={styles.stepTitle}>{currentMeta.title}</Text>
          <Text style={styles.stepSubtitle}>{currentMeta.subtitle}</Text>

          {/* ADIM 1: CİNSİYET */}
          {step === 1 ? (
            <View style={styles.genderRow}>
              <Pressable
                onPress={() => setGender('male')}
                style={[
                  styles.genderCard,
                  gender === 'male' && styles.genderCardMaleSelected,
                ]}
              >
                <View style={styles.genderCheckRow}>
                  <View
                    style={[
                      styles.radioOuter,
                      gender === 'male' && styles.radioOuterSelected,
                    ]}
                  >
                    {gender === 'male' ? <View style={styles.radioInner} /> : null}
                  </View>
                </View>
                <GenderCardIllustration gender="male" selected={gender === 'male'} />
                <Text
                  style={[
                    styles.genderLabel,
                    gender === 'male' && styles.genderLabelMaleActive,
                  ]}
                >
                  Erkek
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setGender('female')}
                style={[
                  styles.genderCard,
                  gender === 'female' && styles.genderCardFemaleSelected,
                ]}
              >
                <View style={styles.genderCheckRow}>
                  <View
                    style={[
                      styles.radioOuter,
                      gender === 'female' && styles.radioOuterFemaleSelected,
                    ]}
                  >
                    {gender === 'female' ? <View style={styles.radioInnerFemale} /> : null}
                  </View>
                </View>
                <GenderCardIllustration gender="female" selected={gender === 'female'} />
                <Text
                  style={[
                    styles.genderLabel,
                    gender === 'female' && styles.genderLabelFemaleActive,
                  ]}
                >
                  Kadın
                </Text>
              </Pressable>
            </View>
          ) : null}

          {/* ADIM 2: YAŞ */}
          {step === 2 ? (
            <View style={styles.centeredRulerStep}>
              <HorizontalRulerPicker
                key="age-ruler"
                min={14}
                max={80}
                step={1}
                majorStep={5}
                value={age}
                unitLabel="yaş"
                onChange={(val) => setAge(Math.round(val))}
              />
            </View>
          ) : null}

          {/* ADIM 3: KİLO */}
          {step === 3 ? (
            <View style={styles.centeredRulerStep}>
              <View style={styles.unitTogglePill}>
                <Pressable
                  onPress={() => setWeightUnit('kg')}
                  style={[
                    styles.unitToggleBtn,
                    weightUnit === 'kg' && styles.unitToggleBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.unitToggleText,
                      weightUnit === 'kg' && styles.unitToggleTextActive,
                    ]}
                  >
                    KG
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setWeightUnit('lbs')}
                  style={[
                    styles.unitToggleBtn,
                    weightUnit === 'lbs' && styles.unitToggleBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.unitToggleText,
                      weightUnit === 'lbs' && styles.unitToggleTextActive,
                    ]}
                  >
                    LBS
                  </Text>
                </Pressable>
              </View>

              {weightUnit === 'kg' ? (
                <HorizontalRulerPicker
                  key="weight-kg"
                  min={35}
                  max={180}
                  step={0.5}
                  majorStep={5}
                  value={weightKg}
                  unitLabel="kg"
                  onChange={(val) => {
                    setWeightKg(val);
                    setWeightLbs(Math.round(val * 2.20462));
                  }}
                />
              ) : (
                <HorizontalRulerPicker
                  key="weight-lbs"
                  min={77}
                  max={396}
                  step={1}
                  majorStep={10}
                  value={weightLbs}
                  unitLabel="lbs"
                  onChange={(val) => {
                    const nextLbs = Math.round(val);
                    setWeightLbs(nextLbs);
                    setWeightKg(Math.round((nextLbs / 2.20462) * 10) / 10);
                  }}
                />
              )}
            </View>
          ) : null}

          {/* ADIM 4: BOY */}
          {step === 4 ? (
            <View style={styles.centeredRulerStep}>
              <View style={styles.unitTogglePill}>
                <Pressable
                  onPress={() => setHeightUnit('cm')}
                  style={[
                    styles.unitToggleBtn,
                    heightUnit === 'cm' && styles.unitToggleBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.unitToggleText,
                      heightUnit === 'cm' && styles.unitToggleTextActive,
                    ]}
                  >
                    CM
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setHeightUnit('m')}
                  style={[
                    styles.unitToggleBtn,
                    heightUnit === 'm' && styles.unitToggleBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.unitToggleText,
                      heightUnit === 'm' && styles.unitToggleTextActive,
                    ]}
                  >
                    M
                  </Text>
                </Pressable>
              </View>

              <HorizontalRulerPicker
                key="height-cm"
                min={130}
                max={220}
                step={1}
                majorStep={10}
                value={heightCm}
                unitLabel={heightUnit === 'cm' ? 'cm' : 'm'}
                onChange={(val) => setHeightCm(Math.round(val))}
                formatValue={(val) =>
                  heightUnit === 'cm' ? String(Math.round(val)) : (val / 100).toFixed(2)
                }
                formatTickLabel={(val) =>
                  heightUnit === 'cm' ? String(Math.round(val)) : (val / 100).toFixed(2)
                }
              />

              {bmiPreview ? (
                <View style={styles.bmiPill}>
                  <Text style={styles.bmiMuted}>Tahmini VKİ:</Text>
                  <Text style={[styles.bmiValue, { color: bmiPreview.color }]}>
                    {bmiPreview.bmi.toFixed(1)} · {bmiPreview.label}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* ADIM 5: DENEYİM SEVİYESİ & HAFTALIK GÜN */}
          {step === 5 ? (
            <View style={styles.optionsStack}>
              {ONBOARDING_FITNESS_LEVELS.map((item) => {
                const selected = fitnessLevel === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setFitnessLevel(item.key)}
                    style={[styles.radioCard, selected && styles.radioCardSelected]}
                  >
                    <View
                      style={[
                        styles.radioOuter,
                        selected && styles.radioOuterSelected,
                      ]}
                    >
                      {selected ? <View style={styles.radioInner} /> : null}
                    </View>

                    <View style={styles.radioCardBody}>
                      <View style={styles.radioCardTitleRow}>
                        <Text
                          style={[
                            styles.radioCardTitle,
                            selected && styles.radioCardTitleSelected,
                          ]}
                        >
                          {item.title}
                        </Text>
                        <View
                          style={[
                            styles.levelBadge,
                            { borderColor: `${item.accent}55` },
                          ]}
                        >
                          <Text style={[styles.levelBadgeText, { color: item.accent }]}>
                            {item.badge}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.radioCardDesc}>{item.desc}</Text>
                    </View>
                  </Pressable>
                );
              })}

              <View style={styles.daysCard}>
                <View style={styles.daysHeaderRow}>
                  <Text style={styles.daysTitle}>Haftalık Antrenman Günü</Text>
                  <Text style={styles.daysValueBadge}>{daysPerWeek} Gün / Hafta</Text>
                </View>
                <View style={styles.daysButtonsRow}>
                  {[2, 3, 4, 5, 6].map((dayCount) => {
                    const active = daysPerWeek === dayCount;
                    return (
                      <Pressable
                        key={dayCount}
                        onPress={() => setDaysPerWeek(dayCount)}
                        style={[styles.dayChip, active && styles.dayChipActive]}
                      >
                        <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>
                          {dayCount}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          ) : null}

          {/* ADIM 6: ANA HEDEF / AMAÇ */}
          {step === 6 ? (
            <View style={styles.optionsStack}>
              {ONBOARDING_GOAL_OPTIONS.map((item) => {
                const selected = goal === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setGoal(item.key)}
                    style={[styles.radioCard, selected && styles.radioCardSelected]}
                  >
                    <View
                      style={[
                        styles.radioOuter,
                        selected && styles.radioOuterSelected,
                      ]}
                    >
                      {selected ? <View style={styles.radioInner} /> : null}
                    </View>

                    <View style={styles.radioCardBody}>
                      <View style={styles.radioCardTitleRow}>
                        <Text
                          style={[
                            styles.radioCardTitle,
                            selected && styles.radioCardTitleSelected,
                          ]}
                        >
                          {item.title}
                        </Text>
                        <View
                          style={[
                            styles.levelBadge,
                            { borderColor: `${item.accent}55` },
                          ]}
                        >
                          <Text style={[styles.levelBadgeText, { color: item.accent }]}>
                            {item.badge}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.radioCardDesc}>{item.desc}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {/* ADIM 7: ODAK KAS NOKTALARI (PİRAMİT TASARIMI) */}
          {step === 7 ? (
            <View style={styles.musclesStepWrap}>
              {/* Üst Hızlı Şablonlar & Sayac */}
              <View style={styles.presetsHeaderRow}>
                <Text style={styles.sectionSubheading}>HIZLI ŞABLONLAR</Text>

                <View style={styles.presetsRightCluster}>
                  {priorityMuscles.length > 0 ? (
                    <TouchableOpacity
                      onPress={() => {
                        setPriorityMuscles([]);
                        setErrorMsg(null);
                      }}
                      activeOpacity={0.75}
                      hitSlop={6}
                    >
                      <Text style={styles.clearSelectionText}>Sıfırla</Text>
                    </TouchableOpacity>
                  ) : null}

                  <View
                    style={[
                      styles.muscleCountBadge,
                      priorityMuscles.length === 3 && styles.muscleCountBadgeFull,
                    ]}
                  >
                    <View style={styles.countDotsRow}>
                      {[0, 1, 2].map((dotIdx) => (
                        <View
                          key={dotIdx}
                          style={[
                            styles.countDot,
                            dotIdx < priorityMuscles.length &&
                              (priorityMuscles.length === 3
                                ? styles.countDotFull
                                : styles.countDotActive),
                          ]}
                        />
                      ))}
                    </View>
                    <Text
                      style={[
                        styles.muscleCountText,
                        priorityMuscles.length === 3 && styles.muscleCountTextFull,
                      ]}
                    >
                      {priorityMuscles.length}/3
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.presetCapsule}>
                {ONBOARDING_MUSCLE_PRESETS.map((preset) => {
                  const isActivePreset =
                    preset.muscles.length === priorityMuscles.length &&
                    preset.muscles.every((m) => priorityMuscles.includes(m));
                  return (
                    <Pressable
                      key={preset.id}
                      onPress={() => handleApplyPreset(preset.muscles)}
                      style={[
                        styles.presetSegmentBtn,
                        isActivePreset && {
                          backgroundColor: preset.tintBg,
                          borderColor: preset.accent,
                        },
                      ]}
                    >
                      <View style={styles.presetTitleRow}>
                        {isActivePreset ? (
                          <View
                            style={[
                              styles.presetActiveDot,
                              { backgroundColor: preset.accent },
                            ]}
                          />
                        ) : null}
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.presetSegmentTitle,
                            isActivePreset && { color: preset.accent },
                          ]}
                        >
                          {preset.title}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {/* İnce Merkez Ayraç */}
              <View style={styles.pyramidDividerRow}>
                <View style={styles.pyramidDividerLine} />
                <Text style={styles.pyramidDividerLabel}>ODAK PİRAMİDİ</Text>
                <View style={styles.pyramidDividerLine} />
              </View>

              {/* Ekran Ortasında Kas Piramidi */}
              <View style={styles.pyramidContainer}>
                {ONBOARDING_MUSCLE_PYRAMID_ROWS.map((row, rowIdx) => (
                  <View key={rowIdx} style={styles.pyramidRow}>
                    {row.map((muscle) => {
                      const active = priorityMuscles.includes(muscle.id);
                      const dimmed = !active && priorityMuscles.length >= 3;
                      return (
                        <Pressable
                          key={muscle.id}
                          onPress={() => handleToggleMuscle(muscle.id)}
                          style={[
                            styles.pyramidPill,
                            active && styles.pyramidPillActive,
                            dimmed && styles.pyramidPillDimmed,
                          ]}
                        >
                          {active ? <View style={styles.pyramidPillDot} /> : null}
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.pyramidPillText,
                              active && styles.pyramidPillTextActive,
                            ]}
                          >
                            {muscle.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>

              {/* Alt Seçim Özeti */}
              <View style={styles.selectedSummaryBox}>
                {priorityMuscles.length > 0 ? (
                  <Text style={styles.selectedSummaryText}>
                    {priorityMuscles
                      .map((id) => ONBOARDING_MUSCLE_LABELS[id] ?? id)
                      .join('  ·  ')}
                  </Text>
                ) : (
                  <Text style={styles.selectedSummaryEmpty}>
                    En fazla 3 odak kas noktası seçebilirsin
                  </Text>
                )}
              </View>
            </View>
          ) : null}

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>

      {/* Sabit Alt Devam Et / Tamamla Butonu */}
      <View style={styles.bottomDock}>
        <TouchableOpacity
          onPress={step < TOTAL_STEPS ? () => goToStep(step + 1, 1) : handleCompleteOnboarding}
          disabled={isSaving}
          activeOpacity={0.85}
          style={[styles.pillPrimaryBtn, isSaving && styles.pillPrimaryBtnDisabled]}
        >
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <View style={styles.btnSideSpacer} />
              <Text style={styles.pillPrimaryBtnText}>
                {step < TOTAL_STEPS ? 'Devam Et' : 'Profilimi Oluştur'}
              </Text>
              <View style={styles.btnArrowWrap}>
                <ArrowRightIcon color="#FFFFFF" size={19} />
              </View>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#080B14',
  },
  welcomeContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  welcomeBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  welcomeTitle: {
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: 12,
  },
  welcomeTitleWhite: {
    color: '#F8FAFC',
  },
  welcomeTitleAccent: {
    color: '#C084FC',
  },
  welcomeSubtitle: {
    fontSize: 15,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 12,
  },
  topHeader: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    alignItems: 'center',
  },
  stepFraction: {
    fontSize: 14,
    fontWeight: '800',
    color: '#C084FC',
    marginBottom: 10,
    letterSpacing: 0.4,
  },
  progressRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#101524',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBackPlaceholder: {
    width: 34,
    height: 34,
  },
  segmentsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 5,
    borderRadius: 999,
    backgroundColor: '#1B2336',
  },
  progressSegmentCompleted: {
    backgroundColor: 'rgba(192, 132, 252, 0.48)',
  },
  progressSegmentActive: {
    backgroundColor: '#C084FC',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  stepInner: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 27,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    lineHeight: 20,
    marginBottom: 26,
  },

  /* Adım 1: Cinsiyet */
  genderRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 8,
  },
  genderCard: {
    flex: 1,
    backgroundColor: '#101524',
    borderRadius: 20,
    padding: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  genderCardMaleSelected: {
    borderColor: '#C084FC',
    backgroundColor: 'rgba(139, 92, 246, 0.10)',
  },
  genderCardFemaleSelected: {
    borderColor: '#F472B6',
    backgroundColor: 'rgba(236, 72, 153, 0.10)',
  },
  genderCheckRow: {
    width: '100%',
    alignItems: 'flex-end',
    marginBottom: 8,
  },
  genderLabel: {
    fontSize: 17,
    fontWeight: '800',
    color: '#CBD5E1',
    marginTop: 12,
    marginBottom: 4,
  },
  genderLabelMaleActive: {
    color: '#C084FC',
  },
  genderLabelFemaleActive: {
    color: '#F472B6',
  },

  /* Cetvel Adımları (Yaş / Kilo / Boy) */
  centeredRulerStep: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  unitTogglePill: {
    flexDirection: 'row',
    backgroundColor: '#101524',
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 28,
    width: 220,
  },
  unitToggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitToggleBtnActive: {
    backgroundColor: '#8B5CF6',
  },
  unitToggleText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#94A3B8',
  },
  unitToggleTextActive: {
    color: '#FFFFFF',
  },
  bmiPill: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#101524',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  bmiMuted: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '600',
  },
  bmiValue: {
    fontSize: 13.5,
    fontWeight: '800',
  },

  /* Radyo Seçim Kartları (Seviye & Hedef) */
  optionsStack: {
    gap: 12,
  },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    backgroundColor: '#101524',
    borderWidth: 1.4,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 18,
    padding: 16,
  },
  radioCardSelected: {
    borderColor: '#C084FC',
    backgroundColor: 'rgba(139, 92, 246, 0.10)',
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(192, 132, 252, 0.50)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioOuterSelected: {
    borderColor: '#C084FC',
  },
  radioOuterFemaleSelected: {
    borderColor: '#F472B6',
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: '#C084FC',
  },
  radioInnerFemale: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    backgroundColor: '#F472B6',
  },
  radioCardBody: {
    flex: 1,
  },
  radioCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  radioCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F8FAFC',
    flex: 1,
  },
  radioCardTitleSelected: {
    color: '#C084FC',
  },
  levelBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  levelBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  radioCardDesc: {
    fontSize: 12.5,
    color: '#94A3B8',
    lineHeight: 18,
  },

  /* Haftalık Gün Seçici */
  daysCard: {
    marginTop: 6,
    backgroundColor: '#0E1322',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
  },
  daysHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  daysTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  daysValueBadge: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#C084FC',
  },
  daysButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dayChip: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#141B30',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChipActive: {
    backgroundColor: '#8B5CF6',
    borderColor: '#C084FC',
  },
  dayChipText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#94A3B8',
  },
  dayChipTextActive: {
    color: '#FFFFFF',
  },

  /* Adım 7: Odak Kaslar (Piramit Tasarımı) */
  musclesStepWrap: {
    flex: 1,
    justifyContent: 'space-between',
    paddingBottom: 6,
  },
  presetsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionSubheading: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.2,
  },
  presetsRightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clearSelectionText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#94A3B8',
  },
  muscleCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  muscleCountBadgeFull: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderColor: 'rgba(52, 211, 153, 0.45)',
  },
  countDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(148, 163, 184, 0.30)',
  },
  countDotActive: {
    backgroundColor: '#C084FC',
  },
  countDotFull: {
    backgroundColor: '#34D399',
  },
  muscleCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#C084FC',
  },
  muscleCountTextFull: {
    color: '#34D399',
  },
  presetCapsule: {
    flexDirection: 'row',
    backgroundColor: '#0D1220',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 4,
    gap: 4,
  },
  presetSegmentBtn: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  presetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  presetActiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  presetSegmentTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.1,
  },
  pyramidDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    marginBottom: 14,
  },
  pyramidDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  pyramidDividerLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1.4,
  },
  pyramidContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  pyramidRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  pyramidPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0F1526',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 13,
  },
  pyramidPillActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.24)',
    borderColor: '#C084FC',
  },
  pyramidPillDimmed: {
    opacity: 0.45,
  },
  pyramidPillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#C084FC',
  },
  pyramidPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  pyramidPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  selectedSummaryBox: {
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#0E1322',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedSummaryText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#C084FC',
    textAlign: 'center',
  },
  selectedSummaryEmpty: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
  },

  errorBox: {
    marginTop: 18,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
  },
  errorText: {
    color: '#FB7185',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },

  bottomDock: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 18,
    backgroundColor: '#080B14',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  pillPrimaryBtn: {
    height: 56,
    borderRadius: 999,
    backgroundColor: '#8B5CF6',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.55)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
  },
  pillPrimaryBtnDisabled: {
    opacity: 0.7,
  },
  pillPrimaryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  btnSideSpacer: {
    width: 24,
  },
  btnArrowWrap: {
    width: 24,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
