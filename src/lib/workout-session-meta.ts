export type SessionTypeDetail = {
  name: string;
  subtitle: string;
  tag?: string;
};

export const SESSION_DETAILS: Record<string, SessionTypeDetail> = {
  Push: {
    name: 'Push (İtiş)',
    subtitle: 'Göğüs · Omuz · Triceps',
    tag: 'Split PPL',
  },
  Pull: {
    name: 'Pull (Çekiş)',
    subtitle: 'Sırt · Biceps · Arka Omuz',
    tag: 'Split PPL',
  },
  Legs: {
    name: 'Legs (Bacak)',
    subtitle: 'Quadriceps · Hamstrings · Kalça · Calf',
    tag: 'Split PPL',
  },
  Upper: {
    name: 'Upper (Üst Vücut)',
    subtitle: 'Göğüs · Sırt · Omuz · Kollar',
    tag: 'Bölgesel',
  },
  'Üst Vücut': {
    name: 'Upper (Üst Vücut)',
    subtitle: 'Göğüs · Sırt · Omuz · Kollar',
    tag: 'Bölgesel',
  },
  Lower: {
    name: 'Lower (Alt Vücut)',
    subtitle: 'Ön/Arka Bacak · Kalça · Karın (Core)',
    tag: 'Bölgesel',
  },
  'Alt Vücut': {
    name: 'Lower (Alt Vücut)',
    subtitle: 'Ön/Arka Bacak · Kalça · Karın (Core)',
    tag: 'Bölgesel',
  },
  'Full Body': {
    name: 'Full Body (Tüm Vücut)',
    subtitle: 'Bileşik Tüm Ana Kas Grupları',
    tag: 'Fonksiyonel',
  },
  'Tam Vücut': {
    name: 'Full Body (Tüm Vücut)',
    subtitle: 'Bileşik Tüm Ana Kas Grupları',
    tag: 'Fonksiyonel',
  },
  Arms: {
    name: 'Arms (Kol)',
    subtitle: 'Biceps · Triceps · Ön Kol',
    tag: 'İzole',
  },
  Core: {
    name: 'Core (Karın)',
    subtitle: 'Abs · Oblikler · Karın & Stabilite',
    tag: 'İzole',
  },
  Rotatorlar: {
    name: 'Rotatorlar (Omuz ve Kalça)',
    subtitle: 'Omuz Stabilizasyonu · Kalça Mobilite',
    tag: 'Stabilite',
  },
  Kardiyo: {
    name: 'Kardiyo & Kondisyon',
    subtitle: 'Kardiyovasküler Dayanıklılık & Yağ Yakımı',
    tag: 'Kondisyon',
  },
  Diğer: {
    name: 'Özel Seans (Tüm Hareketler)',
    subtitle: 'Kişiselleştirilmiş antrenman seansı',
    tag: 'Özel',
  },
  Custom: {
    name: 'Özel Seans (Tüm Hareketler)',
    subtitle: 'Kişiselleştirilmiş antrenman seansı',
    tag: 'Özel',
  },
};

export function getSessionInfo(type?: string | null): SessionTypeDetail {
  if (type && SESSION_DETAILS[type]) {
    return SESSION_DETAILS[type];
  }
  return {
    name: type || 'Özel Seans',
    subtitle: 'Özel antrenman seansı',
    tag: 'Özel',
  };
}

export function formatDotDate(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length === 3) {
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
  }
  return iso;
}

export const ORDERED_SESSION_TYPES = [
  'Push',
  'Pull',
  'Legs',
  'Upper',
  'Lower',
  'Full Body',
  'Arms',
  'Core',
  'Rotatorlar',
  'Kardiyo',
] as const;
