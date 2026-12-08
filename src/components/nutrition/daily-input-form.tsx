import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import {
  DropletIcon,
  FlameIcon,
  MiniMacroProgressRing,
  MuscleIcon,
  PencilIcon,
  SaveIcon,
  SmoothValueText,
  TrashIcon,
  WheatIcon,
} from '@/components/nutrition/nutrition-theme';
import { MAX_MACRO_LIMITS, formatNumberTR } from '@/lib/nutrition';
import { useFeedback } from '@/providers/feedback-provider';

export type DailyInputFormProps = {
  selectedDate: string;
  initialLog: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    notes?: string;
  };
  targets?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  onDraftChange: (draft: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }) => void;
  onSave: (data: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    notes: string;
  }) => void;
  isSaving: boolean;
};

/**
 * Günlük makro ve not giriş formu (canlı kalori hesabı ve doğrulama).
 */
export const DailyInputForm = React.memo(function DailyInputForm({
  selectedDate,
  initialLog,
  targets,
  onDraftChange,
  onSave,
  isSaving,
}: DailyInputFormProps) {
  const { showToast } = useFeedback();
  const [localDraft, setLocalDraft] = useState<{
    date: string;
    protein: string;
    carbs: string;
    fat: string;
    notes: string;
  } | null>(null);

  const [focusedState, setFocusedState] = useState<{
    date: string;
    key: 'p' | 'c' | 'f';
  } | null>(null);
  const proteinInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const carbsInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const fatInputRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const activeFields =
    localDraft && localDraft.date === selectedDate
      ? localDraft
      : {
          protein:
            initialLog.protein > 0
              ? String(Math.min(MAX_MACRO_LIMITS.protein, initialLog.protein))
              : '',
          carbs:
            initialLog.carbs > 0
              ? String(Math.min(MAX_MACRO_LIMITS.carbs, initialLog.carbs))
              : '',
          fat:
            initialLog.fat > 0
              ? String(Math.min(MAX_MACRO_LIMITS.fat, initialLog.fat))
              : '',
          notes: initialLog.notes || '',
        };
  const { protein, carbs, fat, notes } = activeFields;
  const focusedMacro =
    focusedState && focusedState.date === selectedDate ? focusedState.key : null;

  const setFocusedMacro = useCallback(
    (key: 'p' | 'c' | 'f' | null) => {
      setFocusedState(key ? { date: selectedDate, key } : null);
    },
    [selectedDate]
  );

  const targetProtein = targets?.protein || 160;
  const targetCarbs = targets?.carbs || 280;
  const targetFat = targets?.fat || 72;

  const pNum = Math.min(MAX_MACRO_LIMITS.protein, Number(protein) || 0);
  const cNum = Math.min(MAX_MACRO_LIMITS.carbs, Number(carbs) || 0);
  const fNum = Math.min(MAX_MACRO_LIMITS.fat, Number(fat) || 0);
  const hasAnyInput = pNum > 0 || cNum > 0 || fNum > 0 || notes.trim().length > 0;

  const calculatedCalories = useMemo(() => {
    if (pNum === 0 && cNum === 0 && fNum === 0) {
      return initialLog.calories > 0
        ? Math.min(MAX_MACRO_LIMITS.calories, initialLog.calories)
        : 0;
    }
    return Math.min(
      MAX_MACRO_LIMITS.calories,
      Math.round(pNum * 4 + cNum * 4 + fNum * 9)
    );
  }, [pNum, cNum, fNum, initialLog.calories]);

  const proteinPercent = targetProtein > 0 ? (pNum / targetProtein) * 100 : 0;
  const carbsPercent = targetCarbs > 0 ? (cNum / targetCarbs) * 100 : 0;
  const fatPercent = targetFat > 0 ? (fNum / targetFat) * 100 : 0;

  const handleMacroChange = (type: 'p' | 'c' | 'f', val: string) => {
    const cleanVal = val.replace(/[^0-9]/g, '');
    let numVal = cleanVal === '' ? 0 : Number(cleanVal);

    const maxLimit =
      type === 'p'
        ? MAX_MACRO_LIMITS.protein
        : type === 'c'
        ? MAX_MACRO_LIMITS.carbs
        : MAX_MACRO_LIMITS.fat;

    if (numVal > maxLimit) {
      numVal = maxLimit;
    }

    const finalStr = cleanVal === '' ? '' : String(numVal);

    const nextP = type === 'p' ? finalStr : protein;
    const nextC = type === 'c' ? finalStr : carbs;
    const nextF = type === 'f' ? finalStr : fat;
    setLocalDraft({
      date: selectedDate,
      protein: nextP,
      carbs: nextC,
      fat: nextF,
      notes,
    });

    const nextPNum = Math.min(MAX_MACRO_LIMITS.protein, Number(nextP) || 0);
    const nextCNum = Math.min(MAX_MACRO_LIMITS.carbs, Number(nextC) || 0);
    const nextFNum = Math.min(MAX_MACRO_LIMITS.fat, Number(nextF) || 0);
    const cal = Math.min(
      MAX_MACRO_LIMITS.calories,
      Math.round(nextPNum * 4 + nextCNum * 4 + nextFNum * 9)
    );

    onDraftChange({
      protein: nextPNum,
      carbs: nextCNum,
      fat: nextFNum,
      calories: cal,
    });
  };

  const handleNotesChange = (text: string) => {
    setLocalDraft({
      date: selectedDate,
      protein,
      carbs,
      fat,
      notes: text,
    });
  };

  const handleClear = () => {
    setLocalDraft({
      date: selectedDate,
      protein: '',
      carbs: '',
      fat: '',
      notes: '',
    });
    onDraftChange({
      protein: 0,
      carbs: 0,
      fat: 0,
      calories: 0,
    });
  };

  const handleSavePress = () => {
    if (
      calculatedCalories === 0 &&
      pNum === 0 &&
      cNum === 0 &&
      fNum === 0 &&
      !notes.trim()
    ) {
      showToast({
        tone: 'warning',
        title: 'Eksik Bilgi',
        message: 'Lütfen en az bir makro değeri girin.',
      });
      return;
    }

    setLocalDraft(null);
    onSave({
      calories: calculatedCalories,
      protein: pNum,
      carbs: cNum,
      fat: fNum,
      notes: notes.trim(),
    });
  };

  return (
    <View style={styles.modernInputCard}>
      <View style={styles.inputCardHeader}>
        <View style={styles.inputCardTitleGroup}>
          <Text style={styles.inputCardHeaderTitle}>Bugün ne yedin?</Text>
          <Text style={styles.inputCardSubtitle}>
            Makroları gir, kalori otomatik hesaplansın
          </Text>
        </View>

        <View style={styles.topCalBadge}>
          <Text style={styles.topCalLabel}>TOPLAM</Text>
          <View style={styles.topCalRow}>
            <FlameIcon size={18} color="#C084FC" />
            <SmoothValueText
              value={formatNumberTR(calculatedCalories)}
              style={styles.topCalValue}
            />
            <Text style={styles.topCalUnit}>kcal</Text>
          </View>
        </View>
      </View>

      <View style={styles.macroCardsRow}>
        {/* 1. YAĞ KARTI */}
        <View style={[styles.macroCard, styles.macroCardFat]}>
          <TouchableOpacity
            style={styles.macroCardHeader}
            activeOpacity={0.8}
            onPress={() => setFocusedMacro('f')}
          >
            <View style={styles.macroCardTitleGroup}>
              <View style={[styles.macroBadge, { backgroundColor: 'rgba(6, 182, 212, 0.2)' }]}>
                <DropletIcon size={11} color="#38BDF8" />
              </View>
              <Text numberOfLines={1} style={[styles.macroCardLabel, { color: '#38BDF8' }]}>
                YAĞ
              </Text>
            </View>
            <MiniMacroProgressRing percent={fatPercent} color="#38BDF8" size={22} />
          </TouchableOpacity>

          {focusedMacro === 'f' ? (
            <View style={[styles.macroValueDisplayRow, { borderColor: '#38BDF8' }]}>
              <TextInput
                ref={fatInputRef}
                style={styles.macroValueBigInput}
                value={fat}
                onChangeText={(v) => handleMacroChange('f', v)}
                onBlur={() => setFocusedMacro(null)}
                keyboardType="numeric"
                maxLength={4}
                placeholder="0"
                placeholderTextColor="#64748B"
                autoFocus
                selectTextOnFocus
              />
              <Text style={styles.macroValueUnitText}>g</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.macroValueDisplayRow}
              activeOpacity={0.75}
              onPress={() => setFocusedMacro('f')}
            >
              <SmoothValueText
                value={fat !== '' ? fat : '0'}
                style={styles.macroValueBigText}
              />
              <Text style={styles.macroValueUnitText}>g</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 2. KARB KARTI */}
        <View style={[styles.macroCard, styles.macroCardCarbs]}>
          <TouchableOpacity
            style={styles.macroCardHeader}
            activeOpacity={0.8}
            onPress={() => setFocusedMacro('c')}
          >
            <View style={styles.macroCardTitleGroup}>
              <View style={[styles.macroBadge, { backgroundColor: 'rgba(245, 158, 11, 0.2)' }]}>
                <WheatIcon size={11} color="#FBBF24" />
              </View>
              <Text numberOfLines={1} style={[styles.macroCardLabel, { color: '#FBBF24' }]}>
                KARB
              </Text>
            </View>
            <MiniMacroProgressRing percent={carbsPercent} color="#FBBF24" size={22} />
          </TouchableOpacity>

          {focusedMacro === 'c' ? (
            <View style={[styles.macroValueDisplayRow, { borderColor: '#FBBF24' }]}>
              <TextInput
                ref={carbsInputRef}
                style={styles.macroValueBigInput}
                value={carbs}
                onChangeText={(v) => handleMacroChange('c', v)}
                onBlur={() => setFocusedMacro(null)}
                keyboardType="numeric"
                maxLength={4}
                placeholder="0"
                placeholderTextColor="#64748B"
                autoFocus
                selectTextOnFocus
              />
              <Text style={styles.macroValueUnitText}>g</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.macroValueDisplayRow}
              activeOpacity={0.75}
              onPress={() => setFocusedMacro('c')}
            >
              <SmoothValueText
                value={carbs !== '' ? carbs : '0'}
                style={styles.macroValueBigText}
              />
              <Text style={styles.macroValueUnitText}>g</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 3. PROTEİN KARTI */}
        <View style={[styles.macroCard, styles.macroCardProtein]}>
          <TouchableOpacity
            style={styles.macroCardHeader}
            activeOpacity={0.8}
            onPress={() => setFocusedMacro('p')}
          >
            <View style={styles.macroCardTitleGroup}>
              <View style={[styles.macroBadge, { backgroundColor: 'rgba(244, 63, 94, 0.2)' }]}>
                <MuscleIcon size={11} color="#FB7185" />
              </View>
              <Text numberOfLines={1} style={[styles.macroCardLabel, { color: '#FB7185' }]}>
                PROTEİN
              </Text>
            </View>
            <MiniMacroProgressRing percent={proteinPercent} color="#FB7185" size={22} />
          </TouchableOpacity>

          {focusedMacro === 'p' ? (
            <View style={[styles.macroValueDisplayRow, { borderColor: '#FB7185' }]}>
              <TextInput
                ref={proteinInputRef}
                style={styles.macroValueBigInput}
                value={protein}
                onChangeText={(v) => handleMacroChange('p', v)}
                onBlur={() => setFocusedMacro(null)}
                keyboardType="numeric"
                maxLength={4}
                placeholder="0"
                placeholderTextColor="#64748B"
                autoFocus
                selectTextOnFocus
              />
              <Text style={styles.macroValueUnitText}>g</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.macroValueDisplayRow}
              activeOpacity={0.75}
              onPress={() => setFocusedMacro('p')}
            >
              <SmoothValueText
                value={protein !== '' ? protein : '0'}
                style={styles.macroValueBigText}
              />
              <Text style={styles.macroValueUnitText}>g</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.notesSectionWrapper}>
        <Text style={styles.notesSectionLabel}>NOTLAR</Text>
        <View style={styles.notesInputContainer}>
          <PencilIcon size={16} color="#64748B" />
          <TextInput
            style={styles.notesTextInput}
            placeholder="Bugün hakkında eklemek istediğin notlar..."
            placeholderTextColor="#64748B"
            value={notes}
            onChangeText={handleNotesChange}
          />
        </View>
      </View>

      <View style={styles.actionButtonsRow}>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.clearBtn,
            !hasAnyInput && { opacity: 0.34 },
            pressed && hasAnyInput && { opacity: 0.78 },
          ]}
          onPress={handleClear}
          disabled={!hasAnyInput}
        >
          <TrashIcon size={16} color="#FB7185" />
          <Text style={styles.clearBtnText}>Temizle</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.saveBtnGreen,
            (!hasAnyInput || isSaving) && { opacity: 0.34 },
            pressed && hasAnyInput && !isSaving && { opacity: 0.78 },
          ]}
          onPress={handleSavePress}
          disabled={!hasAnyInput || isSaving}
        >
          <SaveIcon size={16} color="#10B981" />
          <Text style={styles.saveBtnGreenText}>
            {isSaving ? 'Kaydediliyor...' : 'Kaydet'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  modernInputCard: {
    backgroundColor: '#0B101E',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(99, 102, 241, 0.22)',
    padding: 13,
    marginBottom: 16,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 3,
  },
  inputCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  inputCardTitleGroup: {
    flex: 1,
    marginRight: 8,
    minWidth: 140,
  },
  inputCardHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.3,
  },
  inputCardSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 2,
  },
  topCalBadge: {
    backgroundColor: 'rgba(23, 18, 48, 0.85)',
    borderWidth: 1.5,
    borderColor: 'rgba(168, 85, 247, 0.45)',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
    minWidth: 92,
    maxWidth: 145,
    flexShrink: 0,
  },
  topCalLabel: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: 1.2,
    textAlign: 'center',
    marginBottom: 1,
  },
  topCalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  topCalValue: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
    maxWidth: 75,
  },
  topCalUnit: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C084FC',
  },
  macroCardsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 13,
  },
  macroCard: {
    flex: 1,
    backgroundColor: '#0E1424',
    borderRadius: 14,
    borderWidth: 1.2,
    paddingHorizontal: 8,
    paddingVertical: 8,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  macroCardProtein: {
    borderColor: 'rgba(244, 63, 94, 0.45)',
  },
  macroCardCarbs: {
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  macroCardFat: {
    borderColor: 'rgba(6, 182, 212, 0.45)',
  },
  macroCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  macroCardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  macroBadge: {
    width: 17,
    height: 17,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  macroCardLabel: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.1,
    flexShrink: 0,
  },
  macroValueDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginTop: 6,
    paddingVertical: 3,
    paddingHorizontal: 4,
    height: 32,
  },
  macroValueBigInput: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    paddingVertical: 0,
    paddingHorizontal: 0,
    margin: 0,
    textAlign: 'center',
    minWidth: 26,
  },
  macroValueBigText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 24,
  },
  macroValueUnitText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    marginLeft: 3,
  },
  notesSectionWrapper: {
    marginBottom: 13,
  },
  notesSectionLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 1.2,
    marginBottom: 5,
  },
  notesInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#101626',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    height: 42,
  },
  notesTextInput: {
    flex: 1,
    marginLeft: 7,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
    padding: 0,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 13,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  clearBtn: {
    backgroundColor: 'rgba(244, 63, 94, 0.08)',
    borderWidth: 1.2,
    borderColor: 'rgba(244, 63, 94, 0.35)',
  },
  clearBtnText: {
    color: '#FB7185',
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  saveBtnGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderWidth: 1.2,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  saveBtnGreenText: {
    color: '#10B981',
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
