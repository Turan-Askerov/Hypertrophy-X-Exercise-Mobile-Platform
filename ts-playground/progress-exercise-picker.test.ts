import assert from "node:assert/strict";

import {
  PROGRESS_PICKER_ALL_GROUP,
  type ProgressExerciseOption,
  computeExerciseSheetKeyboardLayout,
  filterAndGroupProgressExercises,
  getAvailableProgressMuscleGroups,
  pushRecentExerciseId,
  resolveRecentProgressExercises,
} from "../src/lib/progress-exercise-picker.ts";
import { fastLowerTR } from "../src/lib/tr-text.ts";
import type { Workout } from "../src/types/workout.ts";

function makeOption(
  id: string,
  name: string,
  muscle: string,
  group: string,
  bw = false,
  weighted = false
): ProgressExerciseOption {
  return {
    id,
    name,
    muscle,
    group,
    bw,
    weighted,
    nameLower: fastLowerTR(name),
    muscleLower: fastLowerTR(muscle),
    groupLower: fastLowerTR(group),
  };
}

const sampleExercises: ProgressExerciseOption[] = [
  makeOption("deadlift", "Deadlift", "Posterior Zincir", "Bacak"),
  makeOption("bench-press", "Bench Press", "Göğüs", "Göğüs"),
  makeOption("incline-db-press", "Incline Dumbbell Press", "Üst Göğüs", "Göğüs"),
  makeOption("barbell-row", "Barbell Row", "Üst Sırt", "Sırt"),
  makeOption("chin-ups-bw", "Chin Ups", "Kanat", "Sırt", true, false),
  makeOption(
    "cable-rope-overhead-tricep-extension",
    "Cable Rope Overhead Tricep Extension",
    "Triceps",
    "Kol"
  ),
  makeOption("cable-crunches", "Cable Crunches", "Karın", "Core"),
];

// 1. getAvailableProgressMuscleGroups — kanonik sıra, boş grup yok, başta "Tümü"
assert.deepEqual(getAvailableProgressMuscleGroups(sampleExercises), [
  PROGRESS_PICKER_ALL_GROUP,
  "Göğüs",
  "Sırt",
  "Kol",
  "Bacak",
  "Core",
]);
assert.deepEqual(getAvailableProgressMuscleGroups([]), [PROGRESS_PICKER_ALL_GROUP]);

// 2. filterAndGroupProgressExercises — tümü, grup sırası, header + item flatRows yapısı
const allResult = filterAndGroupProgressExercises(
  sampleExercises,
  "",
  PROGRESS_PICKER_ALL_GROUP
);
assert.equal(allResult.totalCount, sampleExercises.length);
assert.deepEqual(
  allResult.sections.map((s) => s.group),
  ["Göğüs", "Sırt", "Kol", "Bacak", "Core"]
);
assert.deepEqual(
  allResult.sections[0].items.map((i) => i.name),
  ["Bench Press", "Incline Dumbbell Press"]
);
const firstHeader = allResult.flatRows[0];
assert.equal(firstHeader.kind, "header");
if (firstHeader.kind === "header") {
  assert.equal(firstHeader.group, "Göğüs");
  assert.equal(firstHeader.count, 2);
}
assert.equal(allResult.flatRows.length, sampleExercises.length + allResult.sections.length);
const uniqueKeys = new Set(allResult.flatRows.map((r) => r.key));
assert.equal(uniqueKeys.size, allResult.flatRows.length);

// 3. Türkçe büyük/küçük harf duyarsız arama ("GÖĞÜS", "sırt", "İ", "ı")
const chestSearch = filterAndGroupProgressExercises(
  sampleExercises,
  "GÖĞÜS",
  PROGRESS_PICKER_ALL_GROUP
);
assert.equal(chestSearch.totalCount, 2);
assert.deepEqual(
  chestSearch.sections.map((s) => s.group),
  ["Göğüs"]
);

const backSearch = filterAndGroupProgressExercises(
  sampleExercises,
  "SIRT",
  PROGRESS_PICKER_ALL_GROUP
);
assert.equal(backSearch.totalCount, 2);

const tricepSearch = filterAndGroupProgressExercises(
  sampleExercises,
  "tricep",
  PROGRESS_PICKER_ALL_GROUP
);
assert.equal(tricepSearch.totalCount, 1);
assert.equal(tricepSearch.sections[0].items[0].id, "cable-rope-overhead-tricep-extension");

const inclineSearch = filterAndGroupProgressExercises(
  sampleExercises,
  "İNCLİNE",
  PROGRESS_PICKER_ALL_GROUP
);
assert.equal(inclineSearch.totalCount, 1);
assert.equal(inclineSearch.sections[0].items[0].id, "incline-db-press");

const inclineAsciiSearch = filterAndGroupProgressExercises(
  sampleExercises,
  "incline",
  PROGRESS_PICKER_ALL_GROUP
);
assert.equal(inclineAsciiSearch.totalCount, 1);
assert.equal(inclineAsciiSearch.sections[0].items[0].id, "incline-db-press");

