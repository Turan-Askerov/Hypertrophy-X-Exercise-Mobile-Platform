import assert from "node:assert/strict";
import {
  DEFAULT_WEEKLY_SCHEDULE,
  WEEKDAYS,
  alignCustomWeekToProfileDays,
  applyProfileRestDaysToCustomWeek,
  buildDefaultWeeklySchedule,
  getRecommendedRestIndices,
  isRestDayLabel,
  parseCustomProgramWeeks,
} from "../src/lib/custom-program.ts";

// 1. Boş / geçersiz custom_split değerlerinde varsayılan programa düşmeli
for (const emptyInput of [undefined, null, "", "   ", "[]", "bozuk-json", "[{}]"]) {
  const res = parseCustomProgramWeeks(emptyInput);
  assert.equal(res.hasCustomProgram, false);
  assert.equal(res.weeks.length, 1);
  assert.equal(res.weeks[0].length, 7);
  assert.deepEqual(
    res.weeks[0].map((d) => d.type),
    DEFAULT_WEEKLY_SCHEDULE.map((d) => d.type)
  );
}

// 2. 2 boyutlu (çok haftalık) özel program tüm hafta ve textbox verilerini korumalı
const multiWeekSplit = JSON.stringify([
  [
    { day: "Pazartesi", type: "Push A", focus: "Göğüs, Omuz, Triceps", isRest: false, content_status: "ready", exercises: [{ name: "Bench Press" }] },
    { day: "Salı", type: "Pull A", focus: "Sırt, Biceps", isRest: false },
    { day: "Çarşamba", type: "Legs A", focus: "Quads, Hamstring", isRest: false },
    { day: "Perşembe", type: "Dinlenme", focus: "CNS Toparlanma", isRest: true },
    { day: "Cuma", type: "Push B", focus: "Üst Göğüs, Yan Omuz", isRest: false },
    { day: "Cumartesi", type: "Pull B", focus: "Trapez, Arka Omuz", isRest: false },
    { day: "Pazar", type: "Legs B", focus: "Gluteus, Calf", isRest: false },
  ],
  [
    { day: "Pazartesi", type: "Upper", focus: "Üst Vücut Kuvvet", isRest: false },
    { day: "Salı", type: "Lower", focus: "Alt Vücut Kuvvet", isRest: false },
    { day: "Çarşamba", type: "Dinlenme", focus: "Toparlanma", isRest: true },
    { day: "Perşembe", type: "Upper", focus: "Üst Vücut Hacim", isRest: false },
    { day: "Cuma", type: "Lower", focus: "Alt Vücut Hacim", isRest: false },
    { day: "Cumartesi", type: "Dinlenme", focus: "Yürüyüş", isRest: true },
    { day: "Pazar", type: "Dinlenme", focus: "Toparlanma", isRest: true },
  ],
]);

const parsedMulti = parseCustomProgramWeeks(multiWeekSplit);
assert.equal(parsedMulti.hasCustomProgram, true);
assert.equal(parsedMulti.weeks.length, 2);
assert.equal(parsedMulti.weeks[0][0].type, "Push A");
assert.equal(parsedMulti.weeks[0][0].focus, "Göğüs, Omuz, Triceps");
assert.equal(parsedMulti.weeks[0][3].isRest, true);
assert.equal(parsedMulti.weeks[1][0].type, "Upper");
assert.equal(parsedMulti.weeks[1][5].isRest, true);
assert.equal("content_status" in parsedMulti.weeks[0][0], false);
assert.equal("exercises" in parsedMulti.weeks[0][0], false);
assert.equal(parsedMulti.firstWeekDashboardDays[0].exercises?.length, 1);

// 3. 1 boyutlu eski split dizisi de 1 haftalık düzene çevrilmeli
const flatWeekSplit = JSON.stringify(
  WEEKDAYS.map((day, idx) => ({
    day,
    type: idx === 2 ? "Dinlenme Günü" : `Gün ${idx + 1}`,
    focus: idx === 2 ? "" : `Bölge ${idx + 1}`,
    isRest: idx === 2,
  }))
);

