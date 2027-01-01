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

// Shoulders (14/14 complete!)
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
assert.equal(hasExerciseMediaId("cable-rear-delt-fly", "Cable Rear Delt Fly"), "cable-rear-delt-fly");
assert.equal(hasExerciseMediaId("rear-delt-fly", "Reverse Pec Deck Fly"), "rear-delt-fly");
assert.equal(hasExerciseMediaId(undefined, "Reverse Pec Deck Fly"), "rear-delt-fly");
assert.equal(hasExerciseMediaId("dumbbell-rear-delt-fly", "Dumbbell Reverse Fly"), "dumbbell-rear-delt-fly");
assert.equal(hasExerciseMediaId(undefined, "Dumbbell Reverse Fly"), "dumbbell-rear-delt-fly");

// Biceps (11/12 verified — only reverse-curl left due to HTTP 429)
assert.equal(hasExerciseMediaId("bicep-curl", "Barbell Biceps Curl"), "bicep-curl");
assert.equal(hasExerciseMediaId(undefined, "Barbell Biceps Curl"), "bicep-curl");
assert.equal(hasExerciseMediaId("cable-bicep-curl", "Cable Bicep Curl"), "cable-bicep-curl");
assert.equal(hasExerciseMediaId("concentration-curl", "Concentration Curl"), "concentration-curl");
assert.equal(hasExerciseMediaId("incline-dumbbell-curl", "Incline Dumbbell Curl"), "incline-dumbbell-curl");
assert.equal(hasExerciseMediaId("seated-dumbbell-biceps-curl", "Seated Dumbbell Biceps Curl"), "seated-dumbbell-biceps-curl");
assert.equal(hasExerciseMediaId("wide-grip-barbell-biceps-curl", "Wide Biceps Curl (Barbell)"), "wide-grip-barbell-biceps-curl");
assert.equal(hasExerciseMediaId(undefined, "Wide Biceps Curl (Barbell)"), "wide-grip-barbell-biceps-curl");
assert.equal(hasExerciseMediaId("hammer-curl", "Hammer Curl"), "hammer-curl");
assert.equal(hasExerciseMediaId(undefined, "Hammer Curl"), "hammer-curl");
assert.equal(hasExerciseMediaId("preacher-curl", "Preacher Curl"), "preacher-curl");
assert.equal(hasExerciseMediaId(undefined, "Preacher Curl"), "preacher-curl");
assert.equal(hasExerciseMediaId("preacher-curl-dumbbell", "Preacher Curl (Dumbbell)"), "preacher-curl-dumbbell");
assert.equal(hasExerciseMediaId(undefined, "Preacher Curl (Dumbbell)"), "preacher-curl-dumbbell");
assert.equal(hasExerciseMediaId("preacher-curl-z-bar", "Preacher Curl (Z Bar)"), "preacher-curl-z-bar");
assert.equal(hasExerciseMediaId(undefined, "Preacher Curl (Z Bar)"), "preacher-curl-z-bar");
assert.equal(hasExerciseMediaId("preacher-curl-machine", "Preacher Curl Machine"), "preacher-curl-machine");
assert.equal(hasExerciseMediaId(undefined, "Preacher Curl Machine"), "preacher-curl-machine");
assert.equal(hasExerciseMediaId("reverse-curl", "Reverse Curl (Barbell / EZ Bar)"), null);

