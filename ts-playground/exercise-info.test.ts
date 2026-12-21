import assert from "node:assert/strict";

import {
  formatCategoryTr,
  formatEquipmentTr,
  formatFatigueTr,
  formatHeaderMuscleTr,
  formatLevelTr,
  formatLoadModeTr,
  formatMovementPatternTr,
  formatMuscleTr,
  getExerciseFormTips,
  hasExerciseMediaId,
} from "../src/lib/exercise-info.ts";

// Exact-match media ID gating (only flat Barbell Bench Press!)
assert.equal(hasExerciseMediaId("bench-press"), "bench-press");
assert.equal(hasExerciseMediaId("bench_press"), "bench-press");
assert.equal(hasExerciseMediaId(undefined, "Bench Press"), "bench-press");
assert.equal(hasExerciseMediaId("custom-id", "  bench   press "), "bench-press");

assert.equal(hasExerciseMediaId("dumbbell-bench-press"), "dumbbell-bench-press");
assert.equal(hasExerciseMediaId(undefined, "Dumbbell Bench Press"), "dumbbell-bench-press");
assert.equal(hasExerciseMediaId("incline-bench-press"), "incline-bench-press");
assert.equal(hasExerciseMediaId(undefined, "Incline Bench Press"), "incline-bench-press");
assert.equal(hasExerciseMediaId("incline-dumbbell-press", "Incline Dumbbell Press"), "incline-dumbbell-press");
assert.equal(hasExerciseMediaId("decline-bench-press", "Decline Bench Press"), "decline-bench-press");
assert.equal(hasExerciseMediaId("chest-press-machine", "Chest Press Machine"), "chest-press-machine");
assert.equal(hasExerciseMediaId("push-ups-bw", "Push Ups"), "push-ups-bw");
assert.equal(hasExerciseMediaId("push-ups-weighted", "Push Ups"), "push-ups-weighted");
assert.equal(hasExerciseMediaId(undefined, "Push Ups"), "push-ups-bw");
assert.equal(hasExerciseMediaId("cable-cross-over", "Cable Cross-Over"), "cable-cross-over");
assert.equal(hasExerciseMediaId("dumbbell-flyes", "Dumbbell Flyes"), "dumbbell-flyes");
assert.equal(hasExerciseMediaId("pec-deck-fly", "Pec Deck Fly"), "pec-deck-fly");

// Shoulders (11/14 verified — remaining 3 hit HTTP 429)
assert.equal(hasExerciseMediaId("arnold-press", "Arnold Press"), "arnold-press");
assert.equal(hasExerciseMediaId("dumbbell-shoulder-press", "Dumbbell Shoulder Press"), "dumbbell-shoulder-press");
assert.equal(hasExerciseMediaId("overhead-press", "Overhead Press"), "overhead-press");
assert.equal(hasExerciseMediaId("shoulder-press", "Shoulder Press"), "shoulder-press");
assert.equal(hasExerciseMediaId("shoulder-press-machine", "Shoulder Press Machine"), "shoulder-press-machine");
assert.equal(hasExerciseMediaId("behind-the-neck-press", "Behind-the-Neck Press"), "behind-the-neck-press");
assert.equal(hasExerciseMediaId(undefined, "Behind-the-Neck Press"), "behind-the-neck-press");
assert.equal(hasExerciseMediaId("face-pulls", "Face Pulls"), "face-pulls");
assert.equal(hasExerciseMediaId("upright-row", "Upright Row"), "upright-row");
assert.equal(hasExerciseMediaId("dumbbell-front-raises", "Dumbbell Front Raises"), "dumbbell-front-raises");
assert.equal(hasExerciseMediaId("cable-lateral-raises", "Cable Lateral Raises"), "cable-lateral-raises");
assert.equal(hasExerciseMediaId("lateral-raises", "Lateral Raises"), "lateral-raises");
assert.equal(hasExerciseMediaId("cable-rear-delt-fly", "Cable Rear Delt Fly"), null);
assert.equal(hasExerciseMediaId("rear-delt-fly", "Reverse Pec Deck Fly"), null);
assert.equal(hasExerciseMediaId("dumbbell-rear-delt-fly", "Dumbbell Reverse Fly"), null);

assert.equal(hasExerciseMediaId("squat", "Squat"), null);
assert.equal(hasExerciseMediaId(null, null), null);

// Turkish metadata formatting
assert.deepEqual(formatCategoryTr("compound"), {
  short: "Bileşik",
  full: "Bileşik (Compound)",
  isCompound: true,
});
assert.deepEqual(formatCategoryTr("isolation"), {
  short: "İzole",
  full: "İzole (Isolation)",
  isCompound: false,
});
assert.equal(formatCategoryTr(undefined), null);

assert.equal(formatMuscleTr("chest"), "Göğüs (Pectoralis Major)");
assert.equal(formatMuscleTr("triceps"), "Arka Kol (Triceps)");
assert.equal(formatMuscleTr("front_delts"), "Ön Omuz");
assert.equal(formatHeaderMuscleTr(["chest"], "Göğüs"), "Göğüs");
assert.equal(formatHeaderMuscleTr(["upper_chest", "front_delts"], "Göğüs"), "Üst Göğüs");
assert.equal(formatHeaderMuscleTr([], "Göğüs"), "Göğüs");
assert.equal(formatMovementPatternTr("horizontal_press"), "Yatay İtiş");
assert.equal(formatMovementPatternTr("incline_press"), "Eğimli İtiş");
assert.equal(formatMovementPatternTr("decline_press"), "Ters Eğimli İtiş");
assert.equal(formatMovementPatternTr("chest_adduction"), "Göğüs Kapama");
assert.equal(formatMovementPatternTr("external_rotation_pull"), "Dış Rotasyon Çekişi");
assert.equal(formatMovementPatternTr("vertical_pull_upright"), "Dikey Çekiş (Upright)");
assert.equal(formatMovementPatternTr("horizontal_abduction"), "Yatay Açış (Arka Omuz)");
assert.deepEqual(formatEquipmentTr(["barbell", "flat_bench"]), ["Halter (Bar)", "Düz Sehpa"]);
assert.deepEqual(formatEquipmentTr(["dumbbell", "adjustable_bench"]), ["Dambıl", "Ayarlanabilir Sehpa"]);
assert.deepEqual(formatEquipmentTr(["shoulder_press_machine", "rope", "bar"]), [
  "Omuz Press Makinesi",
  "Halat (Rope)",
  "Halter / Bar",
]);
assert.equal(formatLevelTr("beginner"), "Başlangıç");
assert.equal(formatFatigueTr("medium"), "Orta");
assert.equal(formatLoadModeTr("external_load", false), "Harici Ağırlık");
assert.equal(formatLoadModeTr("bodyweight", true), "Vücut Ağırlığı");
assert.equal(formatLoadModeTr("bodyweight_plus_external", false), "Ağırlıklı Vücut");

assert.equal(getExerciseFormTips("bench-press").length, 3);
assert.equal(getExerciseFormTips("dumbbell-bench-press").length, 3);
assert.equal(getExerciseFormTips("pec-deck-fly").length, 3);
assert.equal(getExerciseFormTips("arnold-press").length, 3);
assert.equal(getExerciseFormTips("face-pulls").length, 3);
assert.equal(getExerciseFormTips("rear-delt-fly").length, 3);
assert.equal(getExerciseFormTips("dumbbell-rear-delt-fly").length, 3);
assert.equal(getExerciseFormTips("unknown-exercise").length, 0);

console.log("exercise-info testleri geçti ✅");
