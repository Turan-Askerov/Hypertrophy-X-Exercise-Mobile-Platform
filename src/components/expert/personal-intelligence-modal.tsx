import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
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
import Svg, { Circle, Path } from 'react-native-svg';

import { TopNeonToast, type TopNeonToastTone } from '@/components/ui/top-neon-toast';
import {
  AI_MEMORY_CATEGORY_LABELS,
  AI_MEMORY_CATEGORY_OPTIONS,
} from '@/lib/ai-memory';
import type {
  AIMemoryCategory,
  AIMemoryItem,
  AIMemoryItemCreateRequest,
  AIMemoryItemUpdateRequest,
  AIMemorySettings,
  AIMemorySettingsUpdateRequest,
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

function CloseIcon({ color = C.muted, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M18 6L6 18M6 6l12 12" />
    </Svg>
  );
}

function MemoryMoonSparkIcon({ color = C.purpleLight, size = 18 }: { color?: string; size?: number }) {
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

function ConnectedDataIcon({ color = C.info, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"
      />
      <Circle cx="12" cy="12" r="2.5" strokeWidth={1.8} />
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

function ProfileMemoryIcon({ color = C.amberLight, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="10" cy="8" r="3.5" strokeWidth={1.9} />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M4 19.5c0-3.2 2.8-5.5 6-5.5s6 2.3 6 5.5M19 8v5M16.5 10.5h5"
      />
    </Svg>
  );
}

export interface PersonalIntelligenceModalProps {
  visible: boolean;
  onClose: () => void;
  settings: AIMemorySettings;
  memories: AIMemoryItem[];
  isLoading: boolean;
  includeHealth: boolean;
  onToggleHealth: () => void;
  includeNutrition: boolean;
  onToggleNutrition: () => void;
  analysisRangeLabel: string;
  onCycleAnalysisRange: () => void;
  onSaveSettings: (patch: AIMemorySettingsUpdateRequest) => Promise<void>;
  onCreateMemory: (data: AIMemoryItemCreateRequest) => Promise<void>;
  onUpdateMemory: (memoryId: string, data: AIMemoryItemUpdateRequest) => Promise<void>;
  onDeleteMemory: (memoryId: string) => Promise<void>;
  onClearAllMemories: () => Promise<void>;
  onShowNotice: (msg: string, tone?: 'success' | 'warning' | 'error') => void;
  toast?: {
    visible: boolean;
    title?: string;
    message: string;
    tone: TopNeonToastTone;
  };
  onDismissToast?: () => void;
}

type ModalContentProps = Omit<PersonalIntelligenceModalProps, 'visible'>;

function PersonalIntelligenceContent({
  onClose,
  settings,
  memories,
  isLoading,
  includeHealth,
  onToggleHealth,
  includeNutrition,
  onToggleNutrition,
  analysisRangeLabel,
  onCycleAnalysisRange,
  onSaveSettings,
  onCreateMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearAllMemories,
  onShowNotice,
}: ModalContentProps) {
  const [memoryEnabledDraft, setMemoryEnabledDraft] = useState(settings.memory_enabled);
  const [profileNotesDraft, setProfileNotesDraft] = useState(settings.personal_profile_notes);
  const [coachInstructionsDraft, setCoachInstructionsDraft] = useState(settings.coach_instructions);
  const [savingSettings, setSavingSettings] = useState(false);

  const [instructionsExpanded, setInstructionsExpanded] = useState(true);
  const [connectedExpanded, setConnectedExpanded] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  // Manuel ekleme / düzenleme formu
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

  const isProfileDirty =
    profileNotesDraft.trim() !== settings.personal_profile_notes.trim() ||
    coachInstructionsDraft.trim() !== settings.coach_instructions.trim();

  const handleToggleMasterMemory = async (nextVal: boolean) => {
    setMemoryEnabledDraft(nextVal);
    try {
      await onSaveSettings({ memory_enabled: nextVal });
      onShowNotice(nextVal ? 'Koç hafızası açıldı' : 'Koç hafızası kapatıldı');
    } catch {
      setMemoryEnabledDraft(!nextVal);
      onShowNotice('Hafıza ayarı kaydedilemedi.', 'error');
    }
  };

  const handleSaveNotes = async () => {
    setSavingSettings(true);
    try {
      await onSaveSettings({
        personal_profile_notes: profileNotesDraft.trim(),
        coach_instructions: coachInstructionsDraft.trim(),
      });
      onShowNotice('Kişisel bilgiler ve koç talimatları kaydedildi');
    } catch {
      onShowNotice('Bilgiler kaydedilemedi. Bağlantını kontrol et.', 'error');
    } finally {
      setSavingSettings(false);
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
      onShowNotice('Lütfen hafıza notunu yaz.', 'warning');
      return;
    }

    setSavingItem(true);
    try {
      if (editorMode === 'edit' && editingId) {
        await onUpdateMemory(editingId, {
          category: formCategory,
          exercise_name: formExercise.trim(),
          muscle_group: formMuscle.trim(),
          effective_from: formEffectiveFrom.trim(),
          summary: cleanSummary,
        });
        onShowNotice('Hafıza kaydı güncellendi');
      } else {
        await onCreateMemory({
          category: formCategory,
          exercise_name: formExercise.trim(),
          muscle_group: formMuscle.trim(),
          effective_from: formEffectiveFrom.trim(),
          summary: cleanSummary,
          source: 'manual',
        });
        onShowNotice('Yeni hafıza kaydı eklendi');
      }
      setEditorMode('closed');
      setEditingId(null);
      setFormSummary('');
    } catch {
      onShowNotice('Hafıza kaydı kaydedilemedi.', 'error');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteOne = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteMemory(id);
      if (editingId === id) {
        setEditorMode('closed');
        setEditingId(null);
      }
      onShowNotice('Hafıza kaydı silindi');
    } catch {
      onShowNotice('Kayıt silinemedi.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleConfirmClearAll = async () => {
    setClearingAll(true);
    try {
      await onClearAllMemories();
      setConfirmClearAll(false);
      setEditorMode('closed');
      onShowNotice('Tüm otomatik ve manuel hafıza kayıtları temizlendi');
    } catch {
      onShowNotice('Hafıza temizlenemedi.', 'error');
    } finally {
      setClearingAll(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      {/* ─── Üst Başlık ─── */}
      <View style={styles.headerRow}>
        <View style={styles.headerTextCol}>
          <Text style={styles.headerTitle}>Kişisel Zeka</Text>
          <Text style={styles.headerSubtitle}>
            Koçun seni, teknik düzeltmelerini ve tercihlerini nasıl hatırlayacağını yönet
          </Text>
        </View>
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={onClose}
          activeOpacity={0.75}
          accessibilityLabel="Kapat"
        >
          <CloseIcon size={18} color={C.text} />
        </TouchableOpacity>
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
          {/* ─── BÖLÜM 1: VERİLERİNİZ VE TERCİHLERİNİZ ─── */}
          <Text style={styles.sectionHeader}>Verileriniz ve tercihleriniz</Text>

          {/* 1. Ana Hafıza Switch Kartı */}
          <View style={styles.intelCard}>
            <View style={styles.cardTopRow}>
              <View style={styles.cardIconWrap}>
                <MemoryMoonSparkIcon size={19} color={C.purpleLight} />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>Hafıza</Text>
              </View>
              <Switch
                value={memoryEnabledDraft}
                onValueChange={(val) => void handleToggleMasterMemory(val)}
                trackColor={{ false: 'rgba(148,163,184,0.28)', true: 'rgba(139,92,246,0.58)' }}
                thumbColor={memoryEnabledDraft ? C.purpleLight : '#CBD5E1'}
              />
            </View>
            <Text style={styles.cardDesc}>
              AI Koç, geçmiş sohbetlerinden öğrendiği teknik düzeltmeleri (örn. 50 kg → 30 kg form
              sıfırlama), kısıtları ve tercihlerini kalıcı hafızasında tutarak tüm yeni analizlerde
              verilerini doğru yorumlar.
            </Text>
          </View>

          {/* 2. Bağlı Veriler Kartı */}
          <View style={styles.intelCard}>
            <TouchableOpacity
              style={styles.cardHeaderPress}
              activeOpacity={0.75}
              onPress={() => setConnectedExpanded((v) => !v)}
            >
              <View style={styles.cardIconWrap}>
                <ConnectedDataIcon size={18} color={C.info} />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>Bağlı Veriler</Text>
                <Text style={styles.cardMiniMeta} numberOfLines={1}>
                  Sağlık: {includeHealth ? 'Açık' : 'Kapalı'} · Beslenme:{' '}
                  {includeNutrition ? 'Açık' : 'Kapalı'} · {analysisRangeLabel}
                </Text>
              </View>
              <Text style={styles.chevronText}>{connectedExpanded ? '▴' : '›'}</Text>
            </TouchableOpacity>
            <Text style={styles.cardDesc}>
              Koçun analiz üretirken hangi uygulama modüllerindeki verilerini okuyabileceğini buradan
              hızlıca açıp kapatabilirsin.
            </Text>

            {connectedExpanded ? (
              <View style={styles.connectedInnerList}>
                <TouchableOpacity
                  style={styles.connectedRow}
                  onPress={onToggleHealth}
                  activeOpacity={0.75}
                >
                  <View style={styles.connectedRowLeft}>
                    <Text style={styles.connectedRowTitle}>Sağlık, Sakatlık & DOMS Verisi</Text>
                    <Text style={styles.connectedRowSub}>
                      Aktif sakatlıklar, kas ağrısı ve sakatlık hafızası notları
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      includeHealth ? styles.statusPillActive : styles.statusPillMuted,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        includeHealth ? styles.statusPillTextActive : styles.statusPillTextMuted,
                      ]}
                    >
                      {includeHealth ? 'Açık' : 'Kapalı'}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.connectedRow}
                  onPress={onToggleNutrition}
                  activeOpacity={0.75}
                >
                  <View style={styles.connectedRowLeft}>
                    <Text style={styles.connectedRowTitle}>Beslenme & Makro Verisi</Text>
                    <Text style={styles.connectedRowSub}>
                      Günlük kalori, protein, karbonhidrat, yağ ve hedefler
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      includeNutrition ? styles.statusPillActive : styles.statusPillMuted,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        includeNutrition ? styles.statusPillTextActive : styles.statusPillTextMuted,
                      ]}
                    >
                      {includeNutrition ? 'Açık' : 'Kapalı'}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.connectedRow}
                  onPress={onCycleAnalysisRange}
                  activeOpacity={0.75}
                >
                  <View style={styles.connectedRowLeft}>
                    <Text style={styles.connectedRowTitle}>Antrenman Analiz Penceresi</Text>
                    <Text style={styles.connectedRowSub}>
                      Dokunarak 3 Aylık / Yıllık / Genel arasında geçiş yap
                    </Text>
                  </View>
                  <View style={[styles.statusPill, styles.statusPillPurple]}>
                    <Text style={[styles.statusPillText, styles.statusPillTextPurple]}>
                      {analysisRangeLabel}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          {/* 3. Koç İçin Talimatlar & Kişisel Sporcu Bilgileri */}
          <View style={styles.intelCard}>
            <TouchableOpacity
              style={styles.cardHeaderPress}
              activeOpacity={0.75}
              onPress={() => setInstructionsExpanded((v) => !v)}
            >
              <View style={styles.cardIconWrap}>
                <InstructionsDocIcon size={18} color={C.emeraldLight} />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>Koç için talimatlar & kişisel bilgilerin</Text>
              </View>
              <Text style={styles.chevronText}>{instructionsExpanded ? '▴' : '›'}</Text>
            </TouchableOpacity>
            <Text style={styles.cardDesc}>
              Kişisel antrenman düzenini ve koçun yanıt tarzını kalıcı olarak özelleştir.
            </Text>

            {instructionsExpanded ? (
              <View style={styles.instructionsForm}>
                <Text style={styles.inputLabel}>KİŞİSEL SPORCU BİLGİLERİN</Text>
                <TextInput
                  style={styles.multilineInput}
                  value={profileNotesDraft}
                  onChangeText={setProfileNotesDraft}
                  placeholder="Örn: Sabah 07:00'de çalışıyorum, seansım max 55 dk sürüyor. Üst göğüs ve yan omuz önceliğim."
                  placeholderTextColor={C.dim}
                  multiline
                  maxLength={1200}
                  textAlignVertical="top"
                  selectionColor={C.purple}
                />

                <Text style={styles.inputLabel}>KOÇ YANIT TALİMATLARI</Text>
                <TextInput
                  style={styles.multilineInput}
                  value={coachInstructionsDraft}
                  onChangeText={setCoachInstructionsDraft}
                  placeholder='Örn: "Önce 2 cümle özet ver sonra tablo çıkar. Ağırlık artışlarını 2.5 kg adımlarla öner."'
                  placeholderTextColor={C.dim}
                  multiline
                  maxLength={1200}
                  textAlignVertical="top"
                  selectionColor={C.purple}
                />

                <TouchableOpacity
                  style={[
                    styles.saveNotesBtn,
                    (!isProfileDirty || savingSettings) && styles.saveNotesBtnMuted,
                  ]}
                  activeOpacity={0.8}
                  disabled={!isProfileDirty || savingSettings}
                  onPress={() => void handleSaveNotes()}
                >
                  {savingSettings ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveNotesBtnText}>
                      {isProfileDirty ? 'Bilgileri ve Talimatları Kaydet' : 'Kaydedildi ✓'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          {/* ─── BÖLÜM 2: HAKKINIZDA (HAFIZA ÖZETİ) ─── */}
          <Text style={styles.sectionHeader}>Hakkınızda</Text>

          <View style={styles.intelCard}>
            <View style={styles.cardTopRow}>
              <View style={styles.cardIconWrap}>
                <ProfileMemoryIcon size={18} color={C.amberLight} />
              </View>
              <View style={styles.cardTitleCol}>
                <Text style={styles.cardTitle}>Hafıza özeti</Text>
                <Text style={styles.cardMiniMeta}>
                  {memories.length} aktif kayıt · sohbetler arası senkron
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

            <Text style={styles.cardDesc}>
              Örn. bir hareketin formunu düzelttiğin için 50 kg&apos;dan 30 kg&apos;a indiysen, bunu
              buraya eklediğinde veya sohbette anlattığında AI düşüşü plato saymaz ve yeni bazdan
              hesaplar.
            </Text>

            {/* Manuel Ekle / Düzenle Formu */}
            {editorMode !== 'closed' ? (
              <View style={styles.memoryEditorBox}>
                <Text style={styles.editorHeading}>
                  {editorMode === 'edit' ? 'Hafıza Kaydını Düzenle' : 'Yeni Hafıza Notu Ekle'}
                </Text>

                <Text style={styles.inputLabel}>KATEGORİ</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categoryChipsRow}
                >
                  {AI_MEMORY_CATEGORY_OPTIONS.map((cat) => {
                    const active = formCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        style={[styles.categoryChip, active && styles.categoryChipActive]}
                        onPress={() => setFormCategory(cat)}
                        activeOpacity={0.75}
                      >
                        <Text
                          style={[
                            styles.categoryChipText,
                            active && styles.categoryChipTextActive,
                          ]}
                        >
                          {AI_MEMORY_CATEGORY_LABELS[cat]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <View style={styles.twoColInputs}>
                  <View style={styles.halfCol}>
                    <Text style={styles.inputLabel}>HAREKET (OPSİYONEL)</Text>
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
                    <Text style={styles.inputLabel}>KAS GRUBU</Text>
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

                <Text style={styles.inputLabel}>GEÇERLİLİK BAŞLANGICI (YYYY-AA-GG)</Text>
                <TextInput
                  style={styles.singleLineInput}
                  value={formEffectiveFrom}
                  onChangeText={setFormEffectiveFrom}
                  placeholder="2026-12-07"
                  placeholderTextColor={C.dim}
                  maxLength={10}
                />

                <Text style={styles.inputLabel}>KOÇUN HATIRLAYACAĞI KURAL / NOT</Text>
                <TextInput
                  style={styles.multilineInput}
                  value={formSummary}
                  onChangeText={setFormSummary}
                  placeholder="Form düzeltildiği için baz ağırlık 50 kg'dan 30 kg'a düşürüldü; bu düşüş plato değildir."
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

            {/* Aktif Hafıza Kartları */}
            {isLoading && memories.length === 0 ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={C.purpleLight} />
                <Text style={styles.loadingLabel}>Hafıza kayıtları yükleniyor...</Text>
              </View>
            ) : memories.length === 0 ? (
              <View style={styles.emptyMemoriesBox}>
                <Text style={styles.emptyMemoriesText}>
                  Henüz kayıtlı hafıza notu yok. Sohbette teknik düzeltme veya tercih
                  belirttiğinde AI otomatik buraya kaydeder ya da yukarıdan manuel not
                  ekleyebilirsin.
                </Text>
              </View>
            ) : (
              <View style={styles.memoriesList}>
                {memories.map((item) => {
                  const badgeTone = CATEGORY_BADGE_COLORS[item.category] ?? CATEGORY_BADGE_COLORS.preference;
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

                {/* Tümünü Temizle */}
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
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function PersonalIntelligenceModal(props: PersonalIntelligenceModalProps) {
  const { visible, onClose, toast, onDismissToast, ...rest } = props;
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      {visible ? <PersonalIntelligenceContent onClose={onClose} {...rest} /> : null}
      {toast ? (
        <TopNeonToast
          visible={toast.visible && visible}
          title={toast.title}
          message={toast.message}
          tone={toast.tone}
          onDismiss={onDismissToast ?? (() => {})}
        />
      ) : null}
    </Modal>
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.borderSoft,
    gap: 12,
  },
  headerTextCol: {
    flex: 1,
    gap: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    color: C.muted,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 34,
    gap: 12,
  },
  sectionHeader: {
    fontSize: 13.5,
    fontWeight: '700',
    color: C.textSoft,
    marginTop: 4,
    marginLeft: 2,
  },
  intelCard: {
    backgroundColor: C.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 15,
    gap: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  cardHeaderPress: {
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
  cardTitleCol: {
    flex: 1,
    gap: 2,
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
  chevronText: {
    fontSize: 18,
    color: C.muted,
    fontWeight: '600',
  },
  cardDesc: {
    fontSize: 12.5,
    lineHeight: 18.5,
    color: C.muted,
  },

  // ─── Bağlı Veriler İç Satırlar ───
  connectedInnerList: {
    gap: 8,
    paddingTop: 4,
  },
  connectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: C.cardInner,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.borderSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  connectedRowLeft: {
    flex: 1,
    gap: 2,
  },
  connectedRowTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
  },
  connectedRowSub: {
    fontSize: 11.5,
    color: C.muted,
    lineHeight: 16,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillActive: {
    backgroundColor: C.emeraldBg,
    borderColor: C.emeraldBorder,
  },
  statusPillMuted: {
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
    borderColor: C.border,
  },
  statusPillPurple: {
    backgroundColor: C.purpleBg,
    borderColor: C.purpleBorder,
  },
  statusPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  statusPillTextActive: {
    color: C.emeraldLight,
  },
  statusPillTextMuted: {
    color: C.muted,
  },
  statusPillTextPurple: {
    color: C.purpleLight,
  },

  // ─── Talimatlar & Kişisel Bilgiler Formu ───
  instructionsForm: {
    gap: 8,
    paddingTop: 4,
  },
  inputLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: C.dim,
    letterSpacing: 0.5,
    marginTop: 2,
  },
  multilineInput: {
    minHeight: 74,
    maxHeight: 140,
    backgroundColor: C.cardInner,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: C.text,
    fontSize: 13,
    lineHeight: 18.5,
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
  },
  saveNotesBtn: {
    marginTop: 4,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveNotesBtnMuted: {
    backgroundColor: C.surfaceSoft,
    borderWidth: 1,
    borderColor: C.border,
  },
  saveNotesBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // ─── Hafıza Özeti & Ekleme/Düzenleme ───
  addNoteBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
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
  },
  editorHeading: {
    fontSize: 13.5,
    fontWeight: '800',
    color: C.purpleLight,
  },
  categoryChipsRow: {
    gap: 7,
    paddingVertical: 2,
  },
  categoryChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: C.surfaceSoft,
    borderWidth: 1,
    borderColor: C.border,
  },
  categoryChipActive: {
    backgroundColor: C.purpleBg,
    borderColor: C.purpleBorder,
  },
  categoryChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: C.muted,
  },
  categoryChipTextActive: {
    color: C.purpleLight,
    fontWeight: '700',
  },
  twoColInputs: {
    flexDirection: 'row',
    gap: 8,
  },
  halfCol: {
    flex: 1,
    gap: 4,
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
