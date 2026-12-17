import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { SmoothAccordion, SmoothAccordionChevron } from '@/components/ui/smooth-accordion';
import { useProgram } from '@/hooks/use-program';
import { useUser } from '@/hooks/use-user';
import { useFeedback } from '@/providers/feedback-provider';
import type { CustomDay } from '@/types/program';

// ─── Renk Token'ları (Cyber Dark Standartları) ───
const colors = {
  background: '#080B14',
  cardBg: '#101524',
  cardBgInner: '#0C101C',
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  cardBorderHover: 'rgba(139, 92, 246, 0.35)',
  text: '#F8FAFC',
  textMuted: '#94A3B8',
  textDim: '#64748B',

  // Mor / Neon Violet (Özel Program Butonu & Vurgular)
  purple: '#8B5CF6',
  purpleLight: '#C084FC',
  purpleDark: '#7C3AED',
  purpleBg: 'rgba(139, 92, 246, 0.14)',
  purpleBorder: 'rgba(139, 92, 246, 0.4)',

  // Yeşil / Neon Emerald (Programı Seç Butonu & Aktiflik)
  emerald: '#10B981',
  emeraldLight: '#34D399',
  emeraldBg: 'rgba(16, 185, 129, 0.12)',
  emeraldBorder: 'rgba(16, 185, 129, 0.45)',

  // Cyan / Hedef Rozetleri
  cyan: '#06B6D4',
  cyanLight: '#22D3EE',
  cyanBg: 'rgba(6, 182, 212, 0.12)',
  cyanBorder: 'rgba(6, 182, 212, 0.35)',

  // Amber / Sarı (Seviye Rozeti & Vurgular)
  amber: '#F59E0B',
  amberLight: '#FBBF24',
  amberBg: 'rgba(245, 158, 11, 0.12)',
  amberBorder: 'rgba(245, 158, 11, 0.35)',
};

// ─── Popüler Program Modeli ───
export interface PresetProgram {
  id: string;
  name: string;
  badge: string;
  daysPerWeek: number;
  level: string;
  focusSplit: string;
  tagline: string;
  mainGoal: string;
  targetAudience: string;
  strategySummary: string;
  keyBenefits: string[];
  days: CustomDay[];
}