const parsedFlat = parseCustomProgramWeeks(flatWeekSplit);
assert.equal(parsedFlat.hasCustomProgram, true);
assert.equal(parsedFlat.weeks.length, 1);
assert.equal(parsedFlat.weeks[0][0].type, "Gün 1");
assert.equal(parsedFlat.weeks[0][0].focus, "Bölge 1");
assert.equal(parsedFlat.weeks[0][2].isRest, true);
assert.equal(parsedFlat.weeks[0][2].focus, "Toparlanma");

// 4. Dinlenme etiketi kontrolü
assert.equal(isRestDayLabel("Dinlenme Günü"), true);
assert.equal(isRestDayLabel("Push A"), false);

// 5. Önerilen dinlenme günleri (backend _training_positions ile uyumlu)
assert.deepEqual(Array.from(getRecommendedRestIndices(3)).sort(), [1, 3, 5, 6]);
assert.deepEqual(Array.from(getRecommendedRestIndices(4)).sort(), [2, 4, 6]);
assert.deepEqual(Array.from(getRecommendedRestIndices(5)).sort(), [3, 6]);
assert.deepEqual(Array.from(getRecommendedRestIndices(6)).sort(), [6]);
assert.deepEqual(Array.from(getRecommendedRestIndices(7)).sort(), []);

// 6. Profil gün sayısına göre varsayılan program üretimi
const default5 = buildDefaultWeeklySchedule(5);
assert.equal(default5.filter((d) => !d.isRest).length, 5);
assert.equal(default5.filter((d) => d.isRest).length, 2);
assert.equal(default5[3].isRest, true);
assert.equal(default5[6].isRest, true);

// 7. Tüm günleri dolu (0/7 dinlenme) özel programda eksik dinlenme günlerini profille tamamlama
const sevenDayNoRest = [
  { day: "Pazartesi", type: "Pull Day", focus: "Sırt", isRest: false, exercises: [{ name: "Row" }] },
  { day: "Salı", type: "Omuz Day", focus: "Omuz", isRest: false, exercises: [{ name: "OHP" }] },
  { day: "Çarşamba", type: "Push Day", focus: "Göğüs", isRest: false, exercises: [{ name: "Bench" }] },
  { day: "Perşembe", type: "Arms Day", focus: "Kol", isRest: false, exercises: [{ name: "Curl" }] },
  { day: "Cuma", type: "Pull", focus: "", isRest: false, exercises: [] },
  { day: "Cumartesi", type: "Push Day", focus: "Göğüs", isRest: false, exercises: [{ name: "Dips" }] },
  { day: "Pazar", type: "Legs Day", focus: "Bacak", isRest: false, exercises: [{ name: "Squat" }] },
];
const healed5 = applyProfileRestDaysToCustomWeek(sevenDayNoRest, 5);
assert.equal(healed5.filter((d) => d.isRest).length, 2);
// Önce egzersizsiz Cuma (4), ardından önerilen Pazar (6) dinlenmeye ayrılır
assert.equal(healed5[4].isRest, true);
assert.equal(healed5[6].isRest, true);
assert.equal(sevenDayNoRest[4].isRest, false); // Orijinal dizi mutasyona uğramamalı

// Kullanıcının zaten >= targetRestCount dinlenme günü varsa dokunulmamalı
const explicitRestWeek = buildDefaultWeeklySchedule(4);
const keptRestWeek = applyProfileRestDaysToCustomWeek(explicitRestWeek, 5);
assert.equal(keptRestWeek.filter((d) => d.isRest).length, 3);

// 8. alignCustomWeekToProfileDays hem azaltma (7->5) hem artırma (3->5) durumlarını yönetmeli
const alignedDown = alignCustomWeekToProfileDays(sevenDayNoRest, 5);
assert.equal(alignedDown.filter((d) => !d.isRest).length, 5);
assert.equal(alignedDown.filter((d) => d.isRest).length, 2);

const threeDayWeek = buildDefaultWeeklySchedule(3);
const alignedUp = alignCustomWeekToProfileDays(threeDayWeek, 5);
assert.equal(alignedUp.filter((d) => !d.isRest).length, 5);
assert.equal(alignedUp.filter((d) => d.isRest).length, 2);

console.log("custom-program testleri geçti ✅");
