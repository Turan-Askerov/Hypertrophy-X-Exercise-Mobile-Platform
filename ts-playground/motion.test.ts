import assert from 'node:assert/strict';

import {
  MOTION_BEZIER,
  MOTION_DURATION,
  resolveStackAnimation,
  safeEntering,
  safeExiting,
  safeLayout,
} from '../src/lib/motion-policy.ts';

const dummyAnim = { kind: 'fade', duration: 220 };

assert.equal(safeEntering(true, dummyAnim), undefined);
assert.equal(safeEntering(false, dummyAnim), dummyAnim);

assert.equal(safeExiting(true, dummyAnim), undefined);
assert.equal(safeExiting(false, dummyAnim), dummyAnim);

assert.equal(safeLayout(true, dummyAnim), undefined);
assert.equal(safeLayout(false, dummyAnim), dummyAnim);

assert.equal(resolveStackAnimation(true, 'slide_from_right'), 'none');
assert.equal(resolveStackAnimation(false, 'slide_from_right'), 'slide_from_right');
assert.equal(resolveStackAnimation(true, 'fade_from_bottom'), 'none');
assert.equal(resolveStackAnimation(false, 'fade_from_bottom'), 'fade_from_bottom');

assert.equal(MOTION_DURATION.press, 120);
assert.equal(MOTION_DURATION.micro, 180);
assert.equal(MOTION_DURATION.modal, 220);
assert.equal(MOTION_DURATION.panel, 260);
assert.deepEqual(MOTION_BEZIER.easeOut, [0.23, 1, 0.32, 1]);

console.log('motion testleri geçti ✅');
