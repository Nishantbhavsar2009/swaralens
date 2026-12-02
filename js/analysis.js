// Session analysis: turn a stream of pitch frames into notes, meends (glides), and per-swara stats.
// Pure functions, no DOM. frame = {t (s), cents (relative to Sa, or null if unvoiced)}.
import { nearestSwara } from './swara.js';

export const DEFAULTS = {
  zone: 55,         // cents: frame belongs to a swara if within this of its ideal pitch
  minNote: 0.15,    // seconds a swara must be held to count as a note
  maxFrameGap: 0.2, // seconds between observations: breaks held notes, glides and rendered continuity
  gapTol: 0.07,     // seconds of out-of-zone/unvoiced tolerated inside one note (vibrato, glitches)
  maxSlope: 160,    // cents/s: faster movement through a swara is a glide, not a note
  meendMax: 1.6,    // longest glide (s) between two notes
  meendMin: 90,     // cents spanned to call it a meend
  tuning: 'just',
  inTune: 25,       // cents
};

const pct = (arr, p) => {
  const a = [...arr].sort((x, y) => x - y);
  if (!a.length) return 0;
  const i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return a[lo] + (a[hi] - a[lo]) * (i - lo);
};
const median = (a) => pct(a, 0.5);

/**
 * Detect periodic pitch oscillation within one held note. Returns {rate, extent, kind} or null.
 * kind 'fast' = 2.5-9 Hz (vibrato-like), 'slow' = 0.5-2.5 Hz (slow, andolan-like). This is a frequency-band estimate only:
 * it does not judge whether an ornament is performed correctly for a given raga.
 */
export function vibrato(ts, cents) {
  if (cents.length < 12) return null;
  const m = median(cents);
  const dev = cents.map((c) => c - m);
  const extent = pct(dev, 0.95) - pct(dev, 0.05);
  let crossings = 0;
  for (let i = 1; i < dev.length; i++) if ((dev[i - 1] < 0) !== (dev[i] < 0)) crossings++;
  const dur = ts[ts.length - 1] - ts[0];
  const rate = dur > 0 ? crossings / 2 / dur : 0;
  if (extent < 28) return null;
  if (rate >= 2.5 && rate <= 9 && crossings >= 5) return { rate, extent, kind: 'fast' };
  if (rate >= 0.5 && rate < 2.5 && crossings >= 3 && dur >= 1.5) return { rate, extent, kind: 'slow' };
  return null;
}

/** A meend needs sampled, gradual, monotone movement between two held notes: a bare step between voiced frames is not a glide. */
function isGradualGlide(frames, a, b, o) {
  const lo = a.frameEnd + 1, hi = b.frameStart - 1;
  if (hi - lo + 1 < 3) return false; // need at least 3 intermediate frames
  const startC = nearestSwara(frames[a.frameEnd].cents, o.tuning).ideal, endC = nearestSwara(frames[b.frameStart].cents, o.tuning).ideal;
  if (Math.abs(endC - startC) < o.meendMin) return false;
  const dir = Math.sign(endC - startC), mid = [], span = Math.abs(endC - startC);
  let steps = 0, agree = 0, maxStep = 0;
  for (let k = lo - 1; k <= hi + 1; k++) {
    if (frames[k].cents == null) return false; // unvoiced break: not a continuous glide
    if (k > lo - 1 && frames[k].t - frames[k - 1].t > o.maxFrameGap) return false; // includes both held-note endpoints
    if (k > lo - 1) { const d = frames[k].cents - frames[k - 1].cents; maxStep = Math.max(maxStep, Math.abs(d)); if (Math.abs(d) > 2) { steps++; if (Math.sign(d) === dir) agree++; } }
    if (k >= lo && k <= hi) mid.push(frames[k].cents);
  }
  if (frames[hi + 1].t - frames[lo - 1].t < 0.06) return false;
  const a0 = Math.min(startC, endC) + 15, a1 = Math.max(startC, endC) - 15;
  const between = mid.filter((c) => c > a0 && c < a1).length;
  // a glide is spread over time: no single frame-to-frame jump may carry more than about a third of the movement
  return between >= 2 && steps > 0 && agree / steps >= 0.7 && maxStep <= 0.35 * span;
}

