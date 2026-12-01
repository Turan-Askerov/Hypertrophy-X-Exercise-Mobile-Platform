import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { DomsHealthPane } from '@/components/expert/doms-form';
import {
  AlertTriangleIcon,
  CheckIcon,
  HealthDeletePreviewCard,
  computeHealthCounts,
  flattenDomsHistory,
} from '@/components/expert/health-shared';
import { InjuriesHealthPane } from '@/components/expert/injury-picker';
import { DangerConfirmModal, WorkoutValidationModal } from '@/components/ui/alert-panels';
import { useExpertData } from '@/hooks/use-expert';
import type { DomsHistoryEntry, InjuryRecord } from '@/types/expert';

const C = {
  bg: '#080B14',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  emeraldLight: '#34D399',
  amberLight: '#FBBF24',
};

const SUBTAB_BAR_GAP = 8;

type HealthSubTabKey = 'doms' | 'injuries';

function parseHealthSubTab(raw?: string | string[]): HealthSubTabKey | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'doms' || value === 'injuries') {
    return value;
  }
  return null;
}

function BackIcon({ color = C.text, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

export default function ExpertHealthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const params = useLocalSearchParams<{ subtab?: string | string[] }>();

  const {
    expertData,
    isLoading,
    isRefetching,
    refetch,
    saveDomsBatchMutation,
    updateDomsEntryMutation,
    deleteDomsEntryMutation,
    createInjuryMutation,
    updateInjuryMutation,
    deleteInjuryMutation,
  } = useExpertData();

  const parsedSubTab = params.subtab !== undefined ? parseHealthSubTab(params.subtab) : null;
  const [prevParamSubTab, setPrevParamSubTab] = useState<HealthSubTabKey | null>(parsedSubTab);
  const [healthSubTab, setHealthSubTab] = useState<HealthSubTabKey>(parsedSubTab ?? 'doms');

  if (parsedSubTab && parsedSubTab !== prevParamSubTab) {
    setPrevParamSubTab(parsedSubTab);
    setHealthSubTab(parsedSubTab);
  }

  const [domsToDelete, setDomsToDelete] = useState<{
    entry: DomsHistoryEntry;
    muscleLabel: string;
  } | null>(null);
  const [injuryToDelete, setInjuryToDelete] = useState<{
    entry: InjuryRecord;
    typeLabel: string;
  } | null>(null);
  const [validationNotice, setValidationNotice] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [toastState, setToastState] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const domsScrollRef = useRef<ScrollViewInstance>(null);
  const injuriesScrollRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastState({ message, tone });
    toastTimerRef.current = setTimeout(() => {
      setToastState(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  const [stageWidth, setStageWidth] = useState<number>(() =>
    Math.max(320, Math.round(windowWidth))
  );
  const [subtabsInnerWidth, setSubtabsInnerWidth] = useState<number>(() =>
    Math.max(220, Math.round(windowWidth - 42))
  );
  const pagerWidth = Math.round(stageWidth > 0 ? stageWidth : windowWidth);
  const singleSubtabWidth = Math.max(80, (subtabsInnerWidth - SUBTAB_BAR_GAP) / 2);
  const subtabIndex = healthSubTab === 'injuries' ? 1 : 0;
  const subtabProgress = useSharedValue(subtabIndex);

  useEffect(() => {
    subtabProgress.value = withTiming(subtabIndex, {
      duration: 260,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });
  }, [subtabIndex, subtabProgress]);

  const subtabIndicatorAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: subtabProgress.value * (singleSubtabWidth + SUBTAB_BAR_GAP) }],
  }));

  const subPagerTrackAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -subtabProgress.value * pagerWidth }],
  }));

  const handleRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleConfirmDeleteDoms = useCallback(async () => {
    if (!domsToDelete) return;
    try {
      await deleteDomsEntryMutation.mutateAsync({
        reportDate: domsToDelete.entry.report_date,
        muscleGroup: domsToDelete.entry.muscle_group,
      });
      setDomsToDelete(null);
      showToast('Kas ağrısı kaydı silindi.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Kas ağrısı kaydı silinemedi.';
      showToast(msg, 'error');
    }
  }, [deleteDomsEntryMutation, domsToDelete, showToast]);

  const handleConfirmDeleteInjury = useCallback(async () => {
    if (!injuryToDelete) return;
    try {
      await deleteInjuryMutation.mutateAsync(injuryToDelete.entry.id);
      setInjuryToDelete(null);
      showToast('Sakatlık kaydı silindi.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sakatlık kaydı silinemedi.';
      showToast(msg, 'error');
    }
  }, [deleteInjuryMutation, injuryToDelete, showToast]);

  const domsHistory = useMemo(
    () => flattenDomsHistory(expertData?.doms_daily),
    [expertData?.doms_daily]
  );
  const { activeDomsCount, activeInjuryCount } = useMemo(
    () => computeHealthCounts(domsHistory, expertData?.injuries),
    [domsHistory, expertData?.injuries]
  );

  const subtitleText =
    activeDomsCount === 0 && activeInjuryCount === 0
      ? 'Aktif ağrı veya sakatlık bulunmuyor'
      : `${activeDomsCount} aktif ağrı · ${activeInjuryCount} aktif kısıt`;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Satır 1: Sade Üst Başlık */}
      <View style={styles.topChrome}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            activeOpacity={0.7}
            accessibilityLabel="Geri dön"
          >
            <BackIcon color={C.text} size={20} />
          </TouchableOpacity>

          <View style={styles.headerTitleGroup}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Ağrı & Sakatlık
            </Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {subtitleText}
            </Text>
          </View>
        </View>

        {/* Satır 2: 120Hz Kayar Alt Sekme Çubuğu */}
        <View style={styles.subtabsBar}>
          <View
            style={styles.subtabsInner}
            onLayout={(e) => {
              const w = Math.round(e.nativeEvent.layout.width);
              if (w > 0 && w !== subtabsInnerWidth) {
                setSubtabsInnerWidth(w);
              }
            }}
          >
            <Reanimated.View
              pointerEvents="none"
              style={[
                styles.subtabIndicator,
                { width: singleSubtabWidth },
                subtabIndicatorAnimStyle,
              ]}
            />

            <Pressable
              style={({ pressed }) => [
                styles.subtabButton,
                pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
              ]}
              onPress={() => setHealthSubTab('doms')}
            >
              <View style={[styles.subtabDot, healthSubTab === 'doms' && styles.subtabDotActive]} />
              <Text style={[styles.subtabText, healthSubTab === 'doms' && styles.subtabTextActive]}>
                Kas Ağrısı
              </Text>
              {activeDomsCount > 0 ? (
                <View style={styles.subtabCountPill}>
                  <Text style={styles.subtabCountText}>{activeDomsCount}</Text>
                </View>
              ) : null}
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.subtabButton,
                pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
              ]}
              onPress={() => setHealthSubTab('injuries')}
            >
              <View
                style={[styles.subtabDot, healthSubTab === 'injuries' && styles.subtabDotActive]}
              />
              <Text
                style={[styles.subtabText, healthSubTab === 'injuries' && styles.subtabTextActive]}
              >
                Sakatlıklar
              </Text>
              {activeInjuryCount > 0 ? (
                <View style={styles.subtabCountPillRed}>
                  <Text style={styles.subtabCountTextRed}>{activeInjuryCount}</Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </View>
      </View>

      {isLoading && !expertData ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color={C.purpleLight} />
          <Text style={styles.loadingText}>Sağlık verileri hazırlanıyor...</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={styles.subPagerViewport}
            onLayout={(e) => {
              const w = Math.round(e.nativeEvent.layout.width);
              if (w > 0 && w !== stageWidth) {
                setStageWidth(w);
              }
            }}
          >
            <Reanimated.View
              style={[
                styles.subPagerTrack,
                { width: pagerWidth * 2 },
                subPagerTrackAnimStyle,
              ]}
            >
              <ScrollView
                ref={domsScrollRef}
                style={{
                  width: pagerWidth,
                  flexGrow: 0,
                  flexShrink: 0,
                  height: '100%',
                }}
                contentContainerStyle={styles.subPageContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                refreshControl={
                  <RefreshControl
                    refreshing={isRefetching}
                    onRefresh={handleRefresh}
                    tintColor={C.purpleLight}
                    colors={[C.purple]}
                  />
                }
              >
                <DomsHealthPane
                  muscles={expertData?.catalog?.detailed_muscles ?? []}
                  domsDaily={expertData?.doms_daily}
                  isSavingBatch={saveDomsBatchMutation.isPending}
                  isUpdatingEntry={updateDomsEntryMutation.isPending}
                  onSaveBatch={async (items) => {
                    await saveDomsBatchMutation.mutateAsync(items);
                  }}
                  onUpdateEntry={async (reportDate, muscleGroup, severity) => {
                    await updateDomsEntryMutation.mutateAsync({
                      reportDate,
                      muscleGroup,
                      data: { severity, notes: '' },
                    });
                  }}
                  onRequestDelete={(entry, muscleLabel) =>
                    setDomsToDelete({ entry, muscleLabel })
                  }
                  onValidationError={(title, message) =>
                    setValidationNotice({ title, message })
                  }
                  onToast={showToast}
                  onRequestScrollTop={() => domsScrollRef.current?.scrollTo({ y: 0, animated: false })}
                />
              </ScrollView>

              <ScrollView
                ref={injuriesScrollRef}
                style={{
                  width: pagerWidth,
                  flexGrow: 0,
                  flexShrink: 0,
                  height: '100%',
                }}
                contentContainerStyle={styles.subPageContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                refreshControl={
                  <RefreshControl
                    refreshing={isRefetching}
                    onRefresh={handleRefresh}
                    tintColor={C.purpleLight}
                    colors={[C.purple]}
                  />
                }
              >
                <InjuriesHealthPane
                  injuries={expertData?.injuries}
                  injuryAreas={expertData?.catalog?.injury_areas}
                  injuryTypes={expertData?.catalog?.injury_types}
                  isSubmitting={createInjuryMutation.isPending || updateInjuryMutation.isPending}
                  onCreateInjury={async (payload) => {
                    await createInjuryMutation.mutateAsync(payload);
                  }}
                  onUpdateInjury={async (injuryId, payload) => {
                    await updateInjuryMutation.mutateAsync({ injuryId, data: payload });
                  }}
                  onRequestDelete={(entry, typeLabel) =>
                    setInjuryToDelete({ entry, typeLabel })
                  }
                  onToast={showToast}
                  onRequestScrollTop={() =>
                    injuriesScrollRef.current?.scrollTo({ y: 0, animated: false })
                  }
                />
              </ScrollView>
            </Reanimated.View>
          </View>
        </KeyboardAvoidingView>
      )}

      {toastState ? (
        <View
          pointerEvents="none"
          style={[
            styles.toastBanner,
            { bottom: Math.max(18, insets.bottom + 12) },
            toastState.tone === 'error' ? styles.toastBannerError : styles.toastBannerSuccess,
          ]}
        >
          {toastState.tone === 'error' ? (
            <AlertTriangleIcon color="#FB7185" size={16} />
          ) : (
            <CheckIcon color={C.emeraldLight} size={16} />
          )}
          <Text style={styles.toastText}>{toastState.message}</Text>
        </View>
      ) : null}

      <DangerConfirmModal
        visible={domsToDelete !== null}
        title="Kas Ağrısı Kaydını Sil"
        subtitle="Gecikmiş kas ağrısı (DOMS) kaydı kaldırılacak"
        highlightText={domsToDelete ? domsToDelete.muscleLabel : ''}
        descriptionText=" için kaydedilen gecikmiş kas ağrısı (DOMS) kaydını silmek istediğinize emin misiniz?"
        previewCard={
          domsToDelete ? (
            <HealthDeletePreviewCard
              domsEntry={domsToDelete.entry}
              muscleLabel={domsToDelete.muscleLabel}
            />
          ) : null
        }
        warningText="Bu kas ağrısı kaydı silindiğinde toparlanma skoru ve uzman planlama hacmi anında yeniden kalibre edilecektir."
        cancelText="Vazgeç"
        confirmText="Kaydı Sil"
        busy={deleteDomsEntryMutation.isPending}
        onCancel={() => setDomsToDelete(null)}
        onConfirm={() => {
          void handleConfirmDeleteDoms();
        }}
      />

      <DangerConfirmModal
        visible={injuryToDelete !== null}
        title="Sakatlık Kaydını Sil"
        subtitle="Sakatlık ve hareket kısıtı kaydı kaldırılacak"
        highlightText={injuryToDelete ? injuryToDelete.entry.area : ''}
        descriptionText=" bölgesine ait sakatlık / hareket kısıtı kaydını silmek istediğinize emin misiniz?"
        previewCard={
          injuryToDelete ? (
            <HealthDeletePreviewCard
              injuryEntry={injuryToDelete.entry}
              injuryTypeLabel={injuryToDelete.typeLabel}
            />
          ) : null
        }
        warningText="Bu sakatlık kaydı silindiğinde ilgili kas ve eklemlere uygulanan hareket kısıtları ve güvenlik filtreleri anında kaldırılacaktır."
        cancelText="Vazgeç"
        confirmText="Kaydı Sil"
        busy={deleteInjuryMutation.isPending}
        onCancel={() => setInjuryToDelete(null)}
        onConfirm={() => {
          void handleConfirmDeleteInjury();
        }}
      />

      <WorkoutValidationModal
        visible={validationNotice !== null}
        onClose={() => setValidationNotice(null)}
        title={validationNotice?.title ?? ''}
        message={validationNotice?.message ?? ''}
        actionLabel="Tamam"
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
  topChrome: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    backgroundColor: C.bg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleGroup: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: C.textMuted,
    fontWeight: '500',
    marginTop: 2,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: C.textMuted,
  },
  subtabsBar: {
    padding: 4,
    borderRadius: 14,
    backgroundColor: '#0E1322',
    borderWidth: 1,
    borderColor: 'rgba(108, 99, 255, 0.18)',
  },
  subtabsInner: {
    position: 'relative',
    flexDirection: 'row',
    gap: SUBTAB_BAR_GAP,
  },
  subtabIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderColor: 'rgba(192, 132, 252, 0.42)',
  },
  subtabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  subtabDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.textDim,
  },
  subtabDotActive: {
    backgroundColor: C.purpleLight,
  },
  subtabText: {
    fontSize: 13,
    fontWeight: '700',
    color: C.textMuted,
  },
  subtabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  subtabCountPill: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  subtabCountText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: C.amberLight,
  },
  subtabCountPillRed: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 999,
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  subtabCountTextRed: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FB7185',
  },
  subPagerViewport: {
    flex: 1,
    minHeight: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  subPagerTrack: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
  },
  subPageContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
  },
  toastBanner: {
    position: 'absolute',
    left: 18,
    right: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.2,
    backgroundColor: '#0D1324',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 10,
  },
  toastBannerSuccess: {
    borderColor: 'rgba(16, 185, 129, 0.55)',
  },
  toastBannerError: {
    borderColor: 'rgba(244, 63, 94, 0.55)',
  },
  toastText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#F8FAFC',
  },
});
