import { memo } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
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
  FadeInUp,
  useReducedMotion,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { safeEntering } from '@/lib/motion';
import { formatTrDate } from '@/lib/rpe';
import { fastLowerTR } from '@/lib/tr-text';
import { formatVolume, workoutSetCount, workoutVolume } from '@/lib/volume';
import { getSessionInfo } from '@/lib/workout-session-meta';
import type { Workout } from '@/types/workout';

export const PencilEditIcon = memo(function PencilEditIcon({
  size = 14,
  color = '#C084FC',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
});

export type WorkoutSessionModalsProps = {
  sessionPickerOpen: boolean;
  onCloseSessionPicker: () => void;
  customSessionOpen: boolean;
  onOpenCustomSessionInput: () => void;
  onCloseCustomSessionInput?: () => void;
  customSessionText: string;
  onChangeCustomSessionText: (text: string) => void;
  onSubmitCustomSessionFromPicker: () => void;
  availableSessionTypes: string[];
  customSessionTypeSet: Set<string>;
  selectedSessionType: string;
  onSelectSessionType: (type: string) => void;
  onOpenEditCustomSession: (type: string, fromPickerModal?: boolean) => void;

  editingCustomSession: string | null;
  editCustomSessionInput: string;
  editCustomSessionError: string | null;
  onChangeEditCustomSessionInput: (text: string) => void;
  onCloseEditCustomSession: () => void;
  onSaveCustomSessionEdit: () => void;
  onDeleteFromEditModal: () => void;

  dayWorkoutPickerOpen: boolean;
  activeLandingDate: string;
  activeLandingDateWorkouts: Workout[];
  onCloseDayWorkoutPicker: () => void;
  onSelectExistingWorkout: (workout: Workout) => void;
};

export function WorkoutSessionModals({
  sessionPickerOpen,
  onCloseSessionPicker,
  customSessionOpen,
  onOpenCustomSessionInput,
  onCloseCustomSessionInput,
  customSessionText,
  onChangeCustomSessionText,
  onSubmitCustomSessionFromPicker,
  availableSessionTypes,
  customSessionTypeSet,
  selectedSessionType,
  onSelectSessionType,
  onOpenEditCustomSession,
  editingCustomSession,
  editCustomSessionInput,
  editCustomSessionError,
  onChangeEditCustomSessionInput,
  onCloseEditCustomSession,
  onSaveCustomSessionEdit,
  onDeleteFromEditModal,
  dayWorkoutPickerOpen,
  activeLandingDate,
  activeLandingDateWorkouts,
  onCloseDayWorkoutPicker,
  onSelectExistingWorkout,
}: WorkoutSessionModalsProps) {
  const reducedMotion = useReducedMotion();
  const activeSessionLower = fastLowerTR(selectedSessionType);
  const hasSelectedSession = Boolean(selectedSessionType.trim());

  return (
    <>
      {/* Seans Türü Seçim Modalı */}
      {sessionPickerOpen ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={onCloseSessionPicker}
          statusBarTranslucent
        >
          <Pressable style={styles.sessionPickerModalBackdrop} onPress={onCloseSessionPicker}>
            <Pressable style={styles.sessionPickerCard} onPress={(e) => e.stopPropagation()}>
              <View style={styles.sessionPickerHeaderRow}>
                <View style={styles.sessionPickerHeaderTextCol}>
                  <Text style={styles.sessionPickerTitle}>
                    {hasSelectedSession ? 'Seans Türünü Değiştir' : 'Seans Türü Seç'}
                  </Text>
                  <Text style={styles.sessionPickerSubtitle}>
                    {hasSelectedSession
                      ? 'Hedef kas grubunu güncellemek için listeden seçin'
                      : 'Antrenmana başlamak için listeden bir seans türü seçin'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.sessionPickerAddCustomBtn,
                    customSessionOpen && styles.sessionPickerAddCustomBtnActive,
                  ]}
                  onPress={() => {
                    if (customSessionOpen) {
                      onCloseCustomSessionInput?.();
                    } else {
                      onOpenCustomSessionInput();
                    }
                  }}
                  activeOpacity={0.75}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Text
                    style={[
                      styles.sessionPickerAddCustomBtnText,
                      customSessionOpen && styles.sessionPickerAddCustomBtnTextActive,
                    ]}
                  >
                    {customSessionOpen ? 'Vazgeç' : '+ Özel Seans'}
                  </Text>
                </TouchableOpacity>
              </View>

              {customSessionOpen ? (
                <Reanimated.View
                  entering={safeEntering(
                    reducedMotion,
                    FadeInUp.duration(180).easing(
                      ReanimatedEasing.out(ReanimatedEasing.cubic)
                    )
                  )}
                  style={styles.dropdownCustomBox}
                >
                  <TextInput
                    style={styles.dropdownCustomInput}
                    placeholder="Özel seans adı (örn: Omuz)..."
                    placeholderTextColor="#64748B"
                    value={customSessionText}
                    onChangeText={onChangeCustomSessionText}
                    returnKeyType="done"
                    onSubmitEditing={onSubmitCustomSessionFromPicker}
                    autoFocus
                  />
                  <TouchableOpacity
                    style={[
                      styles.dropdownCustomBtn,
                      !customSessionText.trim() && styles.dropdownCustomBtnDisabled,
                    ]}
                    onPress={onSubmitCustomSessionFromPicker}
                    disabled={!customSessionText.trim()}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.dropdownCustomBtnText}>Ekle</Text>
                  </TouchableOpacity>
                </Reanimated.View>
              ) : null}

              <ScrollView
                style={styles.sessionPickerScroll}
                contentContainerStyle={styles.dropdownScrollContent}
                showsVerticalScrollIndicator={true}
                persistentScrollbar={true}
                nestedScrollEnabled={true}
                keyboardShouldPersistTaps="handled"
                bounces={true}
              >
                {availableSessionTypes.map((type, index) => {
                  const info = getSessionInfo(type);
                  const typeLower = fastLowerTR(type);
                  const isCustomType = customSessionTypeSet.has(typeLower);
                  const isSelected =
                    selectedSessionType === type ||
                    activeSessionLower === typeLower ||
                    (type === 'Upper' && selectedSessionType === 'Üst Vücut') ||
                    (type === 'Üst Vücut' && selectedSessionType === 'Upper') ||
                    (type === 'Lower' && selectedSessionType === 'Alt Vücut') ||
                    (type === 'Alt Vücut' && selectedSessionType === 'Lower') ||
                    (type === 'Full Body' && selectedSessionType === 'Tam Vücut') ||
                    (type === 'Tam Vücut' && selectedSessionType === 'Full Body');
                  const isLast = index === availableSessionTypes.length - 1;

                  return (
                    <View key={`picker-${type}`}>
                      <View
                        style={[
                          styles.dropdownItemRow,
                          isSelected && styles.sessionPickerItemSelected,
                          !isLast && styles.dropdownItemBorder,
                        ]}
                      >
                        <TouchableOpacity
                          style={styles.dropdownItem}
                          onPress={() => {
                            if (type === 'Diğer') {
                              onOpenCustomSessionInput();
                              return;
                            }
                            onSelectSessionType(type);
                            onCloseSessionPicker();
                          }}
                          activeOpacity={0.65}
                        >
                          <View
                            style={[
                              styles.thumbnailWindowSmall,
                              isSelected && styles.thumbnailWindowSmallSelected,
                            ]}
                          />

                          <View style={styles.dropdownItemTextCol}>
                            <View style={styles.dropdownItemTitleRow}>
                              <Text
                                style={[
                                  styles.dropdownItemTitle,
                                  isSelected && styles.sessionPickerItemTitleSelected,
                                ]}
                                numberOfLines={1}
                              >
                                {info.name}
                              </Text>
                              {info.tag ? (
                                <View style={styles.dropdownItemTag}>
                                  <Text style={styles.dropdownItemTagText}>{info.tag}</Text>
                                </View>
                              ) : null}
                            </View>
                            <Text
                              style={[
                                styles.dropdownItemSubtitle,
                                isSelected && styles.sessionPickerItemSubtitleSelected,
                              ]}
                              numberOfLines={1}
                            >
                              {info.subtitle}
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.sessionPickerCheckCircle,
                              isSelected && styles.sessionPickerCheckCircleSelected,
                            ]}
                          >
                            {isSelected ? <Text style={styles.sessionPickerCheckMark}>✓</Text> : null}
                          </View>
                        </TouchableOpacity>

                        {isCustomType ? (
                          <TouchableOpacity
                            style={styles.customSessionEditBtn}
                            onPress={() => onOpenEditCustomSession(type, true)}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                            accessibilityLabel={`${type} özel seansını düzenle`}
                          >
                            <PencilEditIcon size={14} color="#C084FC" />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              <View style={styles.sessionPickerActions}>
                <TouchableOpacity
                  style={styles.sessionPickerCloseBtn}
                  onPress={onCloseSessionPicker}
                  activeOpacity={0.75}
                >
                  <Text style={styles.sessionPickerCloseBtnText}>Kapat</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}

      {/* Özel Seans Türünü Düzenleme / Silme Panosu */}
      {editingCustomSession !== null ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={onCloseEditCustomSession}
          statusBarTranslucent
        >
          <Pressable style={styles.sessionPickerModalBackdrop} onPress={onCloseEditCustomSession}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.editModalKav}
            >
              <Pressable style={styles.editModalCard} onPress={(e) => e.stopPropagation()}>
                <View style={styles.sessionPickerHeader}>
                  <Text style={styles.sessionPickerTitle}>Özel Seansı Düzenle</Text>
                  <Text style={styles.sessionPickerSubtitle}>
                    Seans türünün adını güncelleyebilir veya listeden silebilirsiniz
                  </Text>
                </View>

                <View style={styles.editModalBody}>
                  <Text style={styles.editModalLabel}>SEANS TÜRÜ ADI</Text>
                  <TextInput
                    style={[
                      styles.editModalInput,
                      editCustomSessionError ? styles.editModalInputError : null,
                    ]}
                    placeholder="Özel seans adı..."
                    placeholderTextColor="#64748B"
                    value={editCustomSessionInput}
                    onChangeText={onChangeEditCustomSessionInput}
                    maxLength={48}
                    returnKeyType="done"
                    onSubmitEditing={onSaveCustomSessionEdit}
                    autoFocus
                    selectTextOnFocus
                  />
                  {editCustomSessionError ? (
                    <Text style={styles.editModalErrorText}>{editCustomSessionError}</Text>
                  ) : null}

                  <View style={styles.editModalActionRow}>
                    <TouchableOpacity
                      style={styles.editModalDeleteBtn}
                      onPress={onDeleteFromEditModal}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.editModalDeleteText}>Sil</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.editModalSaveBtn,
                        !editCustomSessionInput.trim() && styles.dropdownCustomBtnDisabled,
                      ]}
                      onPress={onSaveCustomSessionEdit}
                      disabled={!editCustomSessionInput.trim()}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.editModalSaveText}>Kaydet</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Pressable>
            </KeyboardAvoidingView>
          </Pressable>
        </Modal>
      ) : null}

      {/* Aynı Günde Birden Fazla Antrenman Varsa Seçim Panosu */}
      {dayWorkoutPickerOpen ? (
        <Modal
          visible
          transparent
          animationType="fade"
          onRequestClose={onCloseDayWorkoutPicker}
          statusBarTranslucent
        >
          <Pressable style={styles.sessionPickerModalBackdrop} onPress={onCloseDayWorkoutPicker}>
            <Pressable style={styles.sessionPickerCard} onPress={(e) => e.stopPropagation()}>
              <View style={styles.sessionPickerHeader}>
                <Text style={styles.sessionPickerTitle}>Düzenlenecek Antrenmanı Seç</Text>
                <Text style={styles.sessionPickerSubtitle}>
                  {formatTrDate(activeLandingDate)} tarihinde birden fazla antrenman kaydı bulunuyor
                </Text>
              </View>

              <ScrollView
                style={styles.sessionPickerScroll}
                contentContainerStyle={styles.dropdownScrollContent}
                showsVerticalScrollIndicator={true}
              >
                {activeLandingDateWorkouts.map((w, index) => {
                  const info = getSessionInfo(w.session_type);
                  const totalSets = workoutSetCount(w.exercises || []);
                  const vol = workoutVolume(w.exercises || []);
                  const isLast = index === activeLandingDateWorkouts.length - 1;
                  const metaParts = [
                    `${w.exercises?.length || 0} Hareket`,
                    `${totalSets} Set`,
                  ];
                  if (vol > 0) metaParts.push(formatVolume(vol));
                  if (w.gym_name) metaParts.push(`📍 ${w.gym_name}`);

                  return (
                    <View
                      key={w.id}
                      style={[
                        styles.dropdownItemRow,
                        !isLast && styles.dropdownItemBorder,
                      ]}
                    >
                      <TouchableOpacity
                        style={styles.dropdownItem}
                        onPress={() => onSelectExistingWorkout(w)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.dropdownItemTextCol}>
                          <View style={styles.dropdownItemTitleRow}>
                            <Text style={styles.dropdownItemTitle} numberOfLines={1}>
                              {info.name}
                            </Text>
                            {info.tag ? (
                              <View style={styles.dropdownItemTag}>
                                <Text style={styles.dropdownItemTagText}>{info.tag}</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.dropdownItemSubtitle} numberOfLines={1}>
                            {metaParts.join(' · ')}
                          </Text>
                        </View>
                        <Text style={styles.dropdownItemArrow}>›</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </ScrollView>

              <View style={styles.sessionPickerActions}>
                <TouchableOpacity
                  style={styles.sessionPickerCloseBtn}
                  onPress={onCloseDayWorkoutPicker}
                  activeOpacity={0.75}
                >
                  <Text style={styles.sessionPickerCloseBtnText}>Vazgeç</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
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
  dropdownItemSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
  dropdownItemTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(168, 85, 247, 0.22)',
    borderWidth: 1.2,
    borderColor: '#C084FC',
  },
  dropdownItemTagText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#F5EEFF',
    letterSpacing: 0.3,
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
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.06)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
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
  sessionPickerModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  sessionPickerCard: {
    width: '100%',
    maxWidth: 370,
    maxHeight: 520,
    backgroundColor: '#0F1527',
    borderRadius: 18,
    borderWidth: 1.6,
    borderColor: 'rgba(168, 85, 247, 0.45)',
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 35,
  },
  sessionPickerHeader: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.07)',
    gap: 3,
  },
  sessionPickerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.07)',
  },
  sessionPickerHeaderTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  sessionPickerAddCustomBtn: {
    flexShrink: 0,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(168, 85, 247, 0.14)',
    borderWidth: 1.2,
    borderColor: 'rgba(192, 132, 252, 0.6)',
  },
  sessionPickerAddCustomBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  sessionPickerAddCustomBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#E9D5FF',
  },
  sessionPickerAddCustomBtnTextActive: {
    color: '#CBD5E1',
  },
  sessionPickerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.2,
  },
  sessionPickerSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
  },
  sessionPickerScroll: {
    maxHeight: 390,
  },
  sessionPickerItemSelected: {
    backgroundColor: 'rgba(168, 85, 247, 0.16)',
  },
  sessionPickerItemTitleSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sessionPickerItemSubtitleSelected: {
    color: '#C084FC',
  },
  sessionPickerCheckCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionPickerCheckCircleSelected: {
    borderColor: '#34D399',
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  sessionPickerCheckMark: {
    fontSize: 12,
    fontWeight: '900',
    color: '#34D399',
  },
  sessionPickerActions: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.07)',
  },
  sessionPickerCloseBtn: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionPickerCloseBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#94A3B8',
  },
  editModalKav: {
    width: '100%',
    alignItems: 'center',
  },
  editModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#0F1527',
    borderRadius: 18,
    borderWidth: 1.6,
    borderColor: 'rgba(168, 85, 247, 0.45)',
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 35,
  },
  editModalBody: {
    padding: 18,
    gap: 12,
  },
  editModalLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  editModalInput: {
    height: 44,
    backgroundColor: '#0A0D18',
    borderWidth: 1.4,
    borderColor: 'rgba(139, 92, 246, 0.4)',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  editModalInputError: {
    borderColor: '#EF4444',
  },
  editModalErrorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FCA5A5',
    marginTop: -4,
  },
  editModalActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  editModalSaveBtn: {
    flex: 1.3,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.6,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  editModalSaveText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#34D399',
    letterSpacing: 0.2,
  },
  editModalDeleteBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editModalDeleteText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FCA5A5',
  },
});
