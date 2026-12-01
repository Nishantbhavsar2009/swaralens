// YIN fundamental-frequency estimator (de Cheveigne & Kawahara, 2002), pure JS, no DOM.
// Returns {freq, clarity} or null when unvoiced.
export function yin(buf, sampleRate, opts = {}) {
  const { minFreq = 65, maxFreq = 1100, threshold = 0.15 } = opts;
  const tauMax = Math.min(Math.floor(sampleRate / minFreq), Math.floor(buf.length / 2));
  const tauMin = Math.max(2, Math.floor(sampleRate / maxFreq));
  const W = buf.length - tauMax; // integration window
  if (W < tauMax) return null;
  const cmnd = new Float32Array(tauMax + 1);
  cmnd[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    let sum = 0;
    for (let j = 0; j < W; j++) {
      const diff = buf[j] - buf[j + tau];
      sum += diff * diff;
    }
    running += sum;
    cmnd[tau] = running === 0 ? 1 : (sum * tau) / running;
  }
  // absolute threshold: first dip below threshold, then walk to its local minimum
  let tau = -1;
  for (let t = tauMin; t < tauMax; t++) {
    if (cmnd[t] < threshold) {
      while (t + 1 < tauMax && cmnd[t + 1] < cmnd[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau === -1) {
    // fall back to global minimum, accept only if reasonably periodic
    let best = tauMin;
    for (let t = tauMin; t < tauMax; t++) if (cmnd[t] < cmnd[best]) best = t;
    if (cmnd[best] > 0.3) return null;
    tau = best;
  }
  // parabolic interpolation
  let better = tau;
  if (tau > 1 && tau < tauMax) {
    const s0 = cmnd[tau - 1], s1 = cmnd[tau], s2 = cmnd[tau + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (denom !== 0) better = tau + (s2 - s0) / denom;
  }
  return { freq: sampleRate / better, clarity: Math.max(0, 1 - cmnd[tau]) };
}

export function rms(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
}

export const freqToCents = (f, ref) => 1200 * Math.log2(f / ref);
export const centsToFreq = (c, ref) => ref * Math.pow(2, c / 1200);