// Back (18/30 verified — all non-machine Back complete)
assert.equal(hasExerciseMediaId("barbell-row", "Barbell Row"), "barbell-row");
assert.equal(hasExerciseMediaId(undefined, "Barbell Row"), "barbell-row");
assert.equal(hasExerciseMediaId("pull-ups-bw", "Pull Ups (Barfiks)"), "pull-ups-bw");
assert.equal(hasExerciseMediaId(undefined, "Pull Ups (Barfiks)"), "pull-ups-bw");
assert.equal(hasExerciseMediaId("weighted-pull-up", "Weighted Pull Up (Barfiks)"), "weighted-pull-up");
assert.equal(hasExerciseMediaId(undefined, "Weighted Pull Up (Barfiks)"), "weighted-pull-up");
assert.equal(hasExerciseMediaId("chin-ups-bw", "Chin Ups"), "chin-ups-bw");
assert.equal(hasExerciseMediaId("chin-ups-weighted", "Chin Ups"), "chin-ups-weighted");
assert.equal(hasExerciseMediaId(undefined, "Chin Ups"), "chin-ups-bw");
assert.equal(hasExerciseMediaId("scapular-pull-ups-bw", "Scapular Pull Ups"), "scapular-pull-ups-bw");
assert.equal(hasExerciseMediaId("dumbbell-row", "Dumbbell Row"), "dumbbell-row");
assert.equal(hasExerciseMediaId("barbell-shrugs", "Barbell Shrugs"), "barbell-shrugs");
assert.equal(hasExerciseMediaId("dumbbell-shrugs", "Dumbbell Shrugs"), "dumbbell-shrugs");
assert.equal(
  hasExerciseMediaId(
    "chest-supported-dumbbell-scapular-retraction",
    "Chest-Supported Dumbbell Scapular Retraction"
  ),
  "chest-supported-dumbbell-scapular-retraction"
);
assert.equal(hasExerciseMediaId("inverted-row-bw", "Inverted Row"), "inverted-row-bw");
assert.equal(hasExerciseMediaId(undefined, "Inverted Row"), "inverted-row-bw");
assert.equal(hasExerciseMediaId("hyperextension-bw", "Hyperextension"), "hyperextension-bw");
assert.equal(hasExerciseMediaId(undefined, "Hyperextension"), "hyperextension-bw");
assert.equal(hasExerciseMediaId("hyperextension-weighted", "Hyperextension"), "hyperextension-weighted");
assert.equal(hasExerciseMediaId(undefined, "Weighted Hyperextension"), "hyperextension-weighted");
assert.equal(hasExerciseMediaId("scapular-pull-ups-weighted", "Scapular Pull Ups"), "scapular-pull-ups-weighted");
assert.equal(hasExerciseMediaId(undefined, "Weighted Scapular Pull Ups"), "scapular-pull-ups-weighted");
assert.equal(hasExerciseMediaId("scapular-push-ups-bw", "Scapular Push Ups"), "scapular-push-ups-bw");
assert.equal(hasExerciseMediaId(undefined, "Scapular Push Ups"), "scapular-push-ups-bw");
assert.equal(hasExerciseMediaId("scapular-push-ups-weighted", "Scapular Push Ups"), "scapular-push-ups-weighted");
assert.equal(hasExerciseMediaId(undefined, "Weighted Scapular Push Ups"), "scapular-push-ups-weighted");
assert.equal(hasExerciseMediaId("bent-over-row", "Bent-over Row"), "bent-over-row");
assert.equal(hasExerciseMediaId(undefined, "Bent-over Row"), "bent-over-row");
assert.equal(hasExerciseMediaId("deadlift", "Deadlift"), "deadlift");
assert.equal(hasExerciseMediaId(undefined, "Deadlift"), "deadlift");

