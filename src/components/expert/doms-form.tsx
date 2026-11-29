import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import type {
  DetailedMuscleCatalogItem,
  DomsDailyEntry,
  DomsHistoryEntry,
  SaveDomsRequest,
} from '@/types/expert';
import {
  BoltIcon,
  CalendarMiniIcon,
  CheckIcon,
  CloseIcon,
  EditPencilIcon,
  HEALTH_C,
  HealthTipCard,
  INPUT_SEVERITY_COLORS,
  PlusIcon,
  ResetIcon,
  SeverityScalePicker,
  SeveritySegments,
  ShieldCheckIcon,
  TrashIcon,
  buildChangedDomsBatch,
  clampSeverity,
  computeHealthCounts,
  flattenDomsHistory,
  formatHealthDate,
  getBoardSeverityMeta,
  getLocalTodayIso,
} from './health-shared';

function DomsCupIcon({ color = HEALTH_C.roseLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.1}
        d="M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8zM6 1v3M10 1v3M14 1v3"
      />
    </Svg>
  );
}

function MuscleCrossIcon({ color, size = 15 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="9" strokeWidth={2.2} />
      <Path strokeLinecap="round" strokeWidth={2.2} d="M12 8v8M8 12h8" />
    </Svg>
  );
}

interface DomsHealthPaneProps {
  muscles: DetailedMuscleCatalogItem[];
  domsDaily?: Record<string, DomsDailyEntry[]>;
  isSavingBatch: boolean;
  isUpdatingEntry: boolean;
  onSaveBatch: (items: SaveDomsRequest[]) => Promise<void>;
  onUpdateEntry: (reportDate: string, muscleGroup: string, severity: number) => Promise<void>;
  onRequestDelete: (entry: DomsHistoryEntry, muscleLabel: string) => void;
  onValidationError: (title: string, message: string) => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function DomsHealthPane({
  muscles,
  domsDaily,
  isSavingBatch,
  isUpdatingEntry,
  onSaveBatch,
  onUpdateEntry,
  onRequestDelete,
  onValidationError,
  onToast,
}: DomsHealthPaneProps) {
  const todayIso = getLocalTodayIso();

  const history = useMemo(() => flattenDomsHistory(domsDaily), [domsDaily]);
  const todayEntries = useMemo(() => {
    const list = domsDaily?.[todayIso];
    return Array.isArray(list) ? list : [];
  }, [domsDaily, todayIso]);

  const todayEntryByMuscle = useMemo(() => {
    const map = new Map<string, DomsDailyEntry>();
    for (const entry of todayEntries) {
      if (entry?.muscle_group) {
        map.set(entry.muscle_group, entry);
      }
    }
    return map;
  }, [todayEntries]);

  const muscleLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of muscles) {
      map.set(m.id, m.label);
    }
    return map;
  }, [muscles]);

  const muscleGroups = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = ['Tümü'];
    for (const m of muscles) {
      const grp = String(m.ui_group ?? '').trim();
      if (grp && !seen.has(grp)) {
        seen.add(grp);
        list.push(grp);
      }
    }
    return list;
  }, [muscles]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [rawEditDraft, setEditDraft] = useState<DomsHistoryEntry | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string>('Tümü');

  // Bugünkü grid değerleri (server state güncellendiğinde temiz bir başlangıçla hizalanır)
  const [gridOverrides, setGridOverrides] = useState<Record<string, number>>({});

  const editDraft = useMemo(() => {
    if (!rawEditDraft) return null;
    const stillExists = history.some(
      (item) =>
        item.report_date === rawEditDraft.report_date &&
        item.muscle_group === rawEditDraft.muscle_group
    );
    return stillExists ? rawEditDraft : null;
  }, [rawEditDraft, history]);

  const resolveMuscleGridValue = (muscleId: string): number => {
    if (muscleId in gridOverrides) {
      return clampSeverity(gridOverrides[muscleId]);
    }
    return clampSeverity(todayEntryByMuscle.get(muscleId)?.severity ?? 0);
  };

  const hasDoms = history.length > 0;
  const { activeDomsCount: activeCount, recoveredDomsCount: recoveredCount } = useMemo(
    () => computeHealthCounts(history),
    [history]
  );
  const showForm = !hasDoms || showAddForm || editDraft !== null;

  const filteredMuscles = useMemo(() => {
    if (selectedGroup === 'Tümü') return muscles;
    return muscles.filter((m) => String(m.ui_group ?? '').trim() === selectedGroup);
  }, [muscles, selectedGroup]);

  const handleOpenAddForm = () => {
    setEditDraft(null);
    setGridOverrides({});
    setSelectedGroup('Tümü');
    setShowAddForm(true);
  };

  const handleOpenEdit = (item: DomsHistoryEntry) => {
    setShowAddForm(false);
    setEditDraft({ ...item });
  };

  const handleCancelForm = () => {
    setShowAddForm(false);
    setEditDraft(null);
    setGridOverrides({});
  };

  const handleClearGrid = () => {
    const cleared: Record<string, number> = {};
    for (const m of muscles) {
      cleared[m.id] = 0;
    }
    setGridOverrides(cleared);
    onToast('Kas ağrısı seviyeleri sıfırlandı.', 'success');
  };

  const handleSaveGrid = async () => {
    const itemsToSave = buildChangedDomsBatch(
      muscles,
      resolveMuscleGridValue,
      todayEntries
    );

    if (itemsToSave.length === 0) {
      onValidationError(
        'Kas Seçimi Gerekli',
        'Ağrı seviyesi belirlenen en az bir kas seçin.'
      );
      return;
    }

    try {
      await onSaveBatch(itemsToSave);
      setShowAddForm(false);
      setEditDraft(null);
      setGridOverrides({});
      onToast('Bugünkü kas ağrısı kayıtları güncellendi.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Kas ağrısı kayıtları güncellenemedi.';
      onToast(msg, 'error');
    }
  };

  const handleSaveEdit = async () => {
    if (!editDraft) return;
    try {
      await onUpdateEntry(
        editDraft.report_date,
        editDraft.muscle_group,
        clampSeverity(editDraft.severity)
      );
      setEditDraft(null);
      setShowAddForm(false);
      onToast('Kas ağrısı kaydı güncellendi.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Kas ağrısı kaydı güncellenemedi.';
      onToast(msg, 'error');
    }
  };

  // ─── Pano İçeriği (Hem tek başına hem formun altında kullanılır) ───
  const renderBoardCard = (standaloneBoard: boolean) => (
    <View style={styles.boardCard}>
      {/* Pano Üst Başlığı */}
      <View style={styles.boardHeader}>
        <View style={styles.boardTitleGroup}>
          <View style={styles.domsIconBox}>
            <DomsCupIcon color={HEALTH_C.roseLight} size={20} />
          </View>
          <View style={styles.boardTitleTextCol}>
            <Text style={styles.boardHeading}>Kas Ağrısı Panosu</Text>
            <Text style={styles.boardSub}>
              Kayıtlı kas ağrısı seviyelerin, toparlanma durumun ve geçmiş takibin
            </Text>
          </View>
        </View>

        <View style={styles.boardHeaderActions}>
          <View style={styles.countersRow}>
            <View style={styles.counterPillActive}>
              <View style={styles.counterDotRed} />
              <Text style={styles.counterTextRed}>{activeCount} Aktif Ağrı</Text>
            </View>
            {recoveredCount > 0 ? (
              <View style={styles.counterPillPassive}>
                <View style={styles.counterDotGreen} />
                <Text style={styles.counterTextGreen}>{recoveredCount} Toparlanan</Text>
              </View>
            ) : null}
          </View>

          {standaloneBoard ? (
            <TouchableOpacity
              style={styles.addHeaderBtn}
              onPress={handleOpenAddForm}
              activeOpacity={0.8}
            >
              <PlusIcon color="#FFFFFF" size={14} />
              <Text style={styles.addHeaderBtnText}>Ağrı Kaydet</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Kayıt Listesi veya Boş Durum */}
      {!hasDoms ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyShieldCircle}>
            <ShieldCheckIcon color={HEALTH_C.emeraldLight} size={26} />
          </View>
          <Text style={styles.emptyTitle}>Kayıtlı Kas Ağrısı Yok</Text>
          <Text style={styles.emptyDesc}>
            Şu anda sistemde bildirilmiş aktif bir gecikmiş kas ağrısı (DOMS) bulunmuyor.
            Yukarıdaki listeden antrenman sonrası hissettiğin kas ağrılarını kaydedebilirsin.
          </Text>
          <View style={styles.emptySafePill}>
            <Text style={styles.emptySafePillText}>Kaslar Toparlandı & Antrenmana Hazır</Text>
          </View>
        </View>
      ) : (
        <View style={styles.recordsList}>
          {history.map((item) => {
            const pain = clampSeverity(item.severity);
            const sevMeta = getBoardSeverityMeta(pain);
            const isActive = pain > 0;
            const isEditing =
              editDraft?.report_date === item.report_date &&
              editDraft?.muscle_group === item.muscle_group;
            const label = muscleLabelMap.get(item.muscle_group) || item.muscle_group;
            const rowBorderColor = isActive ? sevMeta.color : HEALTH_C.emerald;

            return (
              <View
                key={`${item.report_date}_${item.muscle_group}`}
                collapsable={false}
                style={[
                  styles.recordCard,
                  !isActive && styles.recordCardPassive,
                  isEditing && styles.recordCardEditing,
                ]}
              >
                <View
                  pointerEvents="none"
                  style={[styles.recordAccentBar, { backgroundColor: rowBorderColor }]}
                />
                {/* Kart Üst Satırı */}
                <View style={styles.recordTopRow}>
                  <View style={styles.recordMainCol}>
                    <View style={styles.recordTitleRow}>
                      <MuscleCrossIcon color={rowBorderColor} size={15} />
                      <Text style={styles.recordTitle} numberOfLines={1}>
                        {label}
                      </Text>
                    </View>
                    <View style={styles.recordDateRow}>
                      <CalendarMiniIcon color={HEALTH_C.cyan} size={12} />
                      <Text style={styles.recordDateText}>
                        Kayıt Günü: {formatHealthDate(item.report_date)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.recordBadgesCol}>
                    {isActive ? (
                      <View
                        style={[
                          styles.stateBadge,
                          {
                            backgroundColor: `${sevMeta.color}22`,
                            borderColor: `${sevMeta.color}66`,
                          },
                        ]}
                      >
                        <View style={[styles.stateDot, { backgroundColor: sevMeta.color }]} />
                        <Text style={[styles.stateBadgeText, { color: sevMeta.color }]}>
                          Aktif DOMS
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.stateBadgePassive}>
                        <View style={styles.stateDotGreen} />
                        <Text style={styles.stateBadgeTextGreen}>Toparlandı</Text>
                      </View>
                    )}

                    {isEditing ? (
                      <View style={styles.editingPill}>
                        <Text style={styles.editingPillText}>Düzenleniyor</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                {/* Kart Alt Satırı: Seviye + Aksiyonlar */}
                <View style={styles.recordFooter}>
                  <View
                    style={[
                      styles.severityPill,
                      {
                        backgroundColor: `${sevMeta.color}1C`,
                        borderColor: `${sevMeta.color}48`,
                      },
                    ]}
                  >
                    <Text style={[styles.severityPillText, { color: sevMeta.color }]}>
                      {pain}/5 · {sevMeta.short}
                    </Text>
                    <SeveritySegments level={pain} color={sevMeta.color} />
                  </View>

                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      style={styles.editRowBtn}
                      onPress={() => handleOpenEdit(item)}
                      activeOpacity={0.75}
                    >
                      <EditPencilIcon color={HEALTH_C.purpleLight} size={12} />
                      <Text style={styles.editRowBtnText}>Düzenle</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteRowBtn}
                      onPress={() => onRequestDelete(item, label)}
                      activeOpacity={0.75}
                    >
                      <TrashIcon color="#FB7185" size={12} />
                      <Text style={styles.deleteRowBtnText}>Sil</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Alt Bilgi Kartları */}
      <View style={styles.tipsCol}>
        <HealthTipCard
          tone="cyan"
          title="Kayıt Yönetimi"
          text="Ağrı tamamen geçtiğinde seviyeyi 0'a çekip toparlandı durumuna alabilir veya çöp kutusu butonuyla kaydı silebilirsin."
        />
        {standaloneBoard ? (
          <HealthTipCard
            tone="purple"
            title="Akıllı Hacim Dağılımı"
            text="Ağrı seviyesi 3 ve üzeri olan kaslar için sistem antrenman hacmini otomatik düşürür veya toparlanma süresi tanır."
          />
        ) : null}
      </View>
    </View>
  );

  // Durum 1: Kayıt var ve kullanıcı ekleme/düzenleme modunda değil -> Sadece Kas Ağrısı Panosu
  if (hasDoms && !showForm) {
    return <View style={styles.paneStack}>{renderBoardCard(true)}</View>;
  }

  // Durum 2: Form (Düzenleme veya Bugünkü Grid) + Altında Pano
  return (
    <View style={styles.paneStack}>
      <View style={styles.formCard}>
        {/* Form Başlığı */}
        <View style={styles.formHeaderRow}>
          <View style={styles.formHeaderLeft}>
            <View
              style={[
                styles.formIconBox,
                editDraft ? styles.formIconBoxEdit : styles.formIconBoxNew,
              ]}
            >
              {editDraft ? (
                <EditPencilIcon color="#C7D2FE" size={19} />
              ) : (
                <BoltIcon color={HEALTH_C.cyan} size={19} />
              )}
            </View>
            <View style={styles.formHeaderTextCol}>
              <Text style={styles.boardHeading}>
                {editDraft
                  ? 'Kas Ağrısı Kaydını Düzenle'
                  : hasDoms
                    ? 'Yeni Ağrı Bildirimi'
                    : 'Bugünkü Kas Ağrısı Kaydı'}
              </Text>
              <Text style={styles.boardSub}>
                {editDraft
                  ? 'Seçili kaydın günü korunur; yalnızca seviye güncellenir.'
                  : 'Sadece ağrı hissettiğin kasların seviyesini belirleyip kaydet.'}
              </Text>
            </View>
          </View>

          {!editDraft ? (
            <View style={[styles.modeBadge, styles.modeBadgeScale]}>
              <Text style={[styles.modeBadgeText, { color: HEALTH_C.cyan }]}>
                0–5 Skalası
              </Text>
            </View>
          ) : null}
        </View>

        {editDraft ? (
          /* ─── Tekil DOMS Kaydı Düzenleme Formu ─── */
          <View style={styles.editDraftBody}>
            <View style={styles.editDraftSummary}>
              <Text style={styles.editDraftMuscle}>
                {muscleLabelMap.get(editDraft.muscle_group) || editDraft.muscle_group} Kaydını Düzenle
              </Text>
              <Text style={styles.editDraftMeta}>
                Kayıt Günü:{' '}
                <Text style={styles.editDraftMetaStrong}>
                  {formatHealthDate(editDraft.report_date)}
                </Text>{' '}
                (Bu tarih sabittir)
              </Text>
            </View>

            <View style={styles.scaleCard}>
              <View style={styles.scaleCardHeader}>
                <View style={styles.scaleCardLabelRow}>
                  <BoltIcon color="#FBBF24" size={14} />
                  <Text style={styles.scaleCardLabel}>KAS AĞRISI SEVİYESİ</Text>
                </View>
                <View
                  style={[
                    styles.scaleScoreBadge,
                    {
                      borderColor: `${INPUT_SEVERITY_COLORS[clampSeverity(editDraft.severity)]}55`,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.scaleScoreText,
                      { color: INPUT_SEVERITY_COLORS[clampSeverity(editDraft.severity)] },
                    ]}
                  >
                    {clampSeverity(editDraft.severity)}/5 ·{' '}
                    {getBoardSeverityMeta(editDraft.severity).short}
                  </Text>
                </View>
              </View>

              <SeverityScalePicker
                value={editDraft.severity}
                onChange={(level) =>
                  setEditDraft((prev) => (prev ? { ...prev, severity: level } : prev))
                }
                variant="doms"
              />
            </View>

            {/* Düzenleme Aksiyonları: Sol - Gri Neon Çerçeveli Vazgeç, Sağ - Kaydı Güncelle */}
            <View style={styles.editActionsRow}>
              <TouchableOpacity
                style={styles.editCancelBtn}
                onPress={handleCancelForm}
                disabled={isUpdatingEntry}
                activeOpacity={0.78}
              >
                <CloseIcon color="#94A3B8" size={14} />
                <Text style={styles.editCancelBtnText}>Vazgeç</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.editPrimarySaveBtn, isUpdatingEntry && styles.btnDisabled]}
                onPress={handleSaveEdit}
                disabled={isUpdatingEntry}
                activeOpacity={0.8}
              >
                {isUpdatingEntry ? (
                  <ActivityIndicator size="small" color={HEALTH_C.emeraldLight} />
                ) : (
                  <CheckIcon color={HEALTH_C.emeraldLight} size={15} />
                )}
                <Text style={styles.primarySaveBtnText}>Kaydı Güncelle</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* ─── Bugünkü Kas Ağrısı Çoklu Kas Grid Formu ─── */
          <View style={styles.gridFormBody}>
            {/* Bölge Hızlı Filtre Çubuğu (Mobil kullanım kolaylığı) */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterChipsRow}
            >
              {muscleGroups.map((groupName) => {
                const isSelected = selectedGroup === groupName;
                const activeInGroup = muscles.filter((m) => {
                  const inGroup =
                    groupName === 'Tümü' || String(m.ui_group ?? '').trim() === groupName;
                  return inGroup && resolveMuscleGridValue(m.id) > 0;
                }).length;
                return (
                  <TouchableOpacity
                    key={groupName}
                    onPress={() => setSelectedGroup(groupName)}
                    style={[styles.filterChip, isSelected && styles.filterChipActive]}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.filterChipText, isSelected && styles.filterChipTextActive]}>
                      {activeInGroup > 0 ? `${groupName} (${activeInGroup})` : groupName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Kas Kartları Listesi */}
            <View style={styles.muscleGridList}>
              {filteredMuscles.map((muscle) => {
                const level = resolveMuscleGridValue(muscle.id);
                const isActive = level > 0;
                const scoreColor = INPUT_SEVERITY_COLORS[level] ?? '#10B981';
                const shortLabel = getBoardSeverityMeta(level).short;

                return (
                  <View
                    key={muscle.id}
                    style={[
                      styles.muscleCard,
                      isActive && {
                        borderColor: `${scoreColor}55`,
                        backgroundColor: 'rgba(139, 92, 246, 0.08)',
                      },
                    ]}
                  >
                    <View style={styles.muscleCardHead}>
                      <View style={styles.muscleNameWrap}>
                        <View
                          style={[
                            styles.muscleDot,
                            {
                              backgroundColor: isActive ? scoreColor : 'rgba(16, 185, 129, 0.45)',
                            },
                          ]}
                        />
                        <Text style={styles.muscleName} numberOfLines={1}>
                          {muscle.label}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.muscleScorePill,
                          { borderColor: `${scoreColor}55` },
                        ]}
                      >
                        <Text style={[styles.muscleScoreText, { color: scoreColor }]}>
                          {level}/5 · {shortLabel}
                        </Text>
                      </View>
                    </View>

                    <SeverityScalePicker
                      value={level}
                      onChange={(newVal) =>
                        setGridOverrides((prev) => ({
                          ...prev,
                          [muscle.id]: newVal,
                        }))
                      }
                      variant="doms"
                      compact
                    />
                  </View>
                );
              })}
            </View>

            {/* Grid Kaydet / Temizle / Panoya Dön Butonları */}
            <View style={styles.formActionsCol}>
              <TouchableOpacity
                style={[styles.primarySaveBtn, isSavingBatch && styles.btnDisabled]}
                onPress={handleSaveGrid}
                disabled={isSavingBatch}
                activeOpacity={0.8}
              >
                {isSavingBatch ? (
                  <ActivityIndicator size="small" color={HEALTH_C.emeraldLight} />
                ) : (
                  <CheckIcon color={HEALTH_C.emeraldLight} size={15} />
                )}
                <Text style={styles.primarySaveBtnText}>Bugünkü Ağrı Değerlerini Kaydet</Text>
              </TouchableOpacity>

              <View style={styles.secondaryActionsRow}>
                <TouchableOpacity
                  style={styles.clearBtn}
                  onPress={handleClearGrid}
                  activeOpacity={0.78}
                >
                  <ResetIcon color={HEALTH_C.dangerLight} size={14} />
                  <Text style={styles.clearBtnText}>Verileri Temizle</Text>
                </TouchableOpacity>

                {hasDoms ? (
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={handleCancelForm}
                    activeOpacity={0.78}
                  >
                    <CloseIcon color={HEALTH_C.purpleLight} size={14} />
                    <Text style={styles.cancelBtnText}>Panoya Dön</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>
        )}

        {/* Form İpuçları */}
        <View style={styles.tipsCol}>
          <HealthTipCard
            tone="purple"
            title="Akıllı Hacim Dağılımı"
            text="Ağrı seviyesi 3 ve üzeri olan kaslar için sistem antrenman hacmini otomatik düşürür veya toparlanma süresi tanır."
          />
          <HealthTipCard
            tone="cyan"
            title="Günlük Otomatik Eşleşme"
            text="Kayıt günü sistem tarafından belirlenir. Aynı kası aynı gün yeniden kaydederseniz mevcut günün kaydı güncellenir."
          />
        </View>
      </View>

      {/* Düzenleme modundayken ağrı panosu gizlenir; yalnızca düzenleme panosu gösterilir */}
      {!editDraft ? renderBoardCard(false) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  paneStack: {
    gap: 14,
  },
  boardCard: {
    backgroundColor: HEALTH_C.cardBg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: HEALTH_C.cardBorder,
    padding: 16,
  },
  formCard: {
    backgroundColor: HEALTH_C.cardBg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: HEALTH_C.cardBorder,
    padding: 16,
  },
  boardHeader: {
    gap: 12,
    paddingBottom: 14,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(108, 99, 255, 0.14)',
  },
  boardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  domsIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(244, 63, 94, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardTitleTextCol: {
    flex: 1,
  },
  boardHeading: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  boardSub: {
    fontSize: 12,
    color: HEALTH_C.textSecondary,
    lineHeight: 17,
    marginTop: 2,
  },
  boardHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  countersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  counterPillActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  counterDotRed: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  counterTextRed: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FF6B81',
  },
  counterPillPassive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
  },
  counterDotGreen: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  counterTextGreen: {
    fontSize: 11,
    fontWeight: '800',
    color: '#34D399',
  },
  addHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#7C3AED',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.45)',
  },
  addHeaderBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // ─── Boş Durum ───
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 14,
    backgroundColor: HEALTH_C.cardInner,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  emptyShieldCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1.2,
    borderColor: 'rgba(52, 211, 153, 0.40)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 12.5,
    color: HEALTH_C.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 12,
  },
  emptySafePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
  },
  emptySafePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: HEALTH_C.emeraldLight,
  },

  // ─── Pano Kart Listesi ───
  recordsList: {
    gap: 10,
  },
  recordCard: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: HEALTH_C.cardRow,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(108, 99, 255, 0.18)',
    padding: 13,
    paddingLeft: 16,
  },
  recordAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  recordCardPassive: {
    borderColor: 'rgba(16, 185, 129, 0.24)',
  },
  recordCardEditing: {
    borderColor: '#8B5CF6',
    backgroundColor: 'rgba(108, 99, 255, 0.12)',
  },
  recordTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  recordMainCol: {
    flex: 1,
    minWidth: 0,
  },
  recordTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  recordTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  recordDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
  },
  recordDateText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  recordBadgesCol: {
    alignItems: 'flex-end',
    gap: 5,
  },
  stateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  stateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stateBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  stateBadgePassive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.40)',
  },
  stateDotGreen: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  stateBadgeTextGreen: {
    fontSize: 10.5,
    fontWeight: '800',
    color: HEALTH_C.emeraldLight,
  },
  editingPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: 'rgba(139, 92, 246, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.5)',
  },
  editingPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#E9D5FF',
  },
  recordFooter: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(108, 99, 255, 0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  severityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  severityPillText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  editRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.35)',
  },
  editRowBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: HEALTH_C.purpleLight,
  },
  deleteRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.34)',
  },
  deleteRowBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FB7185',
  },

  // ─── Form Stilleri ───
  formHeaderRow: {
    gap: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(108, 99, 255, 0.14)',
  },
  formHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  formIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formIconBoxNew: {
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderColor: 'rgba(56, 189, 248, 0.40)',
  },
  formIconBoxEdit: {
    backgroundColor: 'rgba(108, 99, 255, 0.24)',
    borderColor: 'rgba(129, 140, 248, 0.50)',
  },
  formHeaderTextCol: {
    flex: 1,
  },
  modeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  modeBadgeScale: {
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderColor: 'rgba(56, 189, 248, 0.38)',
  },
  modeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  editDraftBody: {
    marginTop: 14,
    gap: 14,
  },
  editDraftSummary: {
    gap: 4,
  },
  editDraftMuscle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  editDraftMeta: {
    fontSize: 12,
    color: HEALTH_C.textSecondary,
  },
  editDraftMetaStrong: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  scaleCard: {
    backgroundColor: HEALTH_C.cardInner,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 13,
    gap: 12,
  },
  scaleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  scaleCardLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  scaleCardLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  scaleScoreBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  scaleScoreText: {
    fontSize: 11.5,
    fontWeight: '800',
  },

  // ─── Multi-Muscle Grid Stilleri ───
  gridFormBody: {
    marginTop: 14,
    gap: 12,
  },
  filterChipsRow: {
    gap: 7,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  filterChipActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderColor: '#A78BFA',
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: HEALTH_C.textMuted,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  muscleGridList: {
    gap: 9,
  },
  muscleCard: {
    backgroundColor: HEALTH_C.cardInner,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    padding: 12,
    gap: 9,
  },
  muscleCardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  muscleNameWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minWidth: 0,
  },
  muscleDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  muscleName: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  muscleScorePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  muscleScoreText: {
    fontSize: 11,
    fontWeight: '800',
  },

  // ─── Kaydet / Temizle / Vazgeç Butonları (Web ile Birebir Renk Kodları) ───
  editActionsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    marginTop: 4,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(108, 99, 255, 0.14)',
  },
  editPrimarySaveBtn: {
    flex: 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11.5,
    paddingHorizontal: 12,
    borderRadius: 13,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1.2,
    borderColor: 'rgba(16, 185, 129, 0.42)',
  },
  editCancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11.5,
    paddingHorizontal: 12,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  editCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
  },
  formActionsCol: {
    gap: 10,
    marginTop: 4,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(108, 99, 255, 0.14)',
  },
  primarySaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 11,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1.2,
    borderColor: 'rgba(16, 185, 129, 0.42)',
  },
  primarySaveBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#6EE7B7',
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  clearBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10.5,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: HEALTH_C.dangerBg,
    borderWidth: 1,
    borderColor: HEALTH_C.dangerBorder,
  },
  clearBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: HEALTH_C.dangerLight,
  },
  cancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10.5,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: HEALTH_C.purpleBg,
    borderWidth: 1,
    borderColor: HEALTH_C.purpleBorder,
  },
  cancelBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: HEALTH_C.purpleLight,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  tipsCol: {
    gap: 8,
    marginTop: 14,
  },
});
