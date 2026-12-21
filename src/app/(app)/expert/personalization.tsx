import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { TopNeonToast, type TopNeonToastTone } from '@/components/ui/top-neon-toast';
import { useAIMemory } from '@/hooks/use-ai-memory';
import {
  AI_MEMORY_CATEGORY_LABELS,
  AI_MEMORY_CATEGORY_OPTIONS,
} from '@/lib/ai-memory';
import type {
  AIAthleteProfile,
  AIMemoryCategory,
  AIMemoryItem,
} from '@/types/expert';

const C = {
  bg: '#080B14',
  surface: '#0C111E',
  card: '#101524',
  cardInner: '#0B0F1A',
  surfaceSoft: '#141B2E',
  border: 'rgba(255, 255, 255, 0.08)',
  borderSoft: 'rgba(255, 255, 255, 0.05)',
  text: '#F8FAFC',
  textSoft: '#E2E8F0',
  muted: '#94A3B8',
  dim: '#64748B',
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleBg: 'rgba(139, 92, 246, 0.16)',
  purpleBorder: 'rgba(139, 92, 246, 0.38)',
  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.36)',
  amber: '#F59E0B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.14)',
  amberBorder: 'rgba(245, 158, 11, 0.36)',
  info: '#38BDF8',
  infoBg: 'rgba(56, 189, 248, 0.14)',
  infoBorder: 'rgba(56, 189, 248, 0.34)',
  danger: '#EF4444',
  dangerLight: '#FCA5A5',
  dangerBg: 'rgba(239, 68, 68, 0.14)',
  dangerBorder: 'rgba(239, 68, 68, 0.34)',
} as const;

const TRAINING_TIME_OPTIONS = ['Sabah', 'Öğle', 'Akşam', 'Değişken'] as const;
const SESSION_DURATION_OPTIONS = ['45 dk', '60 dk', '75 dk', '90+ dk'] as const;
const SLEEP_TEMPO_OPTIONS = ['Düzenli (7-9 sa)', 'Yoğun / Az Uyku', 'Değişken'] as const;
const TRAINING_STYLE_OPTIONS = [
  'Ağır & Az Tekrar',
  'Dengeli (8-12)',
  'Yüksek Tekrar',
  'Makine Ağırlıklı',
  'Serbest Ağırlık',
] as const;

const INSTRUCTION_TEMPLATES = [
  {
    label: '+ 2.5 kg artış öner',
    text: 'Ağırlık artışlarını 2.5 kg adımlarla öner.',
  },
  {
    label: '+ Önce 2 cümle özet ver',
    text: 'Yanıtın başında 2 cümlelik net özet ver, ardından detayları göster.',
  },
  {
    label: '+ Hareket alternatifi yaz',
    text: 'Eksik veya zorlandığım bölgelerde alternatif hareket seçenekleri ekle.',
  },
  {
    label: '+ Set zorluğu tahmini ekle',
    text: 'Önerdiğin hareketlerde setleri tükenişe kaç tekrar kala bitireceğimi belirt.',
  },
] as const;

const CATEGORY_BADGE_COLORS: Record<
  AIMemoryCategory,
  { bg: string; border: string; text: string }
> = {
  form_reset: { bg: C.amberBg, border: C.amberBorder, text: C.amberLight },
  technique_note: { bg: C.infoBg, border: C.infoBorder, text: C.info },
  preference: { bg: C.purpleBg, border: C.purpleBorder, text: C.purpleLight },
  recovery_pattern: { bg: C.emeraldBg, border: C.emeraldBorder, text: C.emeraldLight },
  injury_context: { bg: C.dangerBg, border: C.dangerBorder, text: C.dangerLight },
  equipment_note: {
    bg: 'rgba(148, 163, 184, 0.14)',
    border: 'rgba(255, 255, 255, 0.14)',
    text: C.textSoft,
  },
};

function BackArrowIcon({ color = C.text, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 18l-6-6 6-6" />
    </Svg>
  );
}

function AthleteCardIcon({ color = C.info, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="8" r="3.5" strokeWidth={1.9} />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5"
      />
    </Svg>
  );
}

function InstructionsDocIcon({ color = C.emeraldLight, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M8 6h8M8 10h8M8 14h5M6 3h12a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2z"
      />
    </Svg>
  );
}

