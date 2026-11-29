// Karşılığı: backend/expert_system/recommendation.py (_number)
// toNumber ve sayı yardımcıları

export const MAX_SET_REPS = 99;
export const MAX_SET_WEIGHT_KG = 500;

/**
 * Tekrar sayısını [0, 99] aralığında tam sayıya sınırlar.
 */
export function clampSetReps(reps: number): number {
  if (!Number.isFinite(reps)) return 0;
  return Math.min(MAX_SET_REPS, Math.max(0, Math.trunc(reps)));
}

/**
 * Ağırlığı (kg) [0, 500] aralığına sınırlar.
 */
export function clampSetWeight(weightKg: number): number {
  if (!Number.isFinite(weightKg)) return 0;
  return Math.min(MAX_SET_WEIGHT_KG, Math.max(0, weightKg));
}

/**
 * Kullanıcının girdiği tekrar metnini temizler ve en fazla 99 ile sınırlar.
 */
export function parseSetRepsInput(rawText: string): { text: string; value: number } {
  const digits = rawText.replace(/\D/g, '');
  if (!digits) {
    return { text: '', value: 0 };
  }
  const parsed = parseInt(digits, 10);
  if (!Number.isFinite(parsed)) {
    return { text: '', value: 0 };
  }
  const value = clampSetReps(parsed);
  return { text: String(value), value };
}

/**
 * Kullanıcının girdiği ağırlık (kg) metnini ondalık dostu biçimde temizler
 * ve en fazla 500 kg ile sınırlar.
 */
export function parseSetWeightInput(rawText: string): { text: string; value: number } {
  let sanitized = '';
  let hasSeparator = false;

  for (const ch of rawText) {
    if (ch >= '0' && ch <= '9') {
      sanitized += ch;
    } else if ((ch === '.' || ch === ',') && !hasSeparator) {
      sanitized += ch;
      hasSeparator = true;
    }
  }

  if (!sanitized) {
    return { text: '', value: 0 };
  }

  if (sanitized === '.' || sanitized === ',') {
    return { text: `0${sanitized}`, value: 0 };
  }

  if (sanitized.startsWith('.') || sanitized.startsWith(',')) {
    sanitized = `0${sanitized}`;
  }

  const cleaned = sanitized.replace(/^0+(?=\d)/, '');
  const numeric = parseFloat(cleaned.replace(',', '.'));
  if (!Number.isFinite(numeric)) {
    return { text: '', value: 0 };
  }

  if (numeric >= MAX_SET_WEIGHT_KG) {
    return { text: String(MAX_SET_WEIGHT_KG), value: MAX_SET_WEIGHT_KG };
  }

  return {
    text: cleaned,
    value: Math.max(0, numeric),
  };
}

/**
 * Bilinmeyen değeri sayıya çevirir. null/undefined/"" → fallback.
 * 0, false, "" gibi falsy ama geçerli değerleri korur.
 */
export function toNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Ağırlığı kullanıcıya gösterilecek biçime çevirir.
 * 80   → "80"
 * 80.5 → "80.5"
 * 0    → "0"
 */
export function formatWeight(kg: number): string {
  if (!Number.isFinite(kg)) return '0';
  // Ondalık kısmı varsa göster, yoksa tam sayı
  return kg % 1 === 0 ? String(Math.round(kg)) : kg.toFixed(1);
}

/**
 * Yüzde biçimi. 87.333 → "87.3"
 * Varsayılan 1 ondalık basamak.
 */
export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  const clamped = Math.min(100, Math.max(0, value));
  return clamped.toFixed(decimals);
}
