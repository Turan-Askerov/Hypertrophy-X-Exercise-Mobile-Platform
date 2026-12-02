import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Reanimated, { SlideInLeft } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { ExpertPreferencesGateCard } from '@/components/expert/preferences-gate';
import { useExpertData } from '@/hooks/use-expert';
import { useWorkouts } from '@/hooks/use-workouts';
import {
  AI_PROVIDER_META,
  getEnvGeminiApiKey,
  loadAIConfig,
  resolveEffectiveCredentials,
  saveAIConfig,
  sendCoachMessage,
  type AIConfigState,
  type AIKeySourceMode,
  type AIProviderId,
} from '@/lib/ai-client';
import {
  buildUserTrainingContext,
  formatTrainingContextJson,
} from '@/lib/ai-context-builder';
import {
  BUILTIN_AI_SKILLS,
  buildCoachSystemPrompt,
  getDefaultEnabledSkillIds,
  type AISkillId,
} from '@/lib/ai-skills';
import { hasRequiredExpertPreferences } from '@/lib/expert-recommendation';

const C = {
  bg: '#080B14',
  surface: '#0C111E',
  card: '#101524',
  cardInner: '#0B0F1A',
  border: 'rgba(255, 255, 255, 0.08)',
  borderSoft: 'rgba(255, 255, 255, 0.05)',
  text: '#F8FAFC',
  muted: '#94A3B8',
  dim: '#64748B',
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(139, 92, 246, 0.38)',
  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.4)',
  amber: '#F59E0B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.14)',
  amberBorder: 'rgba(245, 158, 11, 0.36)',
  danger: '#EF4444',
  dangerLight: '#FCA5A5',
  dangerBg: 'rgba(239, 68, 68, 0.12)',
  dangerBorder: 'rgba(239, 68, 68, 0.32)',
};

const QUICK_PROMPTS = [
  'Son 4 haftamı analiz et',
  'Eksik kas gruplarım hangileri?',
  'Deload zamanım geldi mi?',
  'Sakatlığıma göre öneri ver',
] as const;

type WelcomeFeatureIconKey = 'volume' | 'plateau' | 'deload' | 'injury';

const WELCOME_FEATURES: readonly {
  id: string;
  label: string;
  color: string;
  icon: WelcomeFeatureIconKey;
  prompt: string;
}[] = [
  {
    id: 'volume',
    label: 'Hacim & MEV Analizi',
    color: '#34D399',
    icon: 'volume',
    prompt: 'Kas gruplarımın haftalık set hacmini MEV/MAV/MRV eşiklerine göre analiz et.',
  },
  {
    id: 'plateau',
    label: 'Plato & 1RM Çözümü',
    color: '#38BDF8',
    icon: 'plateau',
    prompt: 'Son 4 haftada plato yaşadığım hareketleri tespit et ve somut yükleme planı öner.',
  },
  {
    id: 'deload',
    label: 'Deload & Toparlanma',
    color: '#FBBF24',
    icon: 'deload',
    prompt: 'RPE ve yorgunluk verilerime göre deload zamanım geldi mi?',
  },
  {
    id: 'injury',
    label: 'Sakatlık Uyarlaması',
    color: '#C084FC',
    icon: 'injury',
    prompt: 'Aktif sakatlıklarıma ve ekipman havuzuma göre güvenli hareket alternatifleri öner.',
  },
];

const QUICK_FULL_ANALYSIS_PROMPT =
  'Son 4 haftalık antrenman geçmişimi hacim, progresyon ve toparlanma açısından kapsamlı analiz et.';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

interface ChatSession {
  id: string;
  title: string;
  updatedLabel: string;
  messages: ChatMessage[];
}

function createInitialSession(): ChatSession {
  return {
    id: `chat-${Date.now()}`,
    title: 'Yeni Antrenman Analizi',
    updatedLabel: 'Şimdi',
    messages: [],
  };
}

function BackIcon({ color = C.text, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function SidebarIcon({ color = C.text, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Rect x="3" y="4" width="18" height="16" rx="3.5" strokeWidth={1.9} />
      <Path strokeLinecap="round" strokeWidth={1.9} d="M9.5 4.5v15" />
    </Svg>
  );
}

function SearchIcon({ color = C.muted, size = 17 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
      />
    </Svg>
  );
}

function EditComposeIcon({ color = C.text, size = 17 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M11 4H5a2 2 0 00-2 2v13a2 2 0 002 2h13a2 2 0 002-2v-6"
      />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
      />
    </Svg>
  );
}

function SparkleIcon({ color = C.purpleLight, size = 17 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z"
      />
    </Svg>
  );
}

function ExportIcon({ color = C.text, size = 17 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"
      />
    </Svg>
  );
}

function PlusIcon({ color = C.text, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 5v14M5 12h14" />
    </Svg>
  );
}

function SettingsIcon({ color = C.text, size = 17 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 15a3 3 0 100-6 3 3 0 000 6z"
      />
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.8}
        d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c0 .69.4 1.31 1.02 1.59.16.07.33.11.49.11H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
      />
    </Svg>
  );
}

function SendIcon({ color = '#FFFFFF', size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M12 19V5M5 12l7-7 7 7" />
    </Svg>
  );
}

function FeatureChipIcon({
  icon,
  color,
  size = 15,
}: {
  icon: WelcomeFeatureIconKey;
  color: string;
  size?: number;
}) {
  if (icon === 'volume') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
        <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M18 20V10M12 20V4M6 20v-6" />
      </Svg>
    );
  }
  if (icon === 'plateau') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
        <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.1} d="M22 7l-8.5 8.5-5-5L2 17" />
        <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.1} d="M16 7h6v6" />
      </Svg>
    );
  }
  if (icon === 'deload') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
        <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.1} d="M3 12h4l3-7 4 14 3-7h4" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
      />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6M12 9v6" />
    </Svg>
  );
}