// Legs (18/24 verified — all 5 calves + both adductors complete)
assert.equal(hasExerciseMediaId("squat", "Squat"), "squat");
assert.equal(hasExerciseMediaId(undefined, "Squat"), "squat");
assert.equal(hasExerciseMediaId("bodyweight-squat", "Dip Squat"), "bodyweight-squat");
assert.equal(hasExerciseMediaId(undefined, "Dip Squat"), "bodyweight-squat");
assert.equal(hasExerciseMediaId("front-squat", "Front Squat"), "front-squat");
assert.equal(hasExerciseMediaId("dip-squat-weighted", "Dip Squat"), "dip-squat-weighted");
assert.equal(hasExerciseMediaId("goblet-squat", "Goblet Squat"), "goblet-squat");
assert.equal(hasExerciseMediaId("bulgarian-split-squat-bw", "Bulgarian Split Squat"), "bulgarian-split-squat-bw");
assert.equal(hasExerciseMediaId("bulgarian-split-squad", "Bulgarian Split Squat"), "bulgarian-split-squad");
assert.equal(hasExerciseMediaId("bulgarian-split-squat", "Bulgarian Split Squat"), "bulgarian-split-squad");
assert.equal(hasExerciseMediaId(undefined, "Bulgarian Split Squat"), "bulgarian-split-squat-bw");
assert.equal(hasExerciseMediaId("romanian-deadlift", "Romanian Deadlift"), "romanian-deadlift");
assert.equal(hasExerciseMediaId("glute-bridge-bw", "Glute Bridge"), "glute-bridge-bw");
assert.equal(hasExerciseMediaId("glute-bridge", "Glute Bridge"), "glute-bridge");
assert.equal(hasExerciseMediaId(undefined, "Glute Bridge"), "glute-bridge-bw");
assert.equal(hasExerciseMediaId("step-up", "Step-Up"), "step-up");
assert.equal(hasExerciseMediaId("calf-raises-bw", "Calf Raises"), "calf-raises-bw");
assert.equal(hasExerciseMediaId(undefined, "Calf Raises"), "calf-raises-bw");
assert.equal(hasExerciseMediaId("calf-raises", "Standing Calf Raise (Dumbbell)"), "calf-raises");
assert.equal(hasExerciseMediaId(undefined, "Standing Calf Raise (Dumbbell)"), "calf-raises");
assert.equal(
  hasExerciseMediaId("standing-calf-raise-barbell", "Standing Calf Raise (Barbell)"),
  "standing-calf-raise-barbell"
);
assert.equal(
  hasExerciseMediaId(undefined, "Standing Calf Raise (Barbell)"),
  "standing-calf-raise-barbell"
);
assert.equal(hasExerciseMediaId("seated-calf-raise", "Seated Calf Raise"), "seated-calf-raise");
assert.equal(hasExerciseMediaId(undefined, "Seated Calf Raise"), "seated-calf-raise");
assert.equal(
  hasExerciseMediaId("smith-machine-calf-raise", "Smith Machine Calf Raise"),
  "smith-machine-calf-raise"
);
assert.equal(
  hasExerciseMediaId(undefined, "Smith Machine Calf Raise"),
  "smith-machine-calf-raise"
);
assert.equal(
  hasExerciseMediaId("cable-hip-adduction", "Cable Hip Adduction"),
  "cable-hip-adduction"
);
assert.equal(hasExerciseMediaId(undefined, "Cable Hip Adduction"), "cable-hip-adduction");
assert.equal(
  hasExerciseMediaId("machine-adductor", "Seated Adductor Machine"),
  "machine-adductor"
);
assert.equal(hasExerciseMediaId(undefined, "Seated Adductor Machine"), "machine-adductor");
assert.equal(hasExerciseMediaId(undefined, "Adductor Machine"), "machine-adductor");

