import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { ModernSwitch } from '@/components/ui/modern-switch';
import { TopNeonToast } from '@/components/ui/top-neon-toast';
import { useExpertData } from '@/hooks/use-expert';
import { buildSubScreenColors, type SubScreenColors } from '@/lib/app-theme';
import { getUserErrorMessage } from '@/lib/user-error';
import { useAppTheme } from '@/providers/theme-provider';
import type { Gym, GymEquipmentCatalogItem } from '@/types/expert';

type GymFormStyles = ReturnType<typeof createStyles>;

function BackIcon({ size = 22, color = '#F8FAFC' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

function CheckIcon({ size = 16, color = '#10B981' }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M20 6L9 17l-5-5" />
    </Svg>
  );
}

interface GymFormContentProps {
  editingGym: Gym | null;
  catalogEquipment: GymEquipmentCatalogItem[];
  groupedEquipment: Record<string, GymEquipmentCatalogItem[]>;
  gymCount: number;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (data: { name: string; equipment: string[]; is_default: boolean }) => Promise<void>;
  colors: SubScreenColors;
  styles: GymFormStyles;
}

function GymFormContent({
  editingGym,
  catalogEquipment,
  groupedEquipment,
  gymCount,
  isSaving,
  onCancel,
  onSave,
  colors,
  styles,
}: GymFormContentProps) {
  const [gymName, setGymName] = useState(editingGym ? editingGym.name : '');
  const [isDefault, setIsDefault] = useState(
    editingGym ? editingGym.is_default : gymCount === 0
  );
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>(
    editingGym ? [...editingGym.equipment] : catalogEquipment.map((e) => e.id)
  );
  const [formError, setFormError] = useState<string | null>(null);

  const toggleEquipmentItem = (id: string) => {
    setSelectedEquipment((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllEquipment = () => {
    setSelectedEquipment(catalogEquipment.map((e) => e.id));
  };

  const clearAllEquipment = () => {
    setSelectedEquipment([]);
  };

  const handleSubmit = async () => {
    const trimmed = gymName.trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      setFormError('Salon adı 2 ile 20 karakter arasında olmalıdır.');
      return;
    }

    try {
      await onSave({
        name: trimmed,
        equipment: selectedEquipment,
        is_default: isDefault,
      });
    } catch (err: unknown) {
      const msg = getUserErrorMessage(err, 'Salon kaydedilirken bir hata oluştu.');
      setFormError(msg);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flexOne}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.pageDesc}>
          Salondaki ekipman ve istasyon olanaklarını yapılandırın.
        </Text>

        {formError ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        ) : null}

        {/* Salon Adı */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>SALON ADI</Text>
          <TextInput
            style={styles.input}
            placeholder="Örn: BESYO, MacFit, Ev..."
            placeholderTextColor={colors.textDim}
            value={gymName}
            onChangeText={(val) => {
              setGymName(val);
              if (formError) setFormError(null);
            }}
            maxLength={20}
            selectionColor={colors.purple}
          />
        </View>

        {/* Varsayılan Yap Switch */}
        <View style={styles.switchCard}>
          <View style={styles.switchInfo}>
            <Text style={styles.switchTitle}>Varsayılan Antrenman Merkezi</Text>
            <Text style={styles.switchSubtitle}>
              Program taslaklarında öncelikli olarak bu salonun imkânları kullanılır.
            </Text>
          </View>
          <ModernSwitch value={isDefault} onValueChange={setIsDefault} />
        </View>

        {/* Ekipman Seçimi */}
        <View style={styles.equipmentSection}>
          <View style={styles.equipmentSectionHeader}>
            <Text style={styles.equipmentSectionTitle}>
              SALONDA BULUNAN MAKİNE VE İSTASYONLAR ({selectedEquipment.length})
            </Text>
            <View style={styles.batchActionRow}>
              <TouchableOpacity onPress={selectAllEquipment} style={styles.batchBtn} hitSlop={6}>
                <Text style={styles.batchBtnText}>Tümünü Seç</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={clearAllEquipment} style={styles.batchBtn} hitSlop={6}>
                <Text style={styles.batchBtnText}>Tümünü Kaldır</Text>
              </TouchableOpacity>
            </View>
          </View>

          {Object.entries(groupedEquipment).map(([groupName, items]) => (
            <View key={groupName} style={styles.groupBlock}>
              <View style={styles.groupBlockHeader}>
                <Text style={styles.groupBlockTitle}>{groupName}</Text>
                <Text style={styles.groupBlockCount}>{items.length} Ekipman</Text>
              </View>

              <View style={styles.groupItemsList}>
                {items.map((item) => {
                  const isChecked = selectedEquipment.includes(item.id);
                  return (
                    <View key={item.id} style={styles.switchRow}>
                      <View style={styles.thumbnailFrame} />
                      <View style={styles.switchTextCol}>
                        <Text style={styles.switchItemLabel}>{item.label}</Text>
                        <Text
                          style={[
                            styles.switchItemStatus,
                            isChecked ? styles.statusActive : styles.statusInactive,
                          ]}
                        >
                          {isChecked ? 'Var' : 'Yok'}
                        </Text>
                      </View>
                      <ModernSwitch
                        value={isChecked}
                        onValueChange={() => toggleEquipmentItem(item.id)}
                      />
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Alt Sabit Aksiyon Barı */}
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
              <CheckIcon size={16} color="#10B981" />
              <Text style={styles.neonSaveBtnText}>
                {editingGym ? 'Salonu Güncelle' : 'Salonu Kaydet'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

export default function GymFormScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const colors = useMemo(() => buildSubScreenColors(theme), [theme]);
  const styles = useMemo(() => createStyles(colors), [colors]);
  const params = useLocalSearchParams<{ gymId?: string | string[] }>();
  const rawGymId = Array.isArray(params.gymId) ? params.gymId[0] : params.gymId;

  const { expertData, isLoading, createGymMutation, updateGymMutation } = useExpertData();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const backTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (backTimerRef.current) {
        clearTimeout(backTimerRef.current);
      }
    };
  }, []);

  const gyms = useMemo(() => expertData?.gyms || [], [expertData?.gyms]);
  const editingGym = useMemo(
    () => (rawGymId ? gyms.find((g) => g.id === rawGymId) ?? null : null),
    [gyms, rawGymId]
  );
  const catalogEquipment = useMemo(
    () => expertData?.catalog?.gym_equipment || [],
    [expertData?.catalog?.gym_equipment]
  );
  const groupedEquipment = useMemo(() => {
    const groups: Record<string, GymEquipmentCatalogItem[]> = {};
    catalogEquipment.forEach((item) => {
      if (!groups[item.group]) {
        groups[item.group] = [];
      }
      groups[item.group].push(item);
    });
    return groups;
  }, [catalogEquipment]);

  const handleSave = async (data: { name: string; equipment: string[]; is_default: boolean }) => {
    if (editingGym) {
      await updateGymMutation.mutateAsync({ gymId: editingGym.id, data });
    } else {
      await createGymMutation.mutateAsync(data);
    }
    setToastMessage(editingGym ? 'Salon güncellendi' : 'Salon kaydedildi');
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
          <BackIcon size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {editingGym ? 'Salon Kaydını Düzenle' : 'Yeni Salon Ekle'}
        </Text>
        <View style={styles.headerRightSpace} />
      </View>

      {isLoading && !expertData ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.purple} />
          <Text style={styles.loadingText}>Ekipman kataloğu yükleniyor...</Text>
        </View>
      ) : (
        <GymFormContent
          key={editingGym?.id ?? 'new-gym'}
          editingGym={editingGym}
          catalogEquipment={catalogEquipment}
          groupedEquipment={groupedEquipment}
          gymCount={gyms.length}
          isSaving={
            createGymMutation.isPending ||
            updateGymMutation.isPending ||
            toastMessage !== null
          }
          onCancel={() => router.back()}
          onSave={handleSave}
          colors={colors}
          styles={styles}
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

function createStyles(colors: SubScreenColors) {
  return StyleSheet.create({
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
    borderBottomColor: colors.divider,
  },
  headerBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.subtleFill,
    borderWidth: 1,
    borderColor: colors.cardBorder,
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
  pageDesc: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 16,
    lineHeight: 18,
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
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.isCyborg ? colors.cardBg : colors.inputBg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingVertical: 13,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    backgroundColor: colors.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 14,
    marginBottom: 18,
  },
  switchInfo: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 3,
  },
  switchSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 17,
  },
  equipmentSection: {
    gap: 12,
  },
  equipmentSectionHeader: {
    gap: 10,
    marginBottom: 2,
  },
  equipmentSectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.6,
  },
  batchActionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  batchBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: colors.purpleBg,
    borderWidth: 1,
    borderColor: colors.purpleBorder,
  },
  batchBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.purpleLight,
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
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  thumbnailFrame: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.cardBgInner,
    borderWidth: 1.5,
    borderColor: colors.isCyborg ? 'rgba(139, 92, 246, 0.35)' : colors.cardBorderHover,
    overflow: 'hidden',
    flexShrink: 0,
  },
  switchTextCol: {
    flex: 1,
    minWidth: 0,
    paddingRight: 4,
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
}
