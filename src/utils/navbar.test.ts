import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMagneticScale,
  computeDockIndicatorIndex,
  computeLiquidRect,
  computeLiquidStretch,
  computePillGeometry,
  computeRelativeLiquidRect,
  computeScrollProgress,
  findNavIdAtPointerX,
  resolveDockSwipeTarget,
  shouldCompactNavbar,
  splitGraphemes,
  stepLiquidSpring,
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

test('computeScrollProgress clamps scroll ratio cleanly between 0 and 1', () => {
  assert.equal(computeScrollProgress(0, 2000, 900), 0);
  assert.equal(computeScrollProgress(550, 2000, 900), 0.5);
  assert.equal(computeScrollProgress(1500, 2000, 900), 1);
  assert.equal(computeScrollProgress(-20, 2000, 900), 0);
  assert.equal(computeScrollProgress(100, 800, 900), 0);
});

test('computeDockIndicatorIndex resolves matching tab index or defaults to 0', () => {
  const ids = ['#home', '#about', '#skills', '#quotes', '#contact'];
  assert.equal(computeDockIndicatorIndex('#home', ids), 0);
  assert.equal(computeDockIndicatorIndex('#skills', ids), 2);
  assert.equal(computeDockIndicatorIndex('#contact', ids), 4);
  assert.equal(computeDockIndicatorIndex('#unknown', ids), 0);
});

test('splitGraphemes preserves multi-codepoint emoji as single units', () => {
  const parts = splitGraphemes('Siêu nhân đỏ 🕷️');
  assert.equal(parts[parts.length - 1], '🕷️');
  assert.equal(parts.join(''), 'Siêu nhân đỏ 🕷️');
});

test('computeLiquidRect captures full dynamic box geometry', () => {
  assert.deepEqual(computeLiquidRect(null), {
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    visible: false,
  });
  assert.deepEqual(
    computeLiquidRect({
      offsetLeft: 120,
      offsetTop: 4,
      offsetWidth: 92,
      offsetHeight: 36,
    }),
    {
      left: 120,
      top: 4,
      width: 92,
      height: 36,
      visible: true,
    }
  );
});

test('stepLiquidSpring advances continuously toward target and settles cleanly', () => {
  let current = {
    x: 0,
    y: 0,
    w: 80,
    h: 36,
    vx: 0,
    vy: 0,
    vw: 0,
    vh: 0,
  };
  const target = { x: 200, y: 0, w: 110, h: 38 };

  const first = stepLiquidSpring(current, target, 0.016);
  assert.equal(first.settled, false);
  assert.ok(first.state.x > 0 && first.state.x < 200);
  assert.ok(first.state.vx > 0);
  assert.ok(first.state.w > 80 && first.state.w < 110);

  current = first.state;
  let settled = false;
  for (let i = 0; i < 180; i++) {
    const res = stepLiquidSpring(current, target, 0.016);
    current = res.state;
    if (res.settled) {
      settled = true;
      break;
    }
  }
  assert.equal(settled, true);
  assert.deepEqual(current, {
    x: 200,
    y: 0,
    w: 110,
    h: 38,
    vx: 0,
    vy: 0,
    vw: 0,
    vh: 0,
  });
});

test('computeLiquidStretch produces bounded elastic stretch on motion', () => {
  assert.deepEqual(computeLiquidStretch(0, 0), { scaleX: 1, scaleY: 1 });
  const fast = computeLiquidStretch(1600, 200);
  assert.ok(fast.scaleX > 1 && fast.scaleX <= 1.11);
  assert.ok(fast.scaleY < 1 && fast.scaleY >= 0.94);
});

test('resolveDockSwipeTarget clamps left position and maps finger X to tab index', () => {
  // 5 tabs inside 350px dock starting at x=20 => 70px per tab
  assert.deepEqual(resolveDockSwipeTarget(55, 20, 350, 5), {
    index: 0,
    clampedLeft: 0,
    itemWidth: 70,
  });
  assert.deepEqual(resolveDockSwipeTarget(195, 20, 350, 5), {
    index: 2,
    clampedLeft: 140,
    itemWidth: 70,
  });
  assert.deepEqual(resolveDockSwipeTarget(500, 20, 350, 5), {
    index: 4,
    clampedLeft: 280,
    itemWidth: 70,
  });
});

test('computeRelativeLiquidRect computes exact relative bounds from getBoundingClientRect', () => {
  assert.deepEqual(computeRelativeLiquidRect(null, null), {
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    visible: false,
  });

  assert.deepEqual(
    computeRelativeLiquidRect(
      { left: 520.5, top: 22.25, width: 96.4, height: 36.5 },
      { left: 400, top: 18, width: 520, height: 45 }
    ),
    {
      left: 120.5,
      top: 4.25,
      width: 96.4,
      height: 36.5,
      visible: true,
    }
  );
});

test('findNavIdAtPointerX resolves exact item and handles inter-item gaps smoothly', () => {
  const items = [
    { id: '#home', left: 100, right: 180 },
    { id: '#about', left: 184, right: 264 },
    { id: '#skills', left: 268, right: 348 },
  ];
  assert.equal(findNavIdAtPointerX(140, items), '#home');
  assert.equal(findNavIdAtPointerX(181, items), '#home'); // in 4px gap, closer to #home center
  assert.equal(findNavIdAtPointerX(183, items), '#about'); // in 4px gap, closer to #about center
  assert.equal(findNavIdAtPointerX(310, items), '#skills');
  assert.equal(findNavIdAtPointerX(100, []), null);
});
