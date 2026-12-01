import test from 'node:test';
import assert from 'node:assert/strict';
import { createGuard } from '../js/micguard.js';

test('M5: cancel() invalidates a pending start (Start -> Stop -> permission resolves)', () => {
  const g = createGuard(); const t = g.begin();
  assert.ok(g.isCurrent(t)); g.cancel();
  assert.equal(g.isCurrent(t), false); assert.equal(g.pending, false);
});
test('M5: overlapping starts are refused; a later start after cancel gets a fresh token', () => {
  const g = createGuard(); const t1 = g.begin();
  assert.equal(g.begin(), null);
  g.cancel(); const t2 = g.begin();
  assert.ok(t2 && t2 !== t1); assert.equal(g.isCurrent(t1), false); assert.ok(g.isCurrent(t2));
  g.finish(t1); assert.equal(g.pending, true, 'stale finish must not clear the new pending start');
  g.finish(t2); assert.equal(g.pending, false);
});
