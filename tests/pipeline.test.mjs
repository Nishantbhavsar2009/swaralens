import test from 'node:test';
import assert from 'node:assert/strict';
import { yin, rms, freqToCents } from '../js/pitch.js';
import { renderMelody, phraseEvents, renderTanpura, encodeWav16 } from '../js/synth.js';
import { analyzeFrames, vibrato } from '../js/analysis.js';
import { RAGAS } from '../js/ragas.js';
import { slotCents } from '../js/swara.js';

const SR = 32000, SA = 146.83;
function track(sig, sa = SA, sr = SR) {
  const frames = [];
  for (let s = 0; s + 2048 <= sig.length; s += 512) {
    const buf = sig.subarray(s, s + 2048);
    const t = (s + 1024) / sr;
    if (rms(buf) < 0.01) { frames.push({ t, cents: null }); continue; }
    const r = yin(buf, sr);
    frames.push({ t, cents: r && r.clarity > 0.8 ? freqToCents(r.freq, sa) : null });
  }
  return frames;
}
const ev = (slot, oct, dur, extra = {}) => ({ cents: slotCents(slot, oct, 'just'), dur, ...extra });

test('end to end: Sa Re Ga held notes are recovered with ~0 offset', () => {
  const sig = renderMelody([ev(0, 0, 0.8), ev(2, 0, 0.8), ev(4, 0, 0.8)], SA, SR);
  const a = analyzeFrames(track(sig), RAGAS.yaman, { tuning: 'just' });
  assert.deepEqual(a.notes.map((n) => n.slot), [0, 2, 4]);
  for (const n of a.notes) assert.ok(Math.abs(n.medOff) < 6, `offset ${n.medOff}`);
  assert.equal(a.slips.length, 0);
});
test('varjit slip is flagged (Ma in Yaman / Bhupali) and flat note flagged out of tune', () => {
  const sig = renderMelody([ev(4, 0, 0.7), ev(5, 0, 0.7, { glide: 0.02 }), ev(4, 0, 0.7, { off: -30 }), ev(7, 0, 0.7)], SA, SR);
  const y = analyzeFrames(track(sig), RAGAS.yaman, { tuning: 'just' });
  assert.equal(y.slips.length, 1); assert.equal(y.slips[0].slot, 5);
  assert.ok(y.notes.some((n) => n.slot === 4 && n.medOff < -22 && !n.inTune), 'flat Ga not in tune');
  const d = analyzeFrames(track(sig), RAGAS.durga, { tuning: 'just' }); // Ma allowed, Ga varjit
  assert.ok(d.slips.some((n) => n.slot === 4));
  assert.ok(!d.slips.some((n) => n.slot === 5));
});
test('meend (glide) between Ga and Re is detected', () => {
  const sig = renderMelody([ev(4, 0, 0.7), ev(2, 0, 0.9, { glide: 0.5 })], SA, SR);
  const a = analyzeFrames(track(sig), RAGAS.yaman, { tuning: 'just' });
  assert.equal(a.meends.length, 1);
  assert.equal(a.meends[0].from % 12, 4); assert.equal(a.meends[0].to % 12, 2);
});
test('vibrato recognised on a held note and not penalised as unsteady', () => {
  const sig = renderMelody([ev(7, 0, 2.0, { vib: 25, glide: 0.02 })], SA, SR, { vibRate: 5.5 });
  const a = analyzeFrames(track(sig), RAGAS.yaman, { tuning: 'just' });
  assert.equal(a.notes.length, 1);
  assert.ok(a.notes[0].vibrato, 'vibrato found');
  assert.ok(a.notes[0].vibrato.rate > 4 && a.notes[0].vibrato.rate < 7);
  assert.equal(a.notes[0].steadiness, null);
});
test('steady note scores high steadiness', () => {
  const sig = renderMelody([ev(0, 0, 1.5, { glide: 0.02 })], SA, SR);
  const a = analyzeFrames(track(sig), RAGAS.yaman, { tuning: 'just' });
  assert.ok(a.notes[0].steadiness >= 90);
});
test('all raga reference phrases analyse as 0 slips in their own raga and finish near Sa', () => {
  for (const r of Object.values(RAGAS)) {
    const sig = renderMelody(phraseEvents(r.phrase), SA, SR);
    const a = analyzeFrames(track(sig), r, { tuning: 'just' });
    assert.equal(a.slips.length, 0, r.name + ' slips: ' + a.slips.map((s) => s.slot));
    assert.ok(a.notes.length >= r.phrase.length * 0.6, r.name + ' notes found ' + a.notes.length + '/' + r.phrase.length);
    assert.equal(a.notes.at(-1).slot, 0, r.name + ' ends on Sa');
  }
});
test('vibrato() null for steady cents', () => {
  const ts = Array.from({ length: 50 }, (_, i) => i * 0.016), cs = ts.map(() => 3);
  assert.equal(vibrato(ts, cs), null);
});
test('tanpura loop and wav encoding sane', () => {
  const t = renderTanpura(SA, 22050);
  assert.ok(t.length === Math.round(6.4 * 22050));
  const wav = encodeWav16(t.subarray(0, 1000), 22050);
  assert.equal(wav.length, 44 + 2000);
  assert.equal(String.fromCharCode(...wav.subarray(0, 4)), 'RIFF');
});

