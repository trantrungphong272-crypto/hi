import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMagneticScale,
  computePillGeometry,
  shouldCompactNavbar,
} from './navbar';

test('calculateMagneticScale applies smoothstep scaling within radius', () => {
  assert.equal(calculateMagneticScale(100, 100, 100, 0.14), 1.14);
  assert.equal(calculateMagneticScale(250, 100, 100, 0.14), 1);
  assert.equal(calculateMagneticScale(150, 100, 100, 0.14), 1.07);
});

test('shouldCompactNavbar activates after crossing scroll threshold', () => {
  assert.equal(shouldCompactNavbar(0), false);
  assert.equal(shouldCompactNavbar(24), false);
  assert.equal(shouldCompactNavbar(25), true);
  assert.equal(shouldCompactNavbar(320), true);
});

test('computePillGeometry returns visible bounds for active targets and hides null', () => {
  assert.deepEqual(computePillGeometry(null), {
    left: 0,
    width: 0,
    visible: false,
  });
  assert.deepEqual(
    computePillGeometry({ offsetLeft: 84, offsetWidth: 96 }),
    {
      left: 84,
      width: 96,
      visible: true,
    }
  );
});
