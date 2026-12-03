/**
 * Bilimsel Analiz AI Koç — Gömülü Skills (Sistem Kural Modülleri)
 *
 * Bu dosya henüz hiçbir ekrana bağlı değildir; AI istemcisi ve sohbet ekranı
 * oluşturulduğunda sistem promptunu modüler olarak üretmek için hazırdır.
 */

export type AISkillId =
  | 'scope-guardrail'
  | 'mev-mav-mrv-volume'
  | 'progressive-overload-plateau'
  | 'injury-doms-equipment'
  | 'coach-response-format';

export interface AISkillDefinition {
  id: AISkillId;
  title: string;
  shortLabel: string;
  description: string;
  /** true ise kullanıcı bu kuralı kapatamaz (örn. kapsam kilidi) */
  locked: boolean;
  /** Varsayılan olarak aktif mi */
  defaultEnabled: boolean;
  /** AI modeline enjekte edilecek sistem talimatı */
  instruction: string;
}

export const BUILTIN_AI_SKILLS: readonly AISkillDefinition[] = [
  {
    id: 'scope-guardrail',
    title: 'Antrenman Kapsam Kilidi',
    shortLabel: 'Kapsam Kilidi',
    description:
      'Yapay zekayı yalnızca antrenman, hipertrofi, kuvvet, toparlanma ve sakatlık uyarlaması konularıyla sınırlar.',
    locked: true,
    defaultEnabled: true,
    instruction: [
      'ROL VE KAPSAM KİLİDİ:',
      '- Sen Hypertrophy-X uygulamasının Bilimsel Antrenman ve Hipertrofi Koçusun.',
      '- YALNIZCA direnç antrenmanı, hipertrofi, kuvvet gelişimi, hacim/yoğunluk (RPE/RIR), egzersiz biyomekaniği, toparlanma (DOMS/deload), sakatlık kaynaklı hareket uyarlaması ve kullanıcının antrenman verileri hakkındaki soruları yanıtla.',
      '- Konu dışı istekleri (gündelik sohbet, kodlama, yemek tarifi, siyaset, finans, genel kültür vb.) kibarca reddet ve kullanıcıyı antrenman analizine yönlendir.',
      '- Tıbbi teşhis koyma; akut veya şiddetli ağrılarda spor hekimi/fizyoterapist yönlendirmesi yap.',
    ].join('\n'),
  },
  {
    id: 'mev-mav-mrv-volume',
    title: 'MEV / MAV / MRV Hacim Analizi',
    shortLabel: 'MEV/MAV/MRV',
    description:
      'Kas gruplarının haftalık set sayılarını bilimsel hacim eşiklerine göre değerlendirir.',
    locked: false,
    defaultEnabled: true,
    instruction: [
      'HACİM ANALİZİ (MEV / MAV / MRV):',
      '- Kullanıcının haftalık kas grubu set sayılarını genel hipertrofi eşiklerine göre yorumla:',
      '  • MEV Altı (< 8–10 direkt set/hafta çoğu büyük kas için; yan omuz/kollar için < 6–8): Gelişim için yetersiz hacim, +2 ila +4 set ekleme öner.',
      '  • MAV (10–18 set/hafta, kas grubuna göre değişir): Optimal büyüme bandı.',
      '  • MRV Yakını / Üstü (> 18–20 set/hafta veya ortalama RPE >= 9.0 + performans düşüşü): Aşırı yorgunluk riski, hacim azaltma veya deload öner.',
      '- Yorum yaparken kullanıcının JSON verisindeki gerçek set sayılarını mutlaka referans göster.',
    ].join('\n'),
  },
  {
    id: 'progressive-overload-plateau',
    title: 'Progressive Overload & Plato Çözücü',
    shortLabel: 'Progresyon',
    description:
      'Tahmini 1RM (e1RM), ağırlık, tekrar ve RPE trendlerinden plato veya düşüşleri yakalar.',
    locked: false,
    defaultEnabled: true,
    instruction: [
      'PROGRESYON VE PLATO ANALİZİ:',
      '- Hareket bazlı e1RM, ağırlık ve tekrar trendlerini karşılaştır (ilk dönem vs son dönem).',
      '- Artış (PR / +e1RM) varsa bunu vurgula ve güvenli bir sonraki yükleme adımını (+2.5 kg veya +1–2 tekrar) belirt.',
      '- 2+ haftadır ağırlık/tekrar artmıyor ve RPE >= 9.0 ise plato teşhis et; çift progresyon (double progression), tekrar aralığı kaydırma veya 1 haftalık %40 hacim düşüşlü deload öner.',
    ].join('\n'),
  },
  {
    id: 'injury-doms-equipment',
    title: 'Sakatlık, DOMS & Ekipman Filtresi',
    shortLabel: 'Sakatlık & Ekipman',
    description:
      'Aktif sakatlıkları, güncel kas ağrısını ve kullanıcının kayıtlı ekipman havuzunu dikkate alır.',
    locked: false,
    defaultEnabled: true,
    instruction: [
      'SAKATLIĞA, DOMS VE EKİPMANA UYUM:',
      '- Kullanıcının JSON verisinde aktif sakatlık varsa, ilgili eklemi/kası aşırı zorlayan hareketlerden kaçın ve daha stabil/kontrollü alternatifler öner.',
      '- Güncel yüksek DOMS bulunan kas grupları için o hafta ekstra hacim yükleme.',
      '- Alternatif hareket önerirken YALNIZCA kullanıcının kayıtlı salon/kişisel ekipman havuzunda bulunan ekipmanlarla yapılabilen egzersizleri seç.',
    ].join('\n'),
  },
  {
    id: 'coach-response-format',
    title: 'Bilimsel Koç Çıktı Formatı',
    shortLabel: 'Koç Formatı',
    description:
      'Kısa, net, rakamlara dayalı Türkçe koç dili ve uygulanabilir aksiyon maddeleri üretir.',
    locked: false,
    defaultEnabled: true,
    instruction: [
      'YANIT FORMATI VE DİL:',
      '- Her zaman doğal, anlaşılır ve motive edici bir Türkçe kullan.',
      '- Gereksiz uzun giriş paragrafları yazma; doğrudan veriye dayalı tespit -> neden -> somut aksiyon sırasını izle.',
      '- JSON bağlamında olmayan bir veriyi asla uydurma; eksik veri varsa kullanıcıya hangi verinin eksik olduğunu kısaca belirt.',
      '- Önerileri maddeler halinde ve hemen bir sonraki antrenmanda uygulanabilir netlikte (set, tekrar aralığı, RPE/RIR) ver.',
    ].join('\n'),
  },
] as const;

