import type { ApiErrorInfo } from "../types/common";

const ENGLISH_DEFAULT_DETAILS = new Set([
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
]);

// Backend hataları genelde {"detail": "mesaj"} veya {"detail": {"message": "..."}} biçiminde gelir.
// 422'de detail bir liste olur veya varsayılan İngilizce mesaj dönerse undefined dönerek Türkçe mesaja düşülür.
function extractDetail(body: unknown): string | undefined {
  if (typeof body === "object" && body !== null && "detail" in body) {
    const detail = body.detail;
    if (typeof detail === "string") {
      const trimmed = detail.trim();
      if (trimmed && !ENGLISH_DEFAULT_DETAILS.has(trimmed.toLowerCase())) {
        return trimmed;
      }
      return undefined;
    }
    if (typeof detail === "object" && detail !== null && "message" in detail) {
      const nestedMsg = (detail as { message?: unknown }).message;
      if (typeof nestedMsg === "string" && nestedMsg.trim()) {
        return nestedMsg.trim();
      }
    }
  }
  return undefined;
}

function clientFallbackMessage(status: number): string {
  switch (status) {
    case 400:
      return "Girilen bilgiler veya istek geçersiz.";
    case 403:
      return "Bu işlem için yetkiniz bulunmuyor.";
    case 404:
      return "Aranan kayıt bulunamadı.";
    case 405:
      return "Bu işlem şu anda desteklenmiyor.";
    case 408:
      return "Sunucu zamanında yanıt vermedi. Bağlantını kontrol edip tekrar dene.";
    case 409:
      return "Bu işlem mevcut kayıtlarla çakışıyor.";
    case 413:
      return "Gönderilen dosya veya veri boyutu çok büyük.";
    default:
      return "İşlem tamamlanamadı. Lütfen bilgileri kontrol edip tekrar deneyin.";
  }
}

export function httpErrorFrom(
  status: number,
  body: unknown,
  retryAfter: string | null
): ApiErrorInfo {
  const detailText = extractDetail(body);

  if (status === 429) {
    const seconds = Number(retryAfter);
    const retryAfterSeconds =
      retryAfter !== null && Number.isFinite(seconds) && seconds > 0
        ? seconds
        : undefined;
    return {
      kind: "rate-limited",
      message: "Çok fazla istek gönderildi. Lütfen biraz bekleyin.",
      status,
      retryAfterSeconds,
    };
  }

  if (status === 401) {
    return {
      kind: "unauthorized",
      message: detailText ?? "Yetkisiz erişim. Lütfen tekrar giriş yapın.",
      status,
    };
  }

  if (status === 422) {
    return {
      kind: "validation",
      message: "Girilen bilgiler geçersiz.",
      status,
    };
  }

  if (status >= 500 && status < 600) {
    return {
      kind: "server",
      message: "Sunucu hatası. Lütfen daha sonra tekrar deneyin.",
      status,
    };
  }

  if (status >= 400 && status < 500) {
    return {
      kind: "client",
      message: detailText ?? clientFallbackMessage(status),
      status,
    };
  }

  return {
    kind: "unknown",
    message: "Bilinmeyen bir hata oluştu.",
    status,
  };
}