// ---- review regression tests (M1, M2) ----
test('M1: an abrupt voiced step (Sa -> Ga, no intermediate pitches) is NOT a meend', () => {
  for (const fps of [60, 30]) {
    const frames = Array.from({ length: 2 * fps }, (_, i) => ({ t: i / fps, cents: i < fps ? 0 : slotCents(4, 0, 'just') }));
    const a = analyzeFrames(frames, RAGAS.yaman, { tuning: 'just' });
    assert.equal(a.notes.length, 2); assert.equal(a.meends.length, 0, `fps ${fps}`);
  }
});
test('M1: a step with only one in-between frame is not a meend; a sampled monotone glide is', () => {
  const fps = 60, c = (i) => (i < 60 ? 0 : i === 60 ? 190 : slotCents(4, 0, 'just'));
  const one = analyzeFrames(Array.from({ length: 120 }, (_, i) => ({ t: i / fps, cents: c(i) })), RAGAS.yaman, { tuning: 'just' });
  assert.equal(one.meends.length, 0);
  const glide = Array.from({ length: 140 }, (_, i) => ({ t: i / fps, cents: i < 60 ? 0 : i >= 80 ? slotCents(4, 0, 'just') : ((i - 60) / 20) * slotCents(4, 0, 'just') }));
  const g = analyzeFrames(glide, RAGAS.yaman, { tuning: 'just' });
  assert.equal(g.meends.length, 1);
});
test('M1: a zig-zag between two notes is not a meend', () => {
  const t = slotCents(4, 0, 'just'), mid = [100, 300, 120, 330, 150];
  const frames = []; let i = 0;
  for (; i < 60; i++) frames.push({ t: i / 60, cents: 0 });
  for (const m of mid) frames.push({ t: i++ / 60, cents: m });
  for (let k = 0; k < 60; k++) frames.push({ t: i++ / 60, cents: t });
  assert.equal(analyzeFrames(frames, RAGAS.yaman, { tuning: 'just' }).meends.length, 0);
});
test('M2: slow ~1 Hz oscillation is detected as slow and not penalised as unsteady', () => {
  const sig = renderMelody([ev(1, 0, 4.0, { vib: 24, glide: 0.02 })], SA, SR, { vibRate: 1 });
  const a = analyzeFrames(track(sig), RAGAS.bhairav, { tuning: 'just' });
  assert.equal(a.notes.length, 1);
  const v = a.notes[0].vibrato;
  assert.ok(v && v.kind === 'slow', 'slow oscillation: ' + JSON.stringify(v));
  assert.ok(v.rate > 0.6 && v.rate < 1.6);
  assert.equal(a.notes[0].steadiness, null);
});
test('M2: ~5.5 Hz oscillation is classed fast; steady note has none', () => {
  const sig = renderMelody([ev(7, 0, 2.0, { vib: 25, glide: 0.02 })], SA, SR, { vibRate: 5.5 });
  assert.equal(analyzeFrames(track(sig), RAGAS.yaman, { tuning: 'just' }).notes[0].vibrato.kind, 'fast');
});
