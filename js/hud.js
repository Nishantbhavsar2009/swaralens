// Pure helpers for per-frame display status (kept out of app.js so they can be unit-tested).
import { nearestSwara } from './swara.js';
import { DEFAULTS } from './analysis.js';

/** Provisional (instant) status of a frame: swara identity `sw` (null if between swaras) and st0. Never "slip": that needs a held note. */
export function provisional(f, raga, tuning) {
  if (f.cents == null) { f.sw = null; f.st0 = 'neutral'; return; }
  const n = nearestSwara(f.cents, tuning), inZone = Math.abs(n.off) <= DEFAULTS.zone;
  f.sw = inZone ? n.slot + 12 * n.oct : null;
  f.st0 = !inZone || !raga.allowedSet.has(n.slot) ? 'neutral' : Math.abs(n.off) > DEFAULTS.inTune ? 'off' : 'ok';
}

/** A frame continuing the same swara as a frame already classified as a held slip stays a slip until the pitch moves away or voicing stops. */
export function inheritHeld(prev, f) {
  f.st = prev && f.sw != null && prev.sw === f.sw && prev.st === 'slip' && f.t - prev.t <= DEFAULTS.maxFrameGap ? 'slip' : f.st0;
}

/** Write analysis results (held notes, meends) onto frame styles. */
export function applyAnalysis(frames, a) {
  for (const f of frames) f.st = f.st0;
  for (const n of a.notes) {
    const st = !n.inRaga ? 'slip' : !n.inTune ? 'off' : 'ok';
    for (let k = n.frameStart; k <= n.frameEnd; k++) frames[k].st = st;
  }
  for (const m of a.meends) for (const f of frames) if (f.t > m.t0 && f.t < m.t1 && f.cents != null) f.st = 'glide';
}
