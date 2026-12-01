// Offline synthesis of sung-like melodies and a tanpura. Pure JS -> Float32Array (no DOM).
// All "demo recordings" in this project are generated here; no third-party recordings are used.
import { slotCents, noteFreq } from './swara.js';
import { parseNote } from './ragas.js';

function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Spectral shape of a voice-ish "aah": decaying harmonics with two formant bumps.
function voiceAmps(f0, nH) {
  const amps = [];
  for (let h = 1; h <= nH; h++) {
    const f = f0 * h;
    let a = 1 / Math.pow(h, 1.1);
    a *= 1 + 1.6 * Math.exp(-Math.pow((f - 750) / 220, 2)) + 0.9 * Math.exp(-Math.pow((f - 1200) / 260, 2));
    amps.push(a);
  }
  return amps;
}

/**
 * events: [{cents, dur, glide?, vib?, off?}] cents relative to Sa (target), dur seconds,
 * glide = seconds spent gliding from previous pitch (default 0.08), vib = vibrato depth in cents (0 = none),
 * off = deliberate detune in cents (for the "slightly flat" demo), rest = true for silence.
 */
export function renderMelody(events, sa, sr = 32000, opts = {}) {
  const { amp = 0.5, breath = 0.01, seed = 7, vibRate = 5.6, tail = 0.4 } = opts;
  const rnd = mulberry32(seed);
  const total = events.reduce((a, e) => a + e.dur, 0) + tail;
  const out = new Float32Array(Math.ceil(total * sr));
  let phase = 0, prevCents = null, pos = 0, lastCents = null;
  for (const e of events) {
    const n = Math.round(e.dur * sr);
    if (e.rest) { pos += n; prevCents = null; continue; }
    const target = e.cents + (e.off || 0);
    const glide = Math.min(e.glide ?? 0.08, e.dur * 0.6);
    const startC = prevCents == null ? target : prevCents;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let c = target;
      if (t < glide) { const x = t / glide; c = startC + (target - startC) * (x * x * (3 - 2 * x)); }
      if (e.vib && t > 0.25) c += e.vib * Math.sin(2 * Math.PI * vibRate * t) * Math.min(1, (t - 0.25) / 0.3);
      const f0 = sa * Math.pow(2, c / 1200);
      phase += (2 * Math.PI * f0) / sr;
      let env = 1;
      const a = 0.04, r = 0.07;
      if (t < a) env = t / a; else if (e.dur - t < r) env = Math.max(0, (e.dur - t) / r);
      // harmonics: compute amps once per ~ms for speed
      let s = 0;
      if ((i & 31) === 0) e._amps = voiceAmps(f0, 14);
      const amps = e._amps;
      for (let h = 1; h <= amps.length; h++) s += amps[h - 1] * Math.sin(h * phase);
      s = s * 0.28 + (rnd() * 2 - 1) * breath;
      if (pos + i < out.length) out[pos + i] = s * env * amp;
    }
    prevCents = target; lastCents = target;
    pos += n;
  }
  // normalise peak
  let pk = 0;
  for (let i = 0; i < out.length; i++) pk = Math.max(pk, Math.abs(out[i]));
  if (pk > 0) for (let i = 0; i < out.length; i++) out[i] = (out[i] / pk) * 0.8;
  return out;
}

/** Convert a raga phrase ([[tok, beats]...]) to melody events. beat = seconds. */
export function phraseEvents(phrase, { tuning = 'just', beat = 0.62, vib = 14, meend = true } = {}) {
  return phrase.map(([tok, beats], idx) => {
    const { slot, oct } = parseNote(tok);
    return { cents: slotCents(slot, oct, tuning), dur: beats * beat, glide: meend ? 0.12 : 0.06, vib: beats >= 1.3 ? vib : 0, tok };
  });
}

/** Tanpura loop (Pa-Sa-Sa-Sa(low) cycle), circular so it loops seamlessly. period = 8 s default. */
export function renderTanpura(sa, sr = 22050, period = 6.4) {
  const n = Math.round(period * sr);
  const out = new Float32Array(n);
  const strings = [sa * 1.4983 / 2, sa, sa, sa / 2]; // Pa(mandra), Sa, Sa, Sa(mandra)
  const step = period / 4;
  strings.forEach((f0, k) => {
    const start = Math.round(k * step * sr);
    for (let h = 1; h <= 18; h++) {
      const amp = (1 / Math.pow(h, 0.9)) * (1 + 0.8 * Math.exp(-Math.pow((h - 6) / 2.5, 2))); // jivari-like bright bump
      const decay = 1.1 + 1.6 / h;
      const w = (2 * Math.PI * f0 * h) / sr;
      for (let i = 0; i < n; i++) {
        const t = i / sr;
        const idx = (start + i) % n;
        out[idx] += amp * Math.exp(-t / decay) * Math.sin(w * i) * 0.05;
      }
    }
  });
  let pk = 0;
  for (const v of out) pk = Math.max(pk, Math.abs(v));
  for (let i = 0; i < n; i++) out[i] = (out[i] / pk) * 0.5;
  return out;
}

export function encodeWav16(samples, sr) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  return new Uint8Array(buf);
}

export { noteFreq };
