import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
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
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { expertApi } from '@/api/expert';
import { ExpertPreferencesGateCard } from '@/components/expert/preferences-gate';
import { TopNeonToast, type TopNeonToastTone } from '@/components/ui/top-neon-toast';
import { useFeedback } from '@/providers/feedback-provider';
import { getUserErrorInfo, getUserErrorMessage } from '@/lib/user-error';
import { useAIChatSessionDetail, useAIChatSessions } from '@/hooks/use-ai-chats';
import { useExpertData } from '@/hooks/use-expert';
import { useWorkouts } from '@/hooks/use-workouts';
import {
  computeSessionTitle,
  DEFAULT_CHAT_TITLE,
  mergeSidebarSessions,
  resolveActiveSession,
  type ChatMessageItem,
  type SidebarChatItem,
} from '@/lib/ai-chat-state';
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
  type AICoachTone,
  type AISkillId,
} from '@/lib/ai-skills';
import { hasRequiredExpertPreferences } from '@/lib/expert-recommendation';

const SCREEN_HEIGHT = Dimensions.get('screen').height;
const INITIAL_WINDOW_HEIGHT = Dimensions.get('window').height;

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

const COACH_TONE_LABELS: Record<AICoachTone, string> = {
  scientific: 'Bilimsel',
  concise: 'Kısa & Net',
  strict: 'Sert',
};

const COACH_TONE_ORDER: readonly AICoachTone[] = ['scientific', 'concise', 'strict'];
const ANALYSIS_DAYS_ORDER: readonly number[] = [14, 28, 90];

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

function MoreVerticalIcon({ color = C.muted, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Circle cx="12" cy="5" r="1.8" />
      <Circle cx="12" cy="12" r="1.8" />
      <Circle cx="12" cy="19" r="1.8" />
    </Svg>
  );
}

function ShareIcon({ color = C.text, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="18" cy="5" r="2.5" strokeWidth={1.9} />
      <Circle cx="6" cy="12" r="2.5" strokeWidth={1.9} />
      <Circle cx="18" cy="19" r="2.5" strokeWidth={1.9} />
      <Path strokeLinecap="round" strokeWidth={1.9} d="M8.3 10.9l7.4-4.7M8.3 13.1l7.4 4.7" />
    </Svg>
  );
}

function PinIcon({ color = C.text, size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M12 17v5M9 4h6l1 6 2 3H6l2-3 1-6z"
      />
    </Svg>
  );
}

function PinOffIcon({ color = C.text, size = 15 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M12 17v5M9 4h6l1 6 2 3H6l2-3 1-6zM3 3l18 18"
      />
    </Svg>
  );
}

function TrashIcon({ color = C.dangerLight, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M6 6l1 14a1 1 0 001 1h8a1 1 0 001-1l1-14"
      />
    </Svg>
  );
}

function KeyIcon({ color = C.purpleLight, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="7.5" cy="15.5" r="4.5" strokeWidth={1.9} />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M10.9 12.1L20 3M17 6l3 3" />
    </Svg>
  );
}

function ClockIcon({ color = C.text, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="9" strokeWidth={1.9} />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.9} d="M12 7v5l3 2" />
    </Svg>
  );
}

function SlidersInlineIcon({ color = C.text, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"
      />
    </Svg>
  );
}

function ShieldCheckIcon({ color = C.emeraldLight, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
      />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4" />
    </Svg>
  );
}

const StreamingAssistantText = React.memo(function StreamingAssistantText({
  text,
  animate,
  onTick,
  onDone,
}: {
  text: string;
  animate: boolean;
  onTick?: () => void;
  onDone?: () => void;
}) {
  const [visibleCount, setVisibleCount] = useState(() => (animate ? 0 : text.length));
  const onTickRef = useRef(onTick);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onTickRef.current = onTick;
    onDoneRef.current = onDone;
  }, [onTick, onDone]);

  useEffect(() => {
    if (!animate) {
      return;
    }

    const total = text.length;
    if (total === 0) {
      onDoneRef.current?.();
      return;
    }

    // Uzun yanıtlarda da akıcı ve dengeli hızda (harf/kelime akışı) tamamlanması için uyarlanabilir adım
    const charsPerTick = total > 650 ? 4 : total > 300 ? 3 : 2;
    let current = 0;
    let tickNum = 0;

    const timer = setInterval(() => {
      current = Math.min(total, current + charsPerTick);
      tickNum += 1;
      setVisibleCount(current);

      if (tickNum % 6 === 0 || current === total) {
        onTickRef.current?.();
      }

      if (current >= total) {
        clearInterval(timer);
        onDoneRef.current?.();
      }
    }, 18);

    return () => {
      clearInterval(timer);
    };
  }, [text, animate]);

  const isTyping = animate && visibleCount < text.length;
  const displayed = isTyping ? text.slice(0, visibleCount) : text;

  return (
    <Text style={styles.bubbleText}>
      {displayed}
      {isTyping ? <Text style={styles.streamCursor}>▍</Text> : null}
    </Text>
  );
});

