import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { ModernSwitch } from '@/components/ui/modern-switch';
import type { InjuryRecord, SaveInjuryRequest } from '@/types/expert';
import {
  BoltIcon,
  CalendarMiniIcon,
  CheckIcon,
  CloseIcon,
  EditPencilIcon,
  HEALTH_C,
  HealthTipCard,
  INJURY_TYPE_META,
  INPUT_SEVERITY_COLORS,
  InjuryTypeIcon,
  MessageNoteIcon,
  PlusIcon,
  ResetIcon,
  SeverityScalePicker,
  SeveritySegments,
  ShieldCheckIcon,
  ShieldIcon,
  TrashIcon,
  clampSeverity,
  formatHealthDate,
  getBoardSeverityMeta,
  getInjuryTypeMeta,
  getLocalTodayIso,
} from './health-shared';

const DEFAULT_INJURY_AREAS = [
  'Omuz',
  'Dirsek',
  'Bilek',
  'El',
  'Boyun',
  'Bel',
  'Kalça',
  'Diz',
  'Ayak bileği',
  'Göğüs',
  'Sırt',
  'Biceps',
  'Triceps',
  'Quadriceps',
  'Hamstring',
  'Gluteus',
  'Calf',
];

function TargetCrossIcon({ color = HEALTH_C.purpleLight, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="10" strokeWidth={2.2} />
      <Path strokeLinecap="round" strokeWidth={2.2} d="M12 8v8M8 12h8" />
    </Svg>
  );
}

function ChevronDownIcon({ color = HEALTH_C.purpleLight, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.3} d="M6 9l6 6 6-6" />
    </Svg>
  );
}

function PlusCircleIcon({ color = HEALTH_C.cyan, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Circle cx="12" cy="12" r="9" strokeWidth={2.1} />
      <Path strokeLinecap="round" strokeWidth={2.2} d="M12 9v6M9 12h6" />
    </Svg>
  );
}

function DocNotesIcon({ color = '#A78BFA', size = 14 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.2}
        d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"
      />
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M14 2v6h6M16 13H8M16 17H8" />
    </Svg>
  );
}

interface InjuryDraft {
  id?: string;
  area: string;
  injury_type: string;
  severity: number;
  is_active: boolean;
  started_on?: string | null;
  notes: string;
}

function buildDefaultDraft(defaultArea: string): InjuryDraft {
  return {
    area: defaultArea,
    injury_type: 'other',
    severity: 0,
    is_active: true,
    notes: '',
  };
}