// ─── Popüler Program Havuzu Kataloğu ───
const POPULAR_PROGRAMS: PresetProgram[] = [
  {
    id: 'ppl-6day',
    name: 'Push / Pull / Legs (PPL)',
    badge: 'Altın Standart',
    daysPerWeek: 6,
    level: 'Orta - İleri',
    focusSplit: 'İtiş · Çekiş · Bacak',
    tagline: 'Her kas grubunu haftada 2 kez uyararak bilimsel hipertrofi sağlayan en popüler split.',
    mainGoal: 'Maksimum Kas Kazanımı (Hipertrofi) & Hacim',
    targetAudience: 'Haftada 6 gün antrenman yapabilen, hacim ve estetiği bir arada hedefleyen sporcular.',
    strategySummary:
      'Kas gruplarını anatomik itiş, çekiş ve bacak hareket zincirlerine göre gruplar. Her kası 72 saat arayla iki kez uyararak kas protein sentezini tüm hafta boyunca zirvede tutar.',
    keyBenefits: [
      'Haftada 2x kas uyarımıyla kanıtlanmış hipertrofi optimizasyonu',
      'İtiş ve çekiş ayrımı sayesinde omuz ve dirsek eklemlerine binen yükün dengelenmesi',
      'A ve B seansları ile hem bileşik güç hem de açısal izolasyon dengesi',
    ],
    days: [
      { day: 'Pazartesi', type: 'Push A', focus: 'Göğüs, Ön Omuz, Yan Omuz, Triceps', isRest: false },
      { day: 'Salı', type: 'Pull A', focus: 'Latissimus, Üst Sırt, Arka Omuz, Biceps', isRest: false },
      { day: 'Çarşamba', type: 'Legs A', focus: 'Quadriceps, Hamstring, Gluteus, Kalf', isRest: false },
      { day: 'Perşembe', type: 'Dinlenme', focus: 'Merkezi Sinir Sistemi & Kas Onarımı', isRest: true },
      { day: 'Cuma', type: 'Push B', focus: 'Üst Göğüs, Yan Omuz, Triceps Uzun Baş', isRest: false },
      { day: 'Cumartesi', type: 'Pull B', focus: 'Sırt Kalınlığı, Trapez, Biceps, Ön Kol', isRest: false },
      { day: 'Pazar', type: 'Legs B', focus: 'Hamstring, Gluteus Odaklı, Kalf, Karın', isRest: false },
    ],
  },
  {
    id: 'upper-lower-4day',
    name: 'Upper / Lower (Üst & Alt Vücut)',
    badge: 'Dengeli & Güçlü',
    daysPerWeek: 4,
    level: 'Tüm Seviyeler',
    focusSplit: 'Üst Vücut · Alt Vücut',
    tagline: 'Vücudu ikiye bölen, haftada 3 gün toparlanma sunan ve yoğun hayata mükemmel uyan split.',
    mainGoal: 'Güç Temeli & Dengeli Hipertrofi',
    targetAudience: 'Haftada 4 gün ayırabilen, hem ağır bileşik kaldırmak hem de kas kütlesi inşa etmek isteyenler.',
    strategySummary:
      'Haftalık 4 gün antrenman ile her kas grubu haftada iki kez uyarılırken, çarşamba ve hafta sonu dinlenmeleriyle merkezi sinir sistemine ideal toparlanma süresi tanınır.',
    keyBenefits: [
      'Haftada 3 tam gün toparlanma ile sıfır aşırı yorgunluk riski',
      'Yoğun okul/iş hayatına sahip kişiler için en sürdürülebilir model',
      'Squat, Bench Press, Deadlift ve Overhead Press gelişiminde yüksek verim',
    ],
    days: [
      { day: 'Pazartesi', type: 'Üst Vücut A', focus: 'Göğüs Odaklı, Sırt, Omuz, Kollar', isRest: false },
      { day: 'Salı', type: 'Alt Vücut A', focus: 'Quadriceps Odaklı Squat, Hamstring, Kalf', isRest: false },
      { day: 'Çarşamba', type: 'Dinlenme', focus: 'Aktif Toparlanma & Dinlenme', isRest: true },
      { day: 'Perşembe', type: 'Üst Vücut B', focus: 'Sırt Odaklı Row/Pull, Üst Göğüs, Kollar', isRest: false },
      { day: 'Cuma', type: 'Alt Vücut B', focus: 'Hamstring / Deadlift Odaklı, Gluteus, Karın', isRest: false },
      { day: 'Cumartesi', type: 'Dinlenme', focus: 'Toparlanma', isRest: true },
      { day: 'Pazar', type: 'Dinlenme', focus: 'Haftalık Yenilenme', isRest: true },
    ],
  },
  {
    id: 'arnold-split-6day',
    name: 'Arnold Split (Antagonist Hipertrofi)',
    badge: 'Klasik Estetik',
    daysPerWeek: 6,
    level: 'İleri Seviye',
    focusSplit: 'Göğüs-Sırt · Omuz-Kol · Bacak',
    tagline: "Arnold'un efsanevi Göğüs+Sırt, Omuz+Kol ve Bacak süperset odaklı estetik split'i.",
    mainGoal: 'V-Taper Estetik, Pump & Kol/Omuz Hacmi',
    targetAudience: 'Yüksek seans yoğunluğunu kaldırabilen, kol ve gövde genişliğini önceliklendiren sporcular.',
    strategySummary:
      'Zıt çalışan kas gruplarını (Göğüs & Sırt, Biceps & Triceps) aynı gün çalıştırarak kan akışını maksimize eder, dinlenme aralıklarında dahi kas tonusunu diri tutar.',
    keyBenefits: [
      'Antagonist süpersetlerle seans süresini kısaltıp metabolik stresi katlama',
      'Maksimum göğüs kafesi genişliği ve kusursuz V-Taper estetiği',
      'Kollar ve omuzlar için bağımsız gün sayesinde devasa kol gelişimi',
    ],
    days: [
      { day: 'Pazartesi', type: 'Göğüs & Sırt A', focus: 'Genişlik & Hacim, Antagonist Süpersetler', isRest: false },
      { day: 'Salı', type: 'Omuzlar & Kollar A', focus: 'Ön/Yan/Arka Omuz, Biceps & Triceps', isRest: false },
      { day: 'Çarşamba', type: 'Bacak & Karın A', focus: 'Quadriceps Odaklı, Hamstring, Kalf', isRest: false },
      { day: 'Perşembe', type: 'Dinlenme', focus: 'Toparlanma & Glikojen Depolama', isRest: true },
      { day: 'Cuma', type: 'Göğüs & Sırt B', focus: 'İç/Üst Göğüs & Sırt Kalınlığı', isRest: false },
      { day: 'Cumartesi', type: 'Omuzlar & Kollar B', focus: '3D Yan Omuz, Kol Zirveleme', isRest: false },
      { day: 'Pazar', type: 'Bacak & Karın B', focus: 'Posterior Zincir, Gluteus, Kalf', isRest: false },
    ],
  },
  {
    id: 'full-body-3day',
    name: 'Full Body (Tüm Vücut 3 Gün)',
    badge: 'Zaman Tasarrufu',
    daysPerWeek: 3,
    level: 'Başlangıç - Orta',
    focusSplit: 'Tüm Vücut Bileşik',
    tagline: 'Her seansta tüm ana kas gruplarını çalıştıran, haftada 4 gün dinlendiren verimli split.',
    mainGoal: 'Temel Güç, Metabolik Yanıt & Yalın Kütle',
    targetAudience: 'Haftada sadece 3 gün spor salonuna gidebilen veya yağ yakarken kasını korumak isteyenler.',
    strategySummary:
      'Her antrenmanda tüm büyük kas grupları bileşik hareketlerle uyarılır. Seans başına enerji tüketimi çok yüksektir ve haftalık 4 gün dinlenme kas gelişimini güvenceye alır.',
    keyBenefits: [
      'Haftada yalnızca 3 seans ile maksimum zaman tasarrufu',
      'Yüksek metabolik yanıt sayesinde yağ yakımı ve kondisyon artışı',
      'Kaçırılan antrenmanların telafisi en kolay olan esnek yapı',
    ],
    days: [
      { day: 'Pazartesi', type: 'Full Body A', focus: 'Squat, Bench Press, Barbell Row, Omuz', isRest: false },
      { day: 'Salı', type: 'Dinlenme', focus: 'Toparlanma & Kardiyo', isRest: true },
      { day: 'Çarşamba', type: 'Full Body B', focus: 'Deadlift, Overhead Press, Barfiks, Kollar', isRest: false },
      { day: 'Perşembe', type: 'Dinlenme', focus: 'Toparlanma', isRest: true },
      { day: 'Cuma', type: 'Full Body C', focus: 'Leg Press, Incline DB Press, Cable Row, Karın', isRest: false },
      { day: 'Cumartesi', type: 'Dinlenme', focus: 'Aktif Dinlenme', isRest: true },
      { day: 'Pazar', type: 'Dinlenme', focus: 'Haftalık Yenilenme', isRest: true },
    ],
  },
  {
    id: 'bro-split-5day',
    name: 'Bro Split (Klasik Bölgesel)',
    badge: 'Bölgesel İzolasyon',
    daysPerWeek: 5,
    level: 'Orta - İleri',
    focusSplit: 'Tek Kas Grubu / Gün',
    tagline: 'Her gün tek bir ana kas grubuna odaklanan, lifleri tükenişe götüren klasik split.',
    mainGoal: 'Kas İzolasyonu, Zihin-Kas Bağlantısı & Şişkinlik',
    targetAudience: 'Tek bir bölgeyi tamamen tüketmeyi seven ve haftada 5 gün salona gidebilen sporcular.',
    strategySummary:
      'Her kas grubuna seansta 15-20 setlik derin hacim ve farklı açılardan izolasyon uygulanır. Lifler tamamen yıpratıldıktan sonra bir sonraki haftaya kadar 7 gün dinlendirilir.',
    keyBenefits: [
      'Her kas grubuna tüm enerjiyi tüketene kadar odaklanabilme',
      'Seans içi yoğun kan pompalanması (pump) ve zihin-kas bağlantısı',
      'Çalıştırılan bölge için 7 tam gün iyileşme süresi',
    ],
    days: [
      { day: 'Pazartesi', type: 'Göğüs Günü', focus: 'Düz, Eğimli ve Açış Varyasyonları', isRest: false },
      { day: 'Salı', type: 'Sırt Günü', focus: 'Lat Pulldown, Row Çeşitleri, Deadlift', isRest: false },
      { day: 'Çarşamba', type: 'Dinlenme', focus: 'Toparlanma & Aktif Dinlenme', isRest: true },
      { day: 'Perşembe', type: 'Omuz Günü', focus: 'Overhead Press, Lateral Raise, Arka Omuz', isRest: false },
      { day: 'Cuma', type: 'Bacak Günü', focus: 'Squat, Leg Press, Hamstring Curl, Kalf', isRest: false },
      { day: 'Cumartesi', type: 'Kol Günü', focus: 'Biceps & Triceps Süpersetleri, Karın', isRest: false },
      { day: 'Pazar', type: 'Dinlenme', focus: 'Haftalık Yenilenme', isRest: true },
    ],
  },
  {
    id: 'torso-limbs-4day',
    name: 'Torso / Limbs (Gövde & Ekstremiteler)',
    badge: 'Modern Hibrit',
    daysPerWeek: 4,
    level: 'Orta Seviye',
    focusSplit: 'Gövde · Kollar & Bacaklar',
    tagline: 'Gövdeyi (Göğüs-Sırt) bir gün, ekstremiteleri (Bacak-Kol-Omuz) ayrı gün çalıştıran split.',
    mainGoal: 'Kol ve Omuz Öncelikli Estetik Gelişim',
    targetAudience: 'Kollarının göğüs/sırt günlerinde yorulmasından şikayetçi olan ve kol hacmini artırmak isteyenler.',
    strategySummary:
      'Kollar ve yan omuzlar, gövde itiş ve çekişlerinden ayrı bir günde bacaklarla eşleştirilir. Bu sayede kollara dinçken maksimum ağırlık yüklenmesi yapılabilir.',
    keyBenefits: [
      'Zayıf kollar ve yan omuzlar için öncelikli hipertrofi ortamı',
      'Göğüs ve sırtta ön yorgunluk olmadan daha yüksek kuvvet aktarımı',
      'Haftada 4 gün ile optimum antrenman/yaşam dengesi',
    ],
    days: [
      { day: 'Pazartesi', type: 'Gövde A', focus: 'Göğüs, Sırt ve Üst Sırt Bileşikleri', isRest: false },
      { day: 'Salı', type: 'Ekstremite A', focus: 'Bacaklar, Biceps, Triceps, Yan Omuz', isRest: false },
      { day: 'Çarşamba', type: 'Dinlenme', focus: 'Toparlanma Günü', isRest: true },
      { day: 'Perşembe', type: 'Gövde B', focus: 'Üst Göğüs, Kanat & Trapez, Karın', isRest: false },
      { day: 'Cuma', type: 'Ekstremite B', focus: 'Posterior Bacak, Kollar Zirveleme', isRest: false },
      { day: 'Cumartesi', type: 'Dinlenme', focus: 'Toparlanma', isRest: true },
      { day: 'Pazar', type: 'Dinlenme', focus: 'Haftalık Yenilenme', isRest: true },
    ],
  },
];

