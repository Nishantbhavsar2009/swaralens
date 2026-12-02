import test from 'node:test';
import assert from 'node:assert/strict';
import { yin, rms, freqToCents } from '../js/pitch.js';
import { renderMelody, phraseEvents, renderTanpura, encodeWav16 } from '../js/synth.js';
import { analyzeFrames, vibrato, DEFAULTS } from '../js/analysis.js';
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

// ---- round 2 regression tests (R2, R3) ----
import { provisional, inheritHeld, applyAnalysis } from '../js/hud.js';
test('R3: a big jump followed by a short settling ramp is NOT a meend', () => {
  const cents = [...Array(60).fill(0), 300, 310, 320, 330, ...Array(60).fill(slotCents(4, 0, 'just'))];
  const a = analyzeFrames(cents.map((c, i) => ({ t: i / 60, cents: c })), RAGAS.yaman, { tuning: 'just' });
  assert.equal(a.meends.length, 0);
});
test('R3: two big jumps are not a meend; a real glide keeps a measured cents span', () => {
  const T = slotCents(4, 0, 'just');
  const two = [...Array(60).fill(0), 190, 195, 200, 205, ...Array(60).fill(T)];
  assert.equal(analyzeFrames(two.map((c, i) => ({ t: i / 60, cents: c })), RAGAS.yaman, { tuning: 'just' }).meends.length, 0);
  const glide = Array.from({ length: 140 }, (_, i) => ({ t: i / 60, cents: i < 60 ? 0 : i >= 80 ? T : ((i - 60) / 20) * T }));
  const g = analyzeFrames(glide, RAGAS.yaman, { tuning: 'just' });
  assert.equal(g.meends.length, 1); assert.ok(Math.abs(g.meends[0].span - T) < 1, 'span in real cents: ' + g.meends[0].span);
});
function simulate(centsSeq, raga, analyseEvery = 6) {
  const frames = [], marks = [];
  centsSeq.forEach((c, i) => {
    const f = { t: i / 60, cents: c, st: 'neutral', st0: 'neutral', sw: null };
    provisional(f, raga, 'just'); inheritHeld(frames[frames.length - 1], f); frames.push(f);
    if (i % analyseEvery === 0) { const a = analyzeFrames(frames, raga, { tuning: 'just' }); applyAnalysis(frames, a); }
    marks.push(f.st);
  });
  return marks;
}
test('R2: a held Ma in Bhupali stays "slip" on every frame after the hold threshold, between analysis updates', () => {
  const ma = slotCents(5, 0, 'just');
  const marks = simulate([...Array(30).fill(slotCents(4, 0, 'just')), ...Array(90).fill(ma)], RAGAS.bhupali);
  const first = marks.indexOf('slip');
  assert.ok(first > 30 && first < 30 + 24, 'slip appears after the ~150 ms hold: frame ' + first);
  assert.ok(marks.slice(first).every((m) => m === 'slip'), 'slip persists');
});
test('R2: a short passing tone never becomes a slip; correction returns to allowed styling', () => {
  const T = slotCents(4, 0, 'just'), ma = slotCents(5, 0, 'just');
  const passing = simulate([...Array(30).fill(T), ...Array(5).fill(ma), ...Array(30).fill(T)], RAGAS.bhupali);
  assert.ok(!passing.includes('slip'));
  const fixed = simulate([...Array(30).fill(T), ...Array(40).fill(ma), ...Array(40).fill(T)], RAGAS.bhupali);
  assert.ok(fixed.includes('slip')); assert.equal(fixed.at(-1), 'ok');
});

