// First-occurrence colour captions (pure, unit-tested). The first time each colour appears in a session, a short
// caption on the river says what it means, using the analysed note. Display wording only: it adds no new judgement.
import { SWARAS, swaraLabel } from './swara.js';

const lab = (id) => swaraLabel(((id % 12) + 12) % 12, Math.floor(id / 12));

/** analysis: {notes, meends}; seen: Set of kinds already explained (mutated). Returns [{kind, text, t}] in time order. */
export function explainNew(analysis, seen, raga) {
  const out = [];
  const add = (kind, t, text) => { if (!seen.has(kind)) { seen.add(kind); out.push({ kind, t, text }); } };
  const events = [
    ...analysis.notes.map((n) => ({ t: n.t0, n })),
    ...analysis.meends.map((m) => ({ t: m.t0, m })),
  ].sort((a, b) => a.t - b.t);
  for (const { t, n, m } of events) {
    if (m) { add('glide', t, `Blue: a meend, a slow glide from ${lab(m.from)} to ${lab(m.to)}.`); continue; }
    const name = swaraLabel(n.slot, n.oct);
    if (!n.inRaga) {
      const varjit = raga.omitted.includes(SWARAS[n.slot].key);
      add('slip', t, varjit
        ? `Red: ${name} was held, but it is varjit (omitted) in ${raga.name}.`
        : `Red: ${name} was held, but it is outside the basic scale of ${raga.name}.`);
    } else if (!n.inTune) {
      const o = Math.round(n.medOff);
      add('off', t, `Amber: ${name} is in the raga but ${Math.abs(o)}¢ ${o > 0 ? 'sharp' : 'flat'} of the tuning model.`);
    } else add('ok', t, `Teal: ${name} is in the raga and in tune with the tuning model.`);
  }
  return out;
}