// Triceps (8/10 verified — HTTP 429 hit on final 2)
assert.equal(hasExerciseMediaId("dips-bw", "Dips"), "dips-bw");
assert.equal(hasExerciseMediaId(undefined, "Dips"), "dips-bw");
assert.equal(hasExerciseMediaId("dips-weighted", "Dips"), "dips-weighted");
assert.equal(hasExerciseMediaId(undefined, "Weighted Dips"), "dips-weighted");
assert.equal(hasExerciseMediaId("skull-crushers", "Skull Crushers"), "skull-crushers");
assert.equal(hasExerciseMediaId(undefined, "Skull Crushers"), "skull-crushers");
assert.equal(
  hasExerciseMediaId(
    "cable-rope-overhead-tricep-extension",
    "Cable Rope Overhead Tricep Extension"
  ),
  "cable-rope-overhead-tricep-extension"
);
assert.equal(
  hasExerciseMediaId(undefined, "Cable Rope Overhead Tricep Extension"),
  "cable-rope-overhead-tricep-extension"
);
assert.equal(hasExerciseMediaId("tricep-push-down", "Tricep Push Down"), "tricep-push-down");
assert.equal(hasExerciseMediaId(undefined, "Tricep Push Down"), "tricep-push-down");
assert.equal(
  hasExerciseMediaId("close-grip-bench-press", "Close-grip Bench Press"),
  "close-grip-bench-press"
);
assert.equal(hasExerciseMediaId(undefined, "Close-grip Bench Press"), "close-grip-bench-press");
assert.equal(
  hasExerciseMediaId("dumbbell-kickbacks", "Dumbbell Kickbacks"),
  "dumbbell-kickbacks"
);
assert.equal(hasExerciseMediaId(undefined, "Dumbbell Kickbacks"), "dumbbell-kickbacks");
assert.equal(
  hasExerciseMediaId("overhead-tricep-extension", "Overhead Tricep Extension"),
  "overhead-tricep-extension"
);
assert.equal(
  hasExerciseMediaId(undefined, "Overhead Tricep Extension"),
  "overhead-tricep-extension"
);
assert.equal(
  hasExerciseMediaId("reverse-triceps-pushdown", "Reverse Triceps Pushdown"),
  null
);

// Core (5/5 complete!)
assert.equal(hasExerciseMediaId("kettlebell-swings", "Kettlebell Swings"), "kettlebell-swings");
assert.equal(hasExerciseMediaId(undefined, "Kettlebell Swings"), "kettlebell-swings");
assert.equal(hasExerciseMediaId("cable-crunches", "Cable Crunches"), "cable-crunches");
assert.equal(hasExerciseMediaId(undefined, "Cable Crunches"), "cable-crunches");
assert.equal(hasExerciseMediaId("seated-crunch", "Seated Crunch"), "seated-crunch");
assert.equal(hasExerciseMediaId(undefined, "Seated Crunch"), "seated-crunch");
assert.equal(hasExerciseMediaId(undefined, "Ab Crunch Machine"), "seated-crunch");
assert.equal(hasExerciseMediaId("russian-twist", "Russian Twist"), "russian-twist");
assert.equal(hasExerciseMediaId(undefined, "Russian Twist"), "russian-twist");
assert.equal(
  hasExerciseMediaId("weighted-russian-twist", "Russian Twist"),
  "weighted-russian-twist"
);
assert.equal(hasExerciseMediaId(undefined, "Weighted Russian Twist"), "weighted-russian-twist");