export function analyzeFrames(frames, raga, opts = {}) {
  const o = { ...DEFAULTS, ...opts };
  const allowed = raga ? raga.allowedSet : null;
  // 1. label each frame with a swara id (slot + 12*oct) or -1 / null
  const lab = frames.map((f) => {
    if (f.cents == null) return null;
    const n = nearestSwara(f.cents, o.tuning);
    return Math.abs(n.off) <= o.zone ? n.slot + 12 * n.oct : 'x';
  });
  // 2. runs of equal label, merging short interruptions
  const runs = [];
  let i = 0;
  while (i < frames.length) {
    if (lab[i] == null || lab[i] === 'x') { i++; continue; }
    const id = lab[i];
    let start = i, end = i, j = i + 1;
    while (j < frames.length) {
      if (lab[j] === id) {
        if (frames[j].t - frames[end].t > o.maxFrameGap) break; // unobserved time (stalled/suspended sampling) is never a held note
        end = j; j++; continue;
      }
      // look ahead: does id resume within gapTol?
      let k = j;
      while (k < frames.length && frames[k].t - frames[end].t <= o.gapTol && lab[k] !== id) k++;
      if (k < frames.length && lab[k] === id && frames[k].t - frames[end].t <= o.gapTol) { end = k; j = k + 1; }
      else break;
    }
    runs.push({ id, start, end });
    i = end + 1;
  }
  // 3. notes
  const notes = [];
  for (const r of runs) {
    const t0 = frames[r.start].t, t1 = frames[r.end].t;
    if (t1 - t0 < o.minNote) continue;
    const ts = [], cs = [];
    for (let k = r.start; k <= r.end; k++) if (frames[k].cents != null) { ts.push(frames[k].t); cs.push(frames[k].cents); }
    // a run that is just a glide passing through this swara is not a held note
    const q = Math.max(2, Math.floor(cs.length / 4));
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const slope = Math.abs(mean(cs.slice(-q)) - mean(cs.slice(0, q))) / Math.max(0.05, (t1 - t0) / 2);
    if (slope > o.maxSlope) continue;
    const oct = Math.floor(r.id / 12), slot = ((r.id % 12) + 12) % 12;
    const ideal = nearestSwara(median(cs), o.tuning).ideal;
    const offs = cs.map((c) => c - ideal);
    const vib = vibrato(ts, cs);
    const spread = pct(offs, 0.9) - pct(offs, 0.1);
    const medOff = median(offs);
    notes.push({
      id: r.id, slot, oct, t0, t1, dur: t1 - t0, frameStart: r.start, frameEnd: r.end,
      medOff, spread, vibrato: vib,
      steadiness: vib ? null : Math.max(0, Math.round(100 - Math.min(100, (spread / 80) * 100))),
      inRaga: allowed ? allowed.has(slot) : true,
      inTune: Math.abs(medOff) <= o.inTune,
    });
  }
  // 4. meends: consecutive notes joined by a continuous voiced glide
  const meends = [];
  for (let n = 1; n < notes.length; n++) {
    const a = notes[n - 1], b = notes[n];
    const gap = b.t0 - a.t1;
    if (a.id === b.id || gap > o.meendMax) continue;
    if (isGradualGlide(frames, a, b, o)) {
      meends.push({ from: a.id, to: b.id, t0: a.t1, t1: b.t0, dur: gap, span: Math.abs(nearestSwara(frames[b.frameStart].cents, o.tuning).ideal - nearestSwara(frames[a.frameEnd].cents, o.tuning).ideal) });
    }
  }
  // 5. stats
  const perSwara = {};
  for (const nt of notes) {
    const s = (perSwara[nt.slot] ||= { slot: nt.slot, time: 0, count: 0, offs: [], steady: [] });
    s.time += nt.dur; s.count++; s.offs.push(nt.medOff);
    if (nt.steadiness != null) s.steady.push(nt.steadiness);
  }
  const slips = notes.filter((n) => !n.inRaga);
  const voicedTime = frames.reduce((acc, f, k) => acc + (f.cents != null && k > 0 ? Math.min(0.1, f.t - frames[k - 1].t) : 0), 0);
  const noteTime = notes.reduce((a, n) => a + n.dur, 0);
  const inRagaTime = notes.filter((n) => n.inRaga).reduce((a, n) => a + n.dur, 0);
  const steady = notes.filter((n) => n.steadiness != null).map((n) => n.steadiness);
  return {
    notes, meends, perSwara, slips, voicedTime, noteTime,
    ragaAdherence: noteTime ? inRagaTime / noteTime : null,
    meanSteadiness: steady.length ? steady.reduce((a, b) => a + b, 0) / steady.length : null,
    meanAbsOff: notes.length ? notes.reduce((a, n) => a + Math.abs(n.medOff), 0) / notes.length : null,
  };
}