const gogusAsciiSearch = filterAndGroupProgressExercises(
  sampleExercises,
  "gogus",
  PROGRESS_PICKER_ALL_GROUP
);
assert.equal(gogusAsciiSearch.totalCount, 2);

// 4. Kas grubu çip filtresi + arama kombinasyonu
const combo = filterAndGroupProgressExercises(sampleExercises, "cable", "Kol");
assert.equal(combo.totalCount, 1);
assert.equal(combo.sections[0].items[0].id, "cable-rope-overhead-tricep-extension");

const noMatch = filterAndGroupProgressExercises(sampleExercises, "cable", "Göğüs");
assert.equal(noMatch.totalCount, 0);
assert.deepEqual(noMatch.flatRows, []);
assert.deepEqual(noMatch.sections, []);

// 5. pushRecentExerciseId — tekilleştirme, başa ekleme, limit sınırı, boş girdi
assert.deepEqual(pushRecentExerciseId(["bench-press", "deadlift"], "barbell-row", 6), [
  "barbell-row",
  "bench-press",
  "deadlift",
]);
assert.deepEqual(pushRecentExerciseId(["bench-press", "deadlift", "chin-ups-bw"], "DEADLIFT", 6), [
  "DEADLIFT",
  "bench-press",
  "chin-ups-bw",
]);
assert.deepEqual(
  pushRecentExerciseId(["a", "b", "c", "d", "e", "f"], "g", 6),
  ["g", "a", "b", "c", "d", "e"]
);
assert.deepEqual(pushRecentExerciseId(["bench-press"], "   ", 6), ["bench-press"]);
assert.deepEqual(pushRecentExerciseId(["a", "b"], "c", 0), []);

// 6. resolveRecentProgressExercises — kayıtlı önceliği + workouts geçmişi tamamlama (yeniden eskiye)
const sampleWorkouts: Workout[] = [
  {
    id: 1,
    user_id: 1,
    total_volume: 0,
    date: "2026-12-20",
    session_type: "Push",
    notes: "",
    exercises: [
      {
        exercise_id: "incline-db-press",
        exercise_name: "Incline Dumbbell Press",
        muscle_group: "Göğüs",
        is_bodyweight: false,
        sets_data: [],
      },
      {
        exercise_id: "cable-crunches",
        exercise_name: "Cable Crunches",
        muscle_group: "Core",
        is_bodyweight: false,
        sets_data: [],
      },
    ],
  },
  {
    id: 2,
    user_id: 1,
    total_volume: 0,
    date: "2026-12-29",
    session_type: "Pull",
    notes: "",
    exercises: [
      {
        exercise_id: "barbell-row",
        exercise_name: "Barbell Row",
        muscle_group: "Sırt",
        is_bodyweight: false,
        sets_data: [],
      },
      {
        exercise_id: "chin-ups-bw",
        exercise_name: "Chin Ups",
        muscle_group: "Sırt",
        is_bodyweight: true,
        sets_data: [],
      },
      {
        exercise_id: "bench-press",
        exercise_name: "Bench Press",
        muscle_group: "Göğüs",
        is_bodyweight: false,
        sets_data: [],
      },
    ],
  },
];

const resolved = resolveRecentProgressExercises(
  ["deadlift", "bench-press", "olmayan-hareket"],
  sampleExercises,
  sampleWorkouts,
  4
);
assert.deepEqual(
  resolved.map((r) => r.id),
  ["deadlift", "bench-press", "barbell-row", "chin-ups-bw"]
);

const resolvedFromEmpty = resolveRecentProgressExercises([], sampleExercises, [], 6);
assert.deepEqual(resolvedFromEmpty, []);

// 7. computeExerciseSheetKeyboardLayout — klavye kapalı / Android adjustResize / iOS & adjustPan
const closedLayout = computeExerciseSheetKeyboardLayout({
  baseScreenHeight: 840,
  rootHeight: 840,
  keyboardHeight: 0,
  topInset: 36,
});
assert.deepEqual(closedLayout, {
  topSafeMargin: 48,
  bottomKeyboardOffset: 0,
  sheetHeight: 655,
  isKeyboardOpen: false,
});

const androidResizedLayout = computeExerciseSheetKeyboardLayout({
  baseScreenHeight: 840,
  rootHeight: 520,
  keyboardHeight: 320,
  topInset: 36,
});
assert.deepEqual(androidResizedLayout, {
  topSafeMargin: 48,
  bottomKeyboardOffset: 0,
  sheetHeight: 472,
  isKeyboardOpen: true,
});

const nonResizedLayout = computeExerciseSheetKeyboardLayout({
  baseScreenHeight: 840,
  rootHeight: 840,
  keyboardHeight: 320,
  topInset: 47,
});
assert.deepEqual(nonResizedLayout, {
  topSafeMargin: 59,
  bottomKeyboardOffset: 320,
  sheetHeight: 461,
  isKeyboardOpen: true,
});

console.log("progress-exercise-picker testleri geçti ✅");
