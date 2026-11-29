import assert from "node:assert/strict";
import {
  MAX_SET_REPS,
  MAX_SET_WEIGHT_KG,
  clampSetReps,
  clampSetWeight,
  parseSetRepsInput,
  parseSetWeightInput,
} from "../src/lib/number.ts";

assert.equal(MAX_SET_REPS, 99);
assert.equal(MAX_SET_WEIGHT_KG, 500);

// clampSetReps
assert.equal(clampSetReps(12), 12);
assert.equal(clampSetReps(99), 99);
assert.equal(clampSetReps(100), 99);
assert.equal(clampSetReps(250), 99);
assert.equal(clampSetReps(-5), 0);
assert.equal(clampSetReps(NaN), 0);

// clampSetWeight
assert.equal(clampSetWeight(82.5), 82.5);
assert.equal(clampSetWeight(500), 500);
assert.equal(clampSetWeight(500.1), 500);
assert.equal(clampSetWeight(999), 500);
assert.equal(clampSetWeight(-10), 0);
assert.equal(clampSetWeight(NaN), 0);

// parseSetRepsInput
assert.deepEqual(parseSetRepsInput(""), { text: "", value: 0 });
assert.deepEqual(parseSetRepsInput("0"), { text: "0", value: 0 });
assert.deepEqual(parseSetRepsInput("05"), { text: "5", value: 5 });
assert.deepEqual(parseSetRepsInput("12"), { text: "12", value: 12 });
assert.deepEqual(parseSetRepsInput("99"), { text: "99", value: 99 });
assert.deepEqual(parseSetRepsInput("100"), { text: "99", value: 99 });
assert.deepEqual(parseSetRepsInput("999"), { text: "99", value: 99 });
assert.deepEqual(parseSetRepsInput("12abc"), { text: "12", value: 12 });

// parseSetWeightInput
assert.deepEqual(parseSetWeightInput(""), { text: "", value: 0 });
assert.deepEqual(parseSetWeightInput("0"), { text: "0", value: 0 });
assert.deepEqual(parseSetWeightInput("80."), { text: "80.", value: 80 });
assert.deepEqual(parseSetWeightInput("80,5"), { text: "80,5", value: 80.5 });
assert.deepEqual(parseSetWeightInput(",5"), { text: "0,5", value: 0.5 });
assert.deepEqual(parseSetWeightInput("80..5"), { text: "80.5", value: 80.5 });
assert.deepEqual(parseSetWeightInput("-40"), { text: "40", value: 40 });
assert.deepEqual(parseSetWeightInput("499.5"), { text: "499.5", value: 499.5 });
assert.deepEqual(parseSetWeightInput("500"), { text: "500", value: 500 });
assert.deepEqual(parseSetWeightInput("500."), { text: "500", value: 500 });
assert.deepEqual(parseSetWeightInput("500.5"), { text: "500", value: 500 });
assert.deepEqual(parseSetWeightInput("750"), { text: "500", value: 500 });

console.log("set-input testleri geçti ✅");
