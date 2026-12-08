import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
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
import Reanimated from 'react-native-reanimated';

import { ModernSwitch } from '@/components/ui/modern-switch';
import { fastLowerTR } from '@/lib/tr-text';
import { getUserErrorMessage } from '@/lib/user-error';
import type { InjuryRecord, SaveInjuryRequest } from '@/types/expert';
import {
  AnimatedSaveButton,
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
  useSmoothPaneTransition,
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
  onRequestScrollTop?: () => void;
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
  onRequestScrollTop,
}: InjuriesHealthPaneProps) {
  const { runTransition, animatedStyle } = useSmoothPaneTransition(onRequestScrollTop);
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
  const [typeModalVisible, setTypeModalVisible] = useState(false);
  const [areaQuery, setAreaQuery] = useState('');
  const inFlightToggleIdsRef = useRef<Set<string>>(new Set());

  const draft = useMemo(() => {
    if (!rawDraft?.id) return rawDraft;
    const stillExists = items.some((item) => item.id === rawDraft.id);
    return stillExists ? rawDraft : null;
  }, [rawDraft, items]);

  const hasInjuries = items.length > 0;
  const showForm = !hasInjuries || draft !== null;
  const formDraft = draft ?? buildDefaultDraft(defaultArea);
  const selectedTypeMeta = useMemo(
    () =>
      availableTypes.find((t) => t.id === formDraft.injury_type) ??
      getInjuryTypeMeta(formDraft.injury_type, injuryTypes),
    [availableTypes, formDraft.injury_type, injuryTypes]
  );

  const activeCount = items.filter((item) => item.is_active !== false).length;
  const recoveredCount = items.length - activeCount;
  const todayIso = getLocalTodayIso();

  const filteredAreas = useMemo(() => {
    const q = fastLowerTR(areaQuery.trim());
    if (!q) return availableAreas;
    return availableAreas.filter((area) => fastLowerTR(area).includes(q));
  }, [availableAreas, areaQuery]);

  const handleStartAdd = () => {
    runTransition('forward', () => {
      setDraft(buildDefaultDraft(defaultArea));
    });
  };

  const handleStartEdit = (item: InjuryRecord) => {
    runTransition('forward', () => {
      setDraft({
        id: item.id,
        area: item.area || defaultArea,
        injury_type: item.injury_type || 'other',
        severity: clampSeverity(item.severity),
        is_active: item.is_active !== false,
        started_on: item.started_on,
        notes: item.notes ? String(item.notes) : '',
      });
    });
  };

  const handleCancelForm = () => {
    runTransition('backward', () => {
      setDraft(null);
    });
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
        onToast('Sakatlık kaydedildi', 'success');
      } else {
        await onCreateInjury(payload);
        onToast('Sakatlık kaydedildi', 'success');
      }
      runTransition('backward', () => {
        setDraft(null);
      });
    } catch (err: unknown) {
      const msg = getUserErrorMessage(err, 'Sakatlık kaydı kaydedilemedi.');
      onToast(msg, 'error');
    }
  };

  const handleToggleActive = useCallback(
    async (item: InjuryRecord, nextActive: boolean) => {
      if (inFlightToggleIdsRef.current.has(item.id)) return;
      inFlightToggleIdsRef.current.add(item.id);
      try {
        setDraft((prev) => (prev && prev.id === item.id ? { ...prev, is_active: nextActive } : prev));
        await onUpdateInjury(item.id, {
          area: item.area,
          injury_type: item.injury_type,
          severity: clampSeverity(item.severity),
          is_active: nextActive,
          notes: item.notes || '',
        });
        onToast(
          nextActive ? 'Sakatlık kaydı aktifleştirildi.' : 'Sakatlık kaydı pasife alındı.',
          'success'
        );
      } catch (err: unknown) {
        setDraft((prev) =>
          prev && prev.id === item.id ? { ...prev, is_active: !nextActive } : prev
        );
        const msg = getUserErrorMessage(err, 'Durum güncellenemedi.');
        onToast(msg, 'error');
      } finally {
        inFlightToggleIdsRef.current.delete(item.id);
      }
    },
    [onUpdateInjury, onToast]
  );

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
              <Text style={styles.counterTextRed} numberOfLines={1}>
                {activeCount} Aktif Kısıt
              </Text>
            </View>
            {recoveredCount > 0 ? (
              <View style={styles.counterPillPassive}>
                <View style={styles.counterDotGreen} />
                <Text style={styles.counterTextGreen} numberOfLines={1}>
                  {recoveredCount} İyileşen
                </Text>
              </View>
            ) : null}
          </View>

          {standaloneBoard ? (
            <TouchableOpacity
              style={styles.addHeaderBtn}
              onPress={handleStartAdd}
              activeOpacity={0.8}
            >
              <PlusIcon color="#6EE7B7" size={13} />
              <Text style={styles.addHeaderBtnText} numberOfLines={1}>
                Sakatlık Ekle
              </Text>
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
                    </View>
                  </View>

                  <View style={styles.recordTopRight}>
                    <View style={styles.switchContainer}>
                      <ModernSwitch
                        value={isActive}
                        onValueChange={(nextVal) => handleToggleActive(item, nextVal)}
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
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.85}
                      >
                        {isActive ? 'Aktif' : 'İyileşti'}
                      </Text>
                    </View>

                    {isEditing ? (
                      <View style={styles.editingPill}>
                        <Text style={styles.editingPillText} numberOfLines={1}>
                          Düzenleniyor
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                {/* 2. Satır: Kayıt Tarihi + Tür Etiketi */}
                <View style={styles.recordMetaRow}>
                  <View style={styles.recordDateRow}>
                    <CalendarMiniIcon color={HEALTH_C.cyan} size={12} />
                    <Text style={styles.recordDateText} numberOfLines={1}>
                      {item.started_on
                        ? `Tarih: ${formatHealthDate(item.started_on)}`
                        : 'Kayıtlı'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.typePill,
                      { backgroundColor: typeMeta.bg, borderColor: typeMeta.border },
                    ]}
                  >
                    <Text
                      style={[styles.typePillText, { color: typeMeta.color }]}
                      numberOfLines={1}
                    >
                      {typeMeta.label}
                    </Text>
                  </View>
                </View>

                {/* Klinik / Kişisel Not Balonu */}
                {item.notes ? (
                  <View style={styles.notesBubble}>
                    <MessageNoteIcon color={HEALTH_C.purpleLight} size={13} />
                    <Text style={styles.notesBubbleText}>{item.notes}</Text>
                  </View>
                ) : null}

                {/* Alt Kontrol Satırı: Şiddet Göstergesi + Düzenle / Sil */}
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
                    <Text
                      style={[styles.severityPillText, { color: sevMeta.color }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.82}
                    >
                      {severity}/5 · {sevMeta.injuryShort}
                    </Text>
                    <SeveritySegments level={severity} color={sevMeta.color} />
                  </View>

                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      style={styles.editRowBtn}
                      onPress={() => handleStartEdit(item)}
                      activeOpacity={0.75}
                    >
                      <EditPencilIcon color={HEALTH_C.purpleLight} size={12} />
                      <Text style={styles.editRowBtnText} numberOfLines={1}>
                        Düzenle
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.deleteRowBtn}
                      onPress={() => onRequestDelete(item, typeMeta.label)}
                      activeOpacity={0.75}
                    >
                      <TrashIcon color="#FB7185" size={12} />
                      <Text style={styles.deleteRowBtnText} numberOfLines={1}>
                        Sil
                      </Text>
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

  const formTitle = formDraft.id
    ? 'Sakatlık Kaydını Düzenle'
    : hasInjuries
      ? 'Yeni Sakatlık / Kısıt Ekle'
      : 'Ağrı ve Geçici Kısıt Ekle';
  const activeSev = clampSeverity(formDraft.severity);
  const sevColor = INPUT_SEVERITY_COLORS[activeSev] ?? '#10B981';
  const isNewInjurySaveDisabled = !formDraft.id && activeSev < 1;

  return (
    <>
      <Reanimated.View style={[styles.paneStack, animatedStyle]}>
        {hasInjuries && !showForm ? (
          renderBoardCard(true)
        ) : (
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
              <View style={styles.formTitleDateRow}>
                <Text
                  style={styles.formHeading}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                >
                  {formTitle}
                </Text>
                <View style={styles.headerDatePill}>
                  <CalendarMiniIcon color={HEALTH_C.cyan} size={11} />
                  <Text style={styles.headerDatePillText} numberOfLines={1}>
                    {formatHealthDate(formDraft.started_on || todayIso)}
                  </Text>
                </View>
              </View>
              <Text style={styles.boardSub}>
                Uzman sisteminin egzersiz taslağını güvenle optimize etmesi için durumu kaydet
              </Text>
            </View>
          </View>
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
                <Text style={styles.dropdownTriggerValue} numberOfLines={1}>
                  {formDraft.area}
                </Text>
              </View>
              <ChevronDownIcon color={HEALTH_C.purpleLight} size={17} />
            </TouchableOpacity>
          </View>

          {/* 2. SAKATLIK / KISIT TÜRÜ SEÇİCİ */}
          <View style={styles.fieldGroup}>
            <View style={styles.fieldLabelRow}>
              <ShieldIcon color={HEALTH_C.purpleLight} size={13} />
              <Text style={styles.fieldLabelText}>SAKATLIK / KISIT TÜRÜ</Text>
            </View>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => setTypeModalVisible(true)}
              activeOpacity={0.78}
            >
              <View style={styles.dropdownTriggerLeft}>
                <View
                  style={[
                    styles.dropdownIconBox,
                    { backgroundColor: selectedTypeMeta.bg, borderColor: selectedTypeMeta.border },
                  ]}
                >
                  <InjuryTypeIcon
                    type={selectedTypeMeta.id}
                    color={selectedTypeMeta.color}
                    size={15}
                  />
                </View>
                <Text style={styles.dropdownTriggerValue} numberOfLines={1}>
                  {selectedTypeMeta.label}
                </Text>
              </View>
              <ChevronDownIcon color={HEALTH_C.purpleLight} size={17} />
            </TouchableOpacity>
          </View>

          {/* 3. ETKİLENME SEVİYESİ (0–5 Skalası) */}
          <View style={styles.scaleCard}>
            <View style={styles.scaleCardHeader}>
              <View style={styles.scaleCardLabelRow}>
                <BoltIcon color="#FBBF24" size={14} />
                <Text style={styles.scaleCardLabel} numberOfLines={1}>
                  ETKİLENME SEVİYESİ
                </Text>
              </View>
              <View style={[styles.scaleScoreBadge, { borderColor: `${sevColor}55` }]}>
                <Text style={[styles.scaleScoreText, { color: sevColor }]} numberOfLines={1}>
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

          {/* 4. KLİNİK / KİŞİSEL NOTLAR */}
          <View style={styles.fieldGroup}>
            <View style={styles.notesLabelHeader}>
              <View style={[styles.fieldLabelRow, { flex: 1, minWidth: 0 }]}>
                <DocNotesIcon color="#A78BFA" size={13} />
                <Text
                  style={styles.fieldLabelText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.84}
                >
                  KLİNİK / KİŞİSEL NOTLAR · İSTEĞE BAĞLI
                </Text>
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

          {/* 5. PANOYA DÖN / VAZGEÇ VE KAYDET */}
          <View style={styles.editActionsRow}>
            {formDraft.id || hasInjuries ? (
              <TouchableOpacity
                style={styles.editCancelBtn}
                onPress={handleCancelForm}
                disabled={isSubmitting}
                activeOpacity={0.78}
              >
                <CloseIcon color="#94A3B8" size={14} />
                <Text
                  style={styles.editCancelBtnText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {formDraft.id ? 'Vazgeç' : 'Panoya Dön'}
                </Text>
              </TouchableOpacity>
            ) : null}

            <AnimatedSaveButton
              label={formDraft.id ? 'Kaydı Güncelle' : 'Sakatlık Kaydet'}
              disabled={isNewInjurySaveDisabled}
              loading={isSubmitting}
              onPress={handleSaveForm}
            />
          </View>

          {/* 7. GÜVENLİK UYARISI */}
          <HealthTipCard
            tone="danger"
            title="Güvenlik Uyarısı"
            text="Keskin, batıcı veya şiddetli ağrılarda egzersizi derhal durdurunuz ve bir fizyoterapist / hekime danışınız."
          />
        </View>
      </View>
        )}
      </Reanimated.View>

      {/* Bölge Seçim Modalı */}
      {areaModalVisible ? (
        <Modal
          visible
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
      ) : null}

      {/* Sakatlık / Kısıt Türü Seçim Modalı */}
      {typeModalVisible ? (
        <Modal
          visible
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setTypeModalVisible(false)}
        >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setTypeModalVisible(false)}
        >
          <Pressable style={styles.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleGroup}>
                <ShieldIcon color={HEALTH_C.purpleLight} size={18} />
                <Text style={styles.modalTitle}>Sakatlık / Kısıt Türü Seç</Text>
              </View>
              <TouchableOpacity
                onPress={() => setTypeModalVisible(false)}
                style={styles.modalCloseBtn}
                activeOpacity={0.75}
              >
                <CloseIcon color={HEALTH_C.textMuted} size={16} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalAreasGrid}>
              {availableTypes.map((typeOption) => {
                const isSelected = typeOption.id === formDraft.injury_type;
                return (
                  <TouchableOpacity
                    key={typeOption.id}
                    style={[
                      styles.areaOptionChip,
                      isSelected && {
                        backgroundColor: typeOption.bg,
                        borderColor: typeOption.border,
                      },
                    ]}
                    onPress={() => {
                      setDraft({
                        ...formDraft,
                        injury_type: typeOption.id,
                      });
                      setTypeModalVisible(false);
                    }}
                    activeOpacity={0.75}
                  >
                    <InjuryTypeIcon
                      type={typeOption.id}
                      color={isSelected ? typeOption.color : HEALTH_C.textMuted}
                      size={15}
                    />
                    <Text
                      style={[styles.areaOptionText, isSelected && styles.areaOptionTextActive]}
                      numberOfLines={1}
                    >
                      {typeOption.label}
                    </Text>
                    {isSelected ? <CheckIcon color={typeOption.color} size={13} /> : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      ) : null}
    </>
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
    flexWrap: 'nowrap',
    gap: 6,
  },
  countersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    flexShrink: 1,
    gap: 6,
  },
  counterPillActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8.5,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    flexShrink: 1,
  },
  counterDotRed: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  counterTextRed: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FF6B81',
  },
  counterPillPassive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8.5,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.45)',
    flexShrink: 1,
  },
  counterDotGreen: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  counterTextGreen: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#34D399',
  },
  addHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1.5,
    borderColor: '#10B981',
    flexShrink: 0,
  },
  addHeaderBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#6EE7B7',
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
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'nowrap',
    gap: 8,
  },
  recordMainCol: {
    flex: 1,
    minWidth: 0,
  },
  recordTopRight: {
    alignItems: 'flex-end',
    flexShrink: 0,
    gap: 5,
  },
  recordTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    gap: 6,
  },
  recordTitle: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  typePill: {
    paddingHorizontal: 7.5,
    paddingVertical: 2.5,
    borderRadius: 7,
    borderWidth: 1,
    flexShrink: 0,
  },
  typePillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  recordMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'nowrap',
    gap: 8,
    marginTop: 8,
  },
  recordDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    flexShrink: 1,
    gap: 5,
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
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    flexShrink: 1,
  },
  severityPillText: {
    fontSize: 11,
    fontWeight: '800',
    flexShrink: 1,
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
    flexWrap: 'nowrap',
    gap: 6,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 6,
    paddingRight: 8,
    paddingVertical: 3.5,
    minWidth: 116,
    borderRadius: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.60)',
    borderWidth: 1,
    borderColor: 'rgba(108, 99, 255, 0.22)',
    flexShrink: 0,
  },
  switchStatusText: {
    width: 48,
    textAlign: 'center',
    fontSize: 10.5,
    fontWeight: '800',
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 6,
  },
  editRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8.5,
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
    gap: 4,
    paddingHorizontal: 8.5,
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
    minWidth: 0,
  },
  formTitleDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'nowrap',
    gap: 8,
  },
  formHeading: {
    flex: 1,
    minWidth: 0,
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  headerDatePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.32)',
  },
  headerDatePillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#E0F2FE',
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
    flexShrink: 1,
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
    flex: 1,
    minWidth: 0,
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
    flexShrink: 1,
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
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
    flexWrap: 'nowrap',
    gap: 6,
  },
  scaleCardLabelRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scaleCardLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  scaleScoreBadge: {
    flexShrink: 0,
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
  notesLabelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'nowrap',
    gap: 6,
  },
  notesCounter: {
    flexShrink: 0,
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
    flexWrap: 'nowrap',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(108, 99, 255, 0.14)',
  },
  editCancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11.5,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  editCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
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
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 120,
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
