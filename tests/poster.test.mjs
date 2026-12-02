import test from 'node:test';
import assert from 'node:assert/strict';
import { renderPoster } from '../js/poster.js';
import { analyzeFrames } from '../js/analysis.js';
import { RAGAS } from '../js/ragas.js';

test('exported result carries its retained interval, denominator, tuning model and frame-rate-dependent history limit', () => {
  const labels = [];
  const ctx = new Proxy({
    fillText: (text) => labels.push(text),
    createLinearGradient: () => ({ addColorStop() {} }),
  }, { get: (target, key) => target[key] ?? (() => {}) });
  const oldDocument = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const frames = Array.from({ length: 61 }, (_, i) => ({ t: 600 + i / 60, cents: 0, st: 'ok' }));
    const canvas = renderPoster(frames, RAGAS.yaman, 'just', analyzeFrames(frames, RAGAS.yaman));
    assert.equal(canvas.width, 1600); assert.equal(canvas.height, 1100);
    const text = labels.join('\n');
    assert.match(text, /1 s retained/);
    assert.match(text, /share of held-note time/);
    assert.match(text, /36,000 frames.*frame rate/);
    assert.match(text, /Just intonation.*reference model/);
    assert.match(text, /not phrases or direction/);
  } finally { if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument; }
});
