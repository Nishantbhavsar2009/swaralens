import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { yin, rms, freqToCents } from '../js/pitch.js';
import { analyzeFrames } from '../js/analysis.js';
import { RAGAS } from '../js/ragas.js';

const meta = JSON.parse(readFileSync(new URL('../demo/demos.json', import.meta.url)));
function load(file) {
  const b = readFileSync(new URL('../demo/' + file, import.meta.url));
  const n = (b.length - 44) / 2, out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = b.readInt16LE(44 + i * 2) / 32768;
  return out;
}
function run(d) {
  const sig = load(d.file), sr = 32000, frames = [];
  for (let s = 0; s + 2048 <= sig.length; s += 512) {
    const buf = sig.subarray(s, s + 2048), t = (s + 1024) / sr;
    if (rms(buf) < 0.01) { frames.push({ t, cents: null }); continue; }
    const r = yin(buf, sr);
    frames.push({ t, cents: r && r.clarity > 0.8 ? freqToCents(r.freq, d.sa) : null });
  }
  return analyzeFrames(frames, RAGAS[d.raga], { tuning: 'just' });
}
test('three demos exist and behave as documented', () => {
  assert.equal(meta.length, 3);
  const by = Object.fromEntries(meta.map((d) => [d.raga, run(d)]));
  assert.equal(by.yaman.slips.length, 0);
  assert.ok(by.yaman.notes.length >= 12);
  assert.equal(by.bhupali.slips.length, 1);
  assert.equal(by.bhupali.slips[0].slot, 5);
  assert.ok(by.bhupali.notes.some((n) => n.slot === 4 && !n.inTune && n.medOff < -22), 'flat Ga found');
  assert.equal(by.bhairav.slips.length, 0);
  assert.ok(by.bhairav.meends.length >= 2, 'meends in bhairav demo: ' + by.bhairav.meends.length);
});
