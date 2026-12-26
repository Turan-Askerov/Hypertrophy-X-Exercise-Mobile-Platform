import React, { useCallback, useDeferredValue, useMemo, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DailyInputForm } from '@/components/nutrition/daily-input-form';
import { NutriCalendarModal } from '@/components/nutrition/nutri-calendar-modal';
import { NutritionStatsSection } from '@/components/nutrition/nutrition-stats-section';
import {
  CalorieSemiCircleGauge,
  ChevronDownIcon,
  LightningIcon,
  SemiCircleGauge,
  SmoothValueText,
  colors,
} from '@/components/nutrition/nutrition-theme';
import { WeekStripPager } from '@/components/nutrition/week-strip-pager';
import { NutritionSaveSuccessModal } from '@/components/ui/alert-panels';
import { useNutrition } from '@/hooks/use-nutrition';
import { useUser } from '@/hooks/use-user';
import { resolveNutritionMinDateIso } from '@/lib/calendar-months';
import {
  EMPTY_NUTRITION_LOG,
  MAX_MACRO_LIMITS,
  calculateNutritionStreak,
  calculateNutritionTargets,
  formatHeaderDate,
  formatNumberTR,
  getTodayIsoString,
} from '@/lib/nutrition';
import { useFeedback } from '@/providers/feedback-provider';