// ---- round 3 regression tests (N1) ----
test('N1: two isolated Ma observations 2 s apart are NOT a held note', () => {
  const ma = slotCents(5, 0, 'just');
  const a = analyzeFrames([{ t: 0, cents: ma }, { t: 2, cents: ma }], RAGAS.bhupali, { tuning: 'just' });
  assert.equal(a.notes.length, 0); assert.equal(a.slips.length, 0); assert.equal(a.noteTime, 0);
});
test('N1: a 2.5 s sampling gap splits one note into two; total hold time is the observed time only', () => {
  const ma = slotCents(5, 0, 'just'), fr = [];
  for (let i = 0; i < 30; i++) fr.push({ t: i / 60, cents: ma });
  for (let i = 0; i < 30; i++) fr.push({ t: 2.5 + i / 60, cents: ma });
  const a = analyzeFrames(fr, RAGAS.bhupali, { tuning: 'just' });
  assert.equal(a.notes.length, 2);
  assert.ok(a.noteTime < 1.1, 'noteTime ' + a.noteTime);
  assert.equal(a.slips.length, 2);
});
test('N1: ordinary 60 / 30 / 15 fps sampling still forms one continuous note; explicit silence still splits', () => {
  const ma = slotCents(5, 0, 'just');
  for (const fps of [60, 30, 15]) {
    const a = analyzeFrames(Array.from({ length: fps * 2 }, (_, i) => ({ t: i / fps, cents: ma })), RAGAS.bhupali, { tuning: 'just' });
    assert.equal(a.notes.length, 1, 'fps ' + fps);
  }
  const fr = [];
  for (let i = 0; i < 30; i++) fr.push({ t: i / 60, cents: ma });
  for (let i = 30; i < 180; i++) fr.push({ t: i / 60, cents: null });
  for (let i = 180; i < 210; i++) fr.push({ t: i / 60, cents: ma });
  assert.equal(analyzeFrames(fr, RAGAS.bhupali, { tuning: 'just' }).notes.length, 2);
});
test('N1: a sampling gap between two different notes is not a meend', () => {
  const fr = [...Array.from({ length: 40 }, (_, i) => ({ t: i / 60, cents: 0 })), ...Array.from({ length: 40 }, (_, i) => ({ t: 3 + i / 60, cents: slotCents(4, 0, 'just') }))];
  assert.equal(analyzeFrames(fr, RAGAS.yaman, { tuning: 'just' }).meends.length, 0);
});

const sampledGlide = () => Array.from({ length: 140 }, (_, i) => ({
  t: i / 60, cents: i < 60 ? 0 : i >= 80 ? slotCents(4, 0) : (i - 60) / 20 * slotCents(4, 0),
}));
test('F1: continuous glide survives; gaps at either endpoint or in the middle never count as meend', () => {
  const control = analyzeFrames(sampledGlide(), RAGAS.yaman);
  assert.equal(control.meends.length, 1);
  const [a, b] = control.notes;
  // Include the boundary pairs connecting the held notes to the intermediate samples.
  for (const cut of [a.frameEnd + 1, 70, b.frameStart]) {
    const frames = sampledGlide().map((f, i) => ({ ...f, t: f.t + (i >= cut ? 0.8 : 0) }));
    const result = analyzeFrames(frames, RAGAS.yaman);
    assert.equal(result.meends.length, 0, `gap before frame ${cut}`);
    assert.ok(result.notes.every((n) => n.t1 - n.t0 < 1.1), 'no held note spans missing time');
    applyAnalysis(frames, result);
    assert.ok(frames.every((f) => f.st !== 'glide'), 'no continuous-glide colour across gap');
  }
});
test('F1: sampling tolerance is configurable and silence inside a gradual transition rejects it', () => {
  const frames = sampledGlide().map((f, i) => ({ ...f, t: f.t + (i >= 70 ? DEFAULTS.maxFrameGap : 0) }));
  assert.equal(analyzeFrames(frames, RAGAS.yaman).meends.length, 0);
  assert.equal(analyzeFrames(frames, RAGAS.yaman, { maxFrameGap: 0.25 }).meends.length, 1);
  const silent = sampledGlide().map((f, i) => i === 70 ? { ...f, cents: null } : f);
  assert.equal(analyzeFrames(silent, RAGAS.yaman).meends.length, 0);
});
test('F1: a sampling gap resets held-slip inheritance at the same tolerance as analysis', () => {
  const prev = { t: 0, sw: 5, st: 'slip' };
  for (const t of [0.19, 0.21]) {
    const f = { t, sw: 5, st0: 'neutral' }; inheritHeld(prev, f);
    assert.equal(f.st, t <= DEFAULTS.maxFrameGap ? 'slip' : 'neutral');
  }
});