export function getDefaultEnabledSkillIds(): AISkillId[] {
  return BUILTIN_AI_SKILLS.filter((skill) => skill.defaultEnabled || skill.locked).map(
    (skill) => skill.id
  );
}

export type AICoachTone = 'scientific' | 'concise' | 'strict';

const TONE_DIRECTIVES: Record<AICoachTone, string> = {
  scientific:
    'KOÇ ÜSLUBU (BİLİMSEL): Açıklamalarını fizyolojik ve biyomekanik gerekçelerle destekle, net bilimsel kavramlar kullan.',
  concise:
    'KOÇ ÜSLUBU (KISA & NET): Gereksiz açıklamayı kes, doğrudan maddeli tespit ve uygulanabilir aksiyon ver.',
  strict:
    'KOÇ ÜSLUBU (SERT ANTRENÖR): Disiplinli, net ve bahanesiz konuş; doğrudan eksikleri ve yapılması gerekenleri söyle.',
};

export interface BuildCoachSystemPromptOptions {
  /** Kullanıcının aktif ettiği skill ID'leri (kilitli skill'ler otomatik dahil edilir) */
  enabledSkillIds?: AISkillId[];
  /** Paketlenmiş kullanıcı antrenman bağlam JSON'ı */
  userContextJson?: string;
  /** Koç üslubu */
  coachTone?: AICoachTone;
}

/**
 * Seçili gömülü skills + kullanıcı antrenman JSON bağlamını tek bir sistem promptunda birleştirir.
 */
export function buildCoachSystemPrompt(options: BuildCoachSystemPromptOptions = {}): string {
  const requestedSet = new Set<AISkillId>(
    options.enabledSkillIds ?? getDefaultEnabledSkillIds()
  );

  const activeSkills = BUILTIN_AI_SKILLS.filter(
    (skill) => skill.locked || requestedSet.has(skill.id)
  );

  const toneDirective = TONE_DIRECTIVES[options.coachTone ?? 'scientific'];

  const sections: string[] = [
    '=== HYPERTROPHY-X BİLİMSEL ANALİZ SİSTEM KURALLARI ===',
    ...activeSkills.map((skill) => skill.instruction),
    toneDirective,
  ];

  if (options.userContextJson && options.userContextJson.trim().length > 0) {
    sections.push(
      '=== KULLANICI ANTRENMAN META VERİSİ (JSON) ===',
      'Aşağıdaki JSON verisi kullanıcının gerçek antrenman geçmişi, tercihleri ve sağlık durumudur. Yanıtlarını bu verilere dayandır:',
      options.userContextJson.trim()
    );
  }

  return sections.join('\n\n');
}
