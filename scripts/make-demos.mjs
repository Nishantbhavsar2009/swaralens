// Synthesizes the three bundled demo "recordings" (no third-party audio is used).
import { writeFileSync, mkdirSync } from 'node:fs';
import { RAGAS } from '../js/ragas.js';
import { renderMelody, phraseEvents, encodeWav16 } from '../js/synth.js';

const SA = 146.83, SR = 32000;
mkdirSync(new URL('../demo/', import.meta.url), { recursive: true });
const rest = (d) => ({ rest: true, dur: d });

// 1. Yaman, clean
const yaman = [rest(0.5), ...phraseEvents(RAGAS.yaman.phrase, { vib: 14 })];

// 2. Bhupali with deliberate mistakes: a touch of Ma (varjit) and a flat Ga
const bp = RAGAS.bhupali.phrase.map((x) => [...x]);
bp.splice(8, 0, ['m', 0.9]); // slip into Ma after the first Pa-Ga
const bupEv = phraseEvents(bp, { vib: 12 });
bupEv.forEach((e) => { if (e.tok === 'G' && !e.flatDone && e.dur > 0.9 && !bupEv.some((x) => x.flatDone)) { e.off = -32; e.flatDone = true; } });
const bhupali = [rest(0.5), ...bupEv];

// 3. Bhairav with slow glides and a ~5 Hz pitch oscillation on komal Re and Dha (synthetic; not a model of real andolan)
const bhairav = [rest(0.5), ...phraseEvents(RAGAS.bhairav.phrase, { vib: 22, beat: 0.7 }).map((e) => ({ ...e, glide: 0.3, vib: e.tok === 'r' || e.tok === 'd' ? 22 : e.vib }))];

const demos = [
  { file: 'yaman-clean.wav', raga: 'yaman', title: 'Yaman, a clean phrase', blurb: 'Synthetic voice sings a Yaman phrase: every note should stay green.', ev: yaman },
  { file: 'bhupali-slips.wav', raga: 'bhupali', title: 'Bhupali, with two mistakes', blurb: 'Deliberate Ma slip (varjit, flashes red) and a Ga sung 32 cents flat (amber).', ev: bhupali },
  { file: 'bhairav-meend.wav', raga: 'bhairav', title: 'Bhairav, glides and oscillation', blurb: 'Slow glides between notes and a fast synthetic oscillation on komal Re and Dha.', ev: bhairav },
];
const meta = [];
for (const d of demos) {
  const sig = renderMelody(d.ev, SA, SR, { vibRate: 5.2 });
  writeFileSync(new URL('../demo/' + d.file, import.meta.url), encodeWav16(sig, SR));
  meta.push({ file: d.file, raga: d.raga, title: d.title, blurb: d.blurb, sa: SA, seconds: +(sig.length / SR).toFixed(1) });
  console.log(d.file, (sig.length / SR).toFixed(1) + 's');
}
writeFileSync(new URL('../demo/demos.json', import.meta.url), JSON.stringify(meta, null, 2) + '\n');
