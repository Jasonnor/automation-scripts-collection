const test = require('node:test');
const assert = require('node:assert/strict');
const { averageViewCount } = require('./userscript-kit.js');

// Math.pow(32, 0.8) is 16.000000000000004, so results are compared within a float tolerance.
const assertClose = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: got ${actual}, expected ${expected}`);

test('average view count divides by age in days to the power 0.8, capped at 30', () => {
  // 1^0.8 = 1, 32^0.8 = 16, and 1024^0.8 = 256 is capped at 30.
  const cases = [
    { views: 100, posted: '2026-01-01', now: '2026-01-02T00:00:00Z', expected: 100 },
    { views: 1600, posted: '2026-01-01', now: '2026-02-02T00:00:00Z', expected: 100 },
    { views: 3000, posted: '2026-01-01', now: '2028-10-21T00:00:00Z', expected: 100 },
  ];
  for (const { views, posted, now, expected } of cases) {
    assertClose(averageViewCount(views, posted, Date.parse(now)), expected, `${views} views posted ${posted}, now ${now}`);
  }
});

test('a part day counts as a whole day', () => {
  // 31.5 days rounds up to 32, and 32^0.8 = 16.
  assertClose(averageViewCount(1600, '2026-01-01', Date.parse('2026-02-01T12:00:00Z')), 100, '31.5 days');
});
