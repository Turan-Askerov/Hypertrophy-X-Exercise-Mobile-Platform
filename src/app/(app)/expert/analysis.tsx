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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Reanimated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { expertApi } from '@/api/expert';
import { CoachThinkingPanel } from '@/components/expert/coach-thinking-panel';
import { RichCoachMessage } from '@/components/expert/rich-coach-message';
import { ExpertPreferencesGateCard } from '@/components/expert/preferences-gate';
import { ConfirmDialog } from '@/components/ui/alert-panels';
import { TopNeonToast, type TopNeonToastTone } from '@/components/ui/top-neon-toast';
import { useFeedback } from '@/providers/feedback-provider';
import { getUserErrorInfo, getUserErrorMessage } from '@/lib/user-error';
import { useAIChatSessionDetail, useAIChatSessions } from '@/hooks/use-ai-chats';
import { useAIMemory } from '@/hooks/use-ai-memory';
import { useExercises } from '@/hooks/use-exercises';
import { useExpertData } from '@/hooks/use-expert';
import { useNutrition } from '@/hooks/use-nutrition';
import { useBodyMeasurements, useUser } from '@/hooks/use-user';
import { useWorkouts } from '@/hooks/use-workouts';
import {
  computeSessionTitle,
  consumeReopenAISettingsPanelOnReturn,
  DEFAULT_CHAT_TITLE,
  detectAIProviderFromApiKey,
  getPersistedAIChatState,
  mergeSidebarSessions,
  resolveActiveSession,
  setReopenAISettingsPanelOnReturn,
  updatePersistedAIChatState,
  type AIAnalysisRangeOption,
  type ChatMessageItem,
  type SidebarChatItem,
} from '@/lib/ai-chat-state';
import {
  AI_PROVIDER_META,
  fetchAICoachProxyStatus,
  isAbortError,
  loadAIConfig,
  loadAIPreferences,
  resolveEffectiveCredentials,
  saveAIConfig,
  saveAIPreferences,
  sendCoachMessageStream,
  verifyCustomApiKey,
  type AICoachProxyStatus,
  type AIConfigState,
  type AIKeySourceMode,
  type AIProviderId,
} from '@/lib/ai-client';
import {
  extractCoachMemoryOperations,
  formatMemoryBadgeLabel,
} from '@/lib/ai-memory';
import {
  buildProgramProposalFingerprint,
  parseCoachMessage,
  type ProgramProposalBlockData,
} from '@/lib/ai-rich-message';
import {
  buildUserTrainingContext,
  formatTrainingContextForPrompt,
  isProgramRequestIntent,
} from '@/lib/ai-context-builder';
import {
  buildCoachSystemPrompt,
  COACH_TONE_LABELS,
  COACH_TONE_ORDER,
  EXPLANATION_LEVEL_LABELS,
  EXPLANATION_LEVEL_ORDER,
  formatUserMessageWithStyleOverride,
  getCoachStylePreview,
  normalizeCoachTone,
  type AICoachTone,
  type AIExplanationLevel,
} from '@/lib/ai-skills';
import { advanceStreamRevealCursor } from '@/lib/ai-stream-parser';
import { hasRequiredExpertPreferences } from '@/lib/expert-recommendation';

