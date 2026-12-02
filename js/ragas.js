import { KEY_TO_ID } from './swara.js';
// Raga data. Notation: S r R g G m M P d D n N  (lowercase = komal, M = tivra Ma, m = shuddha Ma).
// Trailing "'" = taar (upper octave) saptak, leading "." = mandra (lower octave), e.g. ".N" = mandra Ni.
// Sources: see README "Sources" (Bhatkhande thaat system; standard raga references). Different gharanas
// differ on vadi/samvadi and on some phrases; we follow the commonly published Bhatkhande-school values.
export const RAGAS = {
  yaman: {
    id: 'yaman', name: 'Yaman', thaat: 'Kalyan', jati: 'Sampurna-Sampurna (7 / 7)',
    allowed: 'SRGMPDN'.split(''), // tivra Ma only
    aroha: ['.N', 'R', 'G', 'M', 'D', 'N', "S'"],
    avaroha: ["S'", 'N', 'D', 'P', 'M', 'G', 'R', 'S'],
    vadi: 'G', samvadi: 'N', time: 'First prahar of night (evening, after sunset)',
    omitted: [],
    note: 'Plain Yaman is a seven-note raga using only tivra Ma (M); shuddha Ma (m) is outside this basic form. The ascent here omits Pa, a recognised treatment (many teachers also give a Pa-inclusive ascent S R G M P D N S\'); Pa is fine to sing.',
    phrase: [
      ['.N', 1.0], ['R', 1.0], ['G', 1.6], ['R', 0.6], ['S', 1.4],
      ['.N', 0.7], ['R', 0.7], ['G', 0.9], ['M', 0.9], ['G', 1.0], ['R', 0.6], ['S', 1.2],
      ['G', 0.8], ['M', 0.8], ['P', 1.4], ['M', 0.7], ['G', 0.7], ['R', 0.7], ['S', 1.8],
    ],
  },
  bhairav: {
    id: 'bhairav', name: 'Bhairav', thaat: 'Bhairav', jati: 'Sampurna-Sampurna (7 / 7)',
    allowed: ['S', 'r', 'G', 'm', 'P', 'd', 'N'],
    aroha: ['S', 'r', 'G', 'm', 'P', 'd', 'N', "S'"],
    avaroha: ["S'", 'N', 'd', 'P', 'm', 'G', 'r', 'S'],
    vadi: 'd', samvadi: 'r', time: 'Early morning (first prahar of day)',
    omitted: [],
    note: 'Seven-note raga: nothing is omitted. Komal Re and komal Dha are the signature notes (traditionally sung with a slow oscillation, andolan). Pitches outside this scale (R g M D n) are outside basic Bhairav.',
    phrase: [
      ['S', 1.4], ['r', 1.6], ['G', 0.8], ['m', 1.2], ['P', 1.6],
      ['G', 0.7], ['m', 0.7], ['d', 1.6], ['P', 0.8], ['m', 0.8],
      ['G', 0.8], ['m', 0.8], ['r', 1.6], ['S', 1.8],
    ],
  },
  bhupali: {
    id: 'bhupali', name: 'Bhupali (Bhoop)', thaat: 'Kalyan', jati: 'Audava-Audava (5 / 5)',
    allowed: ['S', 'R', 'G', 'P', 'D'],
    aroha: ['S', 'R', 'G', 'P', 'D', "S'"],
    avaroha: ["S'", 'D', 'P', 'G', 'R', 'S'],
    vadi: 'G', samvadi: 'D', time: 'First prahar of night (evening)',
    omitted: ['m', 'M', 'n', 'N'],
    note: 'Pentatonic: Ma and Ni are traditionally omitted (varjit), so touching Ma is the classic slip. Bhupali is also defined by its phrases and resting notes, not only this set.',
    phrase: [
      ['G', 1.2], ['R', 0.7], ['S', 1.2], ['.D', 1.0], ['S', 0.8], ['R', 0.8], ['G', 1.6],
      ['P', 1.0], ['G', 0.7], ['D', 1.4], ['P', 0.8], ['G', 0.8], ['R', 0.7], ['S', 1.8],
    ],
  },
  durga: {
    id: 'durga', name: 'Durga', thaat: 'Bilawal', jati: 'Audava-Audava (5 / 5)',
    allowed: ['S', 'R', 'm', 'P', 'D'],
    aroha: ['S', 'R', 'm', 'P', 'D', "S'"],
    avaroha: ["S'", 'D', 'P', 'm', 'R', 'S'],
    vadi: 'm', samvadi: 'S', time: 'Late evening / night (second prahar of night)',
    omitted: ['g', 'G', 'n', 'N'],
    note: 'Pentatonic with shuddha Ma: Ga and Ni are traditionally omitted (varjit). Vadi/samvadi Ma/Sa as in the Tanarang and Sangeetapriya teaching material; verify with your teacher.',
    phrase: [
      ['S', 1.0], ['R', 0.8], ['m', 1.4], ['R', 0.7], ['P', 1.2], ['m', 0.8], ['R', 0.8],
      ['.D', 1.0], ['S', 1.0], ['R', 0.8], ['m', 0.8], ['P', 1.2], ['D', 1.6], ['P', 0.8], ['m', 0.8], ['R', 0.8], ['S', 1.8],
    ],
  },
  kafi: {
    id: 'kafi', name: 'Kafi', thaat: 'Kafi', jati: 'Sampurna-Sampurna (7 / 7)',
    allowed: ['S', 'R', 'g', 'm', 'P', 'D', 'n'],
    aroha: ['S', 'R', 'g', 'm', 'P', 'D', 'n', "S'"],
    avaroha: ["S'", 'n', 'D', 'P', 'm', 'g', 'R', 'S'],
    vadi: 'P', samvadi: 'S', time: 'Night (sources differ: second prahar, about 21:00-00:00, per Tanarang; others say later; also sung in spring/Holi)',
    omitted: [],
    note: 'Strict/basic Kafi exercise: komal Ga and komal Ni with shuddha Re, Ma, Dha. Nothing is omitted in Kafi, and artists do touch shuddha Ga or shuddha Ni in context, so here they are flagged only as outside this basic scale, not as errors in every performance.',
    phrase: [
      ['S', 1.0], ['R', 0.8], ['g', 1.2], ['m', 0.8], ['P', 1.6],
      ['n', 0.7], ['D', 0.7], ['P', 1.2], ['m', 0.7], ['g', 0.9], ['R', 0.8], ['S', 1.8],
    ],
  },
};
for (const r of Object.values(RAGAS)) r.allowedSet = new Set(r.allowed.map((k) => KEY_TO_ID[k]));
export const RAGA_ORDER = ['yaman', 'bhairav', 'bhupali', 'durga', 'kafi'];


/** Parse note token like ".N", "S", "S'" -> {slot, oct}. */
export function parseNote(tok) {
  let oct = 0;
  if (tok.startsWith('.')) { oct = -1; tok = tok.slice(1); }
  if (tok.endsWith("'")) { oct = 1; tok = tok.slice(0, -1); }
  const slot = KEY_TO_ID[tok];
  if (slot === undefined) throw new Error('bad swara token ' + tok);
  return { slot, oct };
}

export function allowedSlots(raga) {
  return new Set(raga.allowed.map((k) => KEY_TO_ID[k]));
}
export function varjitKeys(raga) {
  const a = new Set(raga.allowed);
  return 'SrRgGmMPdDnN'.split('').filter((k) => !a.has(k));
}

/** Swaras traditionally omitted (varjit) in the raga. Pitches outside the exercise scale but not omitted are "variants". */
export function omittedKeys(raga) { return raga.omitted; }
export function outsideVariantKeys(raga) { return varjitKeys(raga).filter((k) => !raga.omitted.includes(k)); }
