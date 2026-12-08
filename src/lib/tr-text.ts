const TR_UPPER_REGEX = /[İIŞĞÜÖÇ]/g;
const TR_UPPER_MAP: Record<string, string> = {
  İ: 'i',
  I: 'ı',
  Ş: 'ş',
  Ğ: 'ğ',
  Ü: 'ü',
  Ö: 'ö',
  Ç: 'ç',
};

const TR_ALPHABET_ORDER =
  '0123456789abcçdefgğhıijklmnoöpqrsştuüvwxyz';

const TR_CHAR_RANK = new Map<string, number>();
for (let i = 0; i < TR_ALPHABET_ORDER.length; i += 1) {
  TR_CHAR_RANK.set(TR_ALPHABET_ORDER[i], i);
}

/**
 * Android Hermes JNI/ICU köprüsünü çağırmadan hızlı Türkçe küçük harf dönüşümü yapar.
 */
export function fastLowerTR(value?: string | null): string {
  const raw = String(value ?? '');
  if (!raw) return '';
  return raw.replace(TR_UPPER_REGEX, (ch) => TR_UPPER_MAP[ch] ?? ch).toLowerCase();
}

/**
 * Android Hermes JNI/ICU köprüsü olmadan deterministik Türkçe alfabetik karşılaştırma yapar.
 */
export function compareTR(a?: string | null, b?: string | null): number {
  const la = fastLowerTR(a);
  const lb = fastLowerTR(b);
  if (la === lb) return 0;

  const minLen = Math.min(la.length, lb.length);
  for (let i = 0; i < minLen; i += 1) {
    const ca = la[i];
    const cb = lb[i];
    if (ca === cb) continue;

    const ra = TR_CHAR_RANK.get(ca);
    const rb = TR_CHAR_RANK.get(cb);
    if (ra !== undefined && rb !== undefined) {
      return ra - rb;
    }
    if (ra !== undefined) return 1;
    if (rb !== undefined) return -1;
    return ca < cb ? -1 : 1;
  }

  return la.length - lb.length;
}