const INITIAL_WINDOW_HEIGHT = Dimensions.get('window').height;
const INITIAL_DRAWER_WIDTH = Math.min(
  Math.round(Dimensions.get('window').width * 0.82),
  316
);
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function projectVelocity(velocity: number, decelerationRate = 0.998): number {
  'worklet';
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

function rubberband(overshoot: number, dimension: number, constant = 0.35): number {
  'worklet';
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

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
  'Haftalık set dengemi analiz et',
  'Hangi kas gruplarına ağırlık vermeliyim?',
  'Güç gelişimimi ve duraklamaları göster',
  'Beslenme ve kas gelişimi uyumum nasıl?',
  'Dinlenme ve toparlanma durumum nedir?',
] as const;

type WelcomeFeatureIconKey = 'volume' | 'plateau' | 'deload' | 'nutrition';

const WELCOME_FEATURES: readonly {
  id: string;
  label: string;
  color: string;
  icon: WelcomeFeatureIconKey;
  prompt: string;
}[] = [
  {
    id: 'volume',
    label: 'Haftalık Set Dengesi',
    color: '#34D399',
    icon: 'volume',
    prompt:
      'Kas gruplarımın haftalık set sayılarını ideal gelişim aralıklarına göre grafik ve tabloyla analiz et.',
  },
  {
    id: 'plateau',
    label: 'Güç Gelişimi & Trend',
    color: '#38BDF8',
    icon: 'plateau',
    prompt:
      'Ana hareketlerimdeki güç artışı trendini grafikle göster; duraklama varsa sade bir ilerleme planı öner.',
  },
  {
    id: 'deload',
    label: 'Toparlanma & Yorgunluk',
    color: '#FBBF24',
    icon: 'deload',
    prompt:
      'Haftalık antrenman yoğunluğum, set zorluğum ve toparlanma verilerime göre ekstra dinlenmeye ihtiyacım var mı incele.',
  },
  {
    id: 'nutrition',
    label: 'Beslenme & Kas Gelişimi',
    color: '#C084FC',
    icon: 'nutrition',
    prompt:
      'Günlük protein, kalori ve kilo değişimimin kas gelişimi hedeflerimle uyumunu değerlendir.',
  },
];

const QUICK_FULL_ANALYSIS_PROMPT =
  'Seçili dönemdeki haftalık set dengemi, hareketlerdeki güç artışımı, beslenme ve toparlanma uyumumu anlaşılır grafikler ve net bir sonraki hafta planıyla analiz et.';

const ANALYSIS_RANGE_ORDER: readonly AIAnalysisRangeOption[] = ['3months', 'yearly', 'all'];
const ANALYSIS_RANGE_LABELS: Record<AIAnalysisRangeOption, string> = {
  '3months': '3 Aylık',
  yearly: 'Yıllık',
  all: 'Genel',
};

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

function StopIcon({ color = '#FFFFFF', size = 13 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Rect x="5" y="5" width="14" height="14" rx="3" />
    </Svg>
  );
}

function CloseIcon({ color = C.muted, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M18 6L6 18M6 6l12 12" />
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
        d="M12 2L14.8 8.2L21 9L16.5 13.4L17.6 19.6L12 16.6L6.4 19.6L7.5 13.4L3 9L9.2 8.2L12 2Z"
      />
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

function NutritionToggleIcon({ color = C.emeraldLight, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.9}
        d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"
      />
    </Svg>
  );
}

export default function ExpertAnalysisScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    expertData,
    isLoading: expertLoading,
    importRecommendationMutation,
  } = useExpertData();
  const { exercises: exercisesCatalog } = useExercises();
  const { workouts } = useWorkouts();
  const { user } = useUser();
  const { history: nutritionHistory, todayLog } = useNutrition();
  const { data: bodyMeasurements } = useBodyMeasurements(365);
  const {
    sessions: savedSessions,
    appendMessagesMutation,
    deleteSessionMutation,
    updateSessionMutation,
  } = useAIChatSessions();
  const {
    settings: memorySettings,
    memories,
    updateSettingsMutation: updateMemorySettingsMutation,
    syncMemoryMutation,
  } = useAIMemory();

  const chatScrollRef = useRef<ScrollViewInstance | null>(null);
  const currentUserId = user?.id ?? expertData?.user?.id ?? null;

  // Sohbet oturumları (sayfadan çıkıp geri dönülse bile aktif sohbet bellekte korunur)
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    () => getPersistedAIChatState().activeSessionId
  );
  const [pendingSession, setPendingSession] = useState<SidebarChatItem | null>(
    () => getPersistedAIChatState().pendingSession
  );
  const [localMessagesBySession, setLocalMessagesBySession] = useState<
    Record<string, ChatMessageItem[]>
  >(() => getPersistedAIChatState().localMessagesBySession);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [animatingMessageId, setAnimatingMessageId] = useState<string | null>(null);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [thinkingPrompt, setThinkingPrompt] = useState('');
  const [hasLiveThought, setHasLiveThought] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const streamRunIdRef = useRef(0);
  const userAbortedRunIdRef = useRef(0);
  const streamRafRef = useRef<number | null>(null);
  const streamTargetTextRef = useRef('');
  const streamDisplayedTextRef = useRef('');
  const streamDoneRef = useRef(false);
  const streamLastFrameTimeRef = useRef(0);
  const streamCarryBudgetRef = useRef(0);
  const streamDrainResolveRef = useRef<(() => void) | null>(null);
  const autoFollowStreamRef = useRef(true);
  const userDraggingScrollRef = useRef(false);
  const pendingInitialScrollSessionRef = useRef<string | null>(null);
  const lastAutoScrolledSessionRef = useRef<string | null>(null);
  const hasUserEditedPrefsRef = useRef(false);

  // Modallar & Kenar Çubuğu Arama / 3 Nokta & Alt Ayar Menüsü
  const reducedMotion = useReducedMotion();
  const drawerWidthSv = useSharedValue(INITIAL_DRAWER_WIDTH);
  const drawerTranslateX = useSharedValue(-INITIAL_DRAWER_WIDTH);
  const drawerPanContext = useSharedValue(0);
  const drawerClosingRef = useRef(false);
  const settingsGenieProgress = useSharedValue(0);
  const chatTransitionProgress = useSharedValue(1);
  const lastChatViewportKeyRef = useRef<string | null>(null);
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
  const [coachStyleModalOpen, setCoachStyleModalOpen] = useState(false);
  const [pendingImportProposal, setPendingImportProposal] =
    useState<ProgramProposalBlockData | null>(null);
  const [importingProgramFingerprint, setImportingProgramFingerprint] = useState<string | null>(
    null
  );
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

  // AI Yapılandırma & Koç Tercihleri
  const [aiConfig, setAiConfig] = useState<AIConfigState>({
    keyMode: 'app_default',
    provider: 'gemini',
    customApiKey: '',
  });
  const [proxyStatus, setProxyStatus] = useState<AICoachProxyStatus | null>(null);
  const [proxyStatusLoading, setProxyStatusLoading] = useState(false);
  const [draftKeyMode, setDraftKeyMode] = useState<AIKeySourceMode>('app_default');
  const [draftProvider, setDraftProvider] = useState<AIProviderId>('gemini');
  const [draftApiKey, setDraftApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isValidatingApiKey, setIsValidatingApiKey] = useState(false);
  const [explanationLevel, setExplanationLevel] = useState<AIExplanationLevel>(
    () => getPersistedAIChatState().explanationLevel
  );
  const [coachTone, setCoachTone] = useState<AICoachTone>(
    () => normalizeCoachTone(getPersistedAIChatState().coachTone)
  );
  const [draftExplanationLevel, setDraftExplanationLevel] = useState<AIExplanationLevel>(
    () => getPersistedAIChatState().explanationLevel
  );
  const [draftCoachTone, setDraftCoachTone] = useState<AICoachTone>(
    () => normalizeCoachTone(getPersistedAIChatState().coachTone)
  );
  const [syncedStyleStamp, setSyncedStyleStamp] = useState('');
  const [analysisRange, setAnalysisRange] = useState<AIAnalysisRangeOption>(
    () => getPersistedAIChatState().analysisRange
  );
  const [includeHealthContext, setIncludeHealthContext] = useState<boolean>(
    () => getPersistedAIChatState().includeHealthContext
  );
  const [includeNutritionContext, setIncludeNutritionContext] = useState<boolean>(
    () => getPersistedAIChatState().includeNutritionContext
  );
  const incomingStyleStamp = memorySettings.updated_at ?? '';
  if (incomingStyleStamp && incomingStyleStamp !== syncedStyleStamp) {
    setSyncedStyleStamp(incomingStyleStamp);
    setExplanationLevel(memorySettings.explanation_level);
    setCoachTone(normalizeCoachTone(memorySettings.coach_tone));
    if (memorySettings.analysis_range) {
      setAnalysisRange(memorySettings.analysis_range);
    }
    if (typeof memorySettings.include_health === 'boolean') {
      setIncludeHealthContext(memorySettings.include_health);
    }
    if (typeof memorySettings.include_nutrition === 'boolean') {
      setIncludeNutritionContext(memorySettings.include_nutrition);
    }
  }
  const [trackedOwnerId, setTrackedOwnerId] = useState<number | string | null>(
    () => getPersistedAIChatState(currentUserId).ownerUserId
  );

  if (currentUserId != null && currentUserId !== trackedOwnerId) {
    setTrackedOwnerId(currentUserId);
    if (trackedOwnerId != null) {
      setActiveSessionId(null);
      setPendingSession(null);
      setLocalMessagesBySession({});
      setAnimatingMessageId(null);
    }
  }

  useEffect(() => {
    updatePersistedAIChatState((prev) => ({
      ...prev,
      ownerUserId: currentUserId ?? prev.ownerUserId,
      activeSessionId,
      pendingSession,
      localMessagesBySession,
      explanationLevel,
      coachTone,
      analysisRange,
      includeHealthContext,
      includeNutritionContext,
    }));
  }, [
    currentUserId,
    activeSessionId,
    pendingSession,
    localMessagesBySession,
    explanationLevel,
    coachTone,
    analysisRange,
    includeHealthContext,
    includeNutritionContext,
  ]);

  const refreshProxyStatus = useCallback(async () => {
    setProxyStatusLoading(true);
    try {
      const status = await fetchAICoachProxyStatus();
      setProxyStatus(status);
    } catch {
      // Geçici ağ/sunucu hatasında mevcut proxy durumu korunur
    } finally {
      setProxyStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void loadAIConfig().then((loaded) => {
      if (!mounted) return;
      setAiConfig(loaded);
      setDraftKeyMode(loaded.keyMode);
      setDraftProvider(loaded.provider);
      setDraftApiKey(loaded.customApiKey);
    });
    void fetchAICoachProxyStatus()
      .then((status) => {
        if (!mounted) return;
        setProxyStatus(status);
      })
      .catch(() => {
        // Geçici hata durumunda sessizce yoksay
      });
    void loadAIPreferences().then((prefs) => {
      if (!mounted || hasUserEditedPrefsRef.current) return;
      setExplanationLevel(prefs.explanationLevel);
      setCoachTone(prefs.coachTone);
      setAnalysisRange(prefs.analysisRange);
      setIncludeHealthContext(prefs.includeHealthContext);
      setIncludeNutritionContext(prefs.includeNutritionContext);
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

  const chatViewportKey = isLoadingActiveMessages ? 'loading' : (activeSessionId ?? 'welcome');

  useEffect(() => {
    if (lastChatViewportKeyRef.current === null) {
      lastChatViewportKeyRef.current = chatViewportKey;
      return;
    }
    if (lastChatViewportKeyRef.current !== chatViewportKey) {
      lastChatViewportKeyRef.current = chatViewportKey;
      if (chatViewportKey === 'loading') return;
      chatTransitionProgress.set(reducedMotion ? 0.5 : 0);
      chatTransitionProgress.set(
        withTiming(1, { duration: reducedMotion ? 130 : 220, easing: EASE_OUT })
      );
    }
  }, [chatTransitionProgress, chatViewportKey, reducedMotion]);

  useEffect(() => {
    if (!activeSessionId) {
      pendingInitialScrollSessionRef.current = null;
      lastAutoScrolledSessionRef.current = null;
      return;
    }
    if (isLoadingActiveMessages || activeMessages.length === 0) {
      pendingInitialScrollSessionRef.current = activeSessionId;
      return;
    }
    if (lastAutoScrolledSessionRef.current !== activeSessionId) {
      lastAutoScrolledSessionRef.current = activeSessionId;
      pendingInitialScrollSessionRef.current = activeSessionId;
      autoFollowStreamRef.current = true;
      userDraggingScrollRef.current = false;

      const raf = requestAnimationFrame(() => {
        if (
          pendingInitialScrollSessionRef.current === activeSessionId &&
          !userDraggingScrollRef.current
        ) {
          chatScrollRef.current?.scrollToEnd({ animated: false });
        }
      });
      const snapTimeout = setTimeout(() => {
        if (
          pendingInitialScrollSessionRef.current === activeSessionId &&
          !userDraggingScrollRef.current
        ) {
          chatScrollRef.current?.scrollToEnd({ animated: false });
        }
      }, 120);
      const settleTimeout = setTimeout(() => {
        if (pendingInitialScrollSessionRef.current === activeSessionId) {
          pendingInitialScrollSessionRef.current = null;
        }
      }, 450);

      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(snapTimeout);
        clearTimeout(settleTimeout);
      };
    }
    return undefined;
  }, [activeSessionId, activeMessages.length, isLoadingActiveMessages]);

  const detectedDraftProviderMeta = useMemo(() => {
    const detected = detectAIProviderFromApiKey(draftApiKey);
    return detected ? AI_PROVIDER_META[detected] : null;
  }, [draftApiKey]);

  const buildCurrentContextPromptText = useCallback(
    (includeProgramCatalog = false) => {
      const ctx = buildUserTrainingContext(expertData, workouts, {
        range: analysisRange,
        includeHealth: includeHealthContext,
        includeNutrition: includeNutritionContext,
        memoryEnabled: memorySettings.memory_enabled,
        personalProfileNotes: memorySettings.personal_profile_notes,
        athleteProfile: memorySettings.athlete_profile,
        memories,
        user,
        nutritionHistory,
        todayNutrition: todayLog,
        bodyMeasurements,
        exercisesCatalog,
        includeProgramCatalog,
      });
      return formatTrainingContextForPrompt(ctx);
    },
    [
      analysisRange,
      bodyMeasurements,
      exercisesCatalog,
      expertData,
      includeHealthContext,
      includeNutritionContext,
      memories,
      memorySettings.athlete_profile,
      memorySettings.memory_enabled,
      memorySettings.personal_profile_notes,
      nutritionHistory,
      todayLog,
      user,
      workouts,
    ]
  );

  const appliedProgramFingerprint = useMemo(
    () => buildProgramProposalFingerprint(expertData?.recommendation),
    [expertData?.recommendation]
  );

  const executeImportProgramProposal = useCallback(
    async (proposal: ProgramProposalBlockData) => {
      if (importRecommendationMutation.isPending) return;
      const fp = buildProgramProposalFingerprint(proposal);
      setImportingProgramFingerprint(fp || null);
      try {
        await importRecommendationMutation.mutateAsync({
          name: proposal.name,
          duration_weeks: proposal.duration_weeks,
          ...(proposal.summary ? { summary: proposal.summary } : {}),
          source: 'ai_coach',
          weeks: proposal.weeks.map((week) => ({
            label: week.label,
            days: week.days.map((day) => ({
              day: day.day,
              type: day.type,
              focus: day.focus,
              isRest: day.isRest,
              exercises: day.exercises.map((ex) => ({
                ...(ex.id ? { id: ex.id } : {}),
                name: ex.name,
                sets: ex.sets,
                reps: ex.reps,
              })),
            })),
          })),
        });
        setPendingImportProposal(null);
        showToast({
          title: 'Program Eklendi',
          message: `"${proposal.name}" uzman önerisine eklendi.`,
          tone: 'success',
        });
      } catch (err: unknown) {
        setPendingImportProposal(null);
        showToast({
          title: 'Program Eklenemedi',
          message: getUserErrorMessage(
            err,
            'Program uzman önerisine eklenirken bir hata oluştu.'
          ),
          tone: 'error',
        });
      } finally {
        setImportingProgramFingerprint(null);
      }
    },
    [importRecommendationMutation, showToast]
  );

  const handleRequestImportProgram = useCallback(
    (proposal: ProgramProposalBlockData) => {
      if (importRecommendationMutation.isPending) return;
      const hasExistingRecommendation = Boolean(expertData?.recommendation?.weeks?.length);
      if (hasExistingRecommendation) {
        setPendingImportProposal(proposal);
        return;
      }
      void executeImportProgramProposal(proposal);
    },
    [
      executeImportProgramProposal,
      expertData?.recommendation?.weeks?.length,
      importRecommendationMutation.isPending,
    ]
  );

  const handleOpenExpertRecommendation = useCallback(() => {
    setReopenAISettingsPanelOnReturn(false);
    router.push('/(app)/expert/recommendation' as never);
  }, [router]);

  const effectiveCreds = useMemo(
    () => resolveEffectiveCredentials(aiConfig, proxyStatus),
    [aiConfig, proxyStatus]
  );
  const isProxyEnabled = Boolean(proxyStatus?.proxy_enabled);
  const isProxyQuotaExhausted =
    Boolean(proxyStatus?.proxy_enabled) && (proxyStatus?.remaining_today ?? 0) <= 0;
  const hasApiKeyReady = effectiveCreds.useProxy
    ? proxyStatus === null || (isProxyEnabled && !isProxyQuotaExhausted)
    : effectiveCreds.apiKey.length > 0;
  const headerSourceText =
    effectiveCreds.useProxy && proxyStatus?.proxy_enabled
      ? `Sunucu AI · ${proxyStatus.remaining_today}/${proxyStatus.daily_limit} kalan`
      : effectiveCreds.sourceLabel;

  const filteredSessions = useMemo(() => {
    const q = drawerSearchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => s.title.toLowerCase().includes(q));
  }, [drawerSearchQuery, sessions]);

  const userDisplayName =
    user?.nickname?.trim() || user?.username || expertData?.user?.username || 'Hypertrophy-X';
  const userInitial = userDisplayName.charAt(0).toUpperCase();
  const userAvatarUri = user?.avatar_url?.trim() || null;

  const scrollToBottom = useCallback((animated = true) => {
    setTimeout(() => {
      chatScrollRef.current?.scrollToEnd({ animated });
    }, 40);
  }, []);

  const finishCloseDrawer = useCallback(() => {
    drawerClosingRef.current = false;
    setDrawerSettingsOpen(false);
    settingsGenieProgress.set(0);
    setDrawerOpen(false);
  }, [settingsGenieProgress]);

  const finishCloseDrawerSettings = useCallback(() => {
    setDrawerSettingsOpen(false);
  }, []);

  const openDrawerSettings = useCallback(() => {
    setMenuTarget(null);
    setDrawerSettingsOpen(true);
    if (reducedMotion) {
      settingsGenieProgress.set(1);
      return;
    }
    settingsGenieProgress.set(0);
    settingsGenieProgress.set(
      withSpring(1, { duration: 360, dampingRatio: 0.82 })
    );
  }, [reducedMotion, settingsGenieProgress]);

  const closeDrawerSettings = useCallback(() => {
    if (reducedMotion) {
      settingsGenieProgress.set(0);
      setDrawerSettingsOpen(false);
      return;
    }
    settingsGenieProgress.set(
      withTiming(0, { duration: 210, easing: EASE_OUT }, (finished) => {
        if (finished) {
          scheduleOnRN(finishCloseDrawerSettings);
        }
      })
    );
  }, [finishCloseDrawerSettings, reducedMotion, settingsGenieProgress]);

  const toggleDrawerSettings = useCallback(() => {
    if (drawerSettingsOpen) {
      closeDrawerSettings();
    } else {
      openDrawerSettings();
    }
  }, [closeDrawerSettings, drawerSettingsOpen, openDrawerSettings]);

  const openDrawer = useCallback(
    (withSettings = false) => {
      drawerClosingRef.current = false;
      setDrawerOpen(true);
      if (withSettings) {
        openDrawerSettings();
      }
    },
    [openDrawerSettings]
  );

  const closeDrawer = useCallback(
    (immediate = false) => {
      setMenuTarget(null);
      setRenameTarget(null);
      setChatToDelete(null);
      if (immediate || reducedMotion) {
        drawerClosingRef.current = false;
        setDrawerSettingsOpen(false);
        settingsGenieProgress.set(0);
        drawerTranslateX.set(-drawerWidthSv.get());
        setDrawerOpen(false);
        return;
      }
      if (drawerClosingRef.current) return;
      drawerClosingRef.current = true;
      setDrawerSettingsOpen(false);
      settingsGenieProgress.set(0);
      const targetX = -drawerWidthSv.get();
      drawerTranslateX.set(
        withTiming(targetX, { duration: 220, easing: EASE_OUT }, (finished) => {
          if (finished) {
            scheduleOnRN(finishCloseDrawer);
          }
        })
      );
    },
    [drawerTranslateX, drawerWidthSv, finishCloseDrawer, reducedMotion, settingsGenieProgress]
  );

  useEffect(() => {
    if (!drawerOpen) return;
    drawerTranslateX.set(-drawerWidthSv.get());
    drawerTranslateX.set(
      reducedMotion
        ? 0
        : withSpring(0, { duration: 300, dampingRatio: 0.88, overshootClamping: true })
    );
  }, [drawerOpen, drawerTranslateX, drawerWidthSv, reducedMotion]);

  useFocusEffect(
    useCallback(() => {
      if (consumeReopenAISettingsPanelOnReturn()) {
        const raf = requestAnimationFrame(() => {
          openDrawer(true);
        });
        return () => cancelAnimationFrame(raf);
      }
      return undefined;
    }, [openDrawer])
  );

  const drawerPanGesture = usePanGesture({
    enabled: drawerOpen && !drawerSettingsOpen && !menuTarget && !renameTarget && !chatToDelete,
    activeOffsetX: [-10, 10],
    failOffsetY: [-14, 14],
    onActivate: () => {
      'worklet';
      drawerPanContext.set(drawerTranslateX.get());
    },
    onUpdate: (e) => {
      'worklet';
      const width = Math.max(drawerWidthSv.get(), 1);
      const next = drawerPanContext.get() + e.translationX;
      if (next <= 0) {
        drawerTranslateX.set(Math.max(-width, next));
      } else {
        drawerTranslateX.set(rubberband(next, width * 0.25, 0.35));
      }
    },
    onDeactivate: (e) => {
      'worklet';
      const width = Math.max(drawerWidthSv.get(), 1);
      const currentX = drawerTranslateX.get();
      const projected = currentX + projectVelocity(e.velocityX);
      const shouldClose =
        !e.canceled &&
        (e.velocityX < -550 || currentX < -width * 0.35 || projected < -width * 0.45);
      if (shouldClose) {
        drawerTranslateX.set(
          withSpring(
            -width,
            {
              duration: 260,
              dampingRatio: 1,
              velocity: e.velocityX,
              overshootClamping: true,
            },
            (finished) => {
              if (finished) {
                scheduleOnRN(finishCloseDrawer);
              }
            }
          )
        );
      } else {
        drawerTranslateX.set(
          withSpring(0, {
            duration: 280,
            dampingRatio: 0.85,
            velocity: e.velocityX,
            overshootClamping: true,
          })
        );
      }
    },
  });

  const drawerBackdropAnimatedStyle = useAnimatedStyle(() => {
    const width = Math.max(drawerWidthSv.get(), 1);
    const progress = interpolate(
      drawerTranslateX.get(),
      [-width, 0],
      [0, 1],
      Extrapolation.CLAMP
    );
    return { opacity: progress };
  });

  const drawerPanelAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: drawerTranslateX.get() }],
  }));

  const settingsGenieBackdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(settingsGenieProgress.get(), [0, 1], [0, 1], Extrapolation.CLAMP),
  }));

  const settingsGenieCardAnimatedStyle = useAnimatedStyle(() => {
    const raw = settingsGenieProgress.get();
    const p = raw < 0 ? 0 : raw;
    if (reducedMotion) {
      return { opacity: Math.min(p, 1) };
    }
    const translateY = interpolate(p, [0, 0.45, 1], [38, 8, 0], Extrapolation.CLAMP);
    const translateX = interpolate(p, [0, 0.5, 1], [14, 4, 0], Extrapolation.CLAMP);
    const scaleX = interpolate(p, [0, 0.35, 0.78, 1], [0.34, 0.62, 0.96, 1]);
    const scaleY = interpolate(p, [0, 0.42, 0.82, 1], [0.16, 0.74, 0.98, 1]);
    const opacity = interpolate(p, [0, 0.22, 1], [0, 0.92, 1], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [{ translateY }, { translateX }, { scaleX }, { scaleY }],
    };
  });

  const settingsGearAnimatedStyle = useAnimatedStyle(() => {
    if (reducedMotion) return {};
    const deg = interpolate(settingsGenieProgress.get(), [0, 1], [0, 60], Extrapolation.CLAMP);
    return { transform: [{ rotate: `${deg}deg` }] };
  });

  const chatTransitionAnimatedStyle = useAnimatedStyle(() => {
    const p = chatTransitionProgress.get();
    if (reducedMotion) {
      return { opacity: interpolate(p, [0, 1], [0.5, 1], Extrapolation.CLAMP) };
    }
    return {
      opacity: interpolate(p, [0, 1], [0, 1], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(p, [0, 1], [10, 0], Extrapolation.CLAMP) }],
    };
  });

  const cancelActiveStream = useCallback((markUserAborted = false) => {
    const activeRunId = streamRunIdRef.current;
    streamRunIdRef.current += 1;
    if (markUserAborted) {
      userAbortedRunIdRef.current = activeRunId;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (streamRafRef.current !== null) {
      cancelAnimationFrame(streamRafRef.current);
      streamRafRef.current = null;
    }
    if (streamDrainResolveRef.current) {
      const resolve = streamDrainResolveRef.current;
      streamDrainResolveRef.current = null;
      resolve();
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelActiveStream(false);
    };
  }, [cancelActiveStream]);

  const handleOpenSettings = useCallback(() => {
    setDraftKeyMode(aiConfig.keyMode);
    setDraftProvider(aiConfig.provider);
    setDraftApiKey(aiConfig.customApiKey);
    setSettingsOpen(true);
    void refreshProxyStatus();
  }, [aiConfig, refreshProxyStatus]);

  const handleSaveSettings = useCallback(async () => {
    if (isValidatingApiKey) return;

    const trimmedKey = draftApiKey.trim();
    if (draftKeyMode === 'custom_byok') {
      setIsValidatingApiKey(true);
      try {
        const verification = await verifyCustomApiKey(trimmedKey);
        if (!verification.ok) {
          showToast({
            tone: 'error',
            title: 'Geçersiz API Anahtarı',
            message: verification.message,
          });
          return;
        }

        const nextConfig: AIConfigState = {
          keyMode: 'custom_byok',
          provider: verification.provider,
          customApiKey: verification.cleanKey,
        };
        setDraftProvider(verification.provider);
        setAiConfig(nextConfig);
        await saveAIConfig(nextConfig);
        setSettingsOpen(false);
        showToast('API ayarları güncellendi');
      } catch (err: unknown) {
        const info = getUserErrorInfo(err, 'API ayarları kaydedilemedi.', 'Kayıt Hatası');
        showToast({ tone: 'error', title: info.title, message: info.message });
      } finally {
        setIsValidatingApiKey(false);
      }
      return;
    }

    const nextConfig: AIConfigState = {
      keyMode: 'app_default',
      provider: draftProvider,
      customApiKey: trimmedKey,
    };
    setAiConfig(nextConfig);
    try {
      await saveAIConfig(nextConfig);
      setSettingsOpen(false);
      showToast('API ayarları güncellendi');
    } catch (err: unknown) {
      const info = getUserErrorInfo(err, 'API ayarları kaydedilemedi.', 'Kayıt Hatası');
      showToast({ tone: 'error', title: info.title, message: info.message });
    }
  }, [draftApiKey, draftKeyMode, draftProvider, isValidatingApiKey, showToast]);

  const persistPreferencesSnapshot = useCallback(
    (next: {
      explanationLevel: AIExplanationLevel;
      coachTone: AICoachTone;
      analysisRange: AIAnalysisRangeOption;
      includeHealthContext: boolean;
      includeNutritionContext: boolean;
    }) => {
      hasUserEditedPrefsRef.current = true;
      const normalizedTone = normalizeCoachTone(next.coachTone);
      void saveAIPreferences({
        explanationLevel: next.explanationLevel,
        coachTone: normalizedTone,
        analysisRange: next.analysisRange,
        includeHealthContext: next.includeHealthContext,
        includeNutritionContext: next.includeNutritionContext,
      });
      return updateMemorySettingsMutation.mutateAsync({
        explanation_level: next.explanationLevel,
        coach_tone: normalizedTone,
        analysis_range: next.analysisRange,
        include_health: next.includeHealthContext,
        include_nutrition: next.includeNutritionContext,
      });
    },
    [updateMemorySettingsMutation]
  );

  const handleOpenCoachStyleModal = useCallback(() => {
    setDraftExplanationLevel(explanationLevel);
    setDraftCoachTone(normalizeCoachTone(coachTone));
    closeDrawer(true);
    setCoachStyleModalOpen(true);
  }, [closeDrawer, coachTone, explanationLevel]);

  const handleSaveCoachStyle = useCallback(async () => {
    const nextTone = normalizeCoachTone(draftCoachTone);
    setExplanationLevel(draftExplanationLevel);
    setCoachTone(nextTone);
    setCoachStyleModalOpen(false);
    try {
      await persistPreferencesSnapshot({
        explanationLevel: draftExplanationLevel,
        coachTone: nextTone,
        analysisRange,
        includeHealthContext,
        includeNutritionContext,
      });
      showToast(
        `Koç üslubu güncellendi (${EXPLANATION_LEVEL_LABELS[draftExplanationLevel]} · ${COACH_TONE_LABELS[nextTone]})`
      );
    } catch {
      showToast({
        message: 'Koç üslubu bu cihaza kaydedildi; sunucu bağlantısında yenilenecek',
        tone: 'warning',
      });
    }
  }, [
    analysisRange,
    draftCoachTone,
    draftExplanationLevel,
    includeHealthContext,
    includeNutritionContext,
    persistPreferencesSnapshot,
    showToast,
  ]);

  const handleCycleAnalysisRange = useCallback(() => {
    const idx = ANALYSIS_RANGE_ORDER.indexOf(analysisRange);
    const nextRange = ANALYSIS_RANGE_ORDER[(idx + 1) % ANALYSIS_RANGE_ORDER.length];
    setAnalysisRange(nextRange);
    void persistPreferencesSnapshot({
      explanationLevel,
      coachTone,
      analysisRange: nextRange,
      includeHealthContext,
      includeNutritionContext,
    }).catch(() => {});
  }, [
    analysisRange,
    coachTone,
    explanationLevel,
    includeHealthContext,
    includeNutritionContext,
    persistPreferencesSnapshot,
  ]);

  const handleToggleHealthContext = useCallback(() => {
    const nextVal = !includeHealthContext;
    setIncludeHealthContext(nextVal);
    void persistPreferencesSnapshot({
      explanationLevel,
      coachTone,
      analysisRange,
      includeHealthContext: nextVal,
      includeNutritionContext,
    }).catch(() => {});
  }, [
    analysisRange,
    coachTone,
    explanationLevel,
    includeHealthContext,
    includeNutritionContext,
    persistPreferencesSnapshot,
  ]);

  const handleToggleNutritionContext = useCallback(() => {
    const nextVal = !includeNutritionContext;
    setIncludeNutritionContext(nextVal);
    void persistPreferencesSnapshot({
      explanationLevel,
      coachTone,
      analysisRange,
      includeHealthContext,
      includeNutritionContext: nextVal,
    }).catch(() => {});
  }, [
    analysisRange,
    coachTone,
    explanationLevel,
    includeHealthContext,
    includeNutritionContext,
    persistPreferencesSnapshot,
  ]);

  const handleCreateNewChat = useCallback(() => {
    cancelActiveStream(false);
    setIsSending(false);
    setStreamingMessageId(null);
    setHasLiveThought(false);
    setAnimatingMessageId(null);
    setPendingSession(null);
    setActiveSessionId(null);
    setMenuTarget(null);
    closeDrawer(false);
  }, [cancelActiveStream, closeDrawer]);

  const handleDeleteChat = useCallback(
    (id: string) => {
      if (activeSessionId === id) {
        cancelActiveStream(false);
        setIsSending(false);
        setStreamingMessageId(null);
        setHasLiveThought(false);
      }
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
    [activeSessionId, cancelActiveStream, deleteSessionMutation, savedSessions, showToast]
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

  const upsertStreamingMessage = useCallback(
    (
      sessionId: string,
      baseAfterUser: ChatMessageItem[],
      aiMsgId: string,
      content: string
    ) => {
      setLocalMessagesBySession((prev) => {
        const current = prev[sessionId] ?? baseAfterUser;
        const idx = current.findIndex((m) => m.id === aiMsgId);
        if (idx === -1) {
          return {
            ...prev,
            [sessionId]: [...current, { id: aiMsgId, role: 'assistant', content }],
          };
        }
        if (current[idx].content === content) {
          return prev;
        }
        const next = [...current];
        next[idx] = { ...next[idx], content };
        return {
          ...prev,
          [sessionId]: next,
        };
      });
    },
    []
  );

  const handleStopGeneration = useCallback(() => {
    if (!isSending) return;
    cancelActiveStream(true);
  }, [cancelActiveStream, isSending]);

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
      const optimisticPending: SidebarChatItem | null = isBrandNewSession
        ? {
            id: targetSessionId,
            title: nextTitle,
            updatedAt: new Date().toISOString(),
            isPinned: false,
          }
        : null;
      const nextMessagesAfterUser = [...baseMessages, userMsg];

      setInputText('');
      if (isBrandNewSession && optimisticPending) {
        setActiveSessionId(targetSessionId);
        setPendingSession(optimisticPending);
      }

      setLocalMessagesBySession((prev) => ({
        ...prev,
        [targetSessionId]: nextMessagesAfterUser,
      }));
      updatePersistedAIChatState((prev) => ({
        ...prev,
        activeSessionId: targetSessionId,
        pendingSession: optimisticPending ?? prev.pendingSession,
        localMessagesBySession: {
          ...prev.localMessagesBySession,
          [targetSessionId]: nextMessagesAfterUser,
        },
      }));
      autoFollowStreamRef.current = true;
      userDraggingScrollRef.current = false;
      scrollToBottom(true);

      const aiMsgId = `a-${Date.now()}`;
      const runId = streamRunIdRef.current + 1;
      streamRunIdRef.current = runId;

      const controller = new AbortController();
      abortControllerRef.current = controller;
      streamTargetTextRef.current = '';
      streamDisplayedTextRef.current = '';
      streamDoneRef.current = false;
      streamLastFrameTimeRef.current = 0;
      streamCarryBudgetRef.current = 0;
      streamDrainResolveRef.current = null;

      setThinkingPrompt(text);
      setHasLiveThought(false);
      setStreamingMessageId(aiMsgId);
      setIsSending(true);

      const stepStreamFrame = (frameTimestamp: number) => {
        streamRafRef.current = null;
        if (streamRunIdRef.current !== runId) {
          if (streamDrainResolveRef.current) {
            const resolve = streamDrainResolveRef.current;
            streamDrainResolveRef.current = null;
            resolve();
          }
          return;
        }

        const dtMs =
          streamLastFrameTimeRef.current > 0
            ? frameTimestamp - streamLastFrameTimeRef.current
            : 16.6;
        streamLastFrameTimeRef.current = frameTimestamp;

        const target = streamTargetTextRef.current;
        const displayedLen = streamDisplayedTextRef.current.length;

        if (displayedLen < target.length) {
          const { nextLen, nextCarryBudget } = advanceStreamRevealCursor({
            target,
            displayedLen,
            dtMs,
            isStreamDone: streamDoneRef.current,
            carryBudget: streamCarryBudgetRef.current,
          });
          streamCarryBudgetRef.current = nextCarryBudget;

          if (nextLen > displayedLen) {
            const nextText = target.slice(0, nextLen);
            streamDisplayedTextRef.current = nextText;
            upsertStreamingMessage(targetSessionId, nextMessagesAfterUser, aiMsgId, nextText);
            if (autoFollowStreamRef.current) {
              chatScrollRef.current?.scrollToEnd({ animated: false });
            }
          }
        }

        if (streamDisplayedTextRef.current.length < streamTargetTextRef.current.length) {
          streamRafRef.current = requestAnimationFrame(stepStreamFrame);
        } else if (streamDoneRef.current && streamDrainResolveRef.current) {
          const resolve = streamDrainResolveRef.current;
          streamDrainResolveRef.current = null;
          resolve();
        }
      };

      const kickStreamLoop = () => {
        if (streamRunIdRef.current !== runId) return;
        if (streamRafRef.current === null) {
          streamLastFrameTimeRef.current = 0;
          streamRafRef.current = requestAnimationFrame(stepStreamFrame);
        }
      };

      try {
        const wantsProgramContext = isProgramRequestIntent([
          ...previousHistory.slice(-4).map((m) => m.content),
          text,
        ]);
        const userContextText = buildCurrentContextPromptText(wantsProgramContext);
        const systemPrompt = buildCoachSystemPrompt({
          userContextText,
          explanationLevel,
          coachTone,
          appLanguage: 'tr',
          includeHealth: includeHealthContext,
          includeNutrition: includeNutritionContext,
          memoryEnabled: memorySettings.memory_enabled,
          coachInstructions: memorySettings.coach_instructions,
        });

        const outgoingUserText = formatUserMessageWithStyleOverride(text, {
          explanationLevel,
          coachTone,
          hasPreviousHistory: previousHistory.length > 0,
        });

        const finalReply = await sendCoachMessageStream({
          provider: effectiveCreds.provider,
          apiKey: effectiveCreds.apiKey,
          keyMode: aiConfig.keyMode,
          systemPrompt,
          messages: [...previousHistory, { role: 'user', content: outgoingUserText }],
          signal: controller.signal,
          onThought: () => {
            if (streamRunIdRef.current !== runId) return;
            setHasLiveThought(true);
          },
          onDelta: (_delta, fullText) => {
            if (streamRunIdRef.current !== runId) return;
            streamTargetTextRef.current = fullText;
            kickStreamLoop();
          },
        });

        if (aiConfig.keyMode === 'app_default') {
          void refreshProxyStatus();
        }

        if (streamRunIdRef.current !== runId) return;

        streamTargetTextRef.current = finalReply;
        streamDoneRef.current = true;

        if (streamDisplayedTextRef.current.length < finalReply.length) {
          await new Promise<void>((resolve) => {
            streamDrainResolveRef.current = resolve;
            kickStreamLoop();
          });
        }

        if (streamRunIdRef.current !== runId) return;

        const { cleanedContent, operations } = extractCoachMemoryOperations(finalReply);
        const visibleReply = cleanedContent || finalReply;

        const aiMsg: ChatMessageItem = {
          id: aiMsgId,
          role: 'assistant',
          content: visibleReply,
        };

        setStreamingMessageId(null);
        upsertStreamingMessage(targetSessionId, nextMessagesAfterUser, aiMsgId, visibleReply);
        updatePersistedAIChatState((prev) => {
          const existing = prev.localMessagesBySession[targetSessionId] ?? nextMessagesAfterUser;
          const idx = existing.findIndex((m) => m.id === aiMsgId);
          const merged =
            idx === -1
              ? [...existing, aiMsg]
              : existing.map((m, i) => (i === idx ? aiMsg : m));
          return {
            ...prev,
            localMessagesBySession: {
              ...prev.localMessagesBySession,
              [targetSessionId]: merged,
            },
          };
        });

        if (memorySettings.memory_enabled && operations.length > 0) {
          void syncMemoryMutation
            .mutateAsync({
              session_id: targetSessionId,
              operations,
            })
            .then((syncRes) => {
              if (!syncRes.applied || syncRes.applied.length === 0) return;
              const badges = syncRes.applied.map((entry) =>
                formatMemoryBadgeLabel(entry.memory)
              );
              setLocalMessagesBySession((prev) => {
                const current = prev[targetSessionId];
                if (!current) return prev;
                return {
                  ...prev,
                  [targetSessionId]: current.map((m) =>
                    m.id === aiMsgId ? { ...m, memoryUpdates: badges } : m
                  ),
                };
              });
              updatePersistedAIChatState((prev) => {
                const current = prev.localMessagesBySession[targetSessionId];
                if (!current) return prev;
                return {
                  ...prev,
                  localMessagesBySession: {
                    ...prev.localMessagesBySession,
                    [targetSessionId]: current.map((m) =>
                      m.id === aiMsgId ? { ...m, memoryUpdates: badges } : m
                    ),
                  },
                };
              });
            })
            .catch(() => {
              // Arka plan hafıza eşitleme hatası kullanıcı akışını bozmaz
            });
        }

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
                { role: 'assistant', content: visibleReply },
              ],
            },
          })
          .then(() => {
            setPendingSession((curr) => (curr?.id === targetSessionId ? null : curr));
            updatePersistedAIChatState((prev) =>
              prev.pendingSession?.id === targetSessionId
                ? { ...prev, pendingSession: null }
                : prev
            );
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
        const stoppedByUser =
          userAbortedRunIdRef.current === runId || isAbortError(err);

        if (stoppedByUser) {
          const rawPartial = (
            streamTargetTextRef.current || streamDisplayedTextRef.current
          ).trim();
          const partialContent = extractCoachMemoryOperations(rawPartial).cleanedContent || rawPartial;
          setStreamingMessageId(null);
          if (partialContent) {
            const partialMsg: ChatMessageItem = {
              id: aiMsgId,
              role: 'assistant',
              content: partialContent,
            };
            upsertStreamingMessage(targetSessionId, nextMessagesAfterUser, aiMsgId, partialContent);
            updatePersistedAIChatState((prev) => {
              const existing =
                prev.localMessagesBySession[targetSessionId] ?? nextMessagesAfterUser;
              const idx = existing.findIndex((m) => m.id === aiMsgId);
              const merged =
                idx === -1
                  ? [...existing, partialMsg]
                  : existing.map((m, i) => (i === idx ? partialMsg : m));
              return {
                ...prev,
                localMessagesBySession: {
                  ...prev.localMessagesBySession,
                  [targetSessionId]: merged,
                },
              };
            });
          }
          return;
        }

        if (streamRunIdRef.current !== runId) return;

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
        setStreamingMessageId(null);
        setLocalMessagesBySession((prev) => {
          const filtered = (prev[targetSessionId] ?? nextMessagesAfterUser).filter(
            (m) => m.id !== aiMsgId
          );
          return {
            ...prev,
            [targetSessionId]: [...filtered, errMsg],
          };
        });
        updatePersistedAIChatState((prev) => {
          const filtered = (
            prev.localMessagesBySession[targetSessionId] ?? nextMessagesAfterUser
          ).filter((m) => m.id !== aiMsgId);
          return {
            ...prev,
            localMessagesBySession: {
              ...prev.localMessagesBySession,
              [targetSessionId]: [...filtered, errMsg],
            },
          };
        });
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        if (streamRafRef.current !== null) {
          cancelAnimationFrame(streamRafRef.current);
          streamRafRef.current = null;
        }
        if (streamRunIdRef.current === runId || userAbortedRunIdRef.current === runId) {
          setIsSending(false);
          setStreamingMessageId(null);
          setHasLiveThought(false);
        }
        if (autoFollowStreamRef.current) {
          scrollToBottom(true);
        }
      }
    },
    [
      activeMessages,
      activeSession?.title,
      activeSessionId,
      aiConfig.keyMode,
      appendMessagesMutation,
      coachTone,
      buildCurrentContextPromptText,
      effectiveCreds.apiKey,
      effectiveCreds.model,
      effectiveCreds.provider,
      explanationLevel,
      includeHealthContext,
      includeNutritionContext,
      inputText,
      isSending,
      memorySettings.coach_instructions,
      memorySettings.memory_enabled,
      refreshProxyStatus,
      scrollToBottom,
      showErrorNotice,
      syncMemoryMutation,
      upsertStreamingMessage,
    ]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      {/* ─── Üst Başlık Barı ─── */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => openDrawer(false)}
            style={styles.iconBtn}
            activeOpacity={0.75}
            accessibilityLabel="Kenar çubuğunu aç"
          >
            <SidebarIcon size={18} color={C.text} />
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
                {headerSourceText}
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
          {/* ─── Sunucu AI / BYOK Uyarısı ─── */}
          {!hasApiKeyReady ? (
            <View style={styles.apiWarningBanner}>
              <View style={styles.apiWarningTextCol}>
                <Text style={styles.apiWarningTitle}>
                  {effectiveCreds.useProxy
                    ? isProxyQuotaExhausted
                      ? 'Günlük Ücretsiz Kota Doldu'
                      : 'Sunucu AI Ayarlanmadı'
                    : 'API Anahtarı Gerekli'}
                </Text>
                <Text style={styles.apiWarningDesc}>
                  {effectiveCreds.useProxy
                    ? isProxyQuotaExhausted
                      ? 'Bugünkü ücretsiz Sunucu AI limitine ulaştın. Yarın tekrar deneyebilir veya kendi API anahtarını (BYOK) ekleyebilirsin.'
                      : 'Sunucu tarafındaki Gemini anahtarı henüz tanımlı değil. Kendi API anahtarını (BYOK) ekleyerek devam edebilirsin.'
                    : 'Sohbeti başlatmak için yapay zeka ayarlarından kendi API anahtarını ekle veya Sunucu AI moduna geç.'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.apiWarningBtn}
                activeOpacity={0.8}
                onPress={() => {
                  setDraftKeyMode('custom_byok');
                  setSettingsOpen(true);
                  void refreshProxyStatus();
                }}
              >
                <Text style={styles.apiWarningBtnText}>Anahtar Gir</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <Reanimated.View style={[styles.flexOne, chatTransitionAnimatedStyle]}>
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
                    accessibilityLabel="API ayarları"
                  >
                    <PlusIcon size={16} color={C.muted} />
                  </TouchableOpacity>

                  <View style={styles.heroFooterRight}>
                    <TouchableOpacity
                      style={styles.heroModePill}
                      activeOpacity={0.75}
                      onPress={handleOpenCoachStyleModal}
                    >
                      <Text style={styles.heroModePillText}>
                        {`${EXPLANATION_LEVEL_LABELS[explanationLevel]} · ${COACH_TONE_LABELS[coachTone]}`} ▾
                      </Text>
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
              {(() => {
                const streamingMsg = streamingMessageId
                  ? activeMessages.find((m) => m.id === streamingMessageId)
                  : undefined;
                const streamingHasVisibleBlocks = streamingMsg
                  ? parseCoachMessage(streamingMsg.content, { isStreaming: true }).length > 0
                  : false;

                return (
                  <ScrollView
                    ref={chatScrollRef}
                    style={styles.flexOne}
                    contentContainerStyle={styles.chatContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    scrollEventThrottle={16}
                    onScrollBeginDrag={() => {
                      userDraggingScrollRef.current = true;
                      pendingInitialScrollSessionRef.current = null;
                    }}
                    onScrollEndDrag={() => {
                      userDraggingScrollRef.current = false;
                    }}
                    onMomentumScrollEnd={() => {
                      userDraggingScrollRef.current = false;
                    }}
                    onScroll={(e) => {
                      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
                      const distanceFromBottom =
                        contentSize.height - (contentOffset.y + layoutMeasurement.height);
                      if (userDraggingScrollRef.current && distanceFromBottom > 64) {
                        autoFollowStreamRef.current = false;
                      } else if (distanceFromBottom <= 44) {
                        autoFollowStreamRef.current = true;
                      }
                    }}
                    onContentSizeChange={() => {
                      const shouldSnapInitial =
                        pendingInitialScrollSessionRef.current !== null &&
                        pendingInitialScrollSessionRef.current === activeSessionId &&
                        !userDraggingScrollRef.current;
                      if (
                        shouldSnapInitial ||
                        ((isSending || streamingMessageId !== null) && autoFollowStreamRef.current)
                      ) {
                        chatScrollRef.current?.scrollToEnd({ animated: false });
                      }
                    }}
                  >
                    {activeMessages.map((msg) => {
                      if (msg.id === streamingMessageId && !streamingHasVisibleBlocks) {
                        return null;
                      }
                      const isUser = msg.role === 'user';
                      const isMsgStreaming = msg.id === streamingMessageId && isSending;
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
                                  : [styles.bubbleAi, styles.bubbleAiRich],
                            ]}
                          >
                            {!isUser && !msg.isError ? (
                              <RichCoachMessage
                                content={msg.content}
                                isStreaming={isMsgStreaming}
                                animate={msg.id === animatingMessageId}
                                onImportProgramProposal={handleRequestImportProgram}
                                onOpenExpertRecommendation={handleOpenExpertRecommendation}
                                appliedProgramFingerprint={appliedProgramFingerprint}
                                importingProgramFingerprint={importingProgramFingerprint}
                                onDone={() =>
                                  setAnimatingMessageId((curr) =>
                                    curr === msg.id ? null : curr
                                  )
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

                          {!isUser && !msg.isError && msg.memoryUpdates && msg.memoryUpdates.length > 0 ? (
                            <TouchableOpacity
                              style={styles.memoryUpdatedPill}
                              activeOpacity={0.78}
                              onPress={() => {
                                setReopenAISettingsPanelOnReturn(false);
                                router.push('/(app)/expert/personalization?tab=memory' as never);
                              }}
                            >
                              <SparkleIcon size={12} color={C.purpleLight} />
                              <Text style={styles.memoryUpdatedText} numberOfLines={1}>
                                Hafıza güncellendi · {msg.memoryUpdates.join(', ')}
                              </Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      );
                    })}

                    {isSending && !streamingHasVisibleBlocks ? (
                      <View style={[styles.msgRow, styles.msgRowAi]}>
                        <View style={styles.aiSenderRow}>
                          <View style={styles.aiAvatar}>
                            <Text style={styles.aiAvatarText}>✦</Text>
                          </View>
                          <Text style={styles.aiSenderLabel}>Hypertrophy AI Koç</Text>
                        </View>
                        <CoachThinkingPanel
                          prompt={thinkingPrompt}
                          analysisRange={analysisRange}
                          includeHealth={includeHealthContext}
                          includeNutrition={includeNutritionContext}
                          hasLiveThought={hasLiveThought}
                        />
                      </View>
                    ) : null}
                  </ScrollView>
                );
              })()}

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
                    accessibilityLabel="API ayarları"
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

                  {isSending ? (
                    <TouchableOpacity
                      style={[styles.composerSendBtn, styles.composerStopBtn]}
                      activeOpacity={0.8}
                      onPress={handleStopGeneration}
                      accessibilityLabel="Yanıtı durdur"
                    >
                      <StopIcon size={13} color="#FFFFFF" />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.composerSendBtn,
                        !inputText.trim() && styles.composerSendBtnDisabled,
                      ]}
                      activeOpacity={0.8}
                      disabled={!inputText.trim()}
                      onPress={() => void handleSend()}
                      accessibilityLabel="Gönder"
                    >
                      <SendIcon size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </>
          )}
          </Reanimated.View>
        </KeyboardAvoidingView>
      )}

      {/* ─── SOL KENAR ÇUBUĞU (GEMINI STİLİ) ─── */}
      {drawerOpen ? (
        <Modal
          visible
          transparent
          statusBarTranslucent
          animationType="none"
          onRequestClose={() => (drawerSettingsOpen ? closeDrawerSettings() : closeDrawer(false))}
        >
        <GestureHandlerRootView style={styles.flexOne}>
          <GestureDetector gesture={drawerPanGesture}>
            <View style={styles.drawerBackdrop}>
              <Reanimated.View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, styles.drawerScrim, drawerBackdropAnimatedStyle]}
              />
              <Reanimated.View
                style={[
                  styles.drawerPanel,
                  {
                    paddingTop: Math.max(insets.top + 12, 48),
                    paddingBottom: Math.max(insets.bottom + 14, 20),
                  },
                  drawerPanelAnimatedStyle,
                ]}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0) {
                    drawerWidthSv.set(w);
                  }
                }}
              >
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
                  onPress={() => closeDrawer(false)}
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
                      const alreadyActive = session.id === activeSessionId;
                      cancelActiveStream(false);
                      setIsSending(false);
                      setStreamingMessageId(null);
                      setHasLiveThought(false);
                      setAnimatingMessageId(null);
                      setActiveSessionId(session.id);
                      closeDrawer(false);
                      if (alreadyActive) {
                        scrollToBottom(true);
                      }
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
                  {userAvatarUri ? (
                    <Image
                      source={{ uri: userAvatarUri }}
                      style={styles.drawerUserAvatarImage}
                      contentFit="cover"
                    />
                  ) : (
                    <Text style={styles.drawerUserAvatarText}>{userInitial}</Text>
                  )}
                </View>
                <View style={styles.drawerUserMeta}>
                  <Text style={styles.drawerUserName} numberOfLines={1}>
                    {userDisplayName}
                  </Text>
                  <Text style={styles.drawerUserPlan} numberOfLines={1}>
                    {effectiveCreds.drawerPlanLabel}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.drawerIconBtn}
                activeOpacity={0.7}
                onPress={toggleDrawerSettings}
                accessibilityLabel="AI Ayarları"
              >
                <Reanimated.View style={settingsGearAnimatedStyle}>
                  <SettingsIcon
                    size={17}
                    color={drawerSettingsOpen ? C.purpleLight : C.muted}
                  />
                </Reanimated.View>
              </TouchableOpacity>
            </View>
          </Reanimated.View>
          <Pressable
            style={styles.drawerDismissArea}
            onPress={() => closeDrawer(false)}
          />
            </View>
          </GestureDetector>

          {/* ─── Kenar Çubuğu Alt Ayarlar Menüsü (Gemini Stili Gruplu Yüzen Pano) ─── */}
          {drawerSettingsOpen ? (
            <View style={styles.popoverOverlay}>
              <Reanimated.View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  styles.drawerSettingsScrim,
                  settingsGenieBackdropAnimatedStyle,
                ]}
              />
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={closeDrawerSettings}
              />
              <Reanimated.View
                style={[
                  styles.drawerSettingsCard,
                  { bottom: Math.max(insets.bottom, 12) + 64 },
                  settingsGenieCardAnimatedStyle,
                ]}
              >
                {/* Grup 1: Kişiselleştirme ve Hafıza & AI */}
                <Text style={styles.drawerSettingsSection}>Kişiselleştirme & AI</Text>
                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={() => {
                    setReopenAISettingsPanelOnReturn(true);
                    closeDrawer(true);
                    router.push('/(app)/expert/personalization' as never);
                  }}
                >
                  <SparkleIcon size={16} color={C.purpleLight} />
                  <Text style={styles.drawerSettingsLabel}>Kişiselleştirme ve Hafıza</Text>
                  <Text
                    style={[
                      styles.drawerSettingsValue,
                      memorySettings.memory_enabled
                        ? styles.drawerSettingsValueActive
                        : styles.drawerSettingsValueMuted,
                    ]}
                    numberOfLines={1}
                  >
                    {memorySettings.memory_enabled
                      ? `Açık (${memories.length})`
                      : 'Kapalı'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={() => {
                    closeDrawer(true);
                    handleOpenSettings();
                  }}
                >
                  <KeyIcon size={16} color={C.purpleLight} />
                  <Text style={styles.drawerSettingsLabel}>API Anahtarı & Model</Text>
                  <Text style={styles.drawerSettingsValue} numberOfLines={1}>
                    {effectiveCreds.settingsValueLabel}
                  </Text>
                </TouchableOpacity>

                <View style={styles.drawerSettingsDivider} />

                {/* Grup 2: Koç Tercihleri */}
                <Text style={styles.drawerSettingsSection}>Koç Tercihleri</Text>
                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={handleOpenCoachStyleModal}
                >
                  <SlidersInlineIcon size={16} color={C.text} />
                  <Text style={styles.drawerSettingsLabel}>Koç Üslubu</Text>
                  <Text style={styles.drawerSettingsValue} numberOfLines={1}>
                    {`${EXPLANATION_LEVEL_LABELS[explanationLevel]} · ${COACH_TONE_LABELS[coachTone]}`}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={handleCycleAnalysisRange}
                >
                  <ClockIcon size={16} color={C.text} />
                  <Text style={styles.drawerSettingsLabel}>Analiz Aralığı</Text>
                  <Text style={styles.drawerSettingsValue}>
                    {ANALYSIS_RANGE_LABELS[analysisRange]}
                  </Text>
                </TouchableOpacity>

                <View style={styles.drawerSettingsDivider} />

                {/* Grup 3: Veriler ve Gizlilik */}
                <Text style={styles.drawerSettingsSection}>Veriler ve Gizlilik</Text>
                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={handleToggleHealthContext}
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

                <TouchableOpacity
                  style={styles.drawerSettingsRow}
                  activeOpacity={0.72}
                  onPress={handleToggleNutritionContext}
                >
                  <NutritionToggleIcon
                    size={16}
                    color={includeNutritionContext ? C.emeraldLight : C.dim}
                  />
                  <Text style={styles.drawerSettingsLabel}>Beslenme Verisi</Text>
                  <Text
                    style={[
                      styles.drawerSettingsValue,
                      includeNutritionContext
                        ? styles.drawerSettingsValueActive
                        : styles.drawerSettingsValueMuted,
                    ]}
                  >
                    {includeNutritionContext ? 'Açık' : 'Kapalı'}
                  </Text>
                </TouchableOpacity>
              </Reanimated.View>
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
        </GestureHandlerRootView>
      </Modal>
      ) : null}

      {/* ─── API ANAHTARI & MODEL ORTALANMIŞ PANO ─── */}
      {settingsOpen ? (
        <Modal
          visible
          transparent
          statusBarTranslucent
          animationType="fade"
          onRequestClose={() => {
            if (!isValidatingApiKey) {
              setSettingsOpen(false);
            }
          }}
        >
        <View style={styles.centerModalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!isValidatingApiKey) {
                setSettingsOpen(false);
              }
            }}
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
              {/* Üst Kart: Sunucu AI (Ücretsiz Kotalı) */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setDraftKeyMode('app_default')}
                style={[
                  styles.apiOptionCard,
                  draftKeyMode === 'app_default' && styles.apiOptionCardDefaultActive,
                ]}
              >
                <View style={styles.apiCardHeaderRow}>
                  <Text
                    style={[
                      styles.apiCardTitle,
                      {
                        color:
                          proxyStatus === null
                            ? C.text
                            : isProxyEnabled && !isProxyQuotaExhausted
                              ? C.emeraldLight
                              : C.amberLight,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {proxyStatusLoading && !proxyStatus
                      ? 'Sunucu AI (Ücretsiz Kotalı)'
                      : isProxyEnabled
                        ? isProxyQuotaExhausted
                          ? '⚠ Günlük Kota Doldu'
                          : '✓ Sunucu AI (Ücretsiz Kotalı)'
                        : '⚠ Sunucu AI Ayarlanmadı'}
                  </Text>
                  <View style={styles.apiBadgeGreen}>
                    <Text style={styles.apiBadgeGreenText}>
                      {isProxyEnabled && proxyStatus
                        ? `${proxyStatus.remaining_today}/${proxyStatus.daily_limit} kalan`
                        : 'Sunucu AI'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.apiCardDesc}>
                  {isProxyEnabled && proxyStatus
                    ? `Güvenli sunucu proxy üzerinden ${proxyStatus.model} kullanır (Bugün ${proxyStatus.remaining_today}/${proxyStatus.daily_limit} mesaj kaldı). API anahtarı cihazında saklanmaz.`
                    : 'Sunucu üzerinden ücretsiz kotalı Gemini servisini kullanır. Sunucu anahtarı aktif değilse alttan kendi API anahtarını (BYOK) ekleyebilirsin.'}
                </Text>
              </TouchableOpacity>

              {/* Alt Kart: Kendi API Anahtarım (BYOK) */}
              <Pressable
                onPress={() => setDraftKeyMode('custom_byok')}
                style={[
                  styles.apiOptionCard,
                  styles.apiOptionCardLast,
                  draftKeyMode === 'custom_byok' && styles.apiOptionCardCustomActive,
                ]}
              >
                <View style={styles.apiCardHeaderRow}>
                  <Text style={styles.apiCardTitleLight} numberOfLines={1}>
                    Kendi API Anahtarım (BYOK)
                  </Text>
                  <View style={styles.apiBadgePurple}>
                    <Text style={styles.apiBadgePurpleText}>BYOK</Text>
                  </View>
                </View>

                <View style={styles.apiKeyInputRow}>
                  <TextInput
                    style={styles.apiKeyInputField}
                    value={draftApiKey}
                    onFocus={() => setDraftKeyMode('custom_byok')}
                    onChangeText={(val) => {
                      setDraftApiKey(val);
                      if (val.trim().length > 0) {
                        setDraftKeyMode('custom_byok');
                      }
                      const detected = detectAIProviderFromApiKey(val);
                      if (detected) {
                        setDraftProvider(detected);
                      }
                    }}
                    placeholder="AIzaSy... · sk-... · sk-ant-..."
                    placeholderTextColor={C.dim}
                    secureTextEntry={!showApiKey}
                    autoCapitalize="none"
                    autoCorrect={false}
                    selectionColor={C.purple}
                  />
                  <TouchableOpacity
                    onPress={() => setShowApiKey((v) => !v)}
                    hitSlop={8}
                    style={styles.apiMaskBtn}
                  >
                    <Text style={styles.toggleMaskText}>
                      {showApiKey ? 'Gizle' : 'Göster'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {detectedDraftProviderMeta ? (
                  <Text style={styles.apiDetectedText}>
                    {`Algılanan sağlayıcı: ${detectedDraftProviderMeta.label} (${detectedDraftProviderMeta.model})`}
                  </Text>
                ) : null}

                <Text style={styles.apiCardDesc}>
                  Google AI Studio, OpenAI veya Anthropic hesabından aldığın API anahtarını buraya
                  girebilirsin. Anahtarın yalnızca cihazındaki güvenli depolamada (SecureStore)
                  saklanır.
                </Text>
              </Pressable>
            </ScrollView>

            <View style={styles.settingsFooterRow}>
              <TouchableOpacity
                style={styles.settingsCloseBtn}
                activeOpacity={0.75}
                disabled={isValidatingApiKey}
                onPress={() => setSettingsOpen(false)}
              >
                <Text style={styles.settingsCloseBtnText}>Kapat</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveSettingsBtn}
                activeOpacity={0.8}
                disabled={isValidatingApiKey}
                onPress={() => void handleSaveSettings()}
              >
                <Text style={styles.saveSettingsBtnText}>
                  {isValidatingApiKey ? 'Doğrulanıyor...' : 'Kaydet'}
                </Text>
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
      ) : null}

      {/* ─── İKİ AŞAMALI KOÇ ÜSLUBU PANOSU ─── */}
      {coachStyleModalOpen ? (
        <Modal
          visible
          transparent
          statusBarTranslucent
          animationType="fade"
          onRequestClose={() => setCoachStyleModalOpen(false)}
        >
        <View style={styles.centerModalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setCoachStyleModalOpen(false)}
          />
          <View style={styles.centerModalCard}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Koç Üslubu & Anlatım</Text>
              <TouchableOpacity
                onPress={() => setCoachStyleModalOpen(false)}
                hitSlop={10}
                accessibilityLabel="Kapat"
              >
                <CloseIcon size={20} color={C.muted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>1. ANLATIM DİLİ</Text>
            <View style={styles.segmentRow}>
              {EXPLANATION_LEVEL_ORDER.map((lvl) => {
                const active = draftExplanationLevel === lvl;
                return (
                  <TouchableOpacity
                    key={lvl}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                    onPress={() => setDraftExplanationLevel(lvl)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.segmentBtnText,
                        active && styles.segmentBtnTextActive,
                      ]}
                    >
                      {EXPLANATION_LEVEL_LABELS[lvl]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.styleHintText}>
              {draftExplanationLevel === 'simple'
                ? 'Teknik kısaltmalar olmadan herkesin kolayca anlayacağı günlük spor salonu Türkçesi.'
                : draftExplanationLevel === 'balanced'
                  ? 'Akıcı günlük anlatımın yanında kritik terimlerin kısa Türkçe karşılıklarını verir.'
                  : 'Bilimsel terimleri net ve anlaşılır pratik anlamlarıyla birlikte kullanır.'}
            </Text>

            <Text style={[styles.fieldLabel, { marginTop: 12 }]}>2. KOÇ TAVRI</Text>
            <View style={styles.segmentRow}>
              {COACH_TONE_ORDER.map((toneOpt) => {
                const active = draftCoachTone === toneOpt;
                return (
                  <TouchableOpacity
                    key={toneOpt}
                    style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                    onPress={() => setDraftCoachTone(toneOpt)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.segmentBtnText,
                        active && styles.segmentBtnTextActive,
                      ]}
                    >
                      {COACH_TONE_LABELS[toneOpt]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.stylePreviewBox}>
              <Text style={styles.stylePreviewLabel}>ÖRNEK YANIT ÖNİZLEMESİ</Text>
              <Text style={styles.stylePreviewBody}>
                {getCoachStylePreview({
                  explanationLevel: draftExplanationLevel,
                  coachTone: draftCoachTone,
                })}
              </Text>
            </View>

            <View style={styles.settingsFooterRow}>
              <TouchableOpacity
                style={styles.settingsCloseBtn}
                activeOpacity={0.75}
                onPress={() => setCoachStyleModalOpen(false)}
              >
                <Text style={styles.settingsCloseBtnText}>Kapat</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveSettingsBtn}
                activeOpacity={0.8}
                onPress={() => void handleSaveCoachStyle()}
              >
                <Text style={styles.saveSettingsBtnText}>Kaydet</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      ) : null}

      <ConfirmDialog
        visible={Boolean(pendingImportProposal)}
        title="Mevcut Uzman Önerisi Değiştirilsin mi?"
        message={
          pendingImportProposal
            ? `Mevcut uzman önerisi programın yerine "${pendingImportProposal.name}" (${pendingImportProposal.duration_weeks} haftalık) programı kaydedilecek.`
            : ''
        }
        cancelText="Vazgeç"
        confirmText="Onayla"
        confirmTone="success"
        busy={importRecommendationMutation.isPending}
        onCancel={() => {
          if (!importRecommendationMutation.isPending) {
            setPendingImportProposal(null);
          }
        }}
        onConfirm={() => {
          if (pendingImportProposal) {
            void executeImportProgramProposal(pendingImportProposal);
          }
        }}
      />

      <TopNeonToast
        visible={
          toastState.visible &&
          !drawerOpen &&
          !settingsOpen &&
          !coachStyleModalOpen &&
          !pendingImportProposal
        }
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
    paddingHorizontal: 12,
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
    alignSelf: 'stretch',
    alignItems: 'flex-start',
    maxWidth: '100%',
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
  bubbleAiRich: {
    alignSelf: 'stretch',
    paddingHorizontal: 12,
    paddingVertical: 11,
    overflow: 'hidden',
  },
  memoryUpdatedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
  },
  memoryUpdatedText: {
    fontSize: 11,
    fontWeight: '700',
    color: C.purpleLight,
    maxWidth: 280,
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
  composerStopBtn: {
    backgroundColor: 'rgba(139, 92, 246, 0.28)',
    borderWidth: 1,
    borderColor: C.purpleBorder,
  },

  // ─── Sol Kenar Çubuğu (Gemini Stili) ───
  drawerBackdrop: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerScrim: {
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
  drawerSettingsScrim: {
    backgroundColor: 'rgba(3, 5, 12, 0.28)',
  },
  drawerSettingsCard: {
    position: 'absolute',
    bottom: 72,
    right: 16,
    width: 264,
    transformOrigin: ['76%', '100%', 0],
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
    maxWidth: 124,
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
    overflow: 'hidden',
  },
  drawerUserAvatarImage: {
    width: '100%',
    height: '100%',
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
  apiOptionCard: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: C.cardInner,
    borderWidth: 1,
    borderColor: C.border,
    gap: 10,
    marginBottom: 12,
  },
  apiOptionCardLast: {
    marginBottom: 0,
  },
  apiOptionCardDefaultActive: {
    borderColor: C.emerald,
    backgroundColor: 'rgba(16, 185, 129, 0.06)',
  },
  apiOptionCardCustomActive: {
    borderColor: C.purple,
    backgroundColor: 'rgba(139, 92, 246, 0.06)',
  },
  apiCardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  apiCardTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
  },
  apiCardTitleLight: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '800',
    color: C.text,
  },
  apiBadgeGreen: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: C.emeraldBg,
    borderWidth: 1,
    borderColor: C.emeraldBorder,
  },
  apiBadgeGreenText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: C.emeraldLight,
  },
  apiBadgePurple: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: C.purpleBg,
    borderWidth: 1,
    borderColor: C.purpleBorder,
  },
  apiBadgePurpleText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: C.purpleLight,
  },
  apiCardDesc: {
    fontSize: 11.5,
    color: C.muted,
    lineHeight: 17,
  },
  apiKeyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#070A12',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 11,
    paddingLeft: 12,
    paddingRight: 10,
  },
  apiKeyInputField: {
    flex: 1,
    paddingVertical: 11,
    color: C.text,
    fontSize: 13,
  },
  apiMaskBtn: {
    paddingVertical: 6,
    paddingLeft: 8,
  },
  toggleMaskText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: C.purpleLight,
  },
  apiDetectedText: {
    fontSize: 11,
    fontWeight: '700',
    color: C.emeraldLight,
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
  styleHintText: {
    fontSize: 11.5,
    color: C.muted,
    lineHeight: 16.5,
    marginTop: -4,
  },
  stylePreviewBox: {
    marginTop: 10,
    backgroundColor: C.cardInner,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.purpleBorder,
    padding: 12,
    gap: 6,
  },
  stylePreviewLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: C.purpleLight,
    letterSpacing: 0.5,
  },
  stylePreviewBody: {
    fontSize: 12.5,
    lineHeight: 18.5,
    color: C.text,
  },
});