function CloseIcon({ color = C.muted, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M18 6L6 18M6 6l12 12" />
    </Svg>
  );
}

export default function ExpertAnalysisScreen() {
  const router = useRouter();
  const { expertData, isLoading: expertLoading } = useExpertData();
  const { workouts } = useWorkouts();

  const chatScrollRef = useRef<ScrollViewInstance | null>(null);

  // Sohbet oturumları
  const [sessions, setSessions] = useState<ChatSession[]>(() => [createInitialSession()]);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => sessions[0].id);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Modallar & Kenar Çubuğu Arama
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSearchOpen, setDrawerSearchOpen] = useState(false);
  const [drawerSearchQuery, setDrawerSearchQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);

  // AI Yapılandırma & Skills
  const [aiConfig, setAiConfig] = useState<AIConfigState>({
    keyMode: 'app_default',
    provider: 'gemini',
    customApiKey: '',
  });
  const [draftKeyMode, setDraftKeyMode] = useState<AIKeySourceMode>('app_default');
  const [draftProvider, setDraftProvider] = useState<AIProviderId>('gemini');
  const [draftApiKey, setDraftApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [enabledSkills, setEnabledSkills] = useState<AISkillId[]>(() =>
    getDefaultEnabledSkillIds()
  );

  useEffect(() => {
    let mounted = true;
    void loadAIConfig().then((loaded) => {
      if (!mounted) return;
      setAiConfig(loaded);
      setDraftKeyMode(loaded.keyMode);
      setDraftProvider(loaded.provider);
      setDraftApiKey(loaded.customApiKey);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId]
  );

  const trainingContext = useMemo(
    () => buildUserTrainingContext(expertData, workouts),
    [expertData, workouts]
  );
  const contextJson = useMemo(
    () => formatTrainingContextJson(trainingContext),
    [trainingContext]
  );
  const contextSizeKb = useMemo(
    () => Math.max(1, Math.round(contextJson.length / 1024)),
    [contextJson]
  );

  const effectiveCreds = useMemo(() => resolveEffectiveCredentials(aiConfig), [aiConfig]);
  const hasApiKeyReady = effectiveCreds.apiKey.length > 0;
  const hasEnvKey = getEnvGeminiApiKey().length > 0;

  const filteredSessions = useMemo(() => {
    const q = drawerSearchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => s.title.toLowerCase().includes(q));
  }, [drawerSearchQuery, sessions]);

  const userDisplayName = expertData?.user?.username || 'Hypertrophy-X';
  const userInitial = userDisplayName.charAt(0).toUpperCase();

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      chatScrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
  }, []);

  const handleOpenSettings = useCallback(() => {
    setDraftKeyMode(aiConfig.keyMode);
    setDraftProvider(aiConfig.provider);
    setDraftApiKey(aiConfig.customApiKey);
    setSettingsOpen(true);
  }, [aiConfig]);

  const handleSaveSettings = useCallback(async () => {
    const nextConfig: AIConfigState = {
      keyMode: draftKeyMode,
      provider: draftProvider,
      customApiKey: draftApiKey.trim(),
    };
    setAiConfig(nextConfig);
    try {
      await saveAIConfig(nextConfig);
      setSettingsOpen(false);
    } catch {
      Alert.alert('Hata', 'API ayarları kaydedilemedi.');
    }
  }, [draftApiKey, draftKeyMode, draftProvider]);

  const handleShareJson = useCallback(async () => {
    try {
      await Share.share({
        title: 'hypertrophy-training-context.json',
        message: contextJson,
      });
    } catch {
      Alert.alert('Hata', 'JSON verisi paylaşılamadı.');
    }
  }, [contextJson]);

  const handleToggleSkill = useCallback((skillId: AISkillId, locked: boolean) => {
    if (locked) return;
    setEnabledSkills((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    );
  }, []);

  const handleCreateNewChat = useCallback(() => {
    const fresh = createInitialSession();
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setDrawerOpen(false);
  }, []);

  const handleDeleteChat = useCallback(
    (id: string) => {
      setSessions((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((s) => s.id !== id);
        if (activeSessionId === id && next.length > 0) {
          setActiveSessionId(next[0].id);
        }
        return next;
      });
    },
    [activeSessionId]
  );

  const handleSend = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? inputText).trim();
      if (!text || isSending) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
      };

      const targetSessionId = activeSession.id;
      const previousHistory = activeSession.messages
        .filter((m) => !m.isError)
        .map((m) => ({ role: m.role, content: m.content }));

      setInputText('');
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== targetSessionId) return s;
          const nextTitle =
            s.title === 'Yeni Antrenman Analizi'
              ? text.length > 28
                ? `${text.slice(0, 28)}…`
                : text
              : s.title;
          return {
            ...s,
            title: nextTitle,
            updatedLabel: 'Az önce',
            messages: [...s.messages, userMsg],
          };
        })
      );
      scrollToBottom();

      setIsSending(true);
      try {
        const systemPrompt = buildCoachSystemPrompt({
          enabledSkillIds: enabledSkills,
          userContextJson: contextJson,
        });

        const reply = await sendCoachMessage({
          provider: effectiveCreds.provider,
          apiKey: effectiveCreds.apiKey,
          systemPrompt,
          messages: [...previousHistory, { role: 'user', content: text }],
        });

        const aiMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply,
        };

        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId
              ? { ...s, updatedLabel: 'Az önce', messages: [...s.messages, aiMsg] }
              : s
          )
        );
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Yapay zeka yanıt verirken bir hata oluştu.';
        const errMsg: ChatMessage = {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: msg,
          isError: true,
        };
        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId ? { ...s, messages: [...s.messages, errMsg] } : s
          )
        );
      } finally {
        setIsSending(false);
        scrollToBottom();
      }
    },
    [
      activeSession.id,
      activeSession.messages,
      contextJson,
      effectiveCreds.apiKey,
      effectiveCreds.provider,
      enabledSkills,
      inputText,
      isSending,
      scrollToBottom,
    ]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      {/* ─── Üst Başlık Barı ─── */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.iconBtn}
            activeOpacity={0.7}
            accessibilityLabel="Geri dön"
          >
            <BackIcon size={20} color={C.text} />
          </TouchableOpacity>

          <View style={styles.headerTitleCol}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {activeSession.title}
            </Text>
            <View style={styles.headerSubRow}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: hasApiKeyReady ? C.emeraldLight : C.amberLight },
                ]}
              />
              <Text
                style={[
                  styles.headerSubtitle,
                  { color: hasApiKeyReady ? C.emeraldLight : C.amberLight },
                ]}
                numberOfLines={1}
              >
                {effectiveCreds.sourceLabel}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={handleOpenSettings}
            style={styles.iconBtn}
            activeOpacity={0.75}
            accessibilityLabel="AI ve API ayarları"
          >
            <SettingsIcon size={17} color={C.text} />
          </TouchableOpacity>
        </View>
      </View>

      {expertLoading && !expertData ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={C.purpleLight} />
          <Text style={styles.loadingText}>Antrenman verilerin hazırlanıyor...</Text>
        </View>
      ) : !hasRequiredExpertPreferences(expertData) ? (
        <View style={styles.gateCenter}>
          <ExpertPreferencesGateCard
            onGoToPreferences={() => router.push('/(app)/workout-preferences' as never)}
          />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* ─── Geri Butonunun Altındaki Kenar Çubuğu Açma Butonu ─── */}
          <View style={styles.sidebarToggleRow}>
            <TouchableOpacity
              onPress={() => setDrawerOpen(true)}
              style={styles.sidebarToggleBtn}
              activeOpacity={0.75}
              accessibilityLabel="Kenar çubuğunu aç"
            >
              <SidebarIcon size={18} color={C.text} />
            </TouchableOpacity>
          </View>

          {/* ─── API Anahtarı Yoksa Hızlı Yönlendirme Kartı ─── */}
          {!hasApiKeyReady ? (
            <View style={styles.apiWarningBanner}>
              <View style={styles.apiWarningTextCol}>
                <Text style={styles.apiWarningTitle}>API Anahtarı Gerekli</Text>
                <Text style={styles.apiWarningDesc}>
                  Sohbeti başlatmak için .env dosyasına EXPO_PUBLIC_GEMINI_API_KEY ekle veya
                  aşağıdan kendi API anahtarını gir.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.apiWarningBtn}
                activeOpacity={0.8}
                onPress={() => {
                  setDraftKeyMode('custom_byok');
                  setSettingsOpen(true);
                }}
              >
                <Text style={styles.apiWarningBtnText}>Anahtar Gir</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {activeSession.messages.length === 0 && !isSending ? (
            /* ─── Boş Durum: Ortalanmış "Hoş geldiniz" Karşılama Ekranı ─── */
            <ScrollView
              style={styles.flexOne}
              contentContainerStyle={styles.welcomeContainer}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.welcomeTitle}>Hoş geldiniz</Text>

              <View style={styles.heroComposerCard}>
                <TextInput
                  style={styles.heroComposerInput}
                  placeholder="Antrenman geçmişin hakkında bir soru sor..."
                  placeholderTextColor={C.dim}
                  value={inputText}
                  onChangeText={setInputText}
                  multiline
                  maxLength={1200}
                  selectionColor={C.purple}
                  textAlignVertical="top"
                />

                <View style={styles.heroComposerFooter}>
                  <TouchableOpacity
                    style={styles.heroPlusBtn}
                    activeOpacity={0.75}
                    onPress={handleOpenSettings}
                    accessibilityLabel="JSON ve API ayarları"
                  >
                    <PlusIcon size={16} color={C.muted} />
                  </TouchableOpacity>

                  <View style={styles.heroFooterRight}>
                    <TouchableOpacity
                      style={styles.heroModePill}
                      activeOpacity={0.75}
                      onPress={handleOpenSettings}
                    >
                      <Text style={styles.heroModePillText}>Koç Modu ▾</Text>
                    </TouchableOpacity>

                    {inputText.trim().length > 0 ? (
                      <TouchableOpacity
                        style={styles.composerSendBtn}
                        activeOpacity={0.8}
                        onPress={() => void handleSend()}
                        accessibilityLabel="Gönder"
                      >
                        <SendIcon size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        style={styles.heroLuckyBtn}
                        activeOpacity={0.8}
                        onPress={() => void handleSend(QUICK_FULL_ANALYSIS_PROMPT)}
                      >
                        <SparkleIcon size={14} color={C.purpleLight} />
                        <Text style={styles.heroLuckyBtnText}>Hızlı Analiz</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.heroFeaturesScroll}
                contentContainerStyle={styles.heroFeaturesRow}
                keyboardShouldPersistTaps="handled"
              >
                {WELCOME_FEATURES.map((feat) => (
                  <TouchableOpacity
                    key={feat.id}
                    style={styles.heroFeatureChip}
                    activeOpacity={0.75}
                    onPress={() => void handleSend(feat.prompt)}
                  >
                    <FeatureChipIcon icon={feat.icon} color={feat.color} size={15} />
                    <Text style={styles.heroFeatureChipText}>{feat.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </ScrollView>
          ) : (
            <>
              {/* ─── Sohbet Mesaj Alanı ─── */}
              <ScrollView
                ref={chatScrollRef}
                style={styles.flexOne}
                contentContainerStyle={styles.chatContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {activeSession.messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <View
                      key={msg.id}
                      style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAi]}
                    >
                      {!isUser ? (
                        <View style={styles.aiSenderRow}>
                          <View style={styles.aiAvatar}>
                            <Text style={styles.aiAvatarText}>✦</Text>
                          </View>
                          <Text style={styles.aiSenderLabel}>Hypertrophy AI Koç</Text>
                        </View>
                      ) : null}

                      <View
                        style={[
                          styles.bubble,
                          isUser
                            ? styles.bubbleUser
                            : msg.isError
                              ? styles.bubbleError
                              : styles.bubbleAi,
                        ]}
                      >
                        <Text
                          style={[
                            styles.bubbleText,
                            msg.isError ? styles.bubbleTextError : null,
                          ]}
                        >
                          {msg.content}
                        </Text>
                      </View>
                    </View>
                  );
                })}

                {isSending ? (
                  <View style={[styles.msgRow, styles.msgRowAi]}>
                    <View style={styles.aiSenderRow}>
                      <View style={styles.aiAvatar}>
                        <Text style={styles.aiAvatarText}>✦</Text>
                      </View>
                      <Text style={styles.aiSenderLabel}>Hypertrophy AI Koç</Text>
                    </View>
                    <View style={[styles.bubble, styles.bubbleAi, styles.typingBubble]}>
                      <ActivityIndicator size="small" color={C.purpleLight} />
                      <Text style={styles.typingText}>Verilerin analiz ediliyor...</Text>
                    </View>
                  </View>
                ) : null}
              </ScrollView>

              {/* ─── Hazır Soru Çipleri ─── */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipsScroll}
                contentContainerStyle={styles.chipsRow}
                keyboardShouldPersistTaps="handled"
              >
                {QUICK_PROMPTS.map((prompt) => (
                  <TouchableOpacity
                    key={prompt}
                    style={styles.promptChip}
                    activeOpacity={0.75}
                    onPress={() => void handleSend(prompt)}
                    disabled={isSending}
                  >
                    <Text style={styles.promptChipText}>{prompt}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* ─── Gemini / ChatGPT Tarzı Alt Mesaj Çubuğu ─── */}
              <View style={styles.composerWrap}>
                <View style={styles.composer}>
                  <TouchableOpacity
                    style={styles.composerPlusBtn}
                    activeOpacity={0.75}
                    onPress={handleOpenSettings}
                    accessibilityLabel="JSON ve API ayarları"
                  >
                    <PlusIcon size={17} color={C.muted} />
                  </TouchableOpacity>

                  <TextInput
                    style={styles.composerInput}
                    placeholder="Antrenmanın hakkında sor..."
                    placeholderTextColor={C.dim}
                    value={inputText}
                    onChangeText={setInputText}
                    multiline
                    maxLength={1200}
                    selectionColor={C.purple}
                  />

                  <TouchableOpacity
                    style={[
                      styles.composerSendBtn,
                      (!inputText.trim() || isSending) && styles.composerSendBtnDisabled,
                    ]}
                    activeOpacity={0.8}
                    disabled={!inputText.trim() || isSending}
                    onPress={() => void handleSend()}
                    accessibilityLabel="Gönder"
                  >
                    <SendIcon size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </KeyboardAvoidingView>
      )}

      {/* ─── SOL KENAR ÇUBUĞU (GEMINI STİLİ) ─── */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.drawerBackdrop}>
          <Reanimated.View entering={SlideInLeft.duration(200)} style={styles.drawerPanel}>
            {/* Üst Marka + Arama + Kenar Çubuğu Kapatma İkonu */}
            <View style={styles.drawerHead}>
              <View style={styles.drawerBrandRow}>
                <SparkleIcon size={19} color={C.purpleLight} />
                <Text style={styles.drawerBrandTitle}>Hypertrophy AI</Text>
              </View>

              <View style={styles.drawerHeadActions}>
                <TouchableOpacity
                  style={styles.drawerIconBtn}
                  activeOpacity={0.7}
                  onPress={() => {
                    setDrawerSearchOpen((v) => !v);
                    if (drawerSearchOpen) setDrawerSearchQuery('');
                  }}
                  accessibilityLabel="Sohbetlerde ara"
                >
                  <SearchIcon size={17} color={drawerSearchOpen ? C.purpleLight : C.muted} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.drawerCollapseBtn}
                  activeOpacity={0.75}
                  onPress={() => setDrawerOpen(false)}
                  accessibilityLabel="Kenar çubuğunu kapat"
                >
                  <SidebarIcon size={17} color={C.text} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Opsiyonel Sohbet Arama Alanı */}
            {drawerSearchOpen ? (
              <TextInput
                style={styles.drawerSearchInput}
                value={drawerSearchQuery}
                onChangeText={setDrawerSearchQuery}
                placeholder="Sohbetlerde ara..."
                placeholderTextColor={C.dim}
                autoFocus
                selectionColor={C.purple}
              />
            ) : null}

            {/* Ana Hızlı Menü Satırları (Gemini Düz Liste Stili) */}
            <View style={styles.drawerActionsList}>
              <TouchableOpacity
                style={styles.drawerActionRow}
                activeOpacity={0.7}
                onPress={handleCreateNewChat}
              >
                <EditComposeIcon size={17} color={C.text} />
                <Text style={styles.drawerActionText}>Yeni sohbet</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.drawerActionRow}
                activeOpacity={0.7}
                onPress={() => {
                  setDrawerOpen(false);
                  handleOpenSettings();
                }}
              >
                <SparkleIcon size={17} color={C.purpleLight} />
                <Text style={styles.drawerActionText}>Bilimsel Skills</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.drawerActionRow}
                activeOpacity={0.7}
                onPress={() => {
                  setDrawerOpen(false);
                  void handleShareJson();
                }}
              >
                <ExportIcon size={17} color={C.text} />
                <Text style={styles.drawerActionText}>JSON Veri Paketi</Text>
                <Text style={styles.drawerActionMeta}>{contextSizeKb} KB</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.drawerDivider} />

            {/* Kayıtlı Sohbetler Başlığı */}
            <View style={styles.drawerSectionRow}>
              <Text style={styles.drawerSectionLabel}>Tümü</Text>
              <Text style={styles.drawerSectionCount}>{filteredSessions.length}</Text>
            </View>

            {/* Sohbet Listesi (Gemini Düz Pill Satırları) */}
            <ScrollView style={styles.flexOne} showsVerticalScrollIndicator={false}>
              {filteredSessions.map((session) => {
                const isActive = session.id === activeSession.id;
                return (
                  <TouchableOpacity
                    key={session.id}
                    style={[styles.chatHistoryItem, isActive && styles.chatHistoryItemActive]}
                    activeOpacity={0.72}
                    onPress={() => {
                      setActiveSessionId(session.id);
                      setDrawerOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.chatHistoryTitle,
                        isActive && styles.chatHistoryTitleActive,
                      ]}
                      numberOfLines={1}
                    >
                      {session.title}
                    </Text>

                    {sessions.length > 1 ? (
                      <TouchableOpacity
                        style={styles.chatDeleteBtn}
                        onPress={() => handleDeleteChat(session.id)}
                        hitSlop={8}
                      >
                        <CloseIcon size={12} color={C.dim} />
                      </TouchableOpacity>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Alt Kullanıcı & Ayarlar Çubuğu (Gemini Alt Profil Satırı) */}
            <View style={styles.drawerFooter}>
              <View style={styles.drawerUserRow}>
                <View style={styles.drawerUserAvatar}>
                  <Text style={styles.drawerUserAvatarText}>{userInitial}</Text>
                </View>
                <View style={styles.drawerUserMeta}>
                  <Text style={styles.drawerUserName} numberOfLines={1}>
                    {userDisplayName}
                  </Text>
                  <Text style={styles.drawerUserPlan} numberOfLines={1}>
                    {aiConfig.keyMode === 'custom_byok'
                      ? AI_PROVIDER_META[aiConfig.provider].label
                      : 'Gemini 3.5 · .env'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.drawerIconBtn}
                activeOpacity={0.7}
                onPress={() => {
                  setDrawerOpen(false);
                  handleOpenSettings();
                }}
                accessibilityLabel="AI Ayarları"
              >
                <SettingsIcon size={17} color={C.muted} />
              </TouchableOpacity>
            </View>
          </Reanimated.View>
          <Pressable style={styles.drawerDismissArea} onPress={() => setDrawerOpen(false)} />
        </View>
      </Modal>

      {/* ─── AI, API ANAHTARI, SKILLS & JSON ORTALANMIŞ PANO ─── */}
      <Modal
        visible={settingsOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSettingsOpen(false)}
      >
        <View style={styles.centerModalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSettingsOpen(false)}
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.centerModalCard}
          >
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>AI Bağlantısı & Veri Paketi</Text>
              <TouchableOpacity
                style={styles.smallCloseBtn}
                onPress={() => setSettingsOpen(false)}
              >
                <CloseIcon size={15} color={C.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              {/* 1. Anahtar Kaynağı Modu */}
              <Text style={styles.fieldLabel}>API ANAHTARI KAYNAĞI</Text>
              <View style={styles.segmentRow}>
                <TouchableOpacity
                  style={[
                    styles.segmentBtn,
                    draftKeyMode === 'app_default' && styles.segmentBtnActive,
                  ]}
                  onPress={() => setDraftKeyMode('app_default')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.segmentBtnText,
                      draftKeyMode === 'app_default' && styles.segmentBtnTextActive,
                    ]}
                  >
                    Hazır Anahtar (.env)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.segmentBtn,
                    draftKeyMode === 'custom_byok' && styles.segmentBtnActive,
                  ]}
                  onPress={() => setDraftKeyMode('custom_byok')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.segmentBtnText,
                      draftKeyMode === 'custom_byok' && styles.segmentBtnTextActive,
                    ]}
                  >
                    Kendi API Anahtarım
                  </Text>
                </TouchableOpacity>
              </View>

              {draftKeyMode === 'app_default' ? (
                <View style={styles.envInfoBox}>
                  <Text style={styles.envInfoTitle}>
                    {hasEnvKey
                      ? '✓ .env Gemini API Anahtarı Algılandı'
                      : '⚠ .env İçinde Anahtar Boş'}
                  </Text>
                  <Text style={styles.envInfoDesc}>
                    Geliştirme ortamında `.env` dosyasındaki `EXPO_PUBLIC_GEMINI_API_KEY`
                    değerini kullanır (Google AI Studio · gemini-3.5-flash-lite).
                  </Text>
                </View>
              ) : (
                <>
                  {/* 2. Sağlayıcı Seçimi */}
                  <Text style={styles.fieldLabel}>AI SAĞLAYICI</Text>
                  <View style={styles.providerRow}>
                    {(['gemini', 'openai', 'anthropic'] as AIProviderId[]).map((pid) => {
                      const active = draftProvider === pid;
                      return (
                        <TouchableOpacity
                          key={pid}
                          style={[styles.providerChip, active && styles.providerChipActive]}
                          onPress={() => setDraftProvider(pid)}
                          activeOpacity={0.75}
                        >
                          <Text
                            style={[
                              styles.providerChipText,
                              active && styles.providerChipTextActive,
                            ]}
                            numberOfLines={1}
                          >
                            {AI_PROVIDER_META[pid].label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* 3. API Key Input */}
                  <View style={styles.inputLabelRow}>
                    <Text style={styles.fieldLabel}>
                      API ANAHTARI ({AI_PROVIDER_META[draftProvider].model})
                    </Text>
                    <TouchableOpacity onPress={() => setShowApiKey((v) => !v)} hitSlop={8}>
                      <Text style={styles.toggleMaskText}>
                        {showApiKey ? 'Gizle' : 'Göster'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={styles.apiKeyInput}
                    value={draftApiKey}
                    onChangeText={setDraftApiKey}
                    placeholder={AI_PROVIDER_META[draftProvider].placeholder}
                    placeholderTextColor={C.dim}
                    secureTextEntry={!showApiKey}
                    autoCapitalize="none"
                    autoCorrect={false}
                    selectionColor={C.purple}
                  />
                  <Text style={styles.helperNote}>
                    Anahtarın yalnızca cihazındaki güvenli depolamada (SecureStore) saklanır.
                  </Text>
                </>
              )}

              {/* 4. Gömülü Bilimsel Skills */}
              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                GÖMÜLÜ BİLİMSEL SKILLS
              </Text>
              <View style={styles.skillsWrap}>
                {BUILTIN_AI_SKILLS.map((skill) => {
                  const isActive = skill.locked || enabledSkills.includes(skill.id);
                  return (
                    <TouchableOpacity
                      key={skill.id}
                      style={[
                        styles.skillChip,
                        skill.locked
                          ? styles.skillChipLocked
                          : isActive
                            ? styles.skillChipActive
                            : styles.skillChipOff,
                      ]}
                      activeOpacity={skill.locked ? 1 : 0.75}
                      onPress={() => handleToggleSkill(skill.id, skill.locked)}
                    >
                      <Text
                        style={[
                          styles.skillChipText,
                          skill.locked
                            ? styles.skillChipTextLocked
                            : isActive
                              ? styles.skillChipTextActive
                              : styles.skillChipTextOff,
                        ]}
                      >
                        {skill.locked ? '🔒 ' : isActive ? '✓ ' : '+ '}
                        {skill.shortLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* 5. JSON Veri Paketi */}
              <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
                ANTRENMAN META VERİSİ (JSON · {contextSizeKb} KB)
              </Text>
              <View style={styles.jsonBox}>
                <Text style={styles.jsonPreviewText} numberOfLines={5}>
                  {contextJson}
                </Text>
                <TouchableOpacity
                  style={styles.jsonShareBtn}
                  activeOpacity={0.8}
                  onPress={() => void handleShareJson()}
                >
                  <Text style={styles.jsonShareBtnText}>JSON İndir / Paylaş</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.saveSettingsBtn}
              activeOpacity={0.8}
              onPress={() => void handleSaveSettings()}
            >
              <Text style={styles.saveSettingsBtnText}>Ayarları Kaydet</Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>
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
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.borderSoft,
    gap: 8,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 0,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: C.text,
  },
  headerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  headerSubtitle: {
    fontSize: 10.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13.5,
    color: C.muted,
    fontWeight: '600',
  },
  gateCenter: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  sidebarToggleRow: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sidebarToggleBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ─── Boş Durum: Ortalanmış "Hoş geldiniz" Karşılama Alanı ───
  welcomeContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingBottom: 42,
  },
  welcomeTitle: {
    fontSize: 30,
    fontWeight: '700',
    color: C.text,
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 24,
  },
  heroComposerCard: {
    backgroundColor: C.card,
    borderWidth: 1.2,
    borderColor: 'rgba(139, 92, 246, 0.32)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
  },
  heroComposerInput: {
    minHeight: 70,
    maxHeight: 130,
    fontSize: 14.5,
    color: C.text,
    lineHeight: 20,
    paddingTop: 0,
    paddingBottom: 8,
  },
  heroComposerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  heroPlusBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFooterRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroModePill: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroModePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.text,
  },
  heroLuckyBtn: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroLuckyBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.text,
  },
  heroFeaturesScroll: {
    flexGrow: 0,
    marginTop: 16,
  },
  heroFeaturesRow: {
    gap: 8,
    paddingRight: 8,
  },
  heroFeatureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  heroFeatureChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  apiWarningBanner: {
    marginHorizontal: 14,
    marginBottom: 6,
    padding: 12,
    borderRadius: 13,
    backgroundColor: C.amberBg,
    borderWidth: 1,
    borderColor: C.amberBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  apiWarningTextCol: {
    flex: 1,
    gap: 2,
  },
  apiWarningTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: C.amberLight,
  },
  apiWarningDesc: {
    fontSize: 11,
    color: '#FDE68A',
    lineHeight: 15.5,
  },
  apiWarningBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
    flexShrink: 0,
  },
  apiWarningBtnText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: C.purpleLight,
  },
  chatContent: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 14,
    gap: 14,
  },
  msgRow: {
    maxWidth: '92%',
    gap: 4,
  },
  msgRowUser: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  msgRowAi: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
    maxWidth: '96%',
  },
  aiSenderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  aiAvatar: {
    width: 20,
    height: 20,
    borderRadius: 7,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiAvatarText: {
    fontSize: 11,
    color: C.purpleLight,
    fontWeight: '800',
  },
  aiSenderLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: C.purpleLight,
  },
  bubble: {
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 16,
  },
  bubbleUser: {
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderWidth: 1,
    borderColor: C.purpleBorder,
    borderBottomRightRadius: 5,
  },
  bubbleAi: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderTopLeftRadius: 5,
  },
  bubbleError: {
    backgroundColor: C.dangerBg,
    borderWidth: 1,
    borderColor: C.dangerBorder,
    borderTopLeftRadius: 5,
  },
  bubbleText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: C.text,
  },
  bubbleTextError: {
    color: C.dangerLight,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typingText: {
    fontSize: 12.5,
    color: C.muted,
    fontWeight: '600',
  },
  chipsScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  chipsRow: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    gap: 7,
  },
  promptChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
  },
  promptChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: C.muted,
  },
  composerWrap: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: C.borderSoft,
    backgroundColor: C.bg,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 22,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  composerPlusBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  composerInput: {
    flex: 1,
    minHeight: 34,
    maxHeight: 104,
    color: C.text,
    fontSize: 13.5,
    paddingTop: 7,
    paddingBottom: 7,
    paddingHorizontal: 4,
  },
  composerSendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.purple,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  composerSendBtnDisabled: {
    opacity: 0.4,
  },

  // ─── Sol Kenar Çubuğu (Gemini Stili) ───
  drawerBackdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(3, 5, 12, 0.72)',
  },
  drawerPanel: {
    width: '82%',
    maxWidth: 316,
    height: '100%',
    backgroundColor: '#0E121D',
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 52,
    paddingHorizontal: 14,
    paddingBottom: 20,
  },
  drawerDismissArea: {
    flex: 1,
  },
  drawerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  drawerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  drawerBrandTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.2,
  },
  drawerHeadActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  drawerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerCollapseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerSearchInput: {
    backgroundColor: C.cardInner,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    color: C.text,
    fontSize: 13,
    marginBottom: 10,
  },
  drawerActionsList: {
    gap: 2,
    marginBottom: 12,
  },
  drawerActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 11,
  },
  drawerActionText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: C.text,
  },
  drawerActionMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: C.dim,
  },
  drawerDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginBottom: 12,
  },
  drawerSectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  drawerSectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: C.muted,
  },
  drawerSectionCount: {
    fontSize: 11,
    fontWeight: '700',
    color: C.dim,
  },
  smallCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatHistoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 2,
  },
  chatHistoryItemActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
  },
  chatHistoryTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: '#CBD5E1',
  },
  chatHistoryTitleActive: {
    fontWeight: '700',
    color: C.text,
  },
  chatDeleteBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    paddingTop: 12,
    marginTop: 8,
  },
  drawerUserRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  drawerUserAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerUserAvatarText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: C.purpleLight,
  },
  drawerUserMeta: {
    flex: 1,
    minWidth: 0,
  },
  drawerUserName: {
    fontSize: 13,
    fontWeight: '700',
    color: C.text,
  },
  drawerUserPlan: {
    fontSize: 11,
    fontWeight: '600',
    color: C.dim,
    marginTop: 1,
  },

  // ─── Ortalanmış Ayarlar Panosu ───
  centerModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 5, 12, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  centerModalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '84%',
    backgroundColor: '#0E1424',
    borderWidth: 1.5,
    borderColor: C.purpleBorder,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: C.text,
  },
  sheetScrollContent: {
    paddingBottom: 14,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: C.muted,
    letterSpacing: 0.7,
    marginBottom: 7,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: C.cardInner,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: C.purpleBg,
    borderColor: C.purple,
  },
  segmentBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.muted,
  },
  segmentBtnTextActive: {
    color: C.purpleLight,
  },
  envInfoBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: C.cardInner,
    borderWidth: 1,
    borderColor: C.border,
    gap: 4,
  },
  envInfoTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: C.emeraldLight,
  },
  envInfoDesc: {
    fontSize: 11.5,
    color: C.muted,
    lineHeight: 17,
  },
  providerRow: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: 12,
  },
  providerChip: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: C.cardInner,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  providerChipActive: {
    backgroundColor: C.purpleBg,
    borderColor: C.purple,
  },
  providerChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: C.muted,
  },
  providerChipTextActive: {
    color: C.purpleLight,
  },
  inputLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleMaskText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: C.purpleLight,
    marginBottom: 7,
  },
  apiKeyInput: {
    backgroundColor: C.cardInner,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: C.text,
    fontSize: 13,
  },
  helperNote: {
    fontSize: 11,
    color: C.dim,
    marginTop: 6,
    lineHeight: 16,
  },
  skillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  skillChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  skillChipLocked: {
    backgroundColor: C.purpleBg,
    borderColor: C.purpleBorder,
  },
  skillChipActive: {
    backgroundColor: C.emeraldBg,
    borderColor: C.emeraldBorder,
  },
  skillChipOff: {
    backgroundColor: C.cardInner,
    borderColor: C.border,
  },
  skillChipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  skillChipTextLocked: {
    color: C.purpleLight,
  },
  skillChipTextActive: {
    color: C.emeraldLight,
  },
  skillChipTextOff: {
    color: C.dim,
  },
  jsonBox: {
    backgroundColor: '#070A12',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 10,
    gap: 10,
  },
  jsonPreviewText: {
    fontSize: 10.5,
    color: '#93C5FD',
    lineHeight: 15,
  },
  jsonShareBtn: {
    height: 36,
    borderRadius: 9,
    backgroundColor: C.emeraldBg,
    borderWidth: 1,
    borderColor: C.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jsonShareBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: C.emeraldLight,
  },
  saveSettingsBtn: {
    marginTop: 8,
    height: 46,
    borderRadius: 12,
    backgroundColor: C.purpleBg,
    borderWidth: 1.5,
    borderColor: C.purple,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveSettingsBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: C.purpleLight,
  },
});
