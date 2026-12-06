import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { ModernSwitch } from '@/components/ui/modern-switch';
import { TopNeonToast } from '@/components/ui/top-neon-toast';
import { useExpertData } from '@/hooks/use-expert';
import { getUserErrorMessage } from '@/lib/user-error';
import type { DetailedMuscleCatalogItem } from '@/types/expert';

const colors = {
  background: '#080B14',
  cardBg: '#101524',
  cardBgInner: '#0C101C',
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(139, 92, 246, 0.35)',
  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.14)',
  emeraldBorder: 'rgba(16, 185, 129, 0.42)',
  dangerBg: 'rgba(239, 68, 68, 0.12)',
  dangerBorder: 'rgba(239, 68, 68, 0.3)',
};

const DEFAULT_DETAILED_MUSCLES: DetailedMuscleCatalogItem[] = [
  { id: 'chest', label: 'Göğüs', ui_group: 'Göğüs' },
  { id: 'lats', label: 'Latissimus (Kanat)', ui_group: 'Sırt' },
  { id: 'upper_back', label: 'Üst Sırt', ui_group: 'Sırt' },
  { id: 'traps', label: 'Trapez', ui_group: 'Sırt' },
  { id: 'spinal_erectors', label: 'Bel / Omurga Erektörleri', ui_group: 'Sırt' },
  { id: 'front_delts', label: 'Ön Omuz', ui_group: 'Omuz' },
  { id: 'side_delts', label: 'Yan Omuz', ui_group: 'Omuz' },
  { id: 'rear_delts', label: 'Arka Omuz', ui_group: 'Omuz' },
  { id: 'rotator_cuff', label: 'Rotator Cuff', ui_group: 'Omuz' },
  { id: 'biceps', label: 'Biceps (Pazu)', ui_group: 'Kollar' },
  { id: 'triceps', label: 'Triceps (Arka Kol)', ui_group: 'Kollar' },
  { id: 'forearms', label: 'Bilek Kasları', ui_group: 'Kollar' },
  { id: 'quadriceps', label: 'Quadriceps (Ön Bacak)', ui_group: 'Bacak' },
  { id: 'hamstrings', label: 'Hamstring (Arka Bacak)', ui_group: 'Bacak' },
  { id: 'glutes', label: 'Gluteus (Kalça)', ui_group: 'Bacak' },
  { id: 'calves', label: 'Calf (Baldır)', ui_group: 'Bacak' },
  { id: 'adductors', label: 'Adductors (İç Bacak)', ui_group: 'Bacak' },
  { id: 'core', label: 'Core / Karın', ui_group: 'Core' },
];

function BackIcon({ size = 22, color = '#F8FAFC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function CheckIcon({ size = 16, color = '#34D399' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M20 6L9 17l-5-5" />
    </Svg>
  );
}

interface GoalsEditContentProps {
  initialMuscles: string[];
  catalogMuscles: DetailedMuscleCatalogItem[];
  isSaving: boolean;
  onCancel: () => void;
  onSave: (muscles: string[]) => Promise<void>;
}

