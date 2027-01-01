import {
  type ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  type KeyboardEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  FadeIn,
  FadeInUp,
  FadeOut,
  FadeOutUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import {
  ConfirmDialog,
  FinishWorkoutDialog,
  FutureDateModal,
  SuccessCheckIcon,
  WorkoutValidationModal,
} from '@/components/ui/alert-panels';
import { ExerciseList } from '@/components/workout/exercise-list';
import { GymPickerModal } from '@/components/workout/gym-picker-modal';
import { LiveStatsBar } from '@/components/workout/live-stats-bar';
import { RestTimer } from '@/components/workout/rest-timer';
import { WorkoutCalendarModal } from '@/components/workout/workout-calendar-modal';
import { WorkoutCalendarView } from '@/components/workout/workout-calendar-view';
import {
  PencilEditIcon,
  WorkoutSessionModals,
} from '@/components/workout/workout-session-modals';
import { WorkoutTimerBar } from '@/components/workout/workout-timer-bar';
import { WorkoutNote } from '@/components/workout/workout-note';
import { AppColors, Radius, Spacing, Typography } from '@/constants/theme';
import { useExpertData } from '@/hooks/use-expert';
import { useUser } from '@/hooks/use-user';
import { useWorkouts } from '@/hooks/use-workouts';
import { useFeedback } from '@/providers/feedback-provider';
import {
  addCustomSessionTypeToList,
  normalizeSessionTypeLabel,
  removeCustomSessionTypeFromList,
  renameCustomSessionTypeInList,
} from '@/lib/custom-session-types';
import { resolveTrackingStartIso } from '@/lib/dashboard-schedule';
import { safeEntering, safeExiting } from '@/lib/motion';
import { formatTrDate } from '@/lib/rpe';
import { fastLowerTR } from '@/lib/tr-text';
import { exerciseVolume } from '@/lib/volume';
import {
  editWorkoutDraft,
  getWorkoutDraftStore,
  hasUnsavedWorkoutDraft,
  type WorkoutDraftSlot,
} from '@/lib/workout-draft';
import {
  clearWorkoutDraft,
  loadWorkoutDraft,
  saveWorkoutDraft,
} from '@/lib/workout-draft-storage';
import {
  ORDERED_SESSION_TYPES,
  SESSION_DETAILS,
  type SessionTypeDetail,
  formatDotDate,
  getSessionInfo,
} from '@/lib/workout-session-meta';
import type { ExerciseEntry, Workout } from '@/types/workout';

const SESSION_DROPDOWN_GAP = 6;
const SESSION_DROPDOWN_CARD_HEIGHT = 280;
const SESSION_DROPDOWN_ANIM_DURATION = 260;

export {
  ORDERED_SESSION_TYPES,
  SESSION_DETAILS,
  getSessionInfo,
  type SessionTypeDetail,
};

export type WorkoutEditorScreenProps = {
  mode?: 'create' | 'edit';
  initialEditWorkoutId?: number | null;
};

export function WorkoutEditorScreen({
  mode = 'create',
  initialEditWorkoutId = null,
}: WorkoutEditorScreenProps) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const isRouteEditMode = mode === 'edit';
  const draftSlot: WorkoutDraftSlot = isRouteEditMode ? 'edit' : 'create';
  const draftStore = getWorkoutDraftStore(draftSlot);
  const { showToast, showErrorToast, showErrorNotice } = useFeedback();
  const draft = useSyncExternalStore(
    draftStore.subscribe,
    draftStore.getSnapshot
  );

  const { workouts, loading: workoutsLoading, saveWorkout, isSaving, updateWorkout, isUpdating } =
    useWorkouts();
  const { user, customSessionTypes, updateCustomSessionTypes } = useUser();
  const currentUserId = user?.id ?? null;
  const [hydratedDraftUserId, setHydratedDraftUserId] = useState<number | null>(null);
  const draftSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { data: expertData } = useExpertData();
  const gyms = useMemo(() => expertData?.gyms || [], [expertData?.gyms]);

  const targetEditWorkout = useMemo(
    () =>
      isRouteEditMode && initialEditWorkoutId !== null
        ? workouts.find((w) => w.id === initialEditWorkoutId) ?? null
        : null,
    [isRouteEditMode, initialEditWorkoutId, workouts]
  );

  const todayIso = useMemo(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const workoutDatesSet = useMemo(() => {
    return new Set((workouts || []).map((w) => w.date));
  }, [workouts]);

  const trackingStartIso = useMemo(
    () => resolveTrackingStartIso(workouts, user?.created_at, todayIso),
    [workouts, user?.created_at, todayIso]
  );

  const selectedManualDate = draft.date || todayIso;
  const selectedDateWorkouts = useMemo(() => {
    return (workouts || []).filter((w) => w.date === selectedManualDate);
  }, [workouts, selectedManualDate]);
  const todayWorkouts = useMemo(() => {
    return (workouts || []).filter((w) => w.date === todayIso);
  }, [workouts, todayIso]);
  const isSelectedManualEditDay = selectedDateWorkouts.length > 0;
  const isLiveTodayEditDay = todayWorkouts.length > 0;

  // ─── Kayıt Modu: 'live' (Salonda Canlı) veya 'manual' (Not Defterinden / Geçmişten Giriş) ───
  const [entryMode, setEntryMode] = useState<'live' | 'manual'>(() =>
    isRouteEditMode || draft.date < todayIso ? 'manual' : 'live'
  );
  const [manualDurationMinutes, setManualDurationMinutes] = useState<number>(() =>
    targetEditWorkout?.duration_seconds && targetEditWorkout.duration_seconds > 0
      ? Math.max(1, Math.round(targetEditWorkout.duration_seconds / 60))
      : 45
  );
  const [syncedDurationWorkoutId, setSyncedDurationWorkoutId] = useState<number | null>(() =>
    targetEditWorkout ? targetEditWorkout.id : null
  );
  if (isRouteEditMode && targetEditWorkout && syncedDurationWorkoutId !== targetEditWorkout.id) {
    setSyncedDurationWorkoutId(targetEditWorkout.id);
    setManualDurationMinutes(
      targetEditWorkout.duration_seconds && targetEditWorkout.duration_seconds > 0
        ? Math.max(1, Math.round(targetEditWorkout.duration_seconds / 60))
        : 45
    );
  }
  const [editingWorkoutId, setEditingWorkoutId] = useState<number | null>(() =>
    isRouteEditMode ? initialEditWorkoutId : null
  );
  const [dayWorkoutPickerOpen, setDayWorkoutPickerOpen] = useState(false);

  const [dateSheetOpen, setDateSheetOpen] = useState(false);
  const [gymModalOpen, setGymModalOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [sessionPickerOpen, setSessionPickerOpen] = useState(false);
  const [finishDialogOpen, setFinishDialogOpen] = useState(false);
  const [showRestTimer, setShowRestTimer] = useState(false);
  const [customSessionOpen, setCustomSessionOpen] = useState(false);
  const [customSessionText, setCustomSessionText] = useState('');
  const [sessionDropdownOpen, setSessionDropdownOpen] = useState(false);
  const [editingCustomSession, setEditingCustomSession] = useState<string | null>(null);
  const [editCustomSessionInput, setEditCustomSessionInput] = useState('');
  const [editCustomSessionError, setEditCustomSessionError] = useState<string | null>(null);
  const reopenPickerAfterEditRef = useRef(false);
  const pendingDropdownCloseCbRef = useRef<(() => void) | null>(null);
  const dropdownOpIdRef = useRef(0);
  const dropdownScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const landingScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const activeScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const activeScrollContainerRef = useRef<ComponentRef<typeof View> | null>(null);
  const restingActiveScrollHRef = useRef(0);
  const activeKbHeightRef = useRef(0);
  const isNoteFocusedRef = useRef(false);
  const noteScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeKeyboardPadBottom, setActiveKeyboardPadBottom] = useState(0);
  const dropdownProgress = useSharedValue(0);

  const dropdownOuterStyle = useAnimatedStyle(() => {
    const p = dropdownProgress.get();
    return {
      marginTop: SESSION_DROPDOWN_GAP * p,
      height: SESSION_DROPDOWN_CARD_HEIGHT * p,
      backgroundColor: '#121829',
      borderRadius: 14,
      borderWidth: p > 0.02 ? 1.5 : 0,
      borderColor: 'rgba(168, 85, 247, 0.45)',
      opacity: p > 0.005 ? 1 : 0,
      overflow: 'hidden',
    };
  });
  const dropdownInnerStyle = useAnimatedStyle(() => {
    const p = dropdownProgress.get();
    const t = p <= 0.15 ? 0 : (p - 0.15) / 0.85;
    return {
      height: SESSION_DROPDOWN_CARD_HEIGHT - 3,
      opacity: t,
      transform: [{ translateY: -8 * (1 - t) }],
    };
  });
  const belowDropdownStyle = useAnimatedStyle(() => ({
    marginTop: -(SESSION_DROPDOWN_GAP + SESSION_DROPDOWN_CARD_HEIGHT) * dropdownProgress.get(),
  }));
  const chevronAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${dropdownProgress.get() * 180}deg` }],
  }));
  const handleDropdownExited = useCallback((completedOpId: number) => {
    if (completedOpId !== dropdownOpIdRef.current) return;
    const cb = pendingDropdownCloseCbRef.current;
    pendingDropdownCloseCbRef.current = null;
    cb?.();
  }, []);

  useEffect(() => {
    const opId = dropdownOpIdRef.current;
    if (reducedMotion) {
      dropdownProgress.set(sessionDropdownOpen ? 1 : 0);
      if (!sessionDropdownOpen) {
        handleDropdownExited(opId);
      }
      return;
    }
    if (sessionDropdownOpen) {
      dropdownProgress.set(
        withTiming(1, {
          duration: SESSION_DROPDOWN_ANIM_DURATION,
          easing: ReanimatedEasing.inOut(ReanimatedEasing.quad),
        })
      );
    } else {
      dropdownProgress.set(
        withTiming(
          0,
          {
            duration: SESSION_DROPDOWN_ANIM_DURATION,
            easing: ReanimatedEasing.inOut(ReanimatedEasing.quad),
          },
          (finished) => {
            if (finished) {
              scheduleOnRN(handleDropdownExited, opId);
            }
          },
        )
      );
    }
  }, [
    sessionDropdownOpen,
    reducedMotion,
    dropdownProgress,
    handleDropdownExited,
  ]);

  // ─── Canlı / Geçmiş Kayıt Mod Butonları Yumuşak Dokunma Animasyonu ───
  const [liveBtnScale] = useState(() => new Animated.Value(1));
  const [manualBtnScale] = useState(() => new Animated.Value(1));

  const animateModePress = (scaleVal: Animated.Value) => {
    if (reducedMotion) return;
    Animated.sequence([
      Animated.timing(scaleVal, {
        toValue: 0.94,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.spring(scaleVal, {
        toValue: 1,
        friction: 5,
        tension: 140,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const openDropdownWithAnimation = () => {
    dropdownOpIdRef.current += 1;
    pendingDropdownCloseCbRef.current = null;
    dropdownScrollRef.current?.scrollTo({ y: 0, animated: false });
    setSessionDropdownOpen(true);
  };

  const closeDropdownWithAnimation = (onClosed?: () => void) => {
    dropdownOpIdRef.current += 1;
    if (!sessionDropdownOpen) {
      onClosed?.();
      return;
    }
    pendingDropdownCloseCbRef.current = onClosed ?? null;
    setSessionDropdownOpen(false);
  };

  const handleDismissDropdown = () => {
    Keyboard.dismiss();
    closeDropdownWithAnimation(() => setCustomSessionOpen(false));
  };

  const handleToggleDropdown = () => {
    if (sessionDropdownOpen) {
      handleDismissDropdown();
      return;
    }
    openDropdownWithAnimation();
  };

  const hasSelectedSession = Boolean(normalizeSessionTypeLabel(draft.session_type || ''));

  const selectedSessionInfo = useMemo(() => {
    return getSessionInfo(draft.session_type);
  }, [draft.session_type]);

  const customSessionTypeSet = useMemo(() => {
    return new Set(customSessionTypes.map((t) => fastLowerTR(t)));
  }, [customSessionTypes]);

  const availableSessionTypes = useMemo(() => {
    const merged: string[] = [...customSessionTypes];
    const seen = new Set(merged.map((t) => fastLowerTR(t)));

    for (const builtIn of ORDERED_SESSION_TYPES) {
      merged.push(builtIn);
      seen.add(fastLowerTR(builtIn));
    }

    const active = normalizeSessionTypeLabel(draft.session_type || '');
    if (
      active &&
      !seen.has(fastLowerTR(active)) &&
      active !== 'Üst Vücut' &&
      active !== 'Alt Vücut' &&
      active !== 'Tam Vücut' &&
      active !== 'Custom'
    ) {
      return [active, ...merged];
    }

    return merged;
  }, [customSessionTypes, draft.session_type]);

  // Seçili olan kart listede ikinci kez görünmesin (kullanıcı talebi)
  const filteredSessionTypes = useMemo(() => {
    return availableSessionTypes.filter((type) => {
      const isSelected =
        draft.session_type === type ||
        (type === 'Upper' && draft.session_type === 'Üst Vücut') ||
        (type === 'Üst Vücut' && draft.session_type === 'Upper') ||
        (type === 'Lower' && draft.session_type === 'Alt Vücut') ||
        (type === 'Alt Vücut' && draft.session_type === 'Lower') ||
        (type === 'Full Body' && draft.session_type === 'Tam Vücut') ||
        (type === 'Tam Vücut' && draft.session_type === 'Full Body') ||
        (type === 'Diğer' && draft.session_type === 'Custom') ||
        (type === 'Custom' && draft.session_type === 'Diğer');
      return !isSelected;
    });
  }, [availableSessionTypes, draft.session_type]);

  const [validationModal, setValidationModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
    actionLabel?: string;
    onAction?: () => void;
    showCancel?: boolean;
    cancelLabel?: string;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const [saveNoticeVisible, setSaveNoticeVisible] = useState(false);
  const saveNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (saveNoticeTimerRef.current) {
        clearTimeout(saveNoticeTimerRef.current);
      }
    };
  }, []);

  // ─── Canlı Antrenman Süresi Sayacı (İzole Alt Bileşende Çalışır) ───
  const [hasStarted, setHasStarted] = useState(isRouteEditMode);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerResetKey, setTimerResetKey] = useState(0);
  const [finishDurationSeconds, setFinishDurationSeconds] = useState(0);
  const liveElapsedSecondsRef = useRef<number>(0);
  const hydratedEditIdRef = useRef<number | null>(null);
  const [futureModalOpen, setFutureModalOpen] = useState(false);

  const isEditSession = isRouteEditMode || editingWorkoutId !== null;
  // Antrenman Kaydı Ana Sayfası: Başlatılana kadar veya egzersiz yoksa başlangıç ekranı gösterilir
  // Düzenleme rotasında ise doğrudan aktif düzenleme ekranı açılır
  const isLanding = !isRouteEditMode && !hasStarted && draft.exercises.length === 0;
  const hasExercises = draft.exercises.length > 0;

  const scheduleScrollNoteIntoView = useCallback(
    (delayMs = 80) => {
      if (noteScrollTimerRef.current) {
        clearTimeout(noteScrollTimerRef.current);
      }
      noteScrollTimerRef.current = setTimeout(() => {
        noteScrollTimerRef.current = null;
        activeScrollRef.current?.scrollToEnd({ animated: !reducedMotion });
      }, delayMs);
    },
    [reducedMotion]
  );

  // Aktif ekranda "Günün Antrenman Notu" yazılırken klavye üstüne yumuşak kaydırma
  useEffect(() => {
    if (isLanding) return;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onShow = (event: KeyboardEvent) => {
      const kbHeight = event.endCoordinates.height;
      activeKbHeightRef.current = kbHeight;

      if (Platform.OS === 'ios') {
        setActiveKeyboardPadBottom(24);
        if (isNoteFocusedRef.current) {
          scheduleScrollNoteIntoView(60);
        }
        return;
      }

      activeScrollContainerRef.current?.measureInWindow((_x, scrollY, _w, scrollH) => {
        const scrollBottom = scrollY + scrollH;
        const alreadyResizedByOS =
          restingActiveScrollHRef.current > 0 &&
          restingActiveScrollHRef.current - scrollH >= kbHeight * 0.5;

        if (alreadyResizedByOS) {
          setActiveKeyboardPadBottom(24);
        } else {
          const windowHeight = Dimensions.get('window').height;
          const rawScreenY = event.endCoordinates.screenY;
          const kbTop =
            rawScreenY > 0 && rawScreenY < scrollBottom
              ? rawScreenY
              : Math.max(0, windowHeight - kbHeight);
          const coveredBottom = Math.max(0, scrollBottom - kbTop);
          const liftPad = Math.max(coveredBottom, Math.round(kbHeight * 0.5)) + 24;
          setActiveKeyboardPadBottom(liftPad);
        }

        if (isNoteFocusedRef.current) {
          scheduleScrollNoteIntoView(80);
        }
      });
    };

    const onHide = () => {
      if (noteScrollTimerRef.current) {
        clearTimeout(noteScrollTimerRef.current);
        noteScrollTimerRef.current = null;
      }
      activeKbHeightRef.current = 0;
      setActiveKeyboardPadBottom(0);
    };

    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    return () => {
      if (noteScrollTimerRef.current) {
        clearTimeout(noteScrollTimerRef.current);
        noteScrollTimerRef.current = null;
      }
      showSub.remove();
      hideSub.remove();
    };
  }, [isLanding, scheduleScrollNoteIntoView]);

  // Yeni antrenman taslağını cihaz depolamasından geri yükle (yalnızca create modunda)
  useEffect(() => {
    if (isRouteEditMode || currentUserId === null) return;
    let cancelled = false;
    void loadWorkoutDraft(currentUserId)
      .then((saved) => {
        if (cancelled || !saved) return;
        if (!hasUnsavedWorkoutDraft(saved)) {
          // Eski sürümden kalma yalnızca seans türü içeren boş taslağı sessizce temizle
          void clearWorkoutDraft(currentUserId);
          return;
        }
        if (!hasUnsavedWorkoutDraft(draftStore.getSnapshot())) {
          draftStore.hydrate(saved);
          setHasStarted(true);
          showToast({
            tone: 'info',
            message: 'Yarım kalan antrenman taslağın geri yüklendi',
          });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setHydratedDraftUserId(currentUserId);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isRouteEditMode, currentUserId, draftStore, showToast]);

  // Taslak değişikliklerini 350ms debounce ile yerel depolamaya kaydet (yalnızca create modunda)
  useEffect(() => {
    if (isRouteEditMode || currentUserId === null || hydratedDraftUserId !== currentUserId) {
      return;
    }
    if (draftSaveTimerRef.current) {
      clearTimeout(draftSaveTimerRef.current);
    }
    draftSaveTimerRef.current = setTimeout(() => {
      draftSaveTimerRef.current = null;
      if (hasUnsavedWorkoutDraft(draft)) {
        void saveWorkoutDraft(currentUserId, draft);
      } else {
        void clearWorkoutDraft(currentUserId);
      }
    }, 350);
    return () => {
      if (draftSaveTimerRef.current) {
        clearTimeout(draftSaveTimerRef.current);
        draftSaveTimerRef.current = null;
      }
    };
  }, [isRouteEditMode, currentUserId, hydratedDraftUserId, draft]);

  const clearPersistedCreateDraft = useCallback(() => {
    if (draftSaveTimerRef.current) {
      clearTimeout(draftSaveTimerRef.current);
      draftSaveTimerRef.current = null;
    }
    if (!isRouteEditMode && currentUserId !== null) {
      void clearWorkoutDraft(currentUserId);
    }
  }, [isRouteEditMode, currentUserId]);

  useEffect(() => {
    if (!isRouteEditMode || !targetEditWorkout) return;
    if (hydratedEditIdRef.current === targetEditWorkout.id) return;
    hydratedEditIdRef.current = targetEditWorkout.id;
    if (draftStore.getSnapshot().exercises.length === 0) {
      draftStore.loadWorkout(targetEditWorkout);
    }
  }, [isRouteEditMode, targetEditWorkout, draftStore]);

  // Varsayılan salonu taslağa otomatik ata (yalnızca yeni kayıtta ve henüz seçilmemişse)
  useEffect(() => {
    if (
      !isRouteEditMode &&
      expertData?.default_gym_id &&
      draft.gym_id === undefined
    ) {
      const defGym = expertData.gyms?.find((g) => g.id === expertData.default_gym_id);
      draftStore.setGym(
        expertData.default_gym_id,
        expertData.default_gym_name || defGym?.name || null
      );
    }
  }, [isRouteEditMode, expertData, draft.gym_id, draftStore]);

  useEffect(() => {
    if (!isRouteEditMode) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (
        finishDialogOpen ||
        gymModalOpen ||
        sessionPickerOpen ||
        resetDialogOpen ||
        cancelDialogOpen ||
        validationModal.visible ||
        editingCustomSession !== null
      ) {
        return false;
      }
      setCancelDialogOpen(true);
      return true;
    });
    return () => subscription.remove();
  }, [
    isRouteEditMode,
    finishDialogOpen,
    gymModalOpen,
    sessionPickerOpen,
    resetDialogOpen,
    cancelDialogOpen,
    validationModal.visible,
    editingCustomSession,
  ]);

  const handleStartWorkout = useCallback(() => {
    if (!hasSelectedSession) {
      setValidationModal({
        visible: true,
        title: 'Seans Türü Seçilmedi',
        message: 'Antrenmanı başlatabilmek için lütfen önce bir seans türü seçin.',
        actionLabel: 'Seans Seç',
        showCancel: true,
        cancelLabel: 'Vazgeç',
        onAction: () => {
          setValidationModal((prev) => ({ ...prev, visible: false }));
          setSessionPickerOpen(true);
        },
      });
      return;
    }
    setHasStarted(true);
    setIsTimerRunning(true);
  }, [hasSelectedSession]);

  const handleToggleTimer = useCallback(() => {
    setIsTimerRunning((prev) => !prev);
  }, []);

  const handleOpenResetDialog = useCallback(() => {
    setResetDialogOpen(true);
  }, []);

  // Tarih seçildiğinde geçmiş bir tarihse otomatik olarak "Notlardan Giriş" moduna uyarla
  const handleSelectDate = (newDate: string) => {
    if (newDate > todayIso) {
      setFutureModalOpen(true);
      return;
    }
    if (entryMode === 'live' && hasStarted && newDate !== todayIso) {
      setValidationModal({
        visible: true,
        title: 'Tarih Değiştirilemez',
        message:
          'Canlı antrenman seansları yalnızca güncel gün (Bugün) için kaydedilebilir.',
        actionLabel: 'Tamam',
        showCancel: false,
      });
      return;
    }
    draftStore.setDate(newDate);
    if (newDate < todayIso) {
      setEntryMode('manual');
    }
  };

  const handleSelectLiveMode = () => {
    if (entryMode === 'live') return;
    animateModePress(liveBtnScale);
    setEntryMode('live');
    setEditingWorkoutId(null);
    setManualDurationMinutes(45);
    draftStore.setDate(todayIso);
  };

  const handleSelectManualMode = () => {
    if (entryMode === 'manual') return;
    animateModePress(manualBtnScale);
    setEntryMode('manual');
    setEditingWorkoutId(null);
    setManualDurationMinutes(45);
    draftStore.setDate(todayIso);
  };

  const handleStartFromLanding = () => {
    if (!hasSelectedSession) {
      setCustomSessionOpen(false);
      setSessionDropdownOpen(false);
      setValidationModal({
        visible: true,
        title: 'Seans Türü Seçilmedi',
        message:
          entryMode === 'live'
            ? 'Antrenmanı başlatabilmek için lütfen önce bir seans türü seçin.'
            : 'Antrenman kaydına başlayabilmek için lütfen önce bir seans türü seçin.',
        actionLabel: 'Seans Seç',
        showCancel: true,
        cancelLabel: 'Vazgeç',
        onAction: () => {
          setValidationModal((prev) => ({ ...prev, visible: false }));
          landingScrollRef.current?.scrollTo({ y: 0, animated: !reducedMotion });
          openDropdownWithAnimation();
        },
      });
      return;
    }
    setEditingWorkoutId(null);
    setSessionDropdownOpen(false);
    setCustomSessionOpen(false);
    if (entryMode === 'live') {
      draftStore.setDate(todayIso);
      liveElapsedSecondsRef.current = 0;
      setTimerResetKey((k) => k + 1);
      setHasStarted(true);
      setIsTimerRunning(true);
    } else {
      if (draft.date > todayIso) {
        setFutureModalOpen(true);
        return;
      }
      setHasStarted(true);
    }
  };

  const loadExistingWorkoutIntoEditor = (targetWorkout: Workout) => {
    editWorkoutDraft.loadWorkout(targetWorkout);
    setSessionDropdownOpen(false);
    setCustomSessionOpen(false);
    setDayWorkoutPickerOpen(false);
    router.push({
      pathname: '/(app)/workout/[id]',
      params: { id: String(targetWorkout.id) },
    });
  };

  const activeLandingDate = entryMode === 'live' ? todayIso : selectedManualDate;
  const activeLandingDateWorkouts =
    entryMode === 'live' ? todayWorkouts : selectedDateWorkouts;
  const isLandingEditMode =
    entryMode === 'live' ? isLiveTodayEditDay : isSelectedManualEditDay;

  const handleEditFromLanding = () => {
    if (activeLandingDateWorkouts.length === 0) return;
    if (activeLandingDateWorkouts.length === 1) {
      loadExistingWorkoutIntoEditor(activeLandingDateWorkouts[0]);
      return;
    }
    setDayWorkoutPickerOpen(true);
  };

  const navigateBackFromEdit = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)/history');
    }
  };

  const handleCancelWorkout = () => {
    clearPersistedCreateDraft();
    draftStore.reset();
    setHasStarted(false);
    setEditingWorkoutId(null);
    setManualDurationMinutes(45);
    setIsTimerRunning(false);
    liveElapsedSecondsRef.current = 0;
    setFinishDurationSeconds(0);
    setTimerResetKey((k) => k + 1);
    setCancelDialogOpen(false);
    setDayWorkoutPickerOpen(false);
    setSessionDropdownOpen(false);
    isNoteFocusedRef.current = false;
    activeKbHeightRef.current = 0;
    setActiveKeyboardPadBottom(0);
    if (isRouteEditMode) {
      navigateBackFromEdit();
    }
  };

  const handleSelectSessionType = (type: string) => {
    if (type === 'Diğer') {
      setCustomSessionOpen(true);
    } else {
      setCustomSessionOpen(false);
      draftStore.setSessionType(type);
    }
  };

  const handleCustomSessionSubmit = () => {
    const clean = normalizeSessionTypeLabel(customSessionText);
    if (!clean) return;
    if (clean.length > 48) {
      showToast({
        tone: 'warning',
        title: 'Geçersiz İsim',
        message: 'Özel seans türü adı en fazla 48 karakter olabilir.',
      });
      return;
    }

    const { nextTypes, selectedType, didAdd } = addCustomSessionTypeToList(
      customSessionTypes,
      clean,
    );
    if (didAdd && nextTypes.length === customSessionTypes.length) {
      showToast({
        tone: 'warning',
        title: 'Limit Doldu',
        message: 'En fazla 30 özel seans türü kaydedebilirsiniz.',
      });
      return;
    }

    if (selectedType) {
      draftStore.setSessionType(selectedType);
    }
    setCustomSessionText('');
    setCustomSessionOpen(false);
    closeDropdownWithAnimation();

    if (didAdd) {
      updateCustomSessionTypes(nextTypes).catch((err: unknown) => {
        showErrorToast(
          err,
          'Özel seans türü sunucuya kaydedilirken bir hata oluştu.',
          'Kaydedilemedi'
        );
      });
    }
  };

  const handleDeleteCustomSessionType = (targetType: string) => {
    const nextTypes = removeCustomSessionTypeFromList(customSessionTypes, targetType);
    if (
      fastLowerTR(normalizeSessionTypeLabel(draft.session_type || '')) ===
      fastLowerTR(normalizeSessionTypeLabel(targetType))
    ) {
      draftStore.setSessionType('');
    }
    updateCustomSessionTypes(nextTypes).catch((err: unknown) => {
      showErrorToast(err, 'Özel seans türü silinirken bir hata oluştu.', 'Silinemedi');
    });
  };

  const handleOpenEditCustomSession = (targetType: string, fromPickerModal = false) => {
    reopenPickerAfterEditRef.current = fromPickerModal;
    if (fromPickerModal) {
      setSessionPickerOpen(false);
    }
    setEditingCustomSession(targetType);
    setEditCustomSessionInput(targetType);
    setEditCustomSessionError(null);
  };

  const handleCloseEditCustomSession = () => {
    setEditingCustomSession(null);
    setEditCustomSessionInput('');
    setEditCustomSessionError(null);
    if (reopenPickerAfterEditRef.current) {
      reopenPickerAfterEditRef.current = false;
      setSessionPickerOpen(true);
    }
  };

  const handleSaveCustomSessionEdit = () => {
    if (!editingCustomSession) return;
    const { nextTypes, renamedTo, error } = renameCustomSessionTypeInList(
      customSessionTypes,
      editingCustomSession,
      editCustomSessionInput,
    );
    if (error) {
      setEditCustomSessionError(error);
      return;
    }

    const oldKey = fastLowerTR(normalizeSessionTypeLabel(editingCustomSession));
    const activeKey = fastLowerTR(normalizeSessionTypeLabel(draft.session_type || ''));
    if (activeKey === oldKey) {
      draftStore.setSessionType(renamedTo);
    }

    const didChange = renamedTo !== editingCustomSession;
    handleCloseEditCustomSession();

    if (didChange) {
      updateCustomSessionTypes(nextTypes).catch((err: unknown) => {
        showErrorToast(err, 'Özel seans türü güncellenirken bir hata oluştu.', 'Güncellenemedi');
      });
    }
  };

  const handleDeleteFromEditModal = () => {
    if (!editingCustomSession) return;
    const targetType = editingCustomSession;
    handleCloseEditCustomSession();
    handleDeleteCustomSessionType(targetType);
  };

  // Bitir / Kaydet Butonuna Basıldığında Onay Diyaloğunu Aç
  const handleOpenFinishDialog = useCallback(() => {
    if (!hasSelectedSession) {
      setValidationModal({
        visible: true,
        title: 'Seans Türü Seçilmedi',
        message: isEditSession
          ? 'Antrenmanı güncelleyebilmek için lütfen bir seans türü seçin.'
          : 'Antrenmanı kaydedebilmek için lütfen bir seans türü seçin.',
        actionLabel: 'Seans Seç',
        showCancel: false,
        onAction: () => {
          setValidationModal((prev) => ({ ...prev, visible: false }));
          setSessionPickerOpen(true);
        },
      });
      return;
    }

    if (draft.exercises.length === 0) {
      setValidationModal({
        visible: true,
        title: 'Egzersiz Eklenmedi',
        message: isEditSession
          ? 'Antrenmanı güncellemek için lütfen listenize en az bir egzersiz ekleyin.'
          : 'Antrenmanı kaydetmek için lütfen listenize en az bir egzersiz ekleyin.',
        actionLabel: '+ Egzersiz Ekle',
        showCancel: false,
        onAction: () => {
          setValidationModal((prev) => ({ ...prev, visible: false }));
          router.push({
            pathname: '/(app)/workout/add-exercise',
            params: { draftSlot },
          });
        },
      });
      return;
    }

    const hasValidSets = draft.exercises.some((ex) =>
      ex.sets_data.some((s) => s.reps > 0)
    );
    if (!hasValidSets) {
      setValidationModal({
        visible: true,
        title: 'Eksik Set Bilgisi',
        message: isEditSession
          ? 'Antrenmanı güncelleyebilmek için en az bir sete geçerli bir tekrar (reps) sayısı girmelisiniz.'
          : 'Antrenmanı kaydedebilmek için en az bir sete geçerli bir tekrar (reps) sayısı girmelisiniz.',
        actionLabel: 'Tamam',
        showCancel: false,
        onAction: () => {
          setValidationModal((prev) => ({ ...prev, visible: false }));
        },
      });
      return;
    }

    setFinishDurationSeconds(
      entryMode === 'manual' ? manualDurationMinutes * 60 : liveElapsedSecondsRef.current
    );
    setFinishDialogOpen(true);
  }, [
    draft.exercises,
    draftSlot,
    entryMode,
    hasSelectedSession,
    isEditSession,
    manualDurationMinutes,
    router,
  ]);

  // İstatistik Hesaplamaları (Yalnızca Onay Panosu Açıldığında Hesaplanır)
  const { totalSetsCount, totalVolume } = useMemo(() => {
    if (!finishDialogOpen) {
      return { totalSetsCount: 0, totalVolume: 0 };
    }
    let setsCount = 0;
    let vol = 0;
    for (const ex of draft.exercises) {
      setsCount += ex.sets_data?.length || 0;
      vol += exerciseVolume(ex.sets_data, ex.is_bodyweight);
    }
    return { totalSetsCount: setsCount, totalVolume: vol };
  }, [draft.exercises, finishDialogOpen]);

  const handleUpdateExercise = useCallback(
    (idx: number, updated: ExerciseEntry) => draftStore.updateExercise(idx, updated),
    [draftStore]
  );

  const handleRemoveExercise = useCallback(
    (idx: number) => draftStore.removeExercise(idx),
    [draftStore]
  );

  const handleAddExerciseRoute = useCallback(() => {
    router.push({
      pathname: '/(app)/workout/add-exercise',
      params: { draftSlot },
    });
  }, [draftSlot, router]);

  const handleTriggerRestTimer = useCallback(() => {
    if (entryMode === 'live') {
      setShowRestTimer(true);
    }
  }, [entryMode]);

  const handleNotesChange = useCallback(
    (text: string) => draftStore.setNotes(text),
    [draftStore]
  );

  const handleNoteFocus = useCallback(() => {
    isNoteFocusedRef.current = true;
    if (activeKbHeightRef.current > 0) {
      scheduleScrollNoteIntoView(60);
    }
  }, [scheduleScrollNoteIntoView]);

  const handleNoteBlur = useCallback(() => {
    isNoteFocusedRef.current = false;
  }, []);

  const handleNoteContentSizeChange = useCallback(() => {
    if (isNoteFocusedRef.current && activeKbHeightRef.current > 0) {
      scheduleScrollNoteIntoView(30);
    }
  }, [scheduleScrollNoteIntoView]);

  // Onay Panosunda Onaylandığında DB'ye Kaydet / Güncelle
  const handleConfirmFinish = async () => {
    try {
      const durationToSave =
        entryMode === 'manual' ? manualDurationMinutes * 60 : liveElapsedSecondsRef.current;
      const payload = {
        ...draft,
        notes: draft.notes?.trim() || '',
        duration_seconds: durationToSave,
        rest_time_seconds: 90,
        entry_mode: entryMode,
      };

      if (editingWorkoutId !== null) {
        await updateWorkout({ id: editingWorkoutId, data: payload });
      } else {
        await saveWorkout(payload);
      }

      setFinishDialogOpen(false);
      clearPersistedCreateDraft();
      draftStore.reset();
      setEditingWorkoutId(null);
      setManualDurationMinutes(45);
      setHasStarted(false);
      setIsTimerRunning(false);
      liveElapsedSecondsRef.current = 0;
      setFinishDurationSeconds(0);
      setTimerResetKey((k) => k + 1);
      isNoteFocusedRef.current = false;
      activeKbHeightRef.current = 0;
      setActiveKeyboardPadBottom(0);

      if (isRouteEditMode) {
        showToast({
          tone: 'success',
          title: 'Antrenman Güncellendi',
          message: 'Antrenman değişiklikleriniz başarıyla kaydedildi.',
        });
        navigateBackFromEdit();
        return;
      }

      if (saveNoticeTimerRef.current) {
        clearTimeout(saveNoticeTimerRef.current);
      }
      setSaveNoticeVisible(true);
      saveNoticeTimerRef.current = setTimeout(() => {
        setSaveNoticeVisible(false);
        saveNoticeTimerRef.current = null;
      }, 3200);
    } catch (err: unknown) {
      setFinishDialogOpen(false);
      showErrorNotice(err, {
        title: isEditSession ? 'Antrenman Güncellenemedi' : 'Antrenman Kaydedilemedi',
        fallbackMessage: isEditSession
          ? 'Antrenman güncellenirken bir sorun oluştu. Değişikliklerin korundu, bağlantını kontrol edip tekrar dene.'
          : 'Antrenman kaydedilirken bir sorun oluştu. Verilerin korundu, bağlantını kontrol edip tekrar dene.',
      });
    }
  };

  const handleDismissSaveNotice = () => {
    if (saveNoticeTimerRef.current) {
      clearTimeout(saveNoticeTimerRef.current);
      saveNoticeTimerRef.current = null;
    }
    setSaveNoticeVisible(false);
  };

  if (isRouteEditMode && workoutsLoading && !targetEditWorkout && draft.exercises.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.editRouteStateBox}>
          <ActivityIndicator size="large" color="#A855F7" />
          <Text style={styles.editRouteStateTitle}>Antrenman yükleniyor...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isRouteEditMode && !workoutsLoading && !targetEditWorkout) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.editRouteStateBox}>
          <Text style={styles.editRouteStateTitle}>Antrenman Bulunamadı</Text>
          <Text style={styles.editRouteStateDesc}>
            Düzenlemek istediğiniz antrenman kaydı bulunamadı veya silinmiş olabilir.
          </Text>
          <TouchableOpacity
            style={styles.editRouteBackBtn}
            onPress={navigateBackFromEdit}
            activeOpacity={0.8}
          >
            <Text style={styles.editRouteBackBtnText}>Geri Dön</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={isRouteEditMode ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
    >
      <View style={styles.container}>
        {/* ─── ÜST BAR: Başlangıçta Sade, Aktifken Detaylı ─── */}
        {isLanding ? (
          <View style={styles.topBar}>
            <Text style={styles.screenTitle}>Antrenman Kaydı</Text>
            <View style={styles.topActions}>
              <TouchableOpacity
                style={styles.historyBtn}
                onPress={() => router.push('/(app)/history')}
                activeOpacity={0.7}
              >
                <Text style={styles.historyBtnText}>Geçmiş</Text>
              </TouchableOpacity>
            </View>
            {sessionDropdownOpen && (
              <Pressable
                style={styles.dropdownDismissOverlay}
                onPress={handleDismissDropdown}
              />
            )}
          </View>
        ) : (
          <View style={styles.topBar}>
            <View style={styles.activeHeaderLeft}>
              <View>
                <Text style={styles.screenTitle}>
                  {isEditSession ? 'Antrenman Düzenle' : 'Antrenman Kaydı'}
                </Text>
                <View style={styles.activeHeaderSubRow}>
                  <TouchableOpacity
                    disabled={isEditSession}
                    onPress={() => {
                      if (isEditSession) return;
                      if (entryMode === 'live') {
                        setValidationModal({
                          visible: true,
                          title: 'Tarih Değiştirilemez',
                          message:
                            'Canlı antrenman seansları yalnızca bugünün tarihi için kaydedilebilir. Geçmişe dönük bir kayıt girmek istiyorsanız antrenmanı iptal edip "Geçmiş Kayıt" modunu seçebilirsiniz.',
                          actionLabel: 'Tamam',
                          showCancel: false,
                        });
                        return;
                      }
                      setDateSheetOpen(true);
                    }}
                    style={styles.dateSelector}
                    activeOpacity={isEditSession ? 1 : entryMode === 'live' ? 0.85 : 0.7}
                  >
                    <Text style={styles.dateSelectorText}>
                      {entryMode === 'live'
                        ? `Bugün ${formatDotDate(todayIso)}`
                        : isEditSession
                          ? formatDotDate(draft.date)
                          : `${formatDotDate(draft.date)} ▾`}
                    </Text>
                  </TouchableOpacity>

                  <Text style={styles.activeHeaderSubDivider}>•</Text>

                  <TouchableOpacity
                    onPress={() => setGymModalOpen(true)}
                    style={styles.gymHeaderSelector}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.gymHeaderSelectorText} numberOfLines={1}>
                      📍 {draft.gym_name || 'Salon Seç'} ▾
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.topActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setCancelDialogOpen(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelBtnText}>İptal</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ─── İÇERİK: BAŞLANGIÇ GİRİŞ DURUMU VEYA AKTİF ANTRENMAN ─── */}
        {isLanding ? (
          <>
            <ScrollView
              ref={landingScrollRef}
              style={styles.scrollArea}
              contentContainerStyle={styles.landingScrollContent}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled={true}
            >
              {/* 1. EN ÜSTTE: ANTRENMAN SALONU */}
              <View
                style={[styles.landingSection, { zIndex: 1 }]}
                pointerEvents={sessionDropdownOpen ? 'none' : 'auto'}
              >
                <View style={styles.landingSectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Antrenman Salonu</Text>
                  <TouchableOpacity
                    onPress={() => router.push('/(app)/workout-preferences/gyms' as any)}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Text style={styles.landingManageGymsText}>Salonları Yönet ⚙️</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.sessionTypeScroll}
                >
                  {gyms.map((gym) => {
                    const isSelected = draft.gym_id === gym.id;
                    return (
                      <TouchableOpacity
                        key={gym.id}
                        onPress={() => draftStore.setGym(gym.id, gym.name)}
                        style={[
                          styles.sessionChip,
                          styles.gymLandingChip,
                          isSelected && styles.selectedSessionChip,
                        ]}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.gymLandingChipIcon}>📍</Text>
                        <Text
                          style={[
                            styles.sessionChipText,
                            isSelected && styles.selectedSessionChipText,
                          ]}
                        >
                          {gym.name}
                        </Text>
                        {gym.is_default && (
                          <View style={styles.landingGymDefaultBadge}>
                            <Text style={styles.landingGymDefaultBadgeText}>Varsayılan</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}

                  <TouchableOpacity
                    onPress={() => draftStore.setGym(null, null)}
                    style={[
                      styles.sessionChip,
                      draft.gym_id === null && styles.selectedSessionChip,
                    ]}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.sessionChipText,
                        draft.gym_id === null && styles.selectedSessionChipText,
                      ]}
                    >
                      🏢 Diğer / Belirtilmedi
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => router.push('/(app)/workout-preferences/gyms' as any)}
                    style={styles.landingAddGymBtn}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.landingAddGymBtnText}>+ Salon Ekle</Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>

              {/* 2. SEANS TÜRÜ - WEB VERSİYONUYLA BİREBİR ŞIK SELECT GİRİŞ KUTUSU */}
              <View
                style={[
                  styles.landingSection,
                  styles.landingSessionSection,
                ]}
                pointerEvents="box-none"
              >
                <View style={styles.landingSectionHeaderRow} pointerEvents="box-none">
                  <View style={styles.sectionTitleWithIcon} pointerEvents="none">
                    <Text style={styles.sectionTitleIcon}>↔️</Text>
                    <Text style={styles.sectionTitle}>Seans Türü</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => {
                      if (sessionDropdownOpen && customSessionOpen) {
                        handleDismissDropdown();
                      } else {
                        setCustomSessionOpen(true);
                        if (!sessionDropdownOpen) {
                          openDropdownWithAnimation();
                        }
                      }
                    }}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Text style={styles.landingAddCustomSessionText}>+ Özel Seans</Text>
                  </TouchableOpacity>
                </View>

                {/* Web Tarzı Select Giriş Kutusu (Tetikleyici) */}
                <View
                  style={[
                    styles.selectContainer,
                    sessionDropdownOpen && styles.selectContainerActive,
                  ]}
                  pointerEvents="box-none"
                >
                  <TouchableOpacity
                    style={[
                      styles.selectTrigger,
                      sessionDropdownOpen && styles.selectTriggerOpen,
                    ]}
                    onPress={handleToggleDropdown}
                    activeOpacity={0.7}
                  >
                    {/* Boş Görsel Penceresi (Hedef kas görseli için) */}
                    <View style={styles.thumbnailWindow} />

                    {/* Seçili Seans Başlığı ve Hedef Kas Grubu */}
                    <View style={styles.selectTriggerMiddle}>
                      {hasSelectedSession ? (
                        <>
                          <View style={styles.selectTriggerTitleRow}>
                            <Text style={styles.selectTriggerTitle} numberOfLines={1}>
                              {selectedSessionInfo.name}
                            </Text>
                            {selectedSessionInfo.tag ? (
                              <View style={styles.selectTagBadge}>
                                <Text style={styles.selectTagBadgeText}>
                                  {selectedSessionInfo.tag}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.selectTriggerSubtitle} numberOfLines={1}>
                            {selectedSessionInfo.subtitle}
                          </Text>
                        </>
                      ) : (
                        <Text style={styles.selectTriggerPlaceholder} numberOfLines={1}>
                          Seans Seç
                        </Text>
                      )}
                    </View>

                    {/* Sağ: 180 derece akıcı yaylanan chevron oku */}
                    <Reanimated.View style={chevronAnimatedStyle}>
                      <Text style={styles.selectChevron}>▼</Text>
                    </Reanimated.View>
                  </TouchableOpacity>

                  {/* ─── KARTIN TAM ALTINA YÜZEN & YUMUŞAK AÇILAN SEANS TÜRÜ LİSTESİ (GEÇMİŞ AKORDİYON ANİMASYONU İLE AYNI) ─── */}
                  <Reanimated.View
                    style={dropdownOuterStyle}
                    pointerEvents={sessionDropdownOpen ? 'auto' : 'none'}
                    accessibilityElementsHidden={!sessionDropdownOpen}
                    importantForAccessibility={sessionDropdownOpen ? 'yes' : 'no-hide-descendants'}
                  >
                    <Reanimated.View style={dropdownInnerStyle}>
                      <ScrollView
                        ref={dropdownScrollRef}
                        style={styles.dropdownScroll}
                        contentContainerStyle={styles.dropdownScrollContent}
                        scrollEnabled={sessionDropdownOpen}
                        showsVerticalScrollIndicator={true}
                        persistentScrollbar={true}
                        nestedScrollEnabled={true}
                        keyboardShouldPersistTaps="handled"
                        bounces={Platform.OS === 'ios'}
                        overScrollMode="always"
                      >
                          {customSessionOpen && (
                            <View style={[styles.dropdownCustomBox, styles.dropdownItemBorder]}>
                              <TextInput
                                style={styles.dropdownCustomInput}
                                placeholder="Özel seans adı (örn: Omuz)..."
                                placeholderTextColor="#64748B"
                                value={customSessionText}
                                onChangeText={setCustomSessionText}
                                returnKeyType="done"
                                onSubmitEditing={handleCustomSessionSubmit}
                                autoFocus
                              />
                              <TouchableOpacity
                                style={[
                                  styles.dropdownCustomBtn,
                                  !customSessionText.trim() && styles.dropdownCustomBtnDisabled,
                                ]}
                                onPress={handleCustomSessionSubmit}
                                disabled={!customSessionText.trim()}
                                activeOpacity={0.75}
                              >
                                <Text style={styles.dropdownCustomBtnText}>Ekle</Text>
                              </TouchableOpacity>
                            </View>
                          )}

                          {filteredSessionTypes.map((type, index) => {
                            const info = getSessionInfo(type);
                            const isCustomType = customSessionTypeSet.has(
                              fastLowerTR(type),
                            );
                            const isLast = index === filteredSessionTypes.length - 1;

                            return (
                              <View
                                key={type}
                                style={[
                                  styles.dropdownItemRow,
                                  !isLast && styles.dropdownItemBorder,
                                ]}
                              >
                                <TouchableOpacity
                                  style={styles.dropdownItem}
                                  onPress={() => {
                                    handleSelectSessionType(type);
                                    if (type !== 'Diğer') {
                                      closeDropdownWithAnimation();
                                    }
                                  }}
                                  activeOpacity={0.65}
                                >
                                  {/* Boş Görsel Penceresi (Hedef kas görseli için) */}
                                  <View style={styles.thumbnailWindowSmall} />

                                  {/* Seans Adı ve Hedef Kas Grubu */}
                                  <View style={styles.dropdownItemTextCol}>
                                    <View style={styles.dropdownItemTitleRow}>
                                      <Text
                                        style={styles.dropdownItemTitle}
                                        numberOfLines={1}
                                      >
                                        {info.name}
                                      </Text>
                                      {info.tag ? (
                                        <View style={styles.dropdownItemTag}>
                                          <Text style={styles.dropdownItemTagText}>
                                            {info.tag}
                                          </Text>
                                        </View>
                                      ) : null}
                                    </View>
                                    <Text
                                      style={styles.dropdownItemSubtitle}
                                      numberOfLines={1}
                                    >
                                      {info.subtitle}
                                    </Text>
                                  </View>

                                  {/* Sağ: İnce modern seçim oku */}
                                  <Text style={styles.dropdownItemArrow}>›</Text>
                                </TouchableOpacity>

                                {isCustomType && (
                                  <TouchableOpacity
                                    style={styles.customSessionEditBtn}
                                    onPress={() => handleOpenEditCustomSession(type, false)}
                                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                    accessibilityLabel={`${type} özel seansını düzenle`}
                                  >
                                    <PencilEditIcon size={14} color="#C084FC" />
                                  </TouchableOpacity>
                                )}
                              </View>
                            );
                          })}
                      </ScrollView>
                    </Reanimated.View>
                  </Reanimated.View>
                </View>
              </View>

              {/* 3. ORTASINDA: 2 BUTON (CANLI MI / KAYIT MI) */}
              <Reanimated.View
                style={[styles.landingSection, { zIndex: 1, elevation: 0 }, belowDropdownStyle]}
                pointerEvents={sessionDropdownOpen ? 'none' : 'auto'}
              >
                <Text style={styles.sectionTitle}>Antrenmanı Nasıl Yapacaksınız?</Text>
                <View style={styles.landingModeRow}>
                  <Animated.View style={{ flex: 1, transform: [{ scale: liveBtnScale }] }}>
                    <TouchableOpacity
                      style={[
                        styles.landingModeBtn,
                        entryMode === 'live' && styles.landingModeBtnLiveActive,
                      ]}
                      onPress={handleSelectLiveMode}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.landingModeIcon}>⚡</Text>
                      <Text
                        style={[
                          styles.landingModeText,
                          entryMode === 'live' && styles.landingModeTextLiveActive,
                        ]}
                      >
                        Canlı Antrenman
                      </Text>
                    </TouchableOpacity>
                  </Animated.View>

                  <Animated.View style={{ flex: 1, transform: [{ scale: manualBtnScale }] }}>
                    <TouchableOpacity
                      style={[
                        styles.landingModeBtn,
                        entryMode === 'manual' && styles.landingModeBtnManualActive,
                      ]}
                      onPress={handleSelectManualMode}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.landingModeIcon}>📝</Text>
                      <Text
                        style={[
                          styles.landingModeText,
                          entryMode === 'manual' && styles.landingModeTextManualActive,
                        ]}
                      >
                        Geçmiş Kayıt
                      </Text>
                    </TouchableOpacity>
                  </Animated.View>
                </View>
              </Reanimated.View>

              {/* 4. TARİH ALANI: CANLI İSE O GÜNÜ GÖSTERİR, DEĞİLSE TARİH PANOSU EKRANDA BULUNUR */}
              {entryMode === 'live' ? (
                <Reanimated.View
                  key="live-content"
                  entering={safeEntering(reducedMotion, FadeIn.duration(280))}
                  exiting={safeExiting(reducedMotion, FadeOut.duration(180))}
                  style={styles.landingLiveArea}
                  pointerEvents={sessionDropdownOpen ? 'none' : 'auto'}
                >
                  <View style={styles.landingLiveDateCard}>
                    <View style={styles.landingLiveDateHeader}>
                      <Text style={styles.landingLiveDateLabel}>KAYIT TARİHİ</Text>
                      <View style={styles.landingLiveDateBadge}>
                        <Text style={styles.landingLiveDateBadgeText}>Canlı Tarih</Text>
                      </View>
                    </View>
                    <Text style={styles.landingLiveDateValue}>
                      Bugün · {formatTrDate(todayIso)}
                    </Text>
                  </View>

                  <Text style={styles.landingInfoText}>
                    {isLiveTodayEditDay
                      ? 'Bugün için kayıtlı bir antrenmanınız bulunuyor; aşağıdaki butonla mevcut kaydı düzenleyebilirsiniz.'
                      : 'Salondasınız; antrenmanı başlattığınızda süre sayacı aktif olur ve egzersizlerinizi canlı olarak girersiniz.'}
                  </Text>
                </Reanimated.View>
              ) : (
                <Reanimated.View
                  key="manual-content"
                  entering={safeEntering(reducedMotion, FadeIn.duration(280))}
                  exiting={safeExiting(reducedMotion, FadeOut.duration(180))}
                  style={styles.landingManualArea}
                  pointerEvents={sessionDropdownOpen ? 'none' : 'auto'}
                >
                  <WorkoutCalendarView
                    selectedDate={draft.date || todayIso}
                    workoutDatesSet={workoutDatesSet}
                    minDateIso={trackingStartIso}
                    onSelect={(dateIso) => draftStore.setDate(dateIso)}
                    title="Hangi Günün Antrenmanı?"
                  />

                  <Text style={styles.landingInfoText}>
                    Geçmiş antrenman notlarınızı süre sayacı olmadan doğrudan girmek için yukarıdan tarihi seçin.
                  </Text>
                </Reanimated.View>
              )}

              {sessionDropdownOpen && (
                <Pressable
                  style={styles.dropdownBackdropOverlay}
                  onPress={handleDismissDropdown}
                />
              )}
            </ScrollView>

            {/* ─── EKRANIN ALTINA SABİTLENMİŞ AKSİYON BUTONU ─── */}
            <View style={styles.landingFixedBottomBar}>
              <View
                style={styles.landingActionBtnSlot}
                pointerEvents={sessionDropdownOpen ? 'none' : 'auto'}
              >
                {isLandingEditMode ? (
                  <Reanimated.View
                    key="edit-existing-btn"
                    entering={safeEntering(reducedMotion, FadeIn.duration(220))}
                    exiting={safeExiting(reducedMotion, FadeOut.duration(140))}
                    style={styles.landingActionBtnAnimatedWrap}
                  >
                    <TouchableOpacity
                      style={styles.landingEditManualBtn}
                      onPress={handleEditFromLanding}
                      activeOpacity={0.85}
                    >
                      <PencilEditIcon size={16} color="#FBBF24" />
                      <Text style={styles.landingEditManualBtnText}>
                        Egzersizi Düzenle
                      </Text>
                    </TouchableOpacity>
                  </Reanimated.View>
                ) : entryMode === 'live' ? (
                  <Reanimated.View
                    key="live-btn"
                    entering={safeEntering(reducedMotion, FadeIn.duration(220))}
                    exiting={safeExiting(reducedMotion, FadeOut.duration(140))}
                    style={styles.landingActionBtnAnimatedWrap}
                  >
                    <TouchableOpacity
                      style={styles.landingStartLiveBtn}
                      onPress={handleStartFromLanding}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.landingStartLiveBtnText}>
                        ⚡ Antrenmanı Başlat
                      </Text>
                    </TouchableOpacity>
                  </Reanimated.View>
                ) : (
                  <Reanimated.View
                    key="manual-add-btn"
                    entering={safeEntering(reducedMotion, FadeIn.duration(220))}
                    exiting={safeExiting(reducedMotion, FadeOut.duration(140))}
                    style={styles.landingActionBtnAnimatedWrap}
                  >
                    <TouchableOpacity
                      style={styles.landingStartManualBtn}
                      onPress={handleStartFromLanding}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.landingStartManualBtnText}>
                        📝 Egzersiz Ekle & Kayda Başla
                      </Text>
                    </TouchableOpacity>
                  </Reanimated.View>
                )}
              </View>
              {sessionDropdownOpen && (
                <Pressable
                  style={styles.dropdownDismissOverlay}
                  onPress={handleDismissDropdown}
                />
              )}
            </View>
          </>
        ) : (
          /* AKTİF ANTRENMAN EKRANI */
          <KeyboardAvoidingView
            style={styles.activeKeyboardWrap}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View
              ref={activeScrollContainerRef}
              collapsable={false}
              style={styles.scrollArea}
              onLayout={(e) => {
                if (activeKbHeightRef.current === 0) {
                  restingActiveScrollHRef.current = e.nativeEvent.layout.height;
                }
              }}
            >
              <ScrollView
                ref={activeScrollRef}
                style={styles.scrollArea}
                contentContainerStyle={[
                  styles.scrollContent,
                  activeKeyboardPadBottom > 0
                    ? { paddingBottom: 24 + activeKeyboardPadBottom }
                    : null,
                ]}
                keyboardShouldPersistTaps="handled"
              >
                {/* 1. Canlı İstatistik Çubuğu (Toplam Set, Toplam Hacim ve Seans Türü) */}
                <View style={styles.section}>
                  <LiveStatsBar
                    exercises={draft.exercises}
                    sessionType={hasSelectedSession ? draft.session_type : 'Seans Seç'}
                    onPressSessionType={() => setSessionPickerOpen(true)}
                  />
                </View>

                {/* Dinlenme Sayacı (Sadece Canlı Modda ve tetiklenince aktif) */}
                {entryMode === 'live' && showRestTimer ? (
                  <RestTimer
                    initialSeconds={90}
                    onClose={() => setShowRestTimer(false)}
                  />
                ) : null}

                {/* ─── EGZERSİZ KARTLARI LİSTESİ ─── */}
                <ExerciseList
                  exercises={draft.exercises}
                  draftSlot={draftSlot}
                  onUpdateExercise={handleUpdateExercise}
                  onRemoveExercise={handleRemoveExercise}
                  onAddExercise={handleAddExerciseRoute}
                  onTriggerRestTimer={handleTriggerRestTimer}
                />

                {/* ─── NOT ALMA KISMI (Hareket kartlarının altında) ─── */}
                <WorkoutNote
                  value={draft.notes ?? ''}
                  onChange={handleNotesChange}
                  onFocus={handleNoteFocus}
                  onBlur={handleNoteBlur}
                  onContentSizeChange={handleNoteContentSizeChange}
                />
              </ScrollView>
            </View>

            {/* ─── EN ALTTTAKİ YAPIŞKAN: SAYAÇ VEYA MANUEL KAYIT BARI (Moda Göre Değişir) ─── */}
            {entryMode === 'live' ? (
              <WorkoutTimerBar
                key={timerResetKey}
                elapsedSecondsRef={liveElapsedSecondsRef}
                hasStarted={hasStarted}
                isRunning={isTimerRunning}
                onStart={handleStartWorkout}
                onTogglePause={handleToggleTimer}
                onFinish={handleOpenFinishDialog}
                onReset={handleOpenResetDialog}
              />
            ) : (
              <View style={styles.manualBottomBar}>
                <View style={styles.manualDurationGroup}>
                  <Text style={styles.manualDurationLabel}>TAHMİNİ SÜRE</Text>
                  <View style={styles.durationPillsRow}>
                    {[30, 45, 60, 75, 90].map((mins) => {
                      const isSelected = manualDurationMinutes === mins;
                      return (
                        <TouchableOpacity
                          key={mins}
                          style={[
                            styles.durationPill,
                            isSelected && styles.durationPillActive,
                          ]}
                          onPress={() => setManualDurationMinutes(mins)}
                          activeOpacity={0.7}
                        >
                          <Text
                            style={[
                              styles.durationPillText,
                              isSelected && styles.durationPillTextActive,
                            ]}
                          >
                            {mins} dk
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Temizle & Antrenmanı Kaydet Yan Yana */}
                <View style={styles.manualActionsGroup}>
                  <TouchableOpacity
                    style={[
                      styles.manualResetBtn,
                      !hasExercises && styles.manualResetBtnDisabled,
                    ]}
                    onPress={() => {
                      if (hasExercises) {
                        setResetDialogOpen(true);
                      }
                    }}
                    disabled={!hasExercises}
                    activeOpacity={hasExercises ? 0.7 : 1}
                  >
                    <Text
                      style={[
                        styles.manualResetBtnText,
                        !hasExercises && styles.manualResetBtnTextDisabled,
                      ]}
                    >
                      Temizle
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.manualSaveBtn}
                    onPress={handleOpenFinishDialog}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.manualSaveBtnText}>
                      {isEditSession ? 'Antrenmanı Güncelle' : 'Antrenmanı Kaydet'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </KeyboardAvoidingView>
        )}

        {/* ─── EKRANIN ORTASINDA AÇILAN ONAY PANOSU ─── */}
        {finishDialogOpen ? (
          <FinishWorkoutDialog
            visible
            workoutDate={formatDotDate(draft.date || todayIso)}
            durationSeconds={finishDurationSeconds}
            exerciseCount={draft.exercises.length}
            totalSetsCount={totalSetsCount}
            totalVolume={totalVolume}
            note={draft.notes}
            gymName={draft.gym_name}
            onPressGym={() => setGymModalOpen(true)}
            isEditing={isEditSession}
            isSaving={isSaving || isUpdating}
            onConfirm={handleConfirmFinish}
            onCancel={() => setFinishDialogOpen(false)}
          />
        ) : null}

        {/* ─── GEÇMİŞ VE BESLENME İLE BİREBİR TAKVİMLİ TARİH PANOSU (MODAL) ─── */}
        {dateSheetOpen ? (
          <WorkoutCalendarModal
            visible
            selectedDate={draft.date}
            workoutDatesSet={workoutDatesSet}
            minDateIso={trackingStartIso}
            onSelect={handleSelectDate}
            onClose={() => setDateSheetOpen(false)}
          />
        ) : null}

        {/* ─── ANTRENMAN SALONU SEÇİM MODALI (MODAL) ─── */}
        {gymModalOpen ? (
          <GymPickerModal
            visible
            onClose={() => setGymModalOpen(false)}
            selectedGymId={draft.gym_id}
            gyms={gyms}
            onSelectGym={(gymId, gymName) => draftStore.setGym(gymId, gymName)}
            onManageGyms={hasStarted ? undefined : () => router.push('/(app)/workout-preferences/gyms' as any)}
          />
        ) : null}

        {/* Antrenmanı Temizle Diyaloğu */}
        {resetDialogOpen ? (
          <ConfirmDialog
            visible
            title="Hareketleri Temizle"
            message="Listedeki tüm hareketler kaldırılacak. Onaylıyor musunuz?"
            confirmText="Temizle"
            destructive
            onConfirm={() => {
              draftStore.clearExercises();
              setResetDialogOpen(false);
            }}
            onCancel={() => setResetDialogOpen(false)}
          />
        ) : null}

        {/* Antrenmanı / Düzenlemeyi İptal Et Diyaloğu (Header'daki İptal Butonu İçin) */}
        {cancelDialogOpen ? (
          <ConfirmDialog
            visible
            title={isEditSession ? 'Düzenlemeyi İptal Et' : 'Antrenmanı İptal Et'}
            message={
              isEditSession
                ? 'Yaptığınız değişiklikler kaydedilmeden düzenleme iptal edilecek ve önceki sayfaya dönülecektir. Onaylıyor musunuz?'
                : 'Mevcut antrenman kaydı iptal edilecek, tüm işlemler sıfırlanacaktır. Onaylıyor musunuz?'
            }
            confirmText="İptal Et"
            cancelText="Vazgeç"
            destructive
            onConfirm={handleCancelWorkout}
            onCancel={() => setCancelDialogOpen(false)}
          />
        ) : null}

        {/* Gelecek Tarih Uyarı Panosu (Şık Neon Tasarım) */}
        {futureModalOpen ? (
          <FutureDateModal
            visible
            onClose={() => setFutureModalOpen(false)}
          />
        ) : null}

        {/* Antrenman Doğrulama / Eksik Bilgi Uyarı Panosu */}
        {validationModal.visible ? (
          <WorkoutValidationModal
            visible
            title={validationModal.title}
            message={validationModal.message}
            actionLabel={validationModal.actionLabel}
            onAction={validationModal.onAction}
            showCancel={validationModal.showCancel}
            cancelLabel={validationModal.cancelLabel}
            onClose={() => setValidationModal((prev) => ({ ...prev, visible: false }))}
          />
        ) : null}

        <WorkoutSessionModals
          sessionPickerOpen={sessionPickerOpen}
          onCloseSessionPicker={() => {
            setCustomSessionOpen(false);
            setSessionPickerOpen(false);
          }}
          customSessionOpen={customSessionOpen}
          onOpenCustomSessionInput={() => setCustomSessionOpen(true)}
          onCloseCustomSessionInput={() => {
            setCustomSessionOpen(false);
            setCustomSessionText('');
          }}
          customSessionText={customSessionText}
          onChangeCustomSessionText={setCustomSessionText}
          onSubmitCustomSessionFromPicker={() => {
            handleCustomSessionSubmit();
            setSessionPickerOpen(false);
          }}
          availableSessionTypes={availableSessionTypes}
          customSessionTypeSet={customSessionTypeSet}
          selectedSessionType={draft.session_type}
          onSelectSessionType={handleSelectSessionType}
          onOpenEditCustomSession={handleOpenEditCustomSession}
          editingCustomSession={editingCustomSession}
          editCustomSessionInput={editCustomSessionInput}
          editCustomSessionError={editCustomSessionError}
          onChangeEditCustomSessionInput={(text) => {
            setEditCustomSessionInput(text);
            if (editCustomSessionError) {
              setEditCustomSessionError(null);
            }
          }}
          onCloseEditCustomSession={handleCloseEditCustomSession}
          onSaveCustomSessionEdit={handleSaveCustomSessionEdit}
          onDeleteFromEditModal={handleDeleteFromEditModal}
          dayWorkoutPickerOpen={dayWorkoutPickerOpen}
          activeLandingDate={activeLandingDate}
          activeLandingDateWorkouts={activeLandingDateWorkouts}
          onCloseDayWorkoutPicker={() => setDayWorkoutPickerOpen(false)}
          onSelectExistingWorkout={loadExistingWorkoutIntoEditor}
        />

        {/* Üstten Yeşil Çerçeveli Başarı Bildirimi */}
        {saveNoticeVisible && (
          <Reanimated.View
            entering={safeEntering(reducedMotion, FadeInUp.duration(220))}
            exiting={safeExiting(reducedMotion, FadeOutUp.duration(180))}
            style={styles.saveNoticeBannerWrap}
            pointerEvents="box-none"
          >
            <Pressable
              style={styles.saveNoticeBanner}
              onPress={handleDismissSaveNotice}
            >
              <SuccessCheckIcon size={18} color="#34D399" />
              <Text style={styles.saveNoticeText} numberOfLines={2}>
                Tebrikler , Antrenmanınız başarıyla kaydedildi
              </Text>
            </Pressable>
          </Reanimated.View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#080B14',
  },
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: '#0A0D18',
  },
  screenTitle: {
    fontSize: Typography.heading,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  dateSelector: {
    marginTop: 0,
  },
  dateSelectorText: {
    fontSize: Typography.small,
    color: '#C084FC',
    fontWeight: '700',
  },
  activeHeaderSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
  },
  activeHeaderSubDivider: {
    fontSize: 10,
    color: '#64748B',
  },
  gymHeaderSelector: {
    marginTop: 0,
  },
  gymHeaderSelectorText: {
    fontSize: Typography.small,
    fontWeight: '700',
    color: '#D8B4FE',
    maxWidth: 150,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  activeHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginRight: Spacing.two,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6.5,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1.4,
    borderColor: '#EF4444',
  },
  cancelBtnText: {
    fontSize: Typography.small,
    fontWeight: '800',
    color: '#FCA5A5',
  },
  historyBtn: {
    backgroundColor: 'rgba(168, 85, 247, 0.12)',
    paddingHorizontal: Spacing.three,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#A855F7',
  },
  historyBtnText: {
    fontSize: Typography.small,
    fontWeight: '800',
    color: '#D8B4FE',
  },
  scrollArea: {
    flex: 1,
  },
  activeKeyboardWrap: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
  },
  section: {
    marginBottom: Spacing.two + 2,
  },
  // ─── Başlangıç Karşılama Ekranı Stilleri ───
  landingScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 36,
    gap: 16,
  },
  landingSection: {
    gap: 8,
  },
  landingSectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  landingManageGymsText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C084FC',
  },
  gymLandingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gymLandingChipIcon: {
    fontSize: 13,
  },
  landingGymDefaultBadge: {
    backgroundColor: 'rgba(192, 132, 252, 0.2)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 2,
  },
  landingGymDefaultBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#E9D5FF',
  },
  landingAddGymBtn: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(168, 85, 247, 0.10)',
    borderWidth: 1.2,
    borderColor: 'rgba(168, 85, 247, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  landingAddGymBtnText: {
    fontSize: Typography.small,
    fontWeight: '800',
    color: '#D8B4FE',
  },
  // ─── Seans Türü: Web Tasarımıyla Birebir Select Açılır Menü Stilleri ───
  landingSessionSection: {
    position: 'relative',
    zIndex: 100,
  },
  dropdownBackdropOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 60,
    backgroundColor: 'transparent',
  },
  dropdownDismissOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    backgroundColor: 'transparent',
  },
  sectionTitleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitleIcon: {
    fontSize: 13,
  },
  landingAddCustomSessionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A78BFA',
  },
  selectContainer: {
    position: 'relative',
    zIndex: 100,
  },
  selectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  selectTriggerOpen: {
    borderColor: '#8B5CF6',
    backgroundColor: '#0F172A',
  },
  thumbnailWindow: {
    width: 38,
    height: 38,
    borderRadius: 8,
    borderWidth: 1.2,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(139, 92, 246, 0.05)',
  },
  thumbnailWindowSmall: {
    width: 34,
    height: 34,
    borderRadius: 7,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  thumbnailWindowSmallSelected: {
    borderColor: 'rgba(255, 255, 255, 0.5)',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  selectTriggerMiddle: {
    flex: 1,
    gap: 2,
  },
  selectTriggerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectTriggerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  selectTriggerPlaceholder: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
  },
  selectTriggerSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
  },
  selectTagBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(168, 85, 247, 0.22)',
    borderWidth: 1.2,
    borderColor: '#C084FC',
  },
  selectTagBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#F5EEFF',
    letterSpacing: 0.3,
  },
  selectChevron: {
    fontSize: 11,
    fontWeight: '800',
    color: '#A78BFA',
  },
  selectContainerActive: {
    zIndex: 1000,
  },
  dropdownScroll: {
    height: SESSION_DROPDOWN_CARD_HEIGHT - 3,
    maxHeight: SESSION_DROPDOWN_CARD_HEIGHT - 3,
  },
  dropdownScrollContent: {
    paddingVertical: 4,
    flexGrow: 1,
  },
  dropdownItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  dropdownItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'transparent',
    gap: 10,
  },
  customSessionEditBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  dropdownItemSelected: {
    backgroundColor: '#2563EB', // Web ekran görüntüsündeki gibi seçili mavi vurgu
  },
  dropdownItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  dropdownItemTextCol: {
    flex: 1,
    gap: 2,
  },
  dropdownItemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dropdownItemTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  dropdownItemTitleSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dropdownItemSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
  dropdownItemSubtitleSelected: {
    color: '#DBEAFE',
  },
  dropdownItemTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(168, 85, 247, 0.22)',
    borderWidth: 1.2,
    borderColor: '#C084FC',
  },
  dropdownItemTagSelected: {
    backgroundColor: 'rgba(168, 85, 247, 0.35)',
    borderColor: '#E9D5FF',
  },
  dropdownItemTagText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#F5EEFF',
    letterSpacing: 0.3,
  },
  dropdownItemTagTextSelected: {
    color: '#FFFFFF',
  },
  dropdownItemCheck: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  dropdownItemArrow: {
    fontSize: 18,
    fontWeight: '600',
    color: '#64748B',
    marginLeft: 4,
  },
  dropdownCustomBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  dropdownCustomInput: {
    flex: 1,
    height: 38,
    backgroundColor: '#0A0D18',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  dropdownCustomBtn: {
    height: 38,
    paddingHorizontal: 14,
    backgroundColor: '#2563EB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownCustomBtnDisabled: {
    opacity: 0.5,
  },
  dropdownCustomBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  landingFixedBottomBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 14 : 12,
    backgroundColor: '#080B14',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  landingModeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  landingModeBtn: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: '#0D111E',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  landingModeBtnLiveActive: {
    borderWidth: 2,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
  },
  landingModeBtnManualActive: {
    borderWidth: 2,
    borderColor: '#C084FC',
    backgroundColor: 'rgba(168, 85, 247, 0.18)',
  },
  landingModeIcon: {
    fontSize: 20,
    marginBottom: 2,
  },
  landingModeText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#64748B',
  },
  landingModeTextLiveActive: {
    color: '#34D399',
  },
  landingModeTextManualActive: {
    color: '#D8B4FE',
  },
  landingLiveArea: {
    gap: 14,
  },
  landingLiveDateCard: {
    backgroundColor: '#0D111E',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 14,
    gap: 5,
  },
  landingLiveDateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  landingLiveDateLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#10B981',
    letterSpacing: 0.5,
  },
  landingLiveDateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  landingLiveDateBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#34D399',
  },
  landingLiveDateValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  landingManualArea: {
    gap: 12,
  },
  landingInfoText: {
    fontSize: 11.5,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 17,
    paddingHorizontal: 6,
  },
  landingStartLiveBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  landingStartLiveBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  landingActionBtnSlot: {
    height: 52,
    position: 'relative',
  },
  landingActionBtnAnimatedWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  landingStartManualBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  landingStartManualBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  landingEditManualBtn: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1.6,
    borderColor: '#F59E0B',
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  landingEditManualBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FBBF24',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  // ─── Kayıt Modu Seçici Stilleri ───
  modeToggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0C101E',
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: Spacing.three,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
    gap: 6,
  },
  modeTabActiveLive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  modeTabActiveManual: {
    backgroundColor: 'rgba(192, 132, 252, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.4)',
  },
  modeIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#64748B',
  },
  modeDotLive: {
    backgroundColor: '#10B981',
  },
  modeDotManual: {
    backgroundColor: '#C084FC',
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
  },
  modeTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: Typography.small,
    fontWeight: '800',
    color: AppColors.muted,
    marginBottom: Spacing.one,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sessionTypeScroll: {
    gap: Spacing.two,
    paddingVertical: 4,
  },
  sessionChip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    borderRadius: Radius.lg,
    backgroundColor: '#101524',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  selectedSessionChip: {
    backgroundColor: 'rgba(168, 85, 247, 0.22)',
    borderWidth: 1.6,
    borderColor: '#C084FC',
  },
  sessionChipText: {
    fontSize: Typography.small,
    fontWeight: '700',
    color: '#94A3B8',
  },
  selectedSessionChipText: {
    color: '#FFFFFF',
  },
  // ─── Manuel Giriş Modu Alt Barı ───
  manualBottomBar: {
    backgroundColor: '#0C101D',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    gap: 12,
  },
  manualDurationGroup: {
    gap: 6,
  },
  manualDurationLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  durationPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  durationPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationPillActive: {
    backgroundColor: 'rgba(192, 132, 252, 0.2)',
    borderColor: '#C084FC',
  },
  durationPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  durationPillTextActive: {
    color: '#F8FAFC',
    fontWeight: '800',
  },
  manualActionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  manualResetBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.55)',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualResetBtnDisabled: {
    borderColor: 'rgba(239, 68, 68, 0.15)',
    backgroundColor: 'rgba(239, 68, 68, 0.03)',
    opacity: 0.35,
  },
  manualResetBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FCA5A5',
  },
  manualResetBtnTextDisabled: {
    color: 'rgba(252, 165, 165, 0.45)',
  },
  manualSaveBtn: {
    flex: 2.2,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.6,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualSaveBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#34D399',
    letterSpacing: 0.2,
  },
  saveNoticeBannerWrap: {
    position: 'absolute',
    top: 10,
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 12,
  },
  saveNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(10, 22, 18, 0.96)',
    borderWidth: 1.5,
    borderColor: '#10B981',
  },
  saveNoticeText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '800',
    color: '#6EE7B7',
    lineHeight: 18,
  },
  editRouteStateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
  },
  editRouteStateTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
    textAlign: 'center',
  },
  editRouteStateDesc: {
    fontSize: 13.5,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
  editRouteBackBtn: {
    marginTop: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1.5,
    borderColor: '#8B5CF6',
  },
  editRouteBackBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#C084FC',
  },
});