export default function NutritionScreen() {
  const { width: windowWidth } = useWindowDimensions();
  const { user } = useUser();
  const { showErrorNotice } = useFeedback();
  const { todayLog, logsByDate: logMap, isSaving, saveLog } = useNutrition();

  const todayIso = useMemo(() => getTodayIsoString(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const deferredSelectedDate = useDeferredValue(selectedDate);
  const [saveTrigger, setSaveTrigger] = useState(0);
  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);
  const [saveSuccessModal, setSaveSuccessModal] = useState<{
    visible: boolean;
    isUpdating: boolean;
    dateIso: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    notes: string;
  }>({
    visible: false,
    isUpdating: false,
    dateIso: todayIso,
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    notes: '',
  });

  // Hedef Değerler (Kullanıcı verilerine göre BMR / TDEE hesabı)
  const targets = useMemo(() => calculateNutritionTargets(user), [user]);

  // Takvim ve hafta şeridi alt sınırı: kayıt tarihi veya en eski beslenme kaydı
  const nutritionMinDateIso = useMemo(
    () => resolveNutritionMinDateIso(user?.created_at, logMap.keys(), todayIso),
    [user?.created_at, logMap, todayIso]
  );

  // Gerçek ardışık beslenme gün serisi
  const nutritionStreak = useMemo(
    () => calculateNutritionStreak(logMap, todayIso),
    [logMap, todayIso]
  );

  // Seçili tarihe ait mevcut log (Bellekteki O(1) haritadan anında okunur)
  const activeLog = useMemo(() => {
    const raw = selectedDate === todayIso ? todayLog : logMap.get(selectedDate);
    if (!raw) {
      return EMPTY_NUTRITION_LOG;
    }
    return {
      calories: Math.min(MAX_MACRO_LIMITS.calories, Math.max(0, raw.calories || 0)),
      protein: Math.min(MAX_MACRO_LIMITS.protein, Math.max(0, raw.protein || 0)),
      carbs: Math.min(MAX_MACRO_LIMITS.carbs, Math.max(0, raw.carbs || 0)),
      fat: Math.min(MAX_MACRO_LIMITS.fat, Math.max(0, raw.fat || 0)),
      notes: raw.notes || '',
    };
  }, [selectedDate, todayIso, todayLog, logMap]);

  // Canlı form taslağı
  const [draftLog, setDraftLog] = useState<{
    date: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  } | null>(null);

  const activeDraft = draftLog && draftLog.date === selectedDate ? draftLog : null;

  const handleDraftChange = useCallback(
    (draft: { calories: number; protein: number; carbs: number; fat: number }) => {
      setDraftLog({ date: selectedDate, ...draft });
    },
    [selectedDate]
  );

  const currentCalories = activeDraft ? activeDraft.calories : activeLog.calories || 0;
  const currentProtein = activeDraft ? activeDraft.protein : activeLog.protein || 0;
  const currentCarbs = activeDraft ? activeDraft.carbs : activeLog.carbs || 0;
  const currentFat = activeDraft ? activeDraft.fat : activeLog.fat || 0;

  const caloriesLeft = targets.calories - currentCalories;
  const fatRemaining = targets.fat - currentFat;
  const carbsRemaining = targets.carbs - currentCarbs;
  const proteinRemaining = targets.protein - currentProtein;

  const carbsPercent =
    targets.carbs > 0
      ? Math.min(100, Math.max(0, Math.round((currentCarbs / targets.carbs) * 100)))
      : 0;

  const fatPercent =
    targets.fat > 0
      ? Math.min(100, Math.max(0, Math.round((currentFat / targets.fat) * 100)))
      : 0;

  const proteinPercent =
    targets.protein > 0
      ? Math.min(100, Math.max(0, Math.round((currentProtein / targets.protein) * 100)))
      : 0;

  const caloriePercent =
    targets.calories > 0
      ? Math.min(100, Math.max(0, Math.round((currentCalories / targets.calories) * 100)))
      : 0;

  const handleSelectWeekday = useCallback((dateStr: string) => {
    setDraftLog(null);
    setSelectedDate(dateStr);
  }, []);

  const handleSavePress = useCallback(
    async (formData: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      notes: string;
    }) => {
      setSaveTrigger((prev) => prev + 1);

      const safeCalories = Math.min(MAX_MACRO_LIMITS.calories, Math.max(0, formData.calories));
      const safeProtein = Math.min(MAX_MACRO_LIMITS.protein, Math.max(0, formData.protein));
      const safeCarbs = Math.min(MAX_MACRO_LIMITS.carbs, Math.max(0, formData.carbs));
      const safeFat = Math.min(MAX_MACRO_LIMITS.fat, Math.max(0, formData.fat));
      const cleanNotes = formData.notes.trim();
      const wasExistingLog =
        activeLog.calories > 0 ||
        activeLog.protein > 0 ||
        activeLog.carbs > 0 ||
        activeLog.fat > 0 ||
        (activeLog.notes || '').trim().length > 0;

      try {
        await saveLog({
          log_date: selectedDate,
          calories: safeCalories,
          protein: safeProtein,
          carbs: safeCarbs,
          fat: safeFat,
          notes: cleanNotes,
        });
        Keyboard.dismiss();
        setDraftLog(null);
        setSaveSuccessModal({
          visible: true,
          isUpdating: wasExistingLog,
          dateIso: selectedDate,
          calories: safeCalories,
          protein: safeProtein,
          carbs: safeCarbs,
          fat: safeFat,
          notes: cleanNotes,
        });
      } catch (err: unknown) {
        showErrorNotice(err, {
          title: 'Beslenme Kaydedilemedi',
          fallbackMessage:
            'Günlük beslenme verilerin kaydedilirken bir sorun oluştu. Bağlantını kontrol edip tekrar dene.',
        });
      }
    },
    [selectedDate, saveLog, activeLog, showErrorNotice]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ─── 1. Header: Bugün ▾ & Gerçek Seri Rozeti ⚡ ─── */}
          <View style={styles.topHeader}>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.7}
              hitSlop={8}
            >
              <Text style={styles.dropdownTitle}>
                {formatHeaderDate(selectedDate, todayIso)}
              </Text>
              <ChevronDownIcon size={18} color={colors.text} />
            </TouchableOpacity>

            <View style={styles.streakBadge}>
              <Text style={styles.streakNumber}>{nutritionStreak}</Text>
              <LightningIcon size={14} color="#F59E0B" />
            </View>
          </View>

          {/* ─── 2. Hafta Günleri Çubuğu (Sabit İndeksli Sanallaştırılmış Pager) ─── */}
          <WeekStripPager
            selectedDate={selectedDate}
            todayIso={todayIso}
            minDateIso={nutritionMinDateIso}
            logMap={logMap}
            minCalories={targets.minCalories}
            estimatedWidth={Math.max(280, Math.floor(windowWidth - 32))}
            onSelectDate={handleSelectWeekday}
          />

          {/* ─── 3. Kalori Kartı ─── */}
          <View style={styles.topCalorieCard}>
            <View style={styles.calCardLeft}>
              <SmoothValueText
                value={formatNumberTR(Math.abs(caloriesLeft))}
                style={styles.calCardBigNumber}
              />
              <View style={styles.calCardLabelRow}>
                <Text style={styles.calCardLabel}>
                  {caloriesLeft >= 0 ? 'Kalan kalori' : 'Kalori aşıldı'}
                </Text>
                <Text style={styles.calCardSelector}> ↕</Text>
              </View>
              <Text style={styles.calCardMeta} numberOfLines={1} ellipsizeMode="tail">
                Hedef: {formatNumberTR(targets.calories)} · Alınan:{' '}
                {formatNumberTR(currentCalories)} kcal
              </Text>
            </View>
            <View style={styles.calCardRight}>
              <CalorieSemiCircleGauge percent={caloriePercent} saveTrigger={saveTrigger} />
            </View>
          </View>

          {/* ─── 4. Makro Hedefleri Kartı (Animasyonlu SVG Yay Göstergeleri) ─── */}
          <View style={styles.macroGoalsCard}>
            <Text style={styles.macroGoalsTitle}>Makro hedefleri</Text>
            <View style={styles.macroGaugesRow}>
              <View style={styles.macroGaugeCol}>
                <SemiCircleGauge
                  percent={fatPercent}
                  color={colors.cyan}
                  amountText={
                    fatRemaining >= 0 ? `${fatRemaining}g` : `${Math.abs(fatRemaining)}g`
                  }
                  statusText={fatRemaining >= 0 ? 'kaldı' : 'aşıldı'}
                  saveTrigger={saveTrigger}
                />
                <Text style={[styles.macroGaugeLabel, { color: colors.cyan }]}>Yağ</Text>
              </View>

              <View style={styles.macroGaugeCol}>
                <SemiCircleGauge
                  percent={carbsPercent}
                  color={colors.orange}
                  amountText={
                    carbsRemaining >= 0 ? `${carbsRemaining}g` : `${Math.abs(carbsRemaining)}g`
                  }
                  statusText={carbsRemaining >= 0 ? 'kaldı' : 'aşıldı'}
                  saveTrigger={saveTrigger}
                />
                <Text style={[styles.macroGaugeLabel, { color: colors.orange }]}>
                  Karbohidrat
                </Text>
              </View>

              <View style={styles.macroGaugeCol}>
                <SemiCircleGauge
                  percent={proteinPercent}
                  color={colors.rose}
                  amountText={
                    proteinRemaining >= 0
                      ? `${proteinRemaining}g`
                      : `${Math.abs(proteinRemaining)}g`
                  }
                  statusText={proteinRemaining >= 0 ? 'kaldı' : 'aşıldı'}
                  saveTrigger={saveTrigger}
                />
                <Text style={[styles.macroGaugeLabel, { color: colors.rose }]}>Protein</Text>
              </View>
            </View>
          </View>

          {/* ─── 5. "Bugün Ne Yedin?" Veri Giriş Formu ─── */}
          <DailyInputForm
            selectedDate={selectedDate}
            initialLog={activeLog}
            targets={targets}
            onDraftChange={handleDraftChange}
            onSave={handleSavePress}
            isSaving={isSaving}
          />

          {/* ─── 6. Beslenme İstatistikleri (Ertelenmiş & Memoize Alt Kart) ─── */}
          <NutritionStatsSection
            selectedDate={deferredSelectedDate}
            todayIso={todayIso}
            minDateIso={nutritionMinDateIso}
            logMap={logMap}
            onSelectDateFromBar={handleSelectWeekday}
          />
        </ScrollView>

        {showDatePicker && (
          <NutriCalendarModal
            visible={showDatePicker}
            selectedDate={selectedDate}
            todayIso={todayIso}
            minDateIso={nutritionMinDateIso}
            logMap={logMap}
            minCalories={targets.minCalories}
            onSelect={(newDate) => {
              setDraftLog(null);
              setSelectedDate(newDate);
            }}
            onClose={() => setShowDatePicker(false)}
          />
        )}

        {saveSuccessModal.visible && (
          <NutritionSaveSuccessModal
            visible={saveSuccessModal.visible}
            isUpdating={saveSuccessModal.isUpdating}
            dateIso={saveSuccessModal.dateIso}
            calories={saveSuccessModal.calories}
            protein={saveSuccessModal.protein}
            carbs={saveSuccessModal.carbs}
            fat={saveSuccessModal.fat}
            notes={saveSuccessModal.notes}
            onClose={() => setSaveSuccessModal((prev) => ({ ...prev, visible: false }))}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 12,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dropdownTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.5,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  streakNumber: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  topCalorieCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingVertical: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  calCardLeft: {
    flex: 1,
    marginRight: 8,
    minWidth: 0,
  },
  calCardBigNumber: {
    fontSize: 34,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.5,
  },
  calCardLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 6,
  },
  calCardLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.muted,
  },
  calCardSelector: {
    fontSize: 12,
    color: colors.muted,
  },
  calCardMeta: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textDim,
    letterSpacing: -0.2,
  },
  calCardRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  macroGoalsCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: 16,
    marginBottom: 12,
  },
  macroGoalsTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 14,
  },
  macroGaugesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  macroGaugeCol: {
    alignItems: 'center',
    flex: 1,
  },
  macroGaugeLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
    textAlign: 'center',
  },
});