// ─── İkon Bileşenleri ───
function EditPencilIcon({ color = colors.purpleLight, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
      />
    </Svg>
  );
}

function ChevronDownIcon({ color = colors.textDim, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M19 9l-7 7-7-7" />
    </Svg>
  );
}

function ExpertPulseIcon({ color = colors.emeraldLight, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
        d="M3 12h4l3-7 4 14 3-7h4"
      />
    </Svg>
  );
}

function BackIcon({ color = colors.text, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}>
      <Path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M15 19l-7-7 7-7" />
    </Svg>
  );
}

const WEEK_SHORT_LABELS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'] as const;

type ProgramPoolCardProps = {
  program: PresetProgram;
  isExpanded: boolean;
  isActive: boolean;
  isCurrentlySaving: boolean;
  isSavingAny: boolean;
  onToggle: (id: string) => void;
  onSelect: (program: PresetProgram) => void;
};

const ProgramPoolCard = React.memo(function ProgramPoolCard({
  program,
  isExpanded,
  isActive,
  isCurrentlySaving,
  isSavingAny,
  onToggle,
  onSelect,
}: ProgramPoolCardProps) {
  const restDaysCount = 7 - program.daysPerWeek;

  return (
    <View
      style={[
        styles.programCard,
        isExpanded && styles.programCardExpanded,
        isActive && styles.programCardActive,
      ]}
    >
      {/* Kart Başlık Bölümü (Tıklanabilir) */}
      <Pressable
        style={({ pressed }) => [
          styles.cardHeaderPressable,
          pressed && styles.cardHeaderPressed,
        ]}
        onPress={() => onToggle(program.id)}
      >
        <View style={styles.cardHeaderTop}>
          <View style={styles.cardTitleGroup}>
            <View style={styles.cardTitleLine}>
              <Text style={styles.cardTitle}>{program.name}</Text>
              {isActive && (
                <View style={styles.activeInlineStatus}>
                  <View style={styles.activeDot} />
                  <Text style={styles.activeInlineText}>Aktif</Text>
                </View>
              )}
            </View>
            <Text style={styles.cardMetaLine}>
              <Text style={styles.cardMetaStrong}>{program.daysPerWeek} Gün/Hafta</Text>
              {` · ${program.level} · ${program.badge}`}
            </Text>
          </View>

          <View style={[styles.chevronWrap, isExpanded && styles.chevronWrapOpen]}>
            <SmoothAccordionChevron isOpen={isExpanded}>
              <ChevronDownIcon
                size={18}
                color={isExpanded ? '#E2E8F0' : colors.textDim}
              />
            </SmoothAccordionChevron>
          </View>
        </View>

        <Text style={styles.cardTagline} numberOfLines={isExpanded ? undefined : 2}>
          {program.tagline}
        </Text>

        {/* 7 Günlük Haftalık Ritim Şeridi */}
        <View style={styles.rhythmStrip}>
          {program.days.slice(0, 7).map((dayItem, idx) => (
            <View
              key={WEEK_SHORT_LABELS[idx]}
              style={[
                styles.rhythmCell,
                dayItem.isRest
                  ? styles.rhythmCellRest
                  : isActive
                    ? styles.rhythmCellWorkoutActive
                    : styles.rhythmCellWorkout,
              ]}
            >
              <Text
                style={[
                  styles.rhythmCellText,
                  dayItem.isRest
                    ? styles.rhythmCellTextRest
                    : isActive
                      ? styles.rhythmCellTextActive
                      : styles.rhythmCellTextWorkout,
                ]}
              >
                {WEEK_SHORT_LABELS[idx]}
              </Text>
            </View>
          ))}
        </View>
      </Pressable>

      {/* 120Hz Geçmiş Kartı Stili Akordiyon İçeriği */}
      <SmoothAccordion isOpen={isExpanded}>
        <View style={styles.expandedContent}>
          {/* 1. Amaç ve Strateji */}
          <View style={styles.strategySection}>
            <Text style={styles.detailSectionLabel}>Amaç ve Strateji</Text>
            <Text style={styles.goalHeadline}>{program.mainGoal}</Text>
            <Text style={styles.goalDescText}>{program.strategySummary}</Text>

            <View style={styles.keyBenefitsList}>
              {program.keyBenefits.map((benefit, bIdx) => (
                <View key={bIdx} style={styles.benefitRow}>
                  <View style={styles.benefitBullet} />
                  <Text style={styles.benefitText}>{benefit}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* 2. Haftalık Dağılım (7 Gün) */}
          <View style={styles.scheduleSection}>
            <View style={styles.scheduleHeaderRow}>
              <Text style={styles.detailSectionLabel}>Haftalık Dağılım</Text>
              <Text style={styles.scheduleCountMeta}>
                {`${program.daysPerWeek} antrenman · ${restDaysCount} dinlenme`}
              </Text>
            </View>

            <View style={styles.daysTable}>
              {program.days.map((dayItem, dIdx) => (
                <View
                  key={dIdx}
                  style={[
                    styles.dayTableRow,
                    dayItem.isRest && styles.dayTableRowRest,
                    dIdx === program.days.length - 1 && styles.dayTableRowLast,
                  ]}
                >
                  <View style={styles.dayColLeft}>
                    <Text
                      style={[
                        styles.dayNameText,
                        dayItem.isRest && styles.dayNameTextRest,
                      ]}
                    >
                      {dayItem.day}
                    </Text>
                  </View>

                  <View style={styles.dayColRight}>
                    <View style={styles.daySessionRow}>
                      <View
                        style={[
                          styles.dayStatusDot,
                          dayItem.isRest
                            ? styles.dayStatusDotRest
                            : styles.dayStatusDotWorkout,
                        ]}
                      />
                      <Text
                        style={[
                          styles.dayTypeText,
                          dayItem.isRest && styles.dayTypeTextRest,
                        ]}
                      >
                        {dayItem.isRest ? 'Dinlenme' : dayItem.type}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.dayFocusText,
                        dayItem.isRest && styles.dayFocusTextRest,
                      ]}
                    >
                      {dayItem.focus}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* 3. Programı Seç Butonu */}
          <TouchableOpacity
            style={[
              styles.selectProgramBtn,
              isActive && styles.selectProgramActiveBtn,
              (isCurrentlySaving || isSavingAny) && styles.selectProgramDisabled,
            ]}
            onPress={() => onSelect(program)}
            disabled={isCurrentlySaving || isSavingAny}
            activeOpacity={0.78}
          >
            {isCurrentlySaving ? (
              <ActivityIndicator size="small" color={colors.emeraldLight} />
            ) : (
              <Text style={styles.selectProgramBtnText}>
                {isActive ? 'Aktif Program' : 'Bu Programı Seç'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </SmoothAccordion>
    </View>
  );
});

export default function ProgramPoolScreen() {
  const router = useRouter();
  const { user } = useUser();
  const { saveCustomProgram, isSaving } = useProgram();
  const { showToast, showErrorToast, showNotice } = useFeedback();

  // Açık olan kartın id'si (Varsayılan olarak tüm kartlar kapalı)
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [savingProgramId, setSavingProgramId] = useState<string | null>(null);

  // Kullanıcının şu anki split'ini kontrol et
  const activePresetId = useMemo(() => {
    if (!user?.custom_split) return null;
    try {
      const parsed = JSON.parse(user.custom_split);
      const firstWeek = Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : null;
      if (!firstWeek || !Array.isArray(firstWeek) || firstWeek.length < 7) return null;

      // Program havuzundaki günlerle eşleştir
      for (const preset of POPULAR_PROGRAMS) {
        let matchCount = 0;
        for (let i = 0; i < 7; i++) {
          const userDay = firstWeek[i];
          const presetDay = preset.days[i];
          if (
            userDay &&
            presetDay &&
            userDay.isRest === presetDay.isRest &&
            userDay.type?.trim().toLowerCase() === presetDay.type?.trim().toLowerCase()
          ) {
            matchCount++;
          }
        }
        // En az 5 gün uyuşuyorsa bu şablondur
        if (matchCount >= 5) {
          return preset.id;
        }
      }
    } catch {
      // JSON parse hatası
    }
    return null;
  }, [user?.custom_split]);

  // Kartı genişletme / daraltma (120Hz akıcı SmoothAccordion geçişi)
  const toggleCard = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  // Programı Seçme İşlemi
  const handleSelectProgram = useCallback(
    async (program: PresetProgram) => {
      if (!user) {
        showNotice({
          tone: 'warning',
          eyebrowText: 'OTURUM GEREKLİ',
          title: 'Giriş Gerekli',
          message: 'Program seçebilmek için önce hesabına giriş yapmalısın.',
          showCancel: true,
          cancelLabel: 'Kapat',
          actionLabel: 'Giriş Yap',
          onAction: () => {
            router.replace('/(auth)/login');
          },
        });
        return;
      }

      setSavingProgramId(program.id);
      try {
        await saveCustomProgram({
          program: [program.days],
        });
        showToast(`"${program.name}" programı aktif edildi`);
      } catch (err: unknown) {
        showErrorToast(err, 'Program kaydedilirken bir sorun oluştu.', 'Program Aktif Edilemedi');
      } finally {
        setSavingProgramId(null);
      }
    },
    [router, saveCustomProgram, showErrorToast, showNotice, showToast, user]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        {/* Sayfa Üst Başlığı */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.headerBackBtn}
              activeOpacity={0.7}
              accessibilityLabel="Geri dön"
            >
              <BackIcon size={20} color={colors.text} />
            </TouchableOpacity>
            <View style={styles.headerTextCol}>
              <Text style={styles.screenTitle}>Program Havuzu</Text>
              <Text style={styles.screenSubtitle}>
                Haftalık antrenman programlarını keşfedin
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* ══════════════════════════════════════════════════
              1. SAYFANIN EN ÜSTÜNDEKİ MOR BUTON: KENDİ PROGRAMINI YAZ
              (Kullanıcının isteği: şimdiki sayfaya geçecek mor buton)
             ══════════════════════════════════════════════════ */}
          <TouchableOpacity
            style={styles.createOwnProgramHeroBtn}
            onPress={() => router.push('/(app)/program/custom' as any)}
            activeOpacity={0.82}
          >
            <View style={styles.createOwnHeroLeft}>
              <View style={styles.createOwnIconCircle}>
                <EditPencilIcon size={20} color={colors.purpleLight} />
              </View>
              <View style={styles.createOwnTextGroup}>
                <View style={styles.createOwnTitleRow}>
                  <Text style={styles.createOwnTitle}>Kendi Programını Yaz</Text>
                  <View style={styles.createOwnCustomBadge}>
                    <Text style={styles.createOwnCustomBadgeText}>Özel</Text>
                  </View>
                </View>
                <Text style={styles.createOwnSubtitle}>
                  Gün gün kendi split ve kas odaklarınızı sıfırdan oluşturun →
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* 2. UZMAN SİSTEMİ SPLIT ÖNERİSİ KARTI */}
          <TouchableOpacity
            style={styles.expertSplitHeroBtn}
            onPress={() => router.push('/(app)/expert/recommendation' as never)}
            activeOpacity={0.82}
          >
            <View style={styles.createOwnHeroLeft}>
              <View style={styles.expertSplitIconCircle}>
                <ExpertPulseIcon size={20} color={colors.emeraldLight} />
              </View>
              <View style={styles.createOwnTextGroup}>
                <View style={styles.createOwnTitleRow}>
                  <Text style={styles.createOwnTitle}>Uzman Sistemi Split Önerisi</Text>
                  <View style={styles.expertSplitBadge}>
                    <Text style={styles.expertSplitBadgeText}>Akıllı</Text>
                  </View>
                </View>
                <Text style={styles.expertSplitSubtitle}>
                  Ekipman, hedef kas ve sakatlık durumuna göre sana özel split →
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {/* Bölüm Başlığı + Sağda Popüler Plan Rozeti */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>SEÇİLEBİLİR POPÜLER PROGRAMLAR</Text>
            <View style={styles.sectionCountBadge}>
              <Text style={styles.sectionCountBadgeText}>
                {POPULAR_PROGRAMS.length} Popüler Plan
              </Text>
            </View>
          </View>

          {/* ══════════════════════════════════════════════════
              2. KART KART DİZİLEN PROGRAM HAVUZU LİSTESİ
             ══════════════════════════════════════════════════ */}
          <View style={styles.programCardsList}>
            {POPULAR_PROGRAMS.map((program) => (
              <ProgramPoolCard
                key={program.id}
                program={program}
                isExpanded={expandedId === program.id}
                isActive={activePresetId === program.id}
                isCurrentlySaving={savingProgramId === program.id}
                isSavingAny={isSaving}
                onToggle={toggleCard}
                onSelect={handleSelectProgram}
              />
            ))}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerTextCol: {
    flex: 1,
    minWidth: 0,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.4,
  },
  screenSubtitle: {
    fontSize: 12.5,
    color: colors.textMuted,
    marginTop: 4,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },

  // ─── En Üstteki Mor Buton: Kendi Programını Yaz ───
  createOwnProgramHeroBtn: {
    backgroundColor: '#131126',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(168, 85, 247, 0.45)',
    padding: 16,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: colors.purple,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 0,
  },
  expertSplitHeroBtn: {
    backgroundColor: '#0E1A1E',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(52, 211, 153, 0.42)',
    padding: 16,
    marginBottom: 22,
    overflow: 'hidden',
    shadowColor: colors.emeraldLight,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 0,
  },
  expertSplitIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderWidth: 1.2,
    borderColor: colors.emeraldLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expertSplitBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.emeraldLight,
  },
  expertSplitBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#080B14',
  },
  expertSplitSubtitle: {
    fontSize: 12,
    color: '#A7F3D0',
    marginTop: 3,
    lineHeight: 16,
    fontWeight: '500',
  },
  createOwnHeroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  createOwnIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(139, 92, 246, 0.22)',
    borderWidth: 1.2,
    borderColor: colors.purpleLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createOwnTextGroup: {
    flex: 1,
  },
  createOwnTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  createOwnTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  createOwnCustomBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.purpleLight,
  },
  createOwnCustomBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#080B14',
  },
  createOwnSubtitle: {
    fontSize: 12,
    color: colors.purpleLight,
    marginTop: 3,
    lineHeight: 16,
    fontWeight: '500',
  },

  // ─── Bölüm Başlığı ───
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textDim,
    letterSpacing: 0.8,
  },
  sectionCountBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  sectionCountBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },

  // ─── Program Kartları (Sakin, Net, AI Slop'suz Tasarım) ───
  programCardsList: {
    gap: 12,
  },
  programCard: {
    backgroundColor: '#0E1322',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  programCardExpanded: {
    borderColor: 'rgba(255, 255, 255, 0.16)',
    backgroundColor: '#111728',
  },
  programCardActive: {
    borderColor: 'rgba(16, 185, 129, 0.42)',
  },
  cardHeaderPressable: {
    padding: 16,
  },
  cardHeaderPressed: {
    opacity: 0.86,
  },
  cardHeaderTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardTitleGroup: {
    flex: 1,
    minWidth: 0,
  },
  cardTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.2,
  },
  activeInlineStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.emeraldLight,
  },
  activeInlineText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.emeraldLight,
  },
  cardMetaLine: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textMuted,
    marginTop: 4,
    lineHeight: 17,
  },
  cardMetaStrong: {
    color: '#E2E8F0',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  chevronWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronWrapOpen: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardTagline: {
    fontSize: 12.5,
    color: colors.textMuted,
    lineHeight: 18,
    marginTop: 8,
  },
  rhythmStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 12,
  },
  rhythmCell: {
    flex: 1,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rhythmCellWorkout: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  rhythmCellWorkoutActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  rhythmCellRest: {
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  rhythmCellText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  rhythmCellTextWorkout: {
    color: '#E2E8F0',
  },
  rhythmCellTextActive: {
    color: colors.emeraldLight,
  },
  rhythmCellTextRest: {
    color: '#475569',
  },

  // ─── Genişletilmiş İçerik ───
  expandedContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  strategySection: {
    paddingBottom: 4,
  },
  detailSectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  goalHeadline: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginTop: 4,
    lineHeight: 20,
  },
  goalDescText: {
    fontSize: 12.5,
    color: colors.textMuted,
    lineHeight: 18.5,
    marginTop: 6,
  },
  keyBenefitsList: {
    marginTop: 12,
    gap: 6,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  benefitBullet: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.emeraldLight,
    marginTop: 7,
  },
  benefitText: {
    flex: 1,
    fontSize: 12,
    color: '#CBD5E1',
    lineHeight: 17.5,
  },

  // ─── Haftalık Dağılım (7 Gün) ───
  scheduleSection: {
    marginTop: 16,
  },
  scheduleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  scheduleCountMeta: {
    fontSize: 11.5,
    fontWeight: '500',
    color: colors.textDim,
    fontVariant: ['tabular-nums'],
  },
  daysTable: {
    backgroundColor: '#0A0E19',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    overflow: 'hidden',
  },
  dayTableRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    gap: 12,
  },
  dayTableRowRest: {
    backgroundColor: 'rgba(255, 255, 255, 0.015)',
  },
  dayTableRowLast: {
    borderBottomWidth: 0,
  },
  dayColLeft: {
    width: 78,
    paddingTop: 1,
  },
  dayNameText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  dayNameTextRest: {
    color: colors.textDim,
  },
  dayColRight: {
    flex: 1,
    minWidth: 0,
  },
  daySessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dayStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dayStatusDotWorkout: {
    backgroundColor: colors.emerald,
  },
  dayStatusDotRest: {
    backgroundColor: '#334155',
  },
  dayTypeText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.text,
  },
  dayTypeTextRest: {
    color: colors.textDim,
  },
  dayFocusText: {
    fontSize: 11.5,
    color: colors.textMuted,
    lineHeight: 16.5,
    marginTop: 2,
  },
  dayFocusTextRest: {
    color: '#475569',
  },

  // ─── Programı Seç Butonu ───
  selectProgramBtn: {
    marginTop: 16,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: 'rgba(16, 185, 129, 0.55)',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectProgramActiveBtn: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderColor: 'rgba(16, 185, 129, 0.30)',
  },
  selectProgramDisabled: {
    opacity: 0.6,
  },
  selectProgramBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.emeraldLight,
  },
});