assert.equal(hasExerciseMediaId("hip-thrust", "Hip Thrust"), null);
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
assert.equal(formatMovementPatternTr("elbow_flexion_neutral"), "Nötr Dirsek Bükme (Hammer)");
assert.equal(formatMovementPatternTr("elbow_flexion_pronated"), "Ters Tutuş Dirsek Bükme");
assert.equal(formatMovementPatternTr("overhead_elbow_extension"), "Baş Üstü Dirsek Açma");
assert.equal(formatMovementPatternTr("hip_hinge_power"), "Patlayıcı Kalça Menteşesi");
assert.equal(formatMovementPatternTr("trunk_flexion"), "Gövde Bükme");
assert.equal(formatMovementPatternTr("trunk_rotation"), "Gövde Rotasyonu");
assert.deepEqual(formatEquipmentTr(["barbell", "flat_bench"]), ["Halter (Bar)", "Düz Sehpa"]);
assert.deepEqual(formatEquipmentTr(["ab_crunch_machine", "dumbbell_or_plate"]), [
  "Karın Crunch Makinesi",
  "Dambıl / Ağırlık Plakası",
]);
assert.deepEqual(formatEquipmentTr(["preacher_bench", "preacher_curl_machine", "barbell_or_ez_bar"]), [
  "Preacher Sehpası (Scott)",
  "Preacher Curl Makinesi",
  "Halter / Z-Bar",
]);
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
assert.equal(getExerciseFormTips("bicep-curl").length, 3);
assert.equal(getExerciseFormTips("hammer-curl").length, 3);
assert.equal(getExerciseFormTips("reverse-curl").length, 3);
assert.equal(getExerciseFormTips("barbell-row").length, 3);
assert.equal(getExerciseFormTips("pull-ups-bw").length, 3);
assert.equal(getExerciseFormTips("weighted-pull-up").length, 3);
assert.equal(getExerciseFormTips("chin-ups-bw").length, 3);
assert.equal(getExerciseFormTips("chin-ups-weighted").length, 3);
assert.equal(getExerciseFormTips("scapular-pull-ups-bw").length, 3);
assert.equal(getExerciseFormTips("dumbbell-row").length, 3);
assert.equal(getExerciseFormTips("barbell-shrugs").length, 3);
assert.equal(getExerciseFormTips("dumbbell-shrugs").length, 3);
assert.equal(getExerciseFormTips("chest-supported-dumbbell-scapular-retraction").length, 3);
assert.equal(getExerciseFormTips("inverted-row-bw").length, 3);
assert.equal(getExerciseFormTips("hyperextension-bw").length, 3);
assert.equal(getExerciseFormTips("hyperextension-weighted").length, 3);
assert.equal(getExerciseFormTips("scapular-pull-ups-weighted").length, 3);
assert.equal(getExerciseFormTips("scapular-push-ups-bw").length, 3);
assert.equal(getExerciseFormTips("scapular-push-ups-weighted").length, 3);
assert.equal(getExerciseFormTips("bent-over-row").length, 3);
assert.equal(getExerciseFormTips("deadlift").length, 3);
assert.equal(getExerciseFormTips("squat").length, 3);
assert.equal(getExerciseFormTips("bodyweight-squat").length, 3);
assert.equal(getExerciseFormTips("front-squat").length, 3);
assert.equal(getExerciseFormTips("dip-squat-weighted").length, 3);
assert.equal(getExerciseFormTips("goblet-squat").length, 3);
assert.equal(getExerciseFormTips("bulgarian-split-squat-bw").length, 3);
assert.equal(getExerciseFormTips("bulgarian-split-squad").length, 3);
assert.equal(getExerciseFormTips("romanian-deadlift").length, 3);
assert.equal(getExerciseFormTips("glute-bridge-bw").length, 3);
assert.equal(getExerciseFormTips("glute-bridge").length, 3);
assert.equal(getExerciseFormTips("step-up").length, 3);
assert.equal(getExerciseFormTips("calf-raises-bw").length, 3);
assert.equal(getExerciseFormTips("calf-raises").length, 3);
assert.equal(getExerciseFormTips("standing-calf-raise-barbell").length, 3);
assert.equal(getExerciseFormTips("seated-calf-raise").length, 3);
assert.equal(getExerciseFormTips("smith-machine-calf-raise").length, 3);
assert.equal(getExerciseFormTips("cable-hip-adduction").length, 3);
assert.equal(getExerciseFormTips("machine-adductor").length, 3);
assert.equal(getExerciseFormTips("dips-bw").length, 3);
assert.equal(getExerciseFormTips("dips-weighted").length, 3);
assert.equal(getExerciseFormTips("skull-crushers").length, 3);
assert.equal(getExerciseFormTips("cable-rope-overhead-tricep-extension").length, 3);
assert.equal(getExerciseFormTips("tricep-push-down").length, 3);
assert.equal(getExerciseFormTips("close-grip-bench-press").length, 3);
assert.equal(getExerciseFormTips("dumbbell-kickbacks").length, 3);
assert.equal(getExerciseFormTips("overhead-tricep-extension").length, 3);
assert.equal(getExerciseFormTips("kettlebell-swings").length, 3);
assert.equal(getExerciseFormTips("cable-crunches").length, 3);
assert.equal(getExerciseFormTips("seated-crunch").length, 3);
assert.equal(getExerciseFormTips("russian-twist").length, 3);
assert.equal(getExerciseFormTips("weighted-russian-twist").length, 3);
assert.equal(getExerciseFormTips("unknown-exercise").length, 0);

console.log("exercise-info testleri geçti ✅");
