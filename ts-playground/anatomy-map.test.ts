import assert from "node:assert/strict";

import {
  computeSessionAnatomyMap,
  resolveBodyGender,
} from "../src/lib/anatomy-map.ts";
import type { Exercise } from "../src/types/exercise.ts";

const mockCatalog: Exercise[] = [
  {
    id: "bench-press",
    name: "Bench Press",
    muscle_group: "Chest",
    category: "compound",
    muscle: "Göğüs",
    display_muscle_groups: ["Göğüs"],
    is_bodyweight: false,
    bw: false,
    weighted: false,
    canonical_exercise_id: "bench-press",
    analysis: {
      primary_muscles: ["chest"],
      secondary_muscles: ["triceps", "front_delts"],
    },
  },
  {
    id: "row-machine",
    name: "Row Machine",
    muscle_group: "Back",
    category: "compound",
    muscle: "Sırt",
    display_muscle_groups: ["Sırt"],
    is_bodyweight: false,
    bw: false,
    weighted: false,
    canonical_exercise_id: "row-machine",
    analysis: {
      primary_muscles: ["lats", "upper_back", "rhomboids"],
      secondary_muscles: ["biceps", "rear_delts"],
    },
  },
  {
    id: "squat",
    name: "Squat",
    muscle_group: "Legs",
    category: "compound",
    muscle: "Quadriceps",
    display_muscle_groups: ["Quadriceps"],
    is_bodyweight: false,
    bw: false,
    weighted: false,
    canonical_exercise_id: "squat",
    analysis: {
      primary_muscles: ["quads", "glutes"],
      secondary_muscles: ["hamstrings", "spinal_erectors"],
    },
  },
];

// 1. Push Day -> front default, chest primary (intensity 2), triceps & deltoids secondary (intensity 1)
{
  const res = computeSessionAnatomyMap(
    [{ index: 1, exerciseId: "bench-press", name: "Bench Press", target: "Göğüs", setsCount: 4, sets: "4 set", reps: "8-10" }],
    mockCatalog,
    false
  );
  assert.equal(res.isRest, false);
  assert.equal(res.defaultSide, "front");
  assert.deepEqual(res.bodyData.find((d) => d.slug === "chest"), { slug: "chest", intensity: 2 });
  assert.deepEqual(res.bodyData.find((d) => d.slug === "triceps"), { slug: "triceps", intensity: 1 });
  assert.deepEqual(res.bodyData.find((d) => d.slug === "deltoids"), { slug: "deltoids", intensity: 1 });
  assert.equal(res.primarySummary[0]?.labelTr, "Göğüs");
  assert.equal(res.primarySummary[0]?.sets, 4);
}

// 2. Pull Day -> back default, upper-back primary, biceps & deltoids secondary
{
  const res = computeSessionAnatomyMap(
    [{ index: 1, exerciseId: "row-machine", name: "Row Machine", target: "Sırt", setsCount: 4, sets: "4 set", reps: "10-12" }],
    mockCatalog,
    false
  );
  assert.equal(res.defaultSide, "back");
  assert.deepEqual(res.bodyData.find((d) => d.slug === "upper-back"), { slug: "upper-back", intensity: 2 });
  assert.deepEqual(res.bodyData.find((d) => d.slug === "biceps"), { slug: "biceps", intensity: 1 });
}

// 3. Leg Day -> quads & glutes primary, hamstrings & lower-back secondary
{
  const res = computeSessionAnatomyMap(
    [{ index: 1, name: "Squat", target: "Bacak", setsCount: 5, sets: "5 set", reps: "6-8" }],
    mockCatalog,
    false
  );
  assert.deepEqual(res.bodyData.find((d) => d.slug === "quadriceps"), { slug: "quadriceps", intensity: 2 });
  assert.deepEqual(res.bodyData.find((d) => d.slug === "gluteal"), { slug: "gluteal", intensity: 2 });
  assert.deepEqual(res.bodyData.find((d) => d.slug === "hamstring"), { slug: "hamstring", intensity: 1 });
  assert.deepEqual(res.bodyData.find((d) => d.slug === "lower-back"), { slug: "lower-back", intensity: 1 });
}

// 4. Rest Day -> empty bodyData
{
  const res = computeSessionAnatomyMap([], mockCatalog, true);
  assert.equal(res.isRest, true);
  assert.equal(res.bodyData.length, 0);
  assert.equal(res.defaultSide, "front");
  assert.equal(res.primaryBadgeLabel, "DİNLENME");
}

// 5. Unknown custom exercise fallback via target string
{
  const res = computeSessionAnatomyMap(
    [{ index: 1, name: "Özel Omuz Hareketim", target: "Omuz", setsCount: 3, sets: "3 set", reps: "12" }],
    mockCatalog,
    false
  );
  assert.deepEqual(res.bodyData.find((d) => d.slug === "deltoids"), { slug: "deltoids", intensity: 2 });
}

// 6. Gender mapping
assert.equal(resolveBodyGender("female"), "female");
assert.equal(resolveBodyGender("Kadın"), "female");
assert.equal(resolveBodyGender("male"), "male");
assert.equal(resolveBodyGender(undefined), "male");

console.log("anatomy-map testleri geçti ✅");
