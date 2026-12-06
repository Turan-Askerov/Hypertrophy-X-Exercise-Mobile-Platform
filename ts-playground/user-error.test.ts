import assert from "node:assert/strict";
import { ApiError } from "../src/api/api-error.ts";
import { getUserErrorInfo, getUserErrorMessage, isTechnicalErrorText } from "../src/lib/user-error.ts";

assert.equal(isTechnicalErrorText("UNIQUE constraint failed: users.email"), true);
assert.equal(isTechnicalErrorText("Not Found"), true);
assert.equal(isTechnicalErrorText("Network request failed"), true);
assert.equal(isTechnicalErrorText("Mevcut şifrenizi hatalı girdiniz."), false);

// ApiError ağ & zaman aşımı
const netErr = new ApiError({ kind: "network", message: "raw" });
const netInfo = getUserErrorInfo(netErr, "Kayıt yapılamadı.");
assert.equal(netInfo.title, "Bağlantı Hatası");
assert.equal(netInfo.reasonLabel, "BAĞLANTI HATASI");
assert.equal(netInfo.isConnectionError, true);

const timeoutInfo = getUserErrorInfo(new ApiError({ kind: "timeout", message: "raw" }), "Kayıt yapılamadı.");
assert.equal(timeoutInfo.title, "Bağlantı Zaman Aşımı");
assert.equal(timeoutInfo.isConnectionError, true);

// ApiError sunucu & hız limiti
const srvInfo = getUserErrorInfo(new ApiError({ kind: "server", message: "sqlite error" }), "Kayıt yapılamadı.");
assert.equal(srvInfo.title, "Sunucu Hatası");
assert.equal(srvInfo.reasonLabel, "SUNUCU HATASI");

const rlInfo = getUserErrorInfo(
  new ApiError({ kind: "rate-limited", message: "raw", retryAfterSeconds: 45 }),
  "Kayıt yapılamadı."
);
assert.ok(rlInfo.message.includes("45 saniye"));

// Ham SQL / Python / JS sızıntısı filtrelemesi
assert.equal(
  getUserErrorMessage(new Error("psycopg.errors.UniqueViolation: duplicate key"), "Profil güncellenemedi."),
  "Profil güncellenemedi."
);
assert.equal(
  getUserErrorMessage(new Error("Cannot read properties of undefined (reading 'id')"), "İşlem başarısız."),
  "İşlem başarısız."
);
assert.equal(
  getUserErrorMessage(new Error("Network request failed"), "İşlem başarısız."),
  "İnternet bağlantısı kurulamadı. Bağlantını kontrol edip tekrar dene."
);

// Temiz Türkçe iş kuralı mesajı korunur
assert.equal(
  getUserErrorMessage(new ApiError({ kind: "client", status: 400, message: "Bu e-posta adresi başka bir kullanıcı tarafından kullanılmaktadır." }), "İşlem başarısız."),
  "Bu e-posta adresi başka bir kullanıcı tarafından kullanılmaktadır."
);

console.log("user-error testleri geçti ✅");