export default function ExpertAnalysisScreen() {
  const router = useRouter();
  const { expertData, isLoading: expertLoading } = useExpertData();
  const { workouts } = useWorkouts();
  const {
    sessions: savedSessions,
    appendMessagesMutation,
    deleteSessionMutation,
    updateSessionMutation,
  } = useAIChatSessions();

  const chatScrollRef = useRef<ScrollViewInstance | null>(null);

  // Sohbet oturumları (activeSessionId null = Hoş geldiniz boş durumu; yalnızca mesaj atılınca kayıt açılır)
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [pendingSession, setPendingSession] = useState<SidebarChatItem | null>(null);
  const [localMessagesBySession, setLocalMessagesBySession] = useState<
    Record<string, ChatMessageItem[]>
  >({});
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [animatingMessageId, setAnimatingMessageId] = useState<string | null>(null);

  // Modallar & Kenar Çubuğu Arama / 3 Nokta & Alt Ayar Menüsü
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSearchOpen, setDrawerSearchOpen] = useState(false);
  const [drawerSearchQuery, setDrawerSearchQuery] = useState('');
  const [drawerSettingsOpen, setDrawerSettingsOpen] = useState(false);
  const [menuTarget, setMenuTarget] = useState<{ session: SidebarChatItem; anchorY: number } | null>(
    null
  );
  const [renameTarget, setRenameTarget] = useState<SidebarChatItem | null>(null);
  const [renameText, setRenameText] = useState('');
  const [chatToDelete, setChatToDelete] = useState<SidebarChatItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);
  const { showErrorNotice } = useFeedback();
  const [toastState, setToastState] = useState<{
    visible: boolean;
    title?: string;
    message: string;
    tone: TopNeonToastTone;
  }>({
    visible: false,
    message: '',
    tone: 'success',
  });
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  const showToast = useCallback(
    (
      input:
        | string
        | { message: string; title?: string; tone?: TopNeonToastTone; durationMs?: number }
    ) => {
      const normalized =
        typeof input === 'string' ? { message: input, tone: 'success' as const } : input;
      const tone: TopNeonToastTone = normalized.tone ?? 'success';
      const durationMs =
        normalized.durationMs ?? (tone === 'error' || tone === 'warning' ? 3600 : 2800);

      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToastState({
        visible: true,
        title: normalized.title,
        message: normalized.message,
        tone,
      });
      toastTimerRef.current = setTimeout(() => {
        setToastState((prev) => ({ ...prev, visible: false }));
        toastTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  // AI Yapılandırma, Skills & Koç Tercihleri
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
  const [coachTone, setCoachTone] = useState<AICoachTone>('scientific');
  const [analysisDays, setAnalysisDays] = useState<number>(28);
  const [includeHealthContext, setIncludeHealthContext] = useState<boolean>(true);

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

  const isActiveSavedOnServer = useMemo(
    () => Boolean(activeSessionId && savedSessions.some((s) => s.id === activeSessionId)),
    [savedSessions, activeSessionId]
  );

  const detailQuery = useAIChatSessionDetail(activeSessionId, isActiveSavedOnServer);

  const sessions = useMemo<SidebarChatItem[]>(
    () => mergeSidebarSessions(savedSessions, pendingSession),
    [savedSessions, pendingSession]
  );

  const activeSession = useMemo<SidebarChatItem | null>(
    () => resolveActiveSession(activeSessionId, sessions),
    [activeSessionId, sessions]
  );

  const activeMessages = useMemo<ChatMessageItem[]>(() => {
    if (!activeSessionId) return [];
    const localOverride = localMessagesBySession[activeSessionId];
    if (localOverride && localOverride.length > 0) {
      return localOverride;
    }
    return (detailQuery.data?.session?.messages ?? []).map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
    }));
  }, [activeSessionId, localMessagesBySession, detailQuery.data?.session?.messages]);

  const isLoadingActiveMessages =
    isActiveSavedOnServer && detailQuery.isLoading && activeMessages.length === 0;

  const trainingContext = useMemo(
    () =>
      buildUserTrainingContext(expertData, workouts, {
        days: analysisDays,
        includeHealth: includeHealthContext,
      }),
    [analysisDays, expertData, includeHealthContext, workouts]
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

  const scrollToBottom = useCallback((animated = true) => {
    setTimeout(() => {
      chatScrollRef.current?.scrollToEnd({ animated });
    }, 40);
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
      showToast('API ayarları kaydedildi');
    } catch (err: unknown) {
      const info = getUserErrorInfo(err, 'API ayarları kaydedilemedi.', 'Kayıt Hatası');
      showToast({ tone: 'error', title: info.title, message: info.message });
    }
  }, [draftApiKey, draftKeyMode, draftProvider, showToast]);

  const handleShareJson = useCallback(async () => {
    try {
      await Share.share({
        title: 'hypertrophy-training-context.json',
        message: contextJson,
      });
    } catch (err: unknown) {
      const info = getUserErrorInfo(err, 'JSON verisi paylaşılamadı.', 'Paylaşım Hatası');
      showToast({ tone: 'error', title: info.title, message: info.message });
    }
  }, [contextJson, showToast]);

  const handleToggleSkill = useCallback((skillId: AISkillId, locked: boolean) => {
    if (locked) return;
    setEnabledSkills((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    );
  }, []);

  const handleCycleCoachTone = useCallback(() => {
    setCoachTone((curr) => {
      const idx = COACH_TONE_ORDER.indexOf(curr);
      return COACH_TONE_ORDER[(idx + 1) % COACH_TONE_ORDER.length];
    });
  }, []);

  const handleCycleAnalysisDays = useCallback(() => {
    setAnalysisDays((curr) => {
      const idx = ANALYSIS_DAYS_ORDER.indexOf(curr);
      return ANALYSIS_DAYS_ORDER[(idx + 1) % ANALYSIS_DAYS_ORDER.length];
    });
  }, []);

  const handleCreateNewChat = useCallback(() => {
    setAnimatingMessageId(null);
    setPendingSession(null);
    setActiveSessionId(null);
    setMenuTarget(null);
    setDrawerOpen(false);
  }, []);

  const handleDeleteChat = useCallback(
    (id: string) => {
      if (savedSessions.some((s) => s.id === id)) {
        deleteSessionMutation.mutate(id, {
          onSuccess: () => {
            showToast('Kayıt silindi');
          },
          onError: (err) => {
            const info = getUserErrorInfo(
              err,
              'Sohbet silinemedi. Lütfen tekrar dene.',
              'Silme Hatası'
            );
            showToast({ tone: 'error', title: info.title, message: info.message });
          },
        });
      } else {
        showToast('Kayıt silindi');
      }
      setPendingSession((curr) => (curr?.id === id ? null : curr));
      setLocalMessagesBySession((prev) => {
        if (!(id in prev)) return prev;
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      if (activeSessionId === id) {
        setAnimatingMessageId(null);
        setActiveSessionId(null);
      }
    },
    [activeSessionId, deleteSessionMutation, savedSessions, showToast]
  );

  const handleTogglePinChat = useCallback(
    (session: SidebarChatItem) => {
      const nextPinned = !session.isPinned;
      setMenuTarget(null);
      setPendingSession((curr) =>
        curr && curr.id === session.id ? { ...curr, isPinned: nextPinned } : curr
      );
      if (savedSessions.some((s) => s.id === session.id)) {
        updateSessionMutation.mutate(
          {
            sessionId: session.id,
            data: { is_pinned: nextPinned },
          },
          {
            onError: (err) => {
              const info = getUserErrorInfo(
                err,
                'Sabitleme durumu güncellenemedi.',
                'Güncelleme Hatası'
              );
              showToast({ tone: 'error', title: info.title, message: info.message });
            },
          }
        );
      }
    },
    [savedSessions, showToast, updateSessionMutation]
  );

  const handleOpenRenameChat = useCallback((session: SidebarChatItem) => {
    setMenuTarget(null);
    setRenameTarget(session);
    setRenameText(session.title);
  }, []);

  const handleSubmitRenameChat = useCallback(() => {
    if (!renameTarget) return;
    const trimmed = renameText.trim();
    if (!trimmed) {
      showToast({
        tone: 'warning',
        title: 'Başlık Boş',
        message: 'Sohbet başlığı boş bırakılamaz.',
      });
      return;
    }
    const targetId = renameTarget.id;
    setRenameTarget(null);
    setPendingSession((curr) =>
      curr && curr.id === targetId ? { ...curr, title: trimmed } : curr
    );
    if (savedSessions.some((s) => s.id === targetId)) {
      updateSessionMutation.mutate(
        {
          sessionId: targetId,
          data: { title: trimmed },
        },
        {
          onSuccess: () => {
            showToast('Sohbet başlığı güncellendi');
          },
          onError: (err) => {
            const info = getUserErrorInfo(
              err,
              'Sohbet başlığı güncellenemedi.',
              'Güncelleme Hatası'
            );
            showToast({ tone: 'error', title: info.title, message: info.message });
          },
        }
      );
    } else {
      showToast('Sohbet başlığı güncellendi');
    }
  }, [renameTarget, renameText, savedSessions, showToast, updateSessionMutation]);

  const handleShareChatSession = useCallback(
    async (session: SidebarChatItem) => {
      setMenuTarget(null);
      try {
        let msgs: { role: 'user' | 'assistant'; content: string }[] =
          localMessagesBySession[session.id] || [];

        if (msgs.length === 0 && savedSessions.some((s) => s.id === session.id)) {
          const detail = await expertApi.getAIChatSession(session.id);
          msgs = detail.session.messages || [];
        }

        if (msgs.length === 0) {
          showToast({
            tone: 'info',
            title: 'Paylaşılacak Mesaj Yok',
            message: 'Bu sohbette henüz paylaşılacak mesaj bulunmuyor.',
          });
          return;
        }

        const formatted = [
          `Hypertrophy-X Bilimsel Analiz — ${session.title}`,
          '',
          ...msgs.map((m) => `${m.role === 'user' ? 'Sen' : 'AI Koç'}: ${m.content}`),
        ].join('\n\n');

        await Share.share({
          title: session.title,
          message: formatted,
        });
      } catch (err: unknown) {
        const info = getUserErrorInfo(err, 'Sohbet paylaşılamadı.', 'Paylaşım Hatası');
        showToast({ tone: 'error', title: info.title, message: info.message });
      }
    },
    [localMessagesBySession, savedSessions, showToast]
  );

  const handleSend = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? inputText).trim();
      if (!text || isSending) return;

      const userMsg: ChatMessageItem = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
      };

      const isBrandNewSession = activeSessionId === null;
      const targetSessionId = activeSessionId ?? `chat-${Date.now()}`;
      const baseMessages = isBrandNewSession ? [] : activeMessages;
      const previousHistory = baseMessages
        .filter((m) => !m.isError)
        .map((m) => ({ role: m.role, content: m.content }));

      const currentTitle = activeSession?.title ?? DEFAULT_CHAT_TITLE;
      const nextTitle = computeSessionTitle(currentTitle, text);

      setInputText('');
      if (isBrandNewSession) {
        setActiveSessionId(targetSessionId);
        setPendingSession({
          id: targetSessionId,
          title: nextTitle,
          updatedAt: new Date().toISOString(),
          isPinned: false,
        });
      }

      setLocalMessagesBySession((prev) => ({
        ...prev,
        [targetSessionId]: [...baseMessages, userMsg],
      }));
      scrollToBottom();

      setIsSending(true);
      try {
        const systemPrompt = buildCoachSystemPrompt({
          enabledSkillIds: enabledSkills,
          userContextJson: contextJson,
          coachTone,
        });

        const reply = await sendCoachMessage({
          provider: effectiveCreds.provider,
          apiKey: effectiveCreds.apiKey,
          systemPrompt,
          messages: [...previousHistory, { role: 'user', content: text }],
        });

        const aiMsg: ChatMessageItem = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply,
        };

        setAnimatingMessageId(aiMsg.id);
        setLocalMessagesBySession((prev) => ({
          ...prev,
          [targetSessionId]: [...(prev[targetSessionId] ?? [...baseMessages, userMsg]), aiMsg],
        }));

        // Arka planda veritabanına (SQLite / PostgreSQL) kalıcı olarak kaydet
        void appendMessagesMutation
          .mutateAsync({
            sessionId: targetSessionId,
            data: {
              title: isBrandNewSession ? nextTitle : undefined,
              provider: effectiveCreds.provider,
              model: effectiveCreds.model,
              messages: [
                { role: 'user', content: text },
                { role: 'assistant', content: reply },
              ],
            },
          })
          .then(() => {
            setPendingSession((curr) => (curr?.id === targetSessionId ? null : curr));
          })
          .catch((syncErr: unknown) => {
            showErrorNotice(syncErr, {
              tone: 'warning',
              title: 'Sohbet Geçmişi Kaydedilemedi',
              fallbackMessage:
                'Yapay zeka yanıtı alındı ancak sohbet geçmişi sunucuya kaydedilemedi. Bağlantını kontrol et.',
            });
          });
      } catch (err: unknown) {
        const msg = getUserErrorMessage(
          err,
          'Yapay zeka yanıt verirken bir hata oluştu. Bağlantını kontrol edip tekrar dene.'
        );
        const errMsg: ChatMessageItem = {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: msg,
          isError: true,
        };
        setLocalMessagesBySession((prev) => ({
          ...prev,
          [targetSessionId]: [...(prev[targetSessionId] ?? [...baseMessages, userMsg]), errMsg],
        }));
      } finally {
        setIsSending(false);
        scrollToBottom();
      }
    },
    [
      activeMessages,
      activeSession?.title,
      activeSessionId,
      appendMessagesMutation,
      coachTone,
      contextJson,
      effectiveCreds.apiKey,
      effectiveCreds.model,
      effectiveCreds.provider,
      enabledSkills,
      inputText,
      isSending,
      scrollToBottom,
      showErrorNotice,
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
              {activeSession?.title ?? DEFAULT_CHAT_TITLE}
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
                  Sohbeti başlatmak için yapay zeka ayarlarından kendi API anahtarını ekle veya
                  varsayılan anahtarı etkinleştir.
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

          {isLoadingActiveMessages ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={C.purpleLight} />
              <Text style={styles.loadingText}>Sohbet geçmişi yükleniyor...</Text>
            </View>
          ) : activeMessages.length === 0 && !isSending ? (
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
                      onPress={() => setSkillsModalOpen(true)}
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
                {activeMessages.map((msg) => {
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
                        {!isUser && !msg.isError ? (
                          <StreamingAssistantText
                            text={msg.content}
                            animate={msg.id === animatingMessageId}
                            onTick={() => scrollToBottom(false)}
                            onDone={() =>
                              setAnimatingMessageId((curr) => (curr === msg.id ? null : curr))
                            }
                          />
                        ) : (
                          <Text
                            style={[
                              styles.bubbleText,
                              msg.isError ? styles.bubbleTextError : null,
                            ]}
                          >
                            {msg.content}
                          </Text>
                        )}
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
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => {
          setMenuTarget(null);
          setRenameTarget(null);
          setDrawerSettingsOpen(false);
          setDrawerOpen(false);
        }}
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
                  onPress={() => {
                    setMenuTarget(null);
                    setRenameTarget(null);
                    setDrawerSettingsOpen(false);
                    setDrawerOpen(false);
                  }}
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
                  setSkillsModalOpen(true);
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

            {/* Sohbet Listesi (Gemini Düz Pill Satırları + 3 Nokta Menüsü) */}
            <ScrollView style={styles.flexOne} showsVerticalScrollIndicator={false}>
              {filteredSessions.map((session) => {
                const isActive = session.id === activeSession?.id;
                return (
                  <TouchableOpacity
                    key={session.id}
                    style={[styles.chatHistoryItem, isActive && styles.chatHistoryItemActive]}
                    activeOpacity={0.72}
                    onPress={() => {
                      setAnimatingMessageId(null);
                      setActiveSessionId(session.id);
                      setMenuTarget(null);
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

                    <View style={styles.chatHistoryRightRow}>
                      {session.isPinned ? (
                        <View style={styles.chatPinBadge}>
                          <PinIcon size={12} color={C.purpleLight} />
                        </View>
                      ) : null}

                      <TouchableOpacity
                        style={styles.chatMoreBtn}
                        onPress={(e) => {
                          const pageY = e?.nativeEvent?.pageY ?? 220;
                          setMenuTarget({ session, anchorY: pageY });
                        }}
                        hitSlop={8}
                        accessibilityLabel="Sohbet seçenekleri"
                      >
                        <MoreVerticalIcon size={15} color={C.muted} />
                      </TouchableOpacity>
                    </View>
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
                      : 'Gemini 3.5 · Varsayılan'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.drawerIconBtn}
                activeOpacity={0.7}
                onPress={() => {
                  setMenuTarget(null);
                  setDrawerSettingsOpen((prev) => !prev);
                }}
                accessibilityLabel="AI Ayarları"
              >
                <SettingsIcon
                  size={17}
                  color={drawerSettingsOpen ? C.purpleLight : C.muted}
                />
              </TouchableOpacity>
            </View>
          </Reanimated.View>
          <Pressable
            style={styles.drawerDismissArea}
            onPress={() => {
              setMenuTarget(null);
              setRenameTarget(null);
              setDrawerSettingsOpen(false);
              setDrawerOpen(false);
            }}
          />

          {/* ─── Kenar Çubuğu Alt Ayarlar Menüsü (Gemini Stili Gruplu Yüzen Pano) ─── */}
          {drawerSettingsOpen ? (
            <View style={styles.popoverOverlay}>
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setDrawerSettingsOpen(false)}
              />
              <View style={styles.drawerSettingsCard}>
                {/* Grup 1: AI Bağlantısı */}
                <Text style={styles.drawerSettingsSection}>AI Bağlantısı</Text>
                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={() => {
                    setDrawerSettingsOpen(false);
                    setDrawerOpen(false);
                    handleOpenSettings();
                  }}
                >
                  <KeyIcon size={16} color={C.purpleLight} />
                  <Text style={styles.drawerSettingsLabel}>API Anahtarı & Model</Text>
                  <Text style={styles.drawerSettingsValue} numberOfLines={1}>
                    {aiConfig.keyMode === 'custom_byok'
                      ? AI_PROVIDER_META[aiConfig.provider].label
                      : 'Gemini 3.5'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.drawerSettingsDivider} />

                {/* Grup 2: Koç Tercihleri */}
                <Text style={styles.drawerSettingsSection}>Koç Tercihleri</Text>
                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={() => {
                    setDrawerSettingsOpen(false);
                    setDrawerOpen(false);
                    setSkillsModalOpen(true);
                  }}
                >
                  <SparkleIcon size={16} color={C.purpleLight} />
                  <Text style={styles.drawerSettingsLabel}>Bilimsel Skills</Text>
                  <Text style={styles.drawerSettingsValue}>
                    {enabledSkills.length}/{BUILTIN_AI_SKILLS.length}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={handleCycleCoachTone}
                >
                  <SlidersInlineIcon size={16} color={C.text} />
                  <Text style={styles.drawerSettingsLabel}>Koç Üslubu</Text>
                  <Text style={styles.drawerSettingsValue}>{COACH_TONE_LABELS[coachTone]}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={handleCycleAnalysisDays}
                >
                  <ClockIcon size={16} color={C.text} />
                  <Text style={styles.drawerSettingsLabel}>Analiz Aralığı</Text>
                  <Text style={styles.drawerSettingsValue}>{analysisDays} Gün</Text>
                </TouchableOpacity>

                <View style={styles.drawerSettingsDivider} />

                {/* Grup 3: Veriler ve Gizlilik */}
                <Text style={styles.drawerSettingsSection}>Veriler ve Gizlilik</Text>
                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={() => {
                    setDrawerSettingsOpen(false);
                    setDrawerOpen(false);
                    void handleShareJson();
                  }}
                >
                  <ExportIcon size={16} color={C.text} />
                  <Text style={styles.drawerSettingsLabel}>JSON İndir / Paylaş</Text>
                  <Text style={styles.drawerSettingsValue}>{contextSizeKb} KB</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={() => setIncludeHealthContext((prev) => !prev)}
                >
                  <ShieldCheckIcon
                    size={16}
                    color={includeHealthContext ? C.emeraldLight : C.dim}
                  />
                  <Text style={styles.drawerSettingsLabel}>Sağlık Verisi</Text>
                  <Text
                    style={[
                      styles.drawerSettingsValue,
                      includeHealthContext
                        ? styles.drawerSettingsValueActive
                        : styles.drawerSettingsValueMuted,
                    ]}
                  >
                    {includeHealthContext ? 'Açık' : 'Kapalı'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {/* ─── 3 Nokta Küçük Aksiyon Panosu (Gemini Tarzı) ─── */}
          {menuTarget ? (
            <View style={styles.popoverOverlay}>
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setMenuTarget(null)}
              />
              <View
                style={[
                  styles.popoverCard,
                  {
                    top: Math.max(96, Math.min(menuTarget.anchorY - 16, INITIAL_WINDOW_HEIGHT - 250)),
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.popoverRow}
                  activeOpacity={0.72}
                  onPress={() => void handleShareChatSession(menuTarget.session)}
                >
                  <ShareIcon size={16} color={C.text} />
                  <Text style={styles.popoverRowText}>Sohbeti paylaş</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.popoverRow}
                  activeOpacity={0.72}
                  onPress={() => handleTogglePinChat(menuTarget.session)}
                >
                  {menuTarget.session.isPinned ? (
                    <PinOffIcon size={16} color={C.text} />
                  ) : (
                    <PinIcon size={16} color={C.text} />
                  )}
                  <Text style={styles.popoverRowText}>
                    {menuTarget.session.isPinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.popoverRow}
                  activeOpacity={0.72}
                  onPress={() => handleOpenRenameChat(menuTarget.session)}
                >
                  <EditComposeIcon size={16} color={C.text} />
                  <Text style={styles.popoverRowText}>Yeniden adlandır</Text>
                </TouchableOpacity>

                <View style={styles.popoverDivider} />

                <TouchableOpacity
                  style={styles.popoverRow}
                  activeOpacity={0.72}
                  onPress={() => {
                    const target = menuTarget.session;
                    setMenuTarget(null);
                    setChatToDelete(target);
                  }}
                >
                  <TrashIcon size={16} color={C.dangerLight} />
                  <Text style={[styles.popoverRowText, styles.popoverRowDangerText]}>Sil</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {/* ─── Sohbet Başlığı Yeniden Adlandırma Panosu ─── */}
          {renameTarget ? (
            <View style={styles.renameOverlay}>
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setRenameTarget(null)}
              />
              <View style={styles.renameCard}>
                <Text style={styles.renameTitle}>Sohbeti Yeniden Adlandır</Text>
                <TextInput
                  style={styles.renameInput}
                  value={renameText}
                  onChangeText={setRenameText}
                  placeholder="Yeni sohbet başlığı..."
                  placeholderTextColor={C.dim}
                  maxLength={120}
                  autoFocus
                  selectionColor={C.purple}
                />
                <View style={styles.renameActionsRow}>
                  <TouchableOpacity
                    style={styles.renameCancelBtn}
                    activeOpacity={0.75}
                    onPress={() => setRenameTarget(null)}
                  >
                    <Text style={styles.renameCancelText}>Vazgeç</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.renameSaveBtn}
                    activeOpacity={0.8}
                    onPress={handleSubmitRenameChat}
                  >
                    <Text style={styles.renameSaveText}>Kaydet</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ) : null}

          {/* ─── Minimalist Kırmızı Sohbet Silme Onay Panosu ─── */}
          {chatToDelete ? (
            <View style={styles.renameOverlay}>
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={() => setChatToDelete(null)}
              />
              <View style={styles.deleteConfirmCard}>
                <View style={styles.deleteConfirmIconCircle}>
                  <TrashIcon size={20} color="#FCA5A5" />
                </View>
                <Text style={styles.deleteConfirmTitle}>Sohbeti Sil</Text>
                <Text style={styles.deleteConfirmDesc} numberOfLines={2}>
                  &quot;{chatToDelete.title}&quot; sohbeti kalıcı olarak silinecek.
                </Text>
                <View style={styles.deleteConfirmActionsRow}>
                  <TouchableOpacity
                    style={styles.deleteConfirmCancelBtn}
                    activeOpacity={0.75}
                    onPress={() => setChatToDelete(null)}
                  >
                    <Text style={styles.deleteConfirmCancelText}>Vazgeç</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteConfirmSubmitBtn}
                    activeOpacity={0.8}
                    onPress={() => {
                      const targetId = chatToDelete.id;
                      setChatToDelete(null);
                      handleDeleteChat(targetId);
                    }}
                  >
                    <Text style={styles.deleteConfirmSubmitText}>Sil</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ) : null}

          <TopNeonToast
            visible={toastState.visible && drawerOpen}
            title={toastState.title}
            message={toastState.message}
            tone={toastState.tone}
            onDismiss={dismissToast}
          />
        </View>
      </Modal>

      {/* ─── API ANAHTARI & MODEL ORTALANMIŞ PANO ─── */}
      <Modal
        visible={settingsOpen}
        transparent
        statusBarTranslucent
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
              <Text style={styles.sheetTitle}>API Anahtarı & Model</Text>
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
                    Hazır Anahtar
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
                      ? '✓ Hazır Yapay Zeka Anahtarı Aktif'
                      : '⚠ Hazır Anahtar Şu An Aktif Değil'}
                  </Text>
                  <Text style={styles.envInfoDesc}>
                    Uygulamanın varsayılan Gemini 3.5 Flash Lite servisini kullanır. Dilersen
                    yukarıdan kendi API anahtarını da tanımlayabilirsin.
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
            </ScrollView>

            <View style={styles.settingsFooterRow}>
              <TouchableOpacity
                style={styles.settingsCloseBtn}
                activeOpacity={0.75}
                onPress={() => setSettingsOpen(false)}
              >
                <Text style={styles.settingsCloseBtnText}>Kapat</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveSettingsBtn}
                activeOpacity={0.8}
                onPress={() => void handleSaveSettings()}
              >
                <Text style={styles.saveSettingsBtnText}>Kaydet</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
          <TopNeonToast
            visible={toastState.visible && settingsOpen}
            title={toastState.title}
            message={toastState.message}
            tone={toastState.tone}
            onDismiss={dismissToast}
          />
        </View>
      </Modal>

      {/* ─── GÖMÜLÜ BİLİMSEL SKILLS ORTALANMIŞ PANO ─── */}
      <Modal
        visible={skillsModalOpen}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setSkillsModalOpen(false)}
      >
        <View style={styles.centerModalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSkillsModalOpen(false)}
          />
          <View style={styles.centerModalCard}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Bilimsel Skills</Text>
            </View>

            <Text style={styles.skillsDesc}>
              Yapay zekanın antrenman verilerini yorumlarken kullandığı bilimsel analiz
              modüllerini açıp kapatabilirsin.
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

            <View style={styles.settingsFooterRow}>
              <TouchableOpacity
                style={styles.settingsCloseBtn}
                activeOpacity={0.75}
                onPress={() => setSkillsModalOpen(false)}
              >
                <Text style={styles.settingsCloseBtnText}>Kapat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <TopNeonToast
        visible={toastState.visible && !drawerOpen && !settingsOpen}
        title={toastState.title}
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
  streamCursor: {
    color: C.purpleLight,
    fontWeight: '800',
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
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: SCREEN_HEIGHT,
    flexDirection: 'row',
    backgroundColor: 'rgba(3, 5, 12, 0.72)',
  },
  drawerPanel: {
    width: '82%',
    maxWidth: 316,
    height: INITIAL_WINDOW_HEIGHT,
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
  chatHistoryRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
  },
  chatPinBadge: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatMoreBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popoverOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
  },
  popoverCard: {
    position: 'absolute',
    right: 22,
    width: 218,
    backgroundColor: '#161B2E',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingVertical: 6,
    paddingHorizontal: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 14,
  },
  popoverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
  },
  popoverRowText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: C.text,
  },
  popoverRowDangerText: {
    color: C.dangerLight,
  },
  popoverDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 4,
    marginHorizontal: 8,
  },
  renameOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 40,
    backgroundColor: 'rgba(3, 5, 12, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  renameCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#14192B',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: C.purpleBorder,
    padding: 16,
    gap: 12,
  },
  renameTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: C.text,
  },
  renameInput: {
    backgroundColor: C.cardInner,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: C.text,
  },
  renameActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  renameCancelBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  renameCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.muted,
  },
  renameSaveBtn: {
    flex: 1.2,
    height: 40,
    borderRadius: 10,
    backgroundColor: C.emeraldBg,
    borderWidth: 1.5,
    borderColor: C.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  renameSaveText: {
    fontSize: 13,
    fontWeight: '800',
    color: C.emeraldLight,
  },
  drawerSettingsCard: {
    position: 'absolute',
    bottom: 72,
    right: 16,
    width: 264,
    backgroundColor: '#161B2E',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingVertical: 10,
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 22,
    elevation: 16,
  },
  drawerSettingsSection: {
    fontSize: 10.5,
    fontWeight: '800',
    color: C.dim,
    letterSpacing: 0.4,
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 4,
  },
  drawerSettingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 10,
  },
  drawerSettingsLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: C.text,
  },
  drawerSettingsValue: {
    fontSize: 11,
    fontWeight: '700',
    color: C.purpleLight,
    maxWidth: 88,
  },
  drawerSettingsValueActive: {
    color: C.emeraldLight,
  },
  drawerSettingsValueMuted: {
    color: C.dim,
  },
  drawerSettingsDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 6,
    marginHorizontal: 8,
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
  skillsDesc: {
    fontSize: 12.5,
    color: C.muted,
    lineHeight: 18,
    marginBottom: 14,
  },
  settingsFooterRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  settingsCloseBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsCloseBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#94A3B8',
  },
  saveSettingsBtn: {
    flex: 1.2,
    height: 44,
    borderRadius: 12,
    backgroundColor: C.emeraldBg,
    borderWidth: 1.5,
    borderColor: C.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveSettingsBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: C.emeraldLight,
  },
  deleteConfirmCard: {
    width: '100%',
    maxWidth: 330,
    backgroundColor: '#101524',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.55)',
    padding: 18,
    alignItems: 'center',
  },
  deleteConfirmIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  deleteConfirmTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: C.text,
    marginBottom: 6,
    textAlign: 'center',
  },
  deleteConfirmDesc: {
    fontSize: 12.5,
    color: C.muted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  deleteConfirmActionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  deleteConfirmCancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(148, 163, 184, 0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteConfirmCancelText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#94A3B8',
  },
  deleteConfirmSubmitBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderWidth: 1.5,
    borderColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteConfirmSubmitText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FCA5A5',
  },
});
