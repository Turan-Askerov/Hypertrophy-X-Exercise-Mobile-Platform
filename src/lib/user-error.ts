import { ApiError } from "../api/api-error.ts";

export type ResolvedUserError = {
  title: string;
  reasonLabel: string;
  message: string;
  isConnectionError: boolean;
};

const EXACT_ENGLISH_DEFAULT_DETAILS = new Set([
  "not found",
  "method not allowed",
  "internal server error",
  "bad gateway",
  "service unavailable",
  "gateway timeout",
  "unauthorized",
  "forbidden",
  "bad request",
  "unprocessable entity",
  "conflict",
  "too many requests",
]);

const TECHNICAL_ERROR_PATTERNS: RegExp[] = [
  /network request failed/i,
  /failed to fetch/i,
  /load failed/i,
  /aborterror/i,
  /\btimeout\b/i,
  /timed out/i,
  /econnrefused/i,
  /econnreset/i,
  /enotfound/i,
  /etimedout/i,
  /\btypeerror\b/i,
  /\breferenceerror\b/i,
  /\bsyntaxerror\b/i,
  /\brangeerror\b/i,
  /cannot read propert/i,
  /undefined is not/i,
  /null is not/i,
  /json parse/i,
  /unexpected token/i,
  /expecting value/i,
  /\bnonetype\b/i,
  /object is not/i,
  /stack trace/i,
  /traceback/i,
  /sqlite/i,
  /psycopg/i,
  /postgres/i,
  /unique constraint/i,
  /foreign key/i,
  /integrityerror/i,
  /operationalerror/i,
  /relation "/i,
  /no such table/i,
  /no such column/i,
  /syntax error at/i,
  /duplicate key/i,
  /\bindex\s+[a-z0-9_."`]+/i,
  /internal server error/i,
  /bad gateway/i,
  /service unavailable/i,
  /gateway timeout/i,
  /bad request/i,
  /method not allowed/i,
  /unprocessable entity/i,
  /api_key/i,
  /resource_exhausted/i,
  /quota exceeded/i,
  /\bv1beta\b/i,
  /\.env\b/i,
  /expo_public_/i,
  /\(\d{3}\)/,
];

const NETWORK_RAW_PATTERN =
  /network request failed|failed to fetch|load failed|econnrefused|econnreset|enotfound|networkerror|offline/i;

const TIMEOUT_RAW_PATTERN = /aborterror|timed out|\btimeout\b|etimedout/i;

function formatRetryWait(seconds: number): string {
  const safe = Math.max(1, Math.ceil(seconds));
  if (safe < 60) {
    return `${safe} saniye`;
  }
  return `${Math.ceil(safe / 60)} dakika`;
}

/**
 * Bir hata metninin kullanıcıya gösterilmemesi gereken teknik, SQL/indeks,
 * geliştirici ortamı veya ham İngilizce sistem mesajı içerip içermediğini denetler.
 */
export function isTechnicalErrorText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;

  if (EXACT_ENGLISH_DEFAULT_DETAILS.has(trimmed.toLowerCase())) {
    return true;
  }

  return TECHNICAL_ERROR_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function resolveClientMeta(
  status: number | undefined,
  fallbackTitle: string
): { title: string; reasonLabel: string } {
  switch (status) {
    case 403:
      return { title: "Yetki Hatası", reasonLabel: "YETKİ HATASI" };
    case 404:
      return { title: "Kayıt Bulunamadı", reasonLabel: "KAYIT BULUNAMADI" };
    case 409:
      return { title: "İşlem Çakışması", reasonLabel: "İŞLEM ÇAKIŞMASI" };
    case 413:
      return { title: "Dosya Çok Büyük", reasonLabel: "BOYUT SINIRI" };
    default:
      return { title: fallbackTitle, reasonLabel: "İŞLEM HATASI" };
  }
}

/**
 * Yakalanan herhangi bir hatayı kullanıcının anlayacağı sade Türkçe başlık,
 * neden etiketi ve açıklamaya dönüştürür; teknik sızıntıları filtreler.
 */
export function getUserErrorInfo(
  err: unknown,
  fallbackMessage: string,
  fallbackTitle = "İşlem Tamamlanamadı"
): ResolvedUserError {
  if (err instanceof ApiError) {
    switch (err.info.kind) {
      case "network":
        return {
          title: "Bağlantı Hatası",
          reasonLabel: "BAĞLANTI HATASI",
          message: "İnternet bağlantısı kurulamadı. Bağlantını kontrol edip tekrar dene.",
          isConnectionError: true,
        };
      case "timeout":
        return {
          title: "Bağlantı Zaman Aşımı",
          reasonLabel: "ZAMAN AŞIMI",
          message: "Sunucu zamanında yanıt vermedi. Bağlantını kontrol edip birazdan tekrar dene.",
          isConnectionError: true,
        };
      case "server":
        return {
          title: "Sunucu Hatası",
          reasonLabel: "SUNUCU HATASI",
          message: "Sunucu geçici olarak yanıt veremiyor. Lütfen biraz sonra tekrar dene.",
          isConnectionError: false,
        };
      case "rate-limited": {
        const wait = err.info.retryAfterSeconds;
        return {
          title: "Çok Fazla Deneme",
          reasonLabel: "İŞLEM LİMİTİ",
          message:
            wait !== undefined
              ? `Çok fazla istek gönderildi. Lütfen ${formatRetryWait(wait)} bekleyip tekrar dene.`
              : "Çok kısa sürede çok fazla istek gönderildi. Lütfen biraz bekleyip tekrar dene.",
          isConnectionError: false,
        };
      }
      case "unauthorized": {
        const clean = err.message.trim();
        return {
          title: "Oturum Hatası",
          reasonLabel: "OTURUM DOĞRULAMA",
          message: !isTechnicalErrorText(clean)
            ? clean
            : "Oturumunun süresi dolmuş olabilir. Lütfen tekrar giriş yap.",
          isConnectionError: false,
        };
      }
      case "validation":
        return {
          title: "Geçersiz Bilgi",
          reasonLabel: "DOĞRULAMA HATASI",
          message: "Girilen bilgiler geçersiz. Lütfen alanları kontrol edip tekrar dene.",
          isConnectionError: false,
        };
      case "client": {
        const meta = resolveClientMeta(err.info.status, fallbackTitle);
        const clean = err.message.trim();
        return {
          title: meta.title,
          reasonLabel: meta.reasonLabel,
          message: !isTechnicalErrorText(clean) ? clean : fallbackMessage,
          isConnectionError: false,
        };
      }
      default:
        return {
          title: fallbackTitle,
          reasonLabel: "BEKLENMEYEN HATA",
          message: fallbackMessage,
          isConnectionError: false,
        };
    }
  }

  const rawMsg =
    err instanceof Error ? err.message : typeof err === "string" ? err : "";

  if (NETWORK_RAW_PATTERN.test(rawMsg)) {
    return {
      title: "Bağlantı Hatası",
      reasonLabel: "BAĞLANTI HATASI",
      message: "İnternet bağlantısı kurulamadı. Bağlantını kontrol edip tekrar dene.",
      isConnectionError: true,
    };
  }

  if (TIMEOUT_RAW_PATTERN.test(rawMsg)) {
    return {
      title: "Bağlantı Zaman Aşımı",
      reasonLabel: "ZAMAN AŞIMI",
      message: "Sunucu zamanında yanıt vermedi. Bağlantını kontrol edip birazdan tekrar dene.",
      isConnectionError: true,
    };
  }

  const clean = rawMsg.trim();
  if (clean && !isTechnicalErrorText(clean)) {
    return {
      title: fallbackTitle,
      reasonLabel: "İŞLEM HATASI",
      message: clean,
      isConnectionError: false,
    };
  }

  return {
    title: fallbackTitle,
    reasonLabel: "BEKLENMEYEN HATA",
    message: fallbackMessage,
    isConnectionError: false,
  };
}

/**
 * Yakalanan hatadan yalnızca son kullanıcıya gösterilebilecek güvenli Türkçe mesajı döndürür.
 */
export function getUserErrorMessage(err: unknown, fallbackMessage: string): string {
  return getUserErrorInfo(err, fallbackMessage).message;
}