function MemorySparkIcon({ color = C.purpleLight, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="8.5" strokeWidth={1.7} strokeDasharray="3 3" />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M12 7l1.2 3.4L16.6 11.6l-3.4 1.2L12 16.2l-1.2-3.4-3.4-1.2 3.4-1.2L12 7z"
      />
    </Svg>
  );
}

function serializeProfile(p: AIAthleteProfile): string {
  return JSON.stringify({
    t: p.training_time,
    d: p.session_duration,
    s: p.sleep_tempo,
    st: [...p.training_styles].sort(),
  });
}

export default function PersonalizationAndMemoryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const initialTab = params.tab === 'memory' ? 'memory' : 'profile';

  const {
    settings,
    memories,
    isLoadingMemory,
    updateSettingsMutation,
    createMemoryMutation,
    updateMemoryMutation,
    deleteMemoryMutation,
    clearMemoriesMutation,
  } = useAIMemory();

  const [activeTab, setActiveTab] = useState<'profile' | 'memory'>(initialTab);
  const [lastRouteTab, setLastRouteTab] = useState<string | undefined>(params.tab);
  if (params.tab !== lastRouteTab) {
    setLastRouteTab(params.tab);
    setActiveTab(params.tab === 'memory' ? 'memory' : 'profile');
  }

  const reducedMotion = useReducedMotion();
  const prevTabRef = useRef<'profile' | 'memory'>(activeTab);
  const tabShiftX = useSharedValue(0);
  const tabOpacity = useSharedValue(1);

  useEffect(() => {
    if (prevTabRef.current === activeTab) return;
    const dir = activeTab === 'memory' ? 1 : -1;
    prevTabRef.current = activeTab;
    tabShiftX.set(reducedMotion ? 0 : dir * 14);
    tabOpacity.set(0);
    const shiftEasing = Easing.bezier(0.23, 1, 0.32, 1);
    tabShiftX.set(withTiming(0, { duration: 450, easing: shiftEasing }));
    tabOpacity.set(withTiming(1, { duration: reducedMotion ? 200 : 450, easing: shiftEasing }));
  }, [activeTab, reducedMotion, tabOpacity, tabShiftX]);

  const tabBodyAnimStyle = useAnimatedStyle(() => ({
    opacity: tabOpacity.get(),
    transform: [{ translateX: tabShiftX.get() }],
  }));

  // Sunucudan ilk veri geldiğinde veya ayarlar güncellendiğinde taslakları hizala (React Compiler uyumlu)
  const serverSignature = `${settings.updated_at ?? ''}::${String(settings.memory_enabled)}::${settings.personal_profile_notes}::${settings.coach_instructions}::${serializeProfile(settings.athlete_profile)}`;
  const [syncedSignature, setSyncedSignature] = useState(serverSignature);
  const [memoryEnabledDraft, setMemoryEnabledDraft] = useState(settings.memory_enabled);
  const [athleteProfileDraft, setAthleteProfileDraft] = useState<AIAthleteProfile>(
    settings.athlete_profile
  );
  const [profileNotesDraft, setProfileNotesDraft] = useState(settings.personal_profile_notes);
  const [coachInstructionsDraft, setCoachInstructionsDraft] = useState(
    settings.coach_instructions
  );

  if (serverSignature !== syncedSignature) {
    setSyncedSignature(serverSignature);
    setMemoryEnabledDraft(settings.memory_enabled);
    setAthleteProfileDraft(settings.athlete_profile);
    setProfileNotesDraft(settings.personal_profile_notes);
    setCoachInstructionsDraft(settings.coach_instructions);
  }

  const [savingSettings, setSavingSettings] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  // Hafıza sekmesi ekle / düzenle formu
  const [editorMode, setEditorMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCategory, setFormCategory] = useState<AIMemoryCategory>('form_reset');
  const [formExercise, setFormExercise] = useState('');
  const [formMuscle, setFormMuscle] = useState('');
  const [formEffectiveFrom, setFormEffectiveFrom] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [formSummary, setFormSummary] = useState('');
  const [savingItem, setSavingItem] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [toastState, setToastState] = useState<{
    visible: boolean;
    message: string;
    tone: TopNeonToastTone;
  }>({ visible: false, message: '', tone: 'success' });
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const showNotice = useCallback((message: string, tone: TopNeonToastTone = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastState({ visible: true, message, tone });
    toastTimerRef.current = setTimeout(() => {
      setToastState((prev) => ({ ...prev, visible: false }));
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const isProfileDirty =
    serializeProfile(athleteProfileDraft) !== serializeProfile(settings.athlete_profile) ||
    profileNotesDraft.trim() !== settings.personal_profile_notes.trim() ||
    coachInstructionsDraft.trim() !== settings.coach_instructions.trim();

  const toggleSingleField = (
    field: 'training_time' | 'session_duration' | 'sleep_tempo',
    option: string
  ) => {
    setAthleteProfileDraft((prev) => ({
      ...prev,
      [field]: prev[field] === option ? '' : option,
    }));
  };

  const toggleTrainingStyle = (styleLabel: string) => {
    setAthleteProfileDraft((prev) => {
      const exists = prev.training_styles.includes(styleLabel);
      return {
        ...prev,
        training_styles: exists
          ? prev.training_styles.filter((s) => s !== styleLabel)
          : [...prev.training_styles, styleLabel],
      };
    });
  };

  const handleAppendTemplate = (templateText: string) => {
    setCoachInstructionsDraft((prev) => {
      const cleanPrev = prev.trim();
      if (cleanPrev.includes(templateText)) return prev;
      return cleanPrev ? `${cleanPrev}\n${templateText}` : templateText;
    });
  };

  const handleSaveProfileAndInstructions = async () => {
    setSavingSettings(true);
    try {
      await updateSettingsMutation.mutateAsync({
        athlete_profile: athleteProfileDraft,
        personal_profile_notes: profileNotesDraft.trim(),
        coach_instructions: coachInstructionsDraft.trim(),
      });
      showNotice('Sporcu profilin ve koç talimatların kaydedildi');
    } catch {
      showNotice('Bilgiler kaydedilemedi. Bağlantını kontrol et.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleMasterMemory = async (nextVal: boolean) => {
    setMemoryEnabledDraft(nextVal);
    try {
      await updateSettingsMutation.mutateAsync({ memory_enabled: nextVal });
      showNotice(nextVal ? 'Kalıcı koç hafızası açıldı' : 'Kalıcı koç hafızası kapatıldı');
    } catch {
      setMemoryEnabledDraft(!nextVal);
      showNotice('Hafıza ayarı kaydedilemedi.', 'error');
    }
  };

  const openCreateForm = () => {
    setEditorMode('create');
    setEditingId(null);
    setFormCategory('form_reset');
    setFormExercise('');
    setFormMuscle('');
    setFormEffectiveFrom(new Date().toISOString().slice(0, 10));
    setFormSummary('');
  };

  const openEditForm = (item: AIMemoryItem) => {
    setEditorMode('edit');
    setEditingId(item.id);
    setFormCategory(item.category);
    setFormExercise(item.exercise_name);
    setFormMuscle(item.muscle_group);
    setFormEffectiveFrom(item.effective_from || '');
    setFormSummary(item.summary);
  };

  const handleSubmitMemoryForm = async () => {
    const cleanSummary = formSummary.trim();
    if (!cleanSummary) {
      showNotice('Lütfen hafıza notunu yaz.', 'warning');
      return;
    }

    setSavingItem(true);
    try {
      if (editorMode === 'edit' && editingId) {
        await updateMemoryMutation.mutateAsync({
          memoryId: editingId,
          data: {
            category: formCategory,
            exercise_name: formExercise.trim(),
            muscle_group: formMuscle.trim(),
            effective_from: formEffectiveFrom.trim(),
            summary: cleanSummary,
          },
        });
        showNotice('Hafıza kaydı güncellendi');
      } else {
        await createMemoryMutation.mutateAsync({
          category: formCategory,
          exercise_name: formExercise.trim(),
          muscle_group: formMuscle.trim(),
          effective_from: formEffectiveFrom.trim(),
          summary: cleanSummary,
          source: 'manual',
        });
        showNotice('Yeni hafıza kaydı eklendi');
      }
      setEditorMode('closed');
      setEditingId(null);
      setFormSummary('');
    } catch {
      showNotice('Hafıza kaydı kaydedilemedi.', 'error');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteOne = async (memoryId: string) => {
    setDeletingId(memoryId);
    try {
      await deleteMemoryMutation.mutateAsync(memoryId);
      if (editingId === memoryId) {
        setEditorMode('closed');
        setEditingId(null);
      }
      showNotice('Hafıza kaydı silindi');
    } catch {
      showNotice('Kayıt silinemedi.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleConfirmClearAll = async () => {
    setClearingAll(true);
    try {
      await clearMemoriesMutation.mutateAsync();
      setConfirmClearAll(false);
      setEditorMode('closed');
      showNotice('Tüm hafıza kayıtları temizlendi');
    } catch {
      showNotice('Hafıza temizlenemedi.', 'error');
    } finally {
      setClearingAll(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      {/* ─── Üst Başlık ─── */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.75}
          accessibilityLabel="Geri dön"
        >
          <BackArrowIcon size={20} color={C.text} />
        </TouchableOpacity>
        <View style={styles.headerTextCol}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Kişiselleştirme ve Hafıza
          </Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            Sporcu düzenini, koç talimatlarını ve öğrenilen notları yönet
          </Text>
        </View>
      </View>

      {/* ─── Üst 2 Sekme (Profil & Talimatlar · Hafıza (N)) ─── */}
      <View style={styles.tabBarWrap}>
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'profile' && styles.tabBtnActive]}
            onPress={() => setActiveTab('profile')}
            activeOpacity={0.8}
          >
            <Text
              style={[styles.tabBtnText, activeTab === 'profile' && styles.tabBtnTextActive]}
              numberOfLines={1}
            >
              Profil & Talimatlar
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'memory' && styles.tabBtnActive]}
            onPress={() => setActiveTab('memory')}
            activeOpacity={0.8}
          >
            <Text
              style={[styles.tabBtnText, activeTab === 'memory' && styles.tabBtnTextActive]}
              numberOfLines={1}
            >
              {`Hafıza (${memories.length})`}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flexOne}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View style={tabBodyAnimStyle}>
          {activeTab === 'profile' ? (
            <>
              {/* ─── Kişisel Sporcu Kartı (Taşmasız Sarılan Çip Grupları) ─── */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardIconWrap}>
                    <AthleteCardIcon size={18} color={C.info} />
                  </View>
                  <View style={styles.cardHeaderTextCol}>
                    <Text style={styles.cardTitle}>Kişisel Sporcu Kartı</Text>
                    <Text style={styles.cardDesc}>
                      Antrenman düzenin ve tercihlerin; koç önerilerini günlük tempona uydurur.
                    </Text>
                  </View>
                </View>

                <View style={styles.chipSection}>
                  <Text style={styles.fieldLabel}>ANTRENMAN ZAMANI</Text>
                  <View style={styles.wrappedChipsRow}>
                    {TRAINING_TIME_OPTIONS.map((opt) => {
                      const active = athleteProfileDraft.training_time === opt;
                      return (
                        <TouchableOpacity
                          key={opt}
                          style={[styles.optionChip, active && styles.optionChipActive]}
                          onPress={() => toggleSingleField('training_time', opt)}
                          activeOpacity={0.75}
                        >
                          <Text
                            style={[
                              styles.optionChipText,
                              active && styles.optionChipTextActive,
                            ]}
                          >
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.chipSection}>
                  <Text style={styles.fieldLabel}>SEANS SÜRESİ SINIRI</Text>
                  <View style={styles.wrappedChipsRow}>
                    {SESSION_DURATION_OPTIONS.map((opt) => {
                      const active = athleteProfileDraft.session_duration === opt;
                      return (
                        <TouchableOpacity
                          key={opt}
                          style={[styles.optionChip, active && styles.optionChipActive]}
                          onPress={() => toggleSingleField('session_duration', opt)}
                          activeOpacity={0.75}
                        >
                          <Text
                            style={[
                              styles.optionChipText,
                              active && styles.optionChipTextActive,
                            ]}
                          >
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.chipSection}>
                  <Text style={styles.fieldLabel}>UYKU & GÜNLÜK TEMPO</Text>
                  <View style={styles.wrappedChipsRow}>
                    {SLEEP_TEMPO_OPTIONS.map((opt) => {
                      const active = athleteProfileDraft.sleep_tempo === opt;
                      return (
                        <TouchableOpacity
                          key={opt}
                          style={[styles.optionChip, active && styles.optionChipActive]}
                          onPress={() => toggleSingleField('sleep_tempo', opt)}
                          activeOpacity={0.75}
                        >
                          <Text
                            style={[
                              styles.optionChipText,
                              active && styles.optionChipTextActive,
                            ]}
                          >
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.chipSection}>
                  <Text style={styles.fieldLabel}>ANTRENMAN TARZI (ÇOKLU SEÇİM)</Text>
                  <View style={styles.wrappedChipsRow}>
                    {TRAINING_STYLE_OPTIONS.map((opt) => {
                      const active = athleteProfileDraft.training_styles.includes(opt);
                      return (
                        <TouchableOpacity
                          key={opt}
                          style={[styles.optionChip, active && styles.optionChipActive]}
                          onPress={() => toggleTrainingStyle(opt)}
                          activeOpacity={0.75}
                        >
                          <Text
                            style={[
                              styles.optionChipText,
                              active && styles.optionChipTextActive,
                            ]}
                          >
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.chipSection}>
                  <Text style={styles.fieldLabel}>EK KİŞİSEL NOT (OPSİYONEL)</Text>
                  <TextInput
                    style={styles.multilineInput}
                    value={profileNotesDraft}
                    onChangeText={setProfileNotesDraft}
                    placeholder="Örn: Üst göğüs ve yan omuz önceliğim; salonda tek bir kablo istasyonu var."
                    placeholderTextColor={C.dim}
                    multiline
                    maxLength={1200}
                    textAlignVertical="top"
                    selectionColor={C.purple}
                  />
                </View>
              </View>

              {/* ─── Koç İçin Özel Talimatlar ─── */}
              <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardIconWrap}>
                    <InstructionsDocIcon size={18} color={C.emeraldLight} />
                  </View>
                  <View style={styles.cardHeaderTextCol}>
                    <Text style={styles.cardTitle}>Koç İçin Özel Talimatlar</Text>
                    <Text style={styles.cardDesc}>
                      Her sohbette geçerli olmasını istediğin yanıt kurallarını ekle.
                    </Text>
                  </View>
                </View>

                <View style={styles.wrappedChipsRow}>
                  {INSTRUCTION_TEMPLATES.map((tpl) => (
                    <TouchableOpacity
                      key={tpl.label}
                      style={styles.templateChip}
                      onPress={() => handleAppendTemplate(tpl.text)}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.templateChipText}>{tpl.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TextInput
                  style={styles.multilineInput}
                  value={coachInstructionsDraft}
                  onChangeText={setCoachInstructionsDraft}
                  placeholder='Örn: "Ağırlık artışlarını 2.5 kg adımlarla öner; önce kısa özet yaz."'
                  placeholderTextColor={C.dim}
                  multiline
                  maxLength={1200}
                  textAlignVertical="top"
                  selectionColor={C.purple}
                />

                <TouchableOpacity
                  style={[
                    styles.primarySaveBtn,
                    (!isProfileDirty || savingSettings) && styles.primarySaveBtnMuted,
                  ]}
                  activeOpacity={0.8}
                  disabled={!isProfileDirty || savingSettings}
                  onPress={() => void handleSaveProfileAndInstructions()}
                >
                  {savingSettings ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primarySaveBtnText}>
                      {isProfileDirty ? 'Profil ve Talimatları Kaydet' : 'Kaydedildi ✓'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              {/* ─── Hafıza Ana Anahtarı Kartı ─── */}
              <View style={styles.card}>
                <View style={styles.cardTopRow}>
                  <View style={styles.cardIconWrap}>
                    <MemorySparkIcon size={19} color={C.purpleLight} />
                  </View>
                  <View style={styles.cardHeaderTextCol}>
                    <Text style={styles.cardTitle}>Kalıcı Hafıza</Text>
                  </View>
                  <Switch
                    value={memoryEnabledDraft}
                    onValueChange={(val) => void handleToggleMasterMemory(val)}
                    trackColor={{
                      false: 'rgba(148,163,184,0.28)',
                      true: 'rgba(139,92,246,0.58)',
                    }}
                    thumbColor={memoryEnabledDraft ? C.purpleLight : '#CBD5E1'}
                  />
                </View>
                <Text style={styles.cardDesc}>
                  Sohbetlerde anlattığın teknik düzeltmeler (örn. doğru form için 50 kg → 30 kg
                  düşüşü), tercihlerin ve kısıtların hesabında saklanır; tüm sohbetlere taşınır.
                </Text>
              </View>

              {/* ─── Hafıza Özeti & Öğrenilen Kayıtlar ─── */}
              <View style={styles.card}>
                <View style={styles.cardTopRow}>
                  <View style={styles.cardHeaderTextCol}>
                    <Text style={styles.cardTitle}>Öğrenilen Kurallar & Notlar</Text>
                    <Text style={styles.cardMiniMeta}>
                      {memories.length} aktif kayıt · cihazlar arası senkron
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.addNoteBtn}
                    activeOpacity={0.78}
                    onPress={openCreateForm}
                  >
                    <Text style={styles.addNoteBtnText}>+ Not Ekle</Text>
                  </TouchableOpacity>
                </View>

                {editorMode !== 'closed' ? (
                  <View style={styles.memoryEditorBox}>
                    <Text style={styles.editorHeading}>
                      {editorMode === 'edit' ? 'Hafıza Kaydını Düzenle' : 'Yeni Hafıza Notu Ekle'}
                    </Text>

                    <Text style={styles.fieldLabel}>KATEGORİ</Text>
                    <View style={styles.wrappedChipsRow}>
                      {AI_MEMORY_CATEGORY_OPTIONS.map((cat) => {
                        const active = formCategory === cat;
                        return (
                          <TouchableOpacity
                            key={cat}
                            style={[styles.optionChip, active && styles.optionChipActive]}
                            onPress={() => setFormCategory(cat)}
                            activeOpacity={0.75}
                          >
                            <Text
                              style={[
                                styles.optionChipText,
                                active && styles.optionChipTextActive,
                              ]}
                            >
                              {AI_MEMORY_CATEGORY_LABELS[cat]}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <View style={styles.twoColInputs}>
                      <View style={styles.halfCol}>
                        <Text style={styles.fieldLabel}>HAREKET (OPSİYONEL)</Text>
                        <TextInput
                          style={styles.singleLineInput}
                          value={formExercise}
                          onChangeText={setFormExercise}
                          placeholder="Lat Pulldown"
                          placeholderTextColor={C.dim}
                          maxLength={100}
                        />
                      </View>
                      <View style={styles.halfCol}>
                        <Text style={styles.fieldLabel}>KAS GRUBU</Text>
                        <TextInput
                          style={styles.singleLineInput}
                          value={formMuscle}
                          onChangeText={setFormMuscle}
                          placeholder="Sırt"
                          placeholderTextColor={C.dim}
                          maxLength={80}
                        />
                      </View>
                    </View>

                    <Text style={styles.fieldLabel}>GEÇERLİLİK TARİHİ (YYYY-AA-GG)</Text>
                    <TextInput
                      style={styles.singleLineInput}
                      value={formEffectiveFrom}
                      onChangeText={setFormEffectiveFrom}
                      placeholder="2026-12-08"
                      placeholderTextColor={C.dim}
                      maxLength={10}
                    />

                    <Text style={styles.fieldLabel}>KOÇUN HATIRLAYACAĞI KURAL / NOT</Text>
                    <TextInput
                      style={styles.multilineInput}
                      value={formSummary}
                      onChangeText={setFormSummary}
                      placeholder="Form düzeltildiği için baz ağırlık 50 kg'dan 30 kg'a düşürüldü; bu düşüş duraklama değildir."
                      placeholderTextColor={C.dim}
                      multiline
                      maxLength={400}
                      textAlignVertical="top"
                    />

                    <View style={styles.editorActions}>
                      <TouchableOpacity
                        style={styles.editorCancelBtn}
                        onPress={() => {
                          setEditorMode('closed');
                          setEditingId(null);
                        }}
                        activeOpacity={0.75}
                      >
                        <Text style={styles.editorCancelText}>İptal</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.editorSaveBtn}
                        onPress={() => void handleSubmitMemoryForm()}
                        disabled={savingItem}
                        activeOpacity={0.8}
                      >
                        {savingItem ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text style={styles.editorSaveText}>
                            {editorMode === 'edit' ? 'Güncelle' : 'Kaydet'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}

                {isLoadingMemory && memories.length === 0 ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color={C.purpleLight} />
                    <Text style={styles.loadingLabel}>Hafıza kayıtları yükleniyor...</Text>
                  </View>
                ) : memories.length === 0 ? (
                  <View style={styles.emptyMemoriesBox}>
                    <Text style={styles.emptyMemoriesText}>
                      Henüz kayıtlı hafıza notu yok. Sohbette teknik düzeltme veya tercih
                      belirttiğinde AI otomatik buraya kaydeder ya da yukarıdan ekleyebilirsin.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.memoriesList}>
                    {memories.map((item) => {
                      const badgeTone =
                        CATEGORY_BADGE_COLORS[item.category] ?? CATEGORY_BADGE_COLORS.preference;
                      const scopeLabel = [item.exercise_name, item.muscle_group]
                        .filter((v) => v && v.trim().length > 0)
                        .join(' · ');

                      return (
                        <View key={item.id} style={styles.memoryItemCard}>
                          <View style={styles.memoryItemTop}>
                            <View style={styles.memoryBadgesRow}>
                              <View
                                style={[
                                  styles.memoryCatBadge,
                                  {
                                    backgroundColor: badgeTone.bg,
                                    borderColor: badgeTone.border,
                                  },
                                ]}
                              >
                                <Text style={[styles.memoryCatText, { color: badgeTone.text }]}>
                                  {AI_MEMORY_CATEGORY_LABELS[item.category]}
                                </Text>
                              </View>

                              {scopeLabel ? (
                                <View style={styles.memoryScopePill}>
                                  <Text style={styles.memoryScopeText}>{scopeLabel}</Text>
                                </View>
                              ) : null}

                              {item.effective_from ? (
                                <Text style={styles.memoryDateText}>{item.effective_from}</Text>
                              ) : null}
                            </View>

                            <Text style={styles.memorySourceText}>
                              {item.source === 'auto' ? 'Otomatik' : 'Manuel'}
                            </Text>
                          </View>

                          <Text style={styles.memorySummaryText}>{item.summary}</Text>

                          <View style={styles.memoryItemActions}>
                            <TouchableOpacity
                              style={styles.memoryActionBtn}
                              onPress={() => openEditForm(item)}
                              activeOpacity={0.75}
                            >
                              <Text style={styles.memoryActionEditText}>Düzenle</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={styles.memoryActionBtn}
                              onPress={() => void handleDeleteOne(item.id)}
                              disabled={deletingId === item.id}
                              activeOpacity={0.75}
                            >
                              <Text style={styles.memoryActionDeleteText}>
                                {deletingId === item.id ? 'Siliniyor...' : 'Sil'}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })}

                    <View style={styles.clearAllRow}>
                      {!confirmClearAll ? (
                        <TouchableOpacity
                          style={styles.clearAllBtn}
                          onPress={() => setConfirmClearAll(true)}
                          activeOpacity={0.75}
                        >
                          <Text style={styles.clearAllBtnText}>Tüm hafızayı temizle</Text>
                        </TouchableOpacity>
                      ) : (
                        <View style={styles.confirmClearBox}>
                          <Text style={styles.confirmClearText}>
                            Tüm aktif hafıza kayıtları silinsin mi?
                          </Text>
                          <View style={styles.confirmClearActions}>
                            <TouchableOpacity
                              style={styles.confirmNoBtn}
                              onPress={() => setConfirmClearAll(false)}
                              activeOpacity={0.75}
                            >
                              <Text style={styles.confirmNoText}>Vazgeç</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.confirmYesBtn}
                              onPress={() => void handleConfirmClearAll()}
                              disabled={clearingAll}
                              activeOpacity={0.8}
                            >
                              <Text style={styles.confirmYesText}>
                                {clearingAll ? 'Siliniyor...' : 'Evet, Temizle'}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}
                    </View>
                  </View>
                )}
              </View>
            </>
          )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      <TopNeonToast
        visible={toastState.visible}
        message={toastState.message}
        tone={toastState.tone}
        onDismiss={dismissToast}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },
  flexOne: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
    gap: 11,
    borderBottomWidth: 1,
    borderBottomColor: C.borderSoft,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerTextCol: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontSize: 17.5,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: C.muted,
  },
  tabBarWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.muted,
  },
  tabBtnTextActive: {
    color: C.purpleLight,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 34,
    gap: 12,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 15,
    gap: 13,
    overflow: 'hidden',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  cardIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: C.surfaceSoft,
    borderWidth: 1,
    borderColor: C.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardHeaderTextCol: {
    flex: 1,
    gap: 3,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: C.text,
  },
  cardMiniMeta: {
    fontSize: 11.5,
    color: C.muted,
  },
  cardDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.muted,
  },
  chipSection: {
    gap: 7,
    width: '100%',
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: C.dim,
    letterSpacing: 0.5,
  },
  wrappedChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
  },
  optionChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: C.cardInner,
    borderWidth: 1,
    borderColor: C.border,
    maxWidth: '100%',
    flexShrink: 1,
  },
  optionChipActive: {
    backgroundColor: C.purpleBg,
    borderColor: C.purpleBorder,
  },
  optionChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: C.textSoft,
  },
  optionChipTextActive: {
    color: C.purpleLight,
    fontWeight: '700',
  },
  templateChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: C.emeraldBg,
    borderWidth: 1,
    borderColor: C.emeraldBorder,
    maxWidth: '100%',
    flexShrink: 1,
  },
  templateChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: C.emeraldLight,
  },
  multilineInput: {
    minHeight: 76,
    maxHeight: 148,
    backgroundColor: C.cardInner,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: C.text,
    fontSize: 13,
    lineHeight: 18.5,
    width: '100%',
  },
  singleLineInput: {
    backgroundColor: C.cardInner,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 11,
    paddingVertical: 9,
    color: C.text,
    fontSize: 13,
    width: '100%',
  },
  primarySaveBtn: {
    height: 42,
    borderRadius: 12,
    backgroundColor: C.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primarySaveBtnMuted: {
    backgroundColor: C.surfaceSoft,
    borderWidth: 1,
    borderColor: C.border,
  },
  primarySaveBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // ─── Hafıza Sekmesi Stilleri ───
  addNoteBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
    flexShrink: 0,
  },
  addNoteBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.purpleLight,
  },
  memoryEditorBox: {
    backgroundColor: C.cardInner,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.purpleBorder,
    padding: 12,
    gap: 8,
    overflow: 'hidden',
  },
  editorHeading: {
    fontSize: 13.5,
    fontWeight: '800',
    color: C.purpleLight,
  },
  twoColInputs: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  halfCol: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  editorActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 4,
  },
  editorCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: C.surfaceSoft,
    borderWidth: 1,
    borderColor: C.border,
  },
  editorCancelText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: C.muted,
  },
  editorSaveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: C.purple,
  },
  editorSaveText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  loadingLabel: {
    fontSize: 12.5,
    color: C.muted,
  },
  emptyMemoriesBox: {
    backgroundColor: C.cardInner,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.borderSoft,
    padding: 12,
  },
  emptyMemoriesText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.muted,
  },
  memoriesList: {
    gap: 9,
  },
  memoryItemCard: {
    backgroundColor: C.cardInner,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: C.border,
    padding: 11,
    gap: 7,
    overflow: 'hidden',
  },
  memoryItemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  memoryBadgesRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  memoryCatBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  memoryCatText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  memoryScopePill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
    backgroundColor: C.surfaceSoft,
    maxWidth: '100%',
  },
  memoryScopeText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: C.textSoft,
  },
  memoryDateText: {
    fontSize: 10.5,
    color: C.dim,
    fontVariant: ['tabular-nums'],
  },
  memorySourceText: {
    fontSize: 10,
    fontWeight: '600',
    color: C.dim,
  },
  memorySummaryText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.textSoft,
  },
  memoryItemActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    paddingTop: 2,
  },
  memoryActionBtn: {
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  memoryActionEditText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: C.purpleLight,
  },
  memoryActionDeleteText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: C.dangerLight,
  },
  clearAllRow: {
    paddingTop: 4,
    alignItems: 'flex-end',
  },
  clearAllBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  clearAllBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: C.dangerLight,
  },
  confirmClearBox: {
    alignSelf: 'stretch',
    backgroundColor: C.dangerBg,
    borderWidth: 1,
    borderColor: C.dangerBorder,
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  confirmClearText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.dangerLight,
  },
  confirmClearActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  confirmNoBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: C.surfaceSoft,
  },
  confirmNoText: {
    fontSize: 12,
    fontWeight: '600',
    color: C.textSoft,
  },
  confirmYesBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: C.danger,
  },
  confirmYesText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