interface InjuriesHealthPaneProps {
  injuries?: InjuryRecord[];
  injuryAreas?: string[];
  injuryTypes?: Record<string, string>;
  isSubmitting: boolean;
  onCreateInjury: (payload: SaveInjuryRequest) => Promise<void>;
  onUpdateInjury: (injuryId: string, payload: SaveInjuryRequest) => Promise<void>;
  onRequestDelete: (item: InjuryRecord, typeLabel: string) => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function InjuriesHealthPane({
  injuries,
  injuryAreas,
  injuryTypes,
  isSubmitting,
  onCreateInjury,
  onUpdateInjury,
  onRequestDelete,
  onToast,
}: InjuriesHealthPaneProps) {
  const availableAreas = useMemo(
    () => (injuryAreas && injuryAreas.length > 0 ? injuryAreas : DEFAULT_INJURY_AREAS),
    [injuryAreas]
  );

  const availableTypes = useMemo(() => {
    const entries =
      injuryTypes && Object.keys(injuryTypes).length > 0
        ? Object.entries(injuryTypes)
        : Object.values(INJURY_TYPE_META).map((m) => [m.id, m.label] as [string, string]);
    return entries.map(([id, label]) => getInjuryTypeMeta(id, { [id]: label }));
  }, [injuryTypes]);

  const items = useMemo(
    () => (Array.isArray(injuries) ? injuries.slice().reverse() : []),
    [injuries]
  );

  const defaultArea = availableAreas[0] || 'Omuz';
  const [rawDraft, setDraft] = useState<InjuryDraft | null>(null);
  const [areaModalVisible, setAreaModalVisible] = useState(false);
  const [areaQuery, setAreaQuery] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const draft = useMemo(() => {
    if (!rawDraft?.id) return rawDraft;
    const stillExists = items.some((item) => item.id === rawDraft.id);
    return stillExists ? rawDraft : null;
  }, [rawDraft, items]);

  const hasInjuries = items.length > 0;
  const showForm = !hasInjuries || draft !== null;
  const formDraft = draft ?? buildDefaultDraft(defaultArea);

  const activeCount = items.filter((item) => item.is_active !== false).length;
  const recoveredCount = items.length - activeCount;
  const todayIso = getLocalTodayIso();

  const filteredAreas = useMemo(() => {
    const q = areaQuery.trim().toLocaleLowerCase('tr-TR');
    if (!q) return availableAreas;
    return availableAreas.filter((area) => area.toLocaleLowerCase('tr-TR').includes(q));
  }, [availableAreas, areaQuery]);

  const handleStartAdd = () => {
    setDraft(buildDefaultDraft(defaultArea));
  };

  const handleStartEdit = (item: InjuryRecord) => {
    setDraft({
      id: item.id,
      area: item.area || defaultArea,
      injury_type: item.injury_type || 'other',
      severity: clampSeverity(item.severity),
      is_active: item.is_active !== false,
      started_on: item.started_on,
      notes: item.notes ? String(item.notes) : '',
    });
  };

  const handleCancelForm = () => {
    setDraft(null);
  };

  const handleClearForm = () => {
    setDraft(buildDefaultDraft(defaultArea));
    onToast('Sakatlık formu sıfırlandı.', 'success');
  };

  const handleSaveForm = async () => {
    const payload: SaveInjuryRequest = {
      area: formDraft.area || defaultArea,
      injury_type: formDraft.injury_type || 'other',
      severity: clampSeverity(formDraft.severity),
      is_active: formDraft.id ? formDraft.is_active : true,
      notes: formDraft.notes.trim(),
    };

    try {
      if (formDraft.id) {
        await onUpdateInjury(formDraft.id, payload);
        onToast('Sakatlık kaydı güncellendi.', 'success');
      } else {
        await onCreateInjury(payload);
        onToast('Sakatlık kaydı eklendi (aktif).', 'success');
      }
      setDraft(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sakatlık kaydı kaydedilemedi.';
      onToast(msg, 'error');
    }
  };

  const handleToggleActive = async (item: InjuryRecord, nextActive: boolean) => {
    if (togglingId === item.id) return;
    setTogglingId(item.id);
    try {
      await onUpdateInjury(item.id, {
        area: item.area,
        injury_type: item.injury_type,
        severity: clampSeverity(item.severity),
        is_active: nextActive,
        notes: item.notes || '',
      });
      if (draft?.id === item.id) {
        setDraft((prev) => (prev ? { ...prev, is_active: nextActive } : prev));
      }
      onToast(
        nextActive ? 'Sakatlık kaydı aktifleştirildi.' : 'Sakatlık kaydı pasife alındı.',
        'success'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Durum güncellenemedi.';
      onToast(msg, 'error');
    } finally {
      setTogglingId(null);
    }
  };

  // ─── Pano Kartı (Standalone veya Formun Altında) ───
  const renderBoardCard = (standaloneBoard: boolean) => (
    <View style={styles.boardCard}>
      <View style={styles.boardHeader}>
        <View style={styles.boardTitleGroup}>
          <View
            style={[
              styles.shieldIconBox,
              standaloneBoard ? styles.shieldBoxCrimson : styles.shieldBoxPurple,
            ]}
          >
            <ShieldIcon
              color={standaloneBoard ? HEALTH_C.roseLight : HEALTH_C.purpleLight}
              size={20}
            />
          </View>
          <View style={styles.boardTitleTextCol}>
            <Text style={styles.boardHeading}>
              {standaloneBoard ? 'Sakatlık ve Kısıt Panosu' : 'Sakatlık Kayıtları'}
            </Text>
            <Text style={styles.boardSub}>
              {standaloneBoard
                ? 'Kayıtlı sakatlıkların, toparlanma durumun ve hareket kısıtlarının anlık listesi'
                : 'Aktif ve pasif kayıtların, toparlanma durumun ve kısıtların burada listelenir'}
            </Text>
          </View>
        </View>

        <View style={styles.boardHeaderActions}>
          <View style={styles.countersRow}>
            <View style={styles.counterPillActive}>
              <View style={styles.counterDotRed} />
              <Text style={styles.counterTextRed}>{activeCount} Aktif Kısıt</Text>
            </View>
            {recoveredCount > 0 ? (
              <View style={styles.counterPillPassive}>
                <View style={styles.counterDotGreen} />
                <Text style={styles.counterTextGreen}>{recoveredCount} İyileşen</Text>
              </View>
            ) : null}
          </View>

          {standaloneBoard ? (
            <TouchableOpacity
              style={styles.addHeaderBtn}
              onPress={handleStartAdd}
              activeOpacity={0.8}
            >
              <PlusIcon color="#FFFFFF" size={14} />
              <Text style={styles.addHeaderBtnText}>Sakatlık Ekle</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {!hasInjuries ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyShieldCircle}>
            <ShieldCheckIcon color={HEALTH_C.purpleLight} size={26} />
          </View>
          <Text style={styles.emptyTitle}>Kayıtlı Sakatlık veya Kısıt Yok</Text>
          <Text style={styles.emptyDesc}>
            Şu anda sistemde bildirilmiş aktif bir sakatlık veya antrenman kısıtı bulunmuyor.
            Yukarıdaki formu kullanarak herhangi bir ağrı ya da hassasiyeti bildirebilirsin.
          </Text>
          <View style={styles.emptySafePill}>
            <Text style={styles.emptySafePillText}>Antrenman Planı Tam Kapasitede</Text>
          </View>
        </View>
      ) : (
        <View style={styles.recordsList}>
          {items.map((item) => {
            const isActive = item.is_active !== false;
            const severity = clampSeverity(item.severity);
            const sevMeta = getBoardSeverityMeta(severity);
            const isEditing = draft?.id === item.id;
            const typeMeta = getInjuryTypeMeta(item.injury_type, injuryTypes);
            const rowBorderColor = isActive ? sevMeta.color : HEALTH_C.emerald;
            const isToggling = togglingId === item.id;

            return (
              <View
                key={item.id}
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
                      <TargetCrossIcon color={rowBorderColor} size={15} />
                      <Text style={styles.recordTitle} numberOfLines={1}>
                        {item.area}
                      </Text>
                      <View
                        style={[
                          styles.typePill,
                          { backgroundColor: typeMeta.bg, borderColor: typeMeta.border },
                        ]}
                      >
                        <Text style={[styles.typePillText, { color: typeMeta.color }]}>
                          {typeMeta.label}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.recordDateRow}>
                      <CalendarMiniIcon color={HEALTH_C.cyan} size={12} />
                      <Text style={styles.recordDateText}>
                        {item.started_on
                          ? `Aktivasyon: ${formatHealthDate(item.started_on)}`
                          : 'Kayıtlı'}
                      </Text>
                    </View>
                  </View>

                  {isEditing ? (
                    <View style={styles.editingPill}>
                      <Text style={styles.editingPillText}>Düzenleniyor</Text>
                    </View>
                  ) : null}
                </View>

                {/* Şiddet Göstergesi */}
                <View
                  style={[
                    styles.severityPill,
                    {
                      alignSelf: 'flex-start',
                      marginTop: 10,
                      backgroundColor: `${sevMeta.color}1C`,
                      borderColor: `${sevMeta.color}48`,
                    },
                  ]}
                >
                  <Text style={[styles.severityPillText, { color: sevMeta.color }]}>
                    {severity}/5 · {sevMeta.injuryShort}
                  </Text>
                  <SeveritySegments level={severity} color={sevMeta.color} />
                </View>

                {/* Klinik / Kişisel Not Balonu */}
                {item.notes ? (
                  <View style={styles.notesBubble}>
                    <MessageNoteIcon color={HEALTH_C.purpleLight} size={13} />
                    <Text style={styles.notesBubbleText}>{item.notes}</Text>
                  </View>
                ) : null}

                {/* Alt Kontrol Satırı: Aktif/Pasif Switch + Düzenle / Sil */}
                <View style={styles.recordFooter}>
                  <View style={styles.switchContainer}>
                    <ModernSwitch
                      value={isActive}
                      onValueChange={(nextVal) => handleToggleActive(item, nextVal)}
                      disabled={isToggling}
                      activeColor="#EF4444"
                      activeTrackBg="rgba(239, 68, 68, 0.22)"
                      activeBorderColor="rgba(239, 68, 68, 0.60)"
                      activeThumbColor="#FFFFFF"
                      inactiveColor="#10B981"
                      inactiveTrackBg="rgba(16, 185, 129, 0.20)"
                      inactiveBorderColor="rgba(16, 185, 129, 0.55)"
                      inactiveThumbColor="#FFFFFF"
                    />
                    <Text
                      style={[
                        styles.switchStatusText,
                        { color: isActive ? '#FB7185' : HEALTH_C.emeraldLight },
                      ]}
                    >
                      {isActive ? 'Hâlen Aktif' : 'İyileşti (Pasif)'}
                    </Text>
                  </View>

                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      style={styles.editRowBtn}
                      onPress={() => handleStartEdit(item)}
                      activeOpacity={0.75}
                    >
                      <EditPencilIcon color={HEALTH_C.purpleLight} size={12} />
                      <Text style={styles.editRowBtnText}>Düzenle</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteRowBtn}
                      onPress={() => onRequestDelete(item, typeMeta.label)}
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

      <View style={styles.tipsCol}>
        <HealthTipCard
          tone="cyan"
          title="Kayıt Yönetimi"
          text='Sakatlık iyileştiğinde satırdaki anahtarı kapatıp yeşil "İyileşti" durumuna alabilir, nüksettiğinde tekrar tek tıkla kırmızı uyarıya çevirebilirsin.'
        />
        <HealthTipCard
          tone="purple"
          title="Otomatik Planlama"
          text="Yeni sakatlıklar aktif kaydedilir ve ilgili kas/eklemi zorlayan hareketler uzman taslağında otomatik filtrelenir veya alternatiflenir."
        />
      </View>
    </View>
  );

  // Durum 1: Kayıt var ve ekleme/düzenleme modunda değil -> Sadece Sakatlık ve Kısıt Panosu
  if (hasInjuries && !showForm) {
    return <View style={styles.paneStack}>{renderBoardCard(true)}</View>;
  }

  // Durum 2: Form + Pano
  const formTitle = formDraft.id
    ? 'Sakatlık Kaydını Düzenle'
    : hasInjuries
      ? 'Yeni Sakatlık / Kısıt Ekle'
      : 'Ağrı ve Geçici Kısıt Ekle';
  const formBadge = hasInjuries ? 'Yeni Kayıt' : 'Kişisel Bildirim';
  const activeSev = clampSeverity(formDraft.severity);
  const sevColor = INPUT_SEVERITY_COLORS[activeSev] ?? '#10B981';

  return (
    <View style={styles.paneStack}>
      <View style={styles.formCard}>
        {/* Form Başlık */}
        <View style={styles.formHeaderRow}>
          <View style={styles.formHeaderLeft}>
            <View
              style={[
                styles.formIconBox,
                formDraft.id ? styles.formIconBoxEdit : styles.formIconBoxNew,
              ]}
            >
              {formDraft.id ? (
                <EditPencilIcon color="#C7D2FE" size={19} />
              ) : (
                <PlusCircleIcon color={HEALTH_C.cyan} size={19} />
              )}
            </View>
            <View style={styles.formHeaderTextCol}>
              <Text style={styles.boardHeading}>{formTitle}</Text>
              <Text style={styles.boardSub}>
                Uzman sisteminin egzersiz taslağını güvenle optimize etmesi için durumu kaydet
              </Text>
            </View>
          </View>

          {!formDraft.id ? (
            <View style={[styles.modeBadge, styles.modeBadgeInfo]}>
              <Text style={[styles.modeBadgeText, { color: HEALTH_C.cyan }]}>
                {formBadge}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.formBody}>
          {/* 1. HEDEF BÖLGE / KAS SEÇİCİ */}
          <View style={styles.fieldGroup}>
            <View style={styles.fieldLabelRow}>
              <TargetCrossIcon color={HEALTH_C.purpleLight} size={13} />
              <Text style={styles.fieldLabelText}>HEDEF BÖLGE / KAS</Text>
            </View>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => {
                setAreaQuery('');
                setAreaModalVisible(true);
              }}
              activeOpacity={0.78}
            >
              <View style={styles.dropdownTriggerLeft}>
                <View style={styles.dropdownIconBox}>
                  <TargetCrossIcon color={HEALTH_C.purpleLight} size={15} />
                </View>
                <Text style={styles.dropdownTriggerValue}>{formDraft.area}</Text>
              </View>
              <ChevronDownIcon color={HEALTH_C.purpleLight} size={17} />
            </TouchableOpacity>
          </View>

          {/* 2. SAKATLIK / KISIT TÜRÜ SEÇİM KARTLARI (Mobil 2 sütunlu hızlı dokunma) */}
          <View style={styles.fieldGroup}>
            <View style={styles.fieldLabelRow}>
              <ShieldIcon color={HEALTH_C.purpleLight} size={13} />
              <Text style={styles.fieldLabelText}>SAKATLIK / KISIT TÜRÜ</Text>
            </View>
            <View style={styles.typeGrid}>
              {availableTypes.map((typeOption) => {
                const isSelected = formDraft.injury_type === typeOption.id;
                return (
                  <TouchableOpacity
                    key={typeOption.id}
                    style={[
                      styles.typeOptionChip,
                      isSelected && {
                        backgroundColor: typeOption.bg,
                        borderColor: typeOption.border,
                      },
                    ]}
                    onPress={() =>
                      setDraft({
                        ...formDraft,
                        injury_type: typeOption.id,
                      })
                    }
                    activeOpacity={0.78}
                  >
                    <InjuryTypeIcon
                      type={typeOption.id}
                      color={isSelected ? typeOption.color : HEALTH_C.textMuted}
                      size={15}
                    />
                    <Text
                      style={[
                        styles.typeOptionText,
                        isSelected && { color: '#FFFFFF', fontWeight: '800' },
                      ]}
                      numberOfLines={1}
                    >
                      {typeOption.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 3. ETKİLENME SEVİYESİ (0–5 Skalası) */}
          <View style={styles.scaleCard}>
            <View style={styles.scaleCardHeader}>
              <View style={styles.scaleCardLabelRow}>
                <BoltIcon color="#FBBF24" size={14} />
                <Text style={styles.scaleCardLabel}>ETKİLENME SEVİYESİ</Text>
              </View>
              <View style={[styles.scaleScoreBadge, { borderColor: `${sevColor}55` }]}>
                <Text style={[styles.scaleScoreText, { color: sevColor }]}>
                  {activeSev}/5 · {getBoardSeverityMeta(activeSev).injuryShort}
                </Text>
              </View>
            </View>

            <SeverityScalePicker
              value={activeSev}
              onChange={(level) =>
                setDraft({
                  ...formDraft,
                  severity: level,
                })
              }
              variant="injury"
            />
          </View>

          {/* 4. KAYIT TARİHİ BİLGİSİ */}
          <View style={styles.dateMetaLine}>
            <CalendarMiniIcon color={HEALTH_C.cyan} size={13} />
            <Text style={styles.dateMetaLabel}>
              Kayıt Tarihi:{' '}
              <Text style={styles.dateMetaValue}>
                {formatHealthDate(formDraft.started_on || todayIso)}
              </Text>
            </Text>
          </View>

          {/* 5. KLİNİK / KİŞİSEL NOTLAR */}
          <View style={styles.fieldGroup}>
            <View style={styles.notesLabelHeader}>
              <View style={styles.fieldLabelRow}>
                <DocNotesIcon color="#A78BFA" size={13} />
                <Text style={styles.fieldLabelText}>KLİNİK / KİŞİSEL NOTLAR · İSTEĞE BAĞLI</Text>
              </View>
              <Text style={styles.notesCounter}>{formDraft.notes.length}/500</Text>
            </View>
            <TextInput
              style={styles.notesInput}
              value={formDraft.notes}
              onChangeText={(text) =>
                setDraft({
                  ...formDraft,
                  notes: text.slice(0, 500),
                })
              }
              placeholder="Örn. belirli açılarda batma, dambıl pres sırasında omuz önünde hassasiyet hissediyorum"
              placeholderTextColor={HEALTH_C.textDim}
              multiline
              maxLength={500}
              textAlignVertical="top"
            />
          </View>

          {/* 6. KAYDET / TEMİZLE / VAZGEÇ */}
          {formDraft.id ? (
            <View style={styles.editActionsRow}>
              <TouchableOpacity
                style={styles.editCancelBtn}
                onPress={handleCancelForm}
                disabled={isSubmitting}
                activeOpacity={0.78}
              >
                <CloseIcon color="#94A3B8" size={14} />
                <Text style={styles.editCancelBtnText}>Vazgeç</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.editPrimarySaveBtn, isSubmitting && styles.btnDisabled]}
                onPress={handleSaveForm}
                disabled={isSubmitting}
                activeOpacity={0.8}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={HEALTH_C.emeraldLight} />
                ) : (
                  <CheckIcon color={HEALTH_C.emeraldLight} size={15} />
                )}
                <Text style={styles.primarySaveBtnText}>Kaydı Güncelle</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.formActionsCol}>
              <TouchableOpacity
                style={[styles.primarySaveBtn, isSubmitting && styles.btnDisabled]}
                onPress={handleSaveForm}
                disabled={isSubmitting}
                activeOpacity={0.8}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={HEALTH_C.emeraldLight} />
                ) : (
                  <CheckIcon color={HEALTH_C.emeraldLight} size={15} />
                )}
                <Text style={styles.primarySaveBtnText}>Sakatlık Kaydet</Text>
              </TouchableOpacity>

              <View style={styles.secondaryActionsRow}>
                <TouchableOpacity
                  style={styles.clearBtn}
                  onPress={handleClearForm}
                  activeOpacity={0.78}
                >
                  <ResetIcon color={HEALTH_C.dangerLight} size={14} />
                  <Text style={styles.clearBtnText}>Temizle</Text>
                </TouchableOpacity>

                {hasInjuries ? (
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
          )}

          {/* 7. GÜVENLİK UYARISI */}
          <HealthTipCard
            tone="danger"
            title="Güvenlik Uyarısı"
            text="Keskin, batıcı veya şiddetli ağrılarda egzersizi derhal durdurunuz ve bir fizyoterapist / hekime danışınız."
          />
        </View>
      </View>

      {/* Düzenleme modundayken sakatlık panosu gizlenir; yalnızca düzenleme panosu gösterilir */}
      {!formDraft.id ? renderBoardCard(false) : null}

      {/* Bölge Seçim Modalı */}
      <Modal
        visible={areaModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setAreaModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setAreaModalVisible(false)}
        >
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleGroup}>
                <TargetCrossIcon color={HEALTH_C.purpleLight} size={18} />
                <Text style={styles.modalTitle}>Hedef Bölge / Kas Seç</Text>
              </View>
              <TouchableOpacity
                onPress={() => setAreaModalVisible(false)}
                style={styles.modalCloseBtn}
                activeOpacity={0.75}
              >
                <CloseIcon color={HEALTH_C.textMuted} size={16} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalSearchInput}
              value={areaQuery}
              onChangeText={setAreaQuery}
              placeholder="Bölge ara... (Örn. Omuz, Diz, Bel)"
              placeholderTextColor={HEALTH_C.textDim}
              autoCorrect={false}
            />

            <ScrollView
              style={styles.modalListScroll}
              contentContainerStyle={styles.modalAreasGrid}
              keyboardShouldPersistTaps="handled"
            >
              {filteredAreas.map((areaName) => {
                const isSelected = areaName === formDraft.area;
                return (
                  <TouchableOpacity
                    key={areaName}
                    style={[styles.areaOptionChip, isSelected && styles.areaOptionChipActive]}
                    onPress={() => {
                      setDraft({
                        ...formDraft,
                        area: areaName,
                      });
                      setAreaModalVisible(false);
                    }}
                    activeOpacity={0.75}
                  >
                    <View
                      style={[
                        styles.areaOptionDot,
                        isSelected && { backgroundColor: HEALTH_C.purpleLight },
                      ]}
                    />
                    <Text
                      style={[styles.areaOptionText, isSelected && styles.areaOptionTextActive]}
                      numberOfLines={1}
                    >
                      {areaName}
                    </Text>
                    {isSelected ? <CheckIcon color={HEALTH_C.purpleLight} size={13} /> : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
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
  shieldIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldBoxCrimson: {
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    borderColor: 'rgba(244, 63, 94, 0.44)',
  },
  shieldBoxPurple: {
    backgroundColor: 'rgba(108, 99, 255, 0.18)',
    borderColor: 'rgba(108, 99, 255, 0.38)',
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
    backgroundColor: 'rgba(139, 92, 246, 0.16)',
    borderWidth: 1.2,
    borderColor: 'rgba(167, 139, 250, 0.40)',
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

  // ─── Sakatlık Kartları ───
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
    gap: 8,
  },
  recordMainCol: {
    flex: 1,
    minWidth: 0,
  },
  recordTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  recordTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  typePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  typePillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  recordDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  recordDateText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#E2E8F0',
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
  notesBubble: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.22)',
  },
  notesBubbleText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: '#F1F5F9',
    fontWeight: '500',
  },
  recordFooter: {
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(108, 99, 255, 0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.60)',
    borderWidth: 1,
    borderColor: 'rgba(108, 99, 255, 0.22)',
  },
  switchStatusText: {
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
  modeBadgeInfo: {
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderColor: 'rgba(56, 189, 248, 0.38)',
  },
  modeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  formBody: {
    marginTop: 14,
    gap: 14,
  },
  fieldGroup: {
    gap: 7,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fieldLabelText: {
    fontSize: 11,
    fontWeight: '800',
    color: HEALTH_C.textSecondary,
    letterSpacing: 0.4,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: HEALTH_C.cardInner,
    borderWidth: 1.2,
    borderColor: 'rgba(139, 92, 246, 0.38)',
  },
  dropdownTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropdownIconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: HEALTH_C.purpleBg,
    borderWidth: 1,
    borderColor: HEALTH_C.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownTriggerValue: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeOptionChip: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: HEALTH_C.cardInner,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  typeOptionText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: HEALTH_C.textSecondary,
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
  dateMetaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  dateMetaLabel: {
    fontSize: 12,
    color: HEALTH_C.textSecondary,
  },
  dateMetaValue: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  notesLabelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notesCounter: {
    fontSize: 10.5,
    fontWeight: '700',
    color: HEALTH_C.textDim,
  },
  notesInput: {
    minHeight: 84,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(108, 99, 255, 0.28)',
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    color: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    lineHeight: 19,
  },
  editActionsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    paddingTop: 12,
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
    paddingTop: 12,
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

  // ─── Hedef Bölge Seçim Modalı ───
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 7, 16, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '78%',
    backgroundColor: '#0F1526',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: 'rgba(139, 92, 246, 0.42)',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSearchInput: {
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: HEALTH_C.cardInner,
    paddingHorizontal: 12,
    fontSize: 13,
    color: '#FFFFFF',
    marginBottom: 12,
  },
  modalListScroll: {
    maxHeight: 340,
  },
  modalAreasGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 6,
  },
  areaOptionChip: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: HEALTH_C.cardInner,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  areaOptionChipActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderColor: HEALTH_C.purpleLight,
  },
  areaOptionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: HEALTH_C.textDim,
  },
  areaOptionText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: HEALTH_C.textSecondary,
  },
  areaOptionTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
