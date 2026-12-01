// Synthetic-tone accuracy harness for the YIN detector. Ground truth = instantaneous frequency at frame centre.
import { yin } from '../js/pitch.js';

function rng(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()); }

/** Harmonic tone (voice-ish, 8 harmonics 1/h) with frequency function f(t). */
export function tone(sr, seconds, freqAt, { snrDb = Infinity, seed = 1 } = {}) {
  const n = Math.round(sr * seconds), out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    ph += (2 * Math.PI * freqAt(i / sr)) / sr;
    let s = 0;
    for (let h = 1; h <= 8; h++) s += Math.sin(h * ph) / h;
    out[i] = s;
  }
  let p = 0; for (const v of out) p += v * v; p /= n;
  if (Number.isFinite(snrDb)) {
    const sigma = Math.sqrt(p / Math.pow(10, snrDb / 10)), r = rng(seed);
    for (let i = 0; i < n; i++) out[i] += gauss(r) * sigma;
  }
  const pk = Math.max(...out.map(Math.abs));
  for (let i = 0; i < n; i++) out[i] /= pk;
  return out;
}

export const CONDITIONS = [
  { name: 'Clean harmonic tone', mk: (f) => ({ fn: () => f, opt: {} }) },
  { name: 'Vibrato +/-25 cents @ 5.5 Hz', mk: (f) => ({ fn: (t) => f * Math.pow(2, (25 * Math.sin(2 * Math.PI * 5.5 * t)) / 1200), opt: {} }) },
  { name: 'Wide gamak +/-60 cents @ 4 Hz', mk: (f) => ({ fn: (t) => f * Math.pow(2, (60 * Math.sin(2 * Math.PI * 4 * t)) / 1200), opt: {} }) },
  { name: 'White noise, SNR 20 dB', mk: (f) => ({ fn: () => f, opt: { snrDb: 20 } }) },
  { name: 'White noise, SNR 10 dB', mk: (f) => ({ fn: () => f, opt: { snrDb: 10 } }) },
  { name: 'Slow meend (6-semitone glide in 1.5 s, up below 500 Hz, down above)', mk: (f) => ({ fn: (t) => f * Math.pow(2, (f < 500 ? 1 : -1) * Math.min(1, t / 1.5) * 0.5), opt: {} }) },
];
export const FREQS = [82.4, 110, 146.83, 220, 329.63, 440, 659.25, 880];
export const SAMPLE_RATES = [44100, 48000];
export const FRAME = 2048;

export function runAccuracy() {
  const rows = [];
  for (const cond of CONDITIONS) {
    const errs = []; let frames = 0, voiced = 0, octaveErr = 0;
    for (const sr of SAMPLE_RATES) for (const f of FREQS) {
      const { fn, opt } = cond.mk(f);
      const seconds = 2.0;
      const sig = tone(sr, seconds, fn, opt);
      for (let start = Math.round(0.2 * sr); start + FRAME < sig.length; start += 1024) {
        frames++;
        const r = yin(sig.subarray(start, start + FRAME), sr);
        if (!r) continue;
        voiced++;
        const truth = fn((start + FRAME / 2) / sr);
        const e = 1200 * Math.log2(r.freq / truth);
        if (Math.abs(e) > 600) { octaveErr++; continue; }
        errs.push(Math.abs(e));
      }
    }
    errs.sort((a, b) => a - b);
    const q = (p) => errs.length ? errs[Math.min(errs.length - 1, Math.floor(p * errs.length))] : NaN;
    rows.push({ condition: cond.name, frames, voicedPct: (100 * voiced) / frames, octaveErrPct: voiced ? (100 * octaveErr) / voiced : 0,
      median: q(0.5), p95: q(0.95), max: errs[errs.length - 1] ?? NaN });
  }
  return rows;
}
