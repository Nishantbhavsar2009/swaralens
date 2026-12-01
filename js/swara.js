// Swara slots, tuning tables and frequency <-> swara mapping.
export const SWARAS = [
  { id: 0, key: 'S', name: 'Sa', label: 'Sa' },
  { id: 1, key: 'r', name: 'Re komal', label: 'Re♭' },
  { id: 2, key: 'R', name: 'Re', label: 'Re' },
  { id: 3, key: 'g', name: 'Ga komal', label: 'Ga♭' },
  { id: 4, key: 'G', name: 'Ga', label: 'Ga' },
  { id: 5, key: 'm', name: 'Ma', label: 'Ma' },
  { id: 6, key: 'M', name: 'Ma tivra', label: 'Ma♯' },
  { id: 7, key: 'P', name: 'Pa', label: 'Pa' },
  { id: 8, key: 'd', name: 'Dha komal', label: 'Dha♭' },
  { id: 9, key: 'D', name: 'Dha', label: 'Dha' },
  { id: 10, key: 'n', name: 'Ni komal', label: 'Ni♭' },
  { id: 11, key: 'N', name: 'Ni', label: 'Ni' },
];
export const KEY_TO_ID = Object.fromEntries(SWARAS.map((s) => [s.key, s.id]));

// Reference cents above Sa for each of the 12 slots.
export const TUNINGS = {
  equal: { name: 'Equal temperament (harmonium)', cents: [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100] },
  // 5-limit just intonation ratios 1, 16/15, 9/8, 6/5, 5/4, 4/3, 45/32, 3/2, 8/5, 5/3, 9/5, 15/8
  just: {
    name: 'Just intonation (5-limit)',
    cents: [1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 9 / 5, 15 / 8].map((r) => 1200 * Math.log2(r)),
  },
};

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function noteFreq(semitonesFromC, octave, a4 = 440) {
  return a4 * Math.pow(2, (semitonesFromC - 9 + 12 * (octave - 4)) / 12);
}

/** Absolute cents of slot `slot` in octave `oct` (0 = madhya, -1 = mandra, 1 = taar). */
export function slotCents(slot, oct, tuning = 'just') {
  return TUNINGS[tuning].cents[slot] + 1200 * oct;
}

/**
 * Map cents-from-Sa to the nearest swara slot in any octave.
 * Returns {slot, oct, ideal, off} where `off` is signed cents from the ideal pitch (positive = sharp).
 */
export function nearestSwara(cents, tuning = 'just') {
  const table = TUNINGS[tuning].cents;
  let oct = Math.floor(cents / 1200);
  let best = null;
  for (let o = oct - 1; o <= oct + 1; o++) {
    for (let s = 0; s < 12; s++) {
      const ideal = table[s] + 1200 * o;
      const off = cents - ideal;
      if (!best || Math.abs(off) < Math.abs(best.off)) best = { slot: s, oct: o, ideal, off };
    }
  }
  // Sa of the next octave is closest candidate near 1200 (covered by o+1 loop)
  return best;
}

export function swaraLabel(slot, oct = 0) {
  const l = SWARAS[slot].label;
  return oct < 0 ? l + '̣' : oct > 0 ? l + '̇' : l; // dot below = mandra, dot above = taar
}
