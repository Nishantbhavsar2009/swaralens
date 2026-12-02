import test from 'node:test';
import assert from 'node:assert/strict';
import { drawRiver, COLORS } from '../js/river.js';

test('river breaks the trace across the same >0.2 s gap rejected by analysis', () => {
  for (const gap of [0.19, 0.21]) {
    const strokes = [];
    const ctx = new Proxy({
      createLinearGradient: () => ({ addColorStop() {} }),
      stroke() { strokes.push(this.strokeStyle); },
    }, { get: (target, key) => target[key] ?? (() => {}) });
    drawRiver(ctx, 800, 500, [{ t: 0, cents: 0, st: 'slip' }, { t: gap, cents: 0, st: 'slip' }],
      { tMin: 0, tMax: 1, base: -500, range: 1900 });
    assert.equal(strokes.filter((s) => s === COLORS.slip).length, gap < 0.2 ? 1 : 0);
  }
});
