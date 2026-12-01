import test from 'node:test';
import assert from 'node:assert/strict';
import { yin, rms } from '../js/pitch.js';
import { runAccuracy, tone } from '../scripts/accuracy-lib.mjs';

test('yin: pure sine at 440 Hz within 1 cent', () => {
  const sr = 44100, buf = new Float32Array(2048);
  for (let i = 0; i < buf.length; i++) buf[i] = Math.sin((2 * Math.PI * 440 * i) / sr);
  const r = yin(buf, sr);
  assert.ok(Math.abs(1200 * Math.log2(r.freq / 440)) < 1);
});

test('yin: silence and white noise are unvoiced', () => {
  assert.equal(yin(new Float32Array(2048), 44100), null);
  let a = 12345; const noise = new Float32Array(2048);
  for (let i = 0; i < noise.length; i++) { a = (a * 1664525 + 1013904223) >>> 0; noise[i] = a / 2 ** 32 - 0.5; }
  assert.equal(yin(noise, 44100), null);
});

test('rms of unit sine is ~0.707', () => {
  const b = new Float32Array(4800); for (let i = 0; i < b.length; i++) b[i] = Math.sin((2 * Math.PI * 100 * i) / 48000);
  assert.ok(Math.abs(rms(b) - Math.SQRT1_2) < 0.01);
});

test('accuracy table: thresholds (synthetic tones, see docs/ACCURACY.md)', () => {
  const all = runAccuracy();
  const get = (prefix) => all.find((r) => r.condition.startsWith(prefix));
  assert.ok(get('Clean').p95 < 2, 'clean p95 < 2 cents');
  assert.ok(get('Vibrato').p95 < 10, 'vibrato p95 < 10 cents');
  assert.ok(get('Wide').p95 < 20);
  assert.ok(get('White noise, SNR 20').p95 < 5);
  assert.ok(get('White noise, SNR 10').median < 6);
  for (const r of all) assert.ok(r.octaveErrPct < 3, r.condition + ' octave errors < 3%');
});

test('tone generator produces requested frequency', () => {
  const sig = tone(48000, 1, () => 220);
  const r = yin(sig.subarray(5000, 7048), 48000);
  assert.ok(Math.abs(1200 * Math.log2(r.freq / 220)) < 1);
});