function GoalsEditContent({
  initialMuscles,
  catalogMuscles,
  isSaving,
  onCancel,
  onSave,
}: GoalsEditContentProps) {
  const [selectedMuscles, setSelectedMuscles] = useState<string[]>(initialMuscles);
  const [formError, setFormError] = useState<string | null>(null);

  const toggleMuscleItem = (id: string) => {
    setFormError(null);
    if (selectedMuscles.includes(id)) {
      setSelectedMuscles((prev) => prev.filter((item) => item !== id));
    } else {
      if (selectedMuscles.length >= 3) {
        setFormError('En fazla 3 öncelikli hedef kas seçebilirsiniz.');
        return;
      }
      setSelectedMuscles((prev) => [...prev, id]);
    }
  };

  const clearAll = () => {
    setSelectedMuscles([]);
    setFormError(null);
  };

  const groupedMuscles = useMemo(() => {
    const groups: Record<string, DetailedMuscleCatalogItem[]> = {
      Göğüs: [],
      Sırt: [],
      Omuz: [],
      Kollar: [],
      Bacak: [],
      Core: [],
    };

    catalogMuscles.forEach((m) => {
      const g = m.ui_group || 'Diğer';
      if (!groups[g]) groups[g] = [];
      groups[g].push(m);
    });

    return groups;
  }, [catalogMuscles]);

  const handleSubmit = async () => {
    try {
      await onSave(selectedMuscles);
    } catch (err: unknown) {
      const msg = getUserErrorMessage(err, 'Hedef kaslar kaydedilemedi.');
      setFormError(msg);
    }
  };

  return (
    <View style={styles.flexOne}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topIntroRow}>
          <Text style={styles.pageDesc}>
            Programında öne çıkmasını istediğin maksimum 3 kas grubunu seç.
          </Text>
          <View
            style={[
              styles.countBadge,
              selectedMuscles.length === 3 && styles.countBadgeFull,
            ]}
          >
            <Text
              style={[
                styles.countBadgeText,
                selectedMuscles.length === 3 && styles.countBadgeTextFull,
              ]}
            >
              {selectedMuscles.length} / 3 Seçildi
            </Text>
          </View>
        </View>

        {formError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        ) : null}

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitleText}>
            HEDEF KASLAR ({selectedMuscles.length} / 3)
          </Text>
          {selectedMuscles.length > 0 ? (
            <TouchableOpacity onPress={clearAll} style={styles.clearBtn} hitSlop={6}>
              <Text style={styles.clearBtnText}>Seçimleri Sıfırla</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.groupsStack}>
          {Object.entries(groupedMuscles).map(([groupName, items]) => {
            if (items.length === 0) return null;
            const selectedCount = items.filter((m) => selectedMuscles.includes(m.id)).length;

            return (
              <View key={groupName} style={styles.groupBlock}>
                <View style={styles.groupBlockHeader}>
                  <Text style={styles.groupBlockTitle}>{groupName}</Text>
                  <Text style={styles.groupBlockCount}>
                    {selectedCount > 0 ? `${selectedCount} seçili` : `${items.length} Kas`}
                  </Text>
                </View>

                <View style={styles.groupItemsList}>
                  {items.map((item) => {
                    const isChecked = selectedMuscles.includes(item.id);
                    return (
                      <View key={item.id} style={styles.switchRow}>
                        <View style={styles.switchTextCol}>
                          <Text style={styles.switchItemLabel}>{item.label}</Text>
                          <Text
                            style={[
                              styles.switchItemStatus,
                              isChecked ? styles.statusActive : styles.statusInactive,
                            ]}
                          >
                            {isChecked ? 'Öncelikli Hedef' : 'Standart Hacim'}
                          </Text>
                        </View>

                        <ModernSwitch
                          value={isChecked}
                          onValueChange={() => toggleMuscleItem(item.id)}
                          activeColor={colors.emerald}
                        />
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.bottomActions}>
        <TouchableOpacity
          style={styles.neonCancelBtn}
          onPress={onCancel}
          disabled={isSaving}
          activeOpacity={0.7}
        >
          <Text style={styles.neonCancelBtnText}>Vazgeç</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.neonSaveBtn, isSaving && { opacity: 0.6 }]}
          onPress={() => void handleSubmit()}
          disabled={isSaving}
          activeOpacity={0.7}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#10B981" />
          ) : (
            <>
              <CheckIcon size={16} color="#34D399" />
              <Text style={styles.neonSaveBtnText}>Tercihleri Kaydet</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function GoalsEditScreen() {
  const router = useRouter();
  const { expertData, isLoading, saveGoalsMutation } = useExpertData();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const backTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (backTimerRef.current) {
        clearTimeout(backTimerRef.current);
      }
    };
  }, []);

  const rawCatalogMuscles = expertData?.catalog?.detailed_muscles;
  const muscles: DetailedMuscleCatalogItem[] = useMemo(() => {
    if (Array.isArray(rawCatalogMuscles) && rawCatalogMuscles.length > 0) {
      return rawCatalogMuscles.map((item: unknown) => {
        if (typeof item === 'string') {
          const found = DEFAULT_DETAILED_MUSCLES.find((d) => d.id === item || d.label === item);
          return found || { id: item, label: item, ui_group: 'Diğer' };
        }
        const obj = item as DetailedMuscleCatalogItem;
        return {
          id: obj.id || obj.label,
          label: obj.label || obj.id,
          ui_group: obj.ui_group || 'Diğer',
        };
      });
    }
    return DEFAULT_DETAILED_MUSCLES;
  }, [rawCatalogMuscles]);

  const currentGoalData = expertData?.target_muscles || {};
  const primaryGoal = currentGoalData.primary_goal || 'hypertrophy';
  const priorityNote = currentGoalData.priority_note || '';

  const selectedMuscles = useMemo(() => {
    const rawList = currentGoalData.priority_muscles || [];
    return rawList.map((val) => {
      const byId = DEFAULT_DETAILED_MUSCLES.find((m) => m.id === val);
      if (byId) return byId.id;
      const byLabel = DEFAULT_DETAILED_MUSCLES.find(
        (m) => m.label.toLowerCase() === String(val).toLowerCase()
      );
      return byLabel ? byLabel.id : String(val);
    });
  }, [currentGoalData.priority_muscles]);

  const handleSave = async (musclesToSave: string[]) => {
    await saveGoalsMutation.mutateAsync({
      primary_goal: primaryGoal,
      priority_muscles: musclesToSave,
      priority_note: priorityNote,
    });
    setToastMessage('Öncelikli hedef kaslarınız kaydedildi');
    if (backTimerRef.current) {
      clearTimeout(backTimerRef.current);
    }
    backTimerRef.current = setTimeout(() => {
      router.back();
    }, 1100);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.headerBackBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          hitSlop={12}
        >
          <BackIcon size={22} color="#F8FAFC" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Öncelikli Hedef Kaslar
        </Text>
        <View style={styles.headerRightSpace} />
      </View>

      {isLoading && !expertData ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.purple} />
          <Text style={styles.loadingText}>Kas kataloğu yükleniyor...</Text>
        </View>
      ) : (
        <GoalsEditContent
          key={`goals-${selectedMuscles.join(',')}`}
          initialMuscles={selectedMuscles}
          catalogMuscles={muscles}
          isSaving={saveGoalsMutation.isPending || toastMessage !== null}
          onCancel={() => router.back()}
          onSave={handleSave}
        />
      )}

      <TopNeonToast
        visible={Boolean(toastMessage)}
        message={toastMessage ?? ''}
        onDismiss={() => setToastMessage(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flexOne: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  headerBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  headerRightSpace: {
    width: 38,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13.5,
    color: colors.textMuted,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 24,
  },
  topIntroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  pageDesc: {
    flex: 1,
    fontSize: 12.5,
    color: colors.textMuted,
    lineHeight: 18,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
    backgroundColor: colors.purpleBg,
    borderWidth: 1,
    borderColor: colors.purpleBorder,
    flexShrink: 0,
  },
  countBadgeFull: {
    backgroundColor: colors.emeraldBg,
    borderColor: colors.emeraldBorder,
  },
  countBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.purpleLight,
  },
  countBadgeTextFull: {
    color: colors.emeraldLight,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '600',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitleText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.6,
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.purpleBg,
    borderWidth: 1,
    borderColor: colors.purpleBorder,
  },
  clearBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.purpleLight,
  },
  groupsStack: {
    gap: 12,
  },
  groupBlock: {
    backgroundColor: colors.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
  },
  groupBlockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: colors.cardBgInner,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  groupBlockTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.text,
  },
  groupBlockCount: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.textMuted,
  },
  groupItemsList: {
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  switchTextCol: {
    flex: 1,
    paddingRight: 10,
  },
  switchItemLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.text,
  },
  switchItemStatus: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 2,
  },
  statusActive: {
    color: colors.emeraldLight,
  },
  statusInactive: {
    color: colors.textDim,
  },
  bottomActions: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.07)',
    backgroundColor: colors.background,
  },
  neonCancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  neonCancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  neonSaveBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1.5,
    borderColor: '#10B981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  neonSaveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#6EE7B7',
  },
});
