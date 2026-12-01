import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestSwara, TUNINGS, slotCents, swaraLabel } from '../js/swara.js';
import { RAGAS, RAGA_ORDER, parseNote, varjitKeys } from '../js/ragas.js';

test('nearestSwara: exact slots in both tunings', () => {
  for (const t of ['equal', 'just']) for (let s = 0; s < 12; s++) for (const o of [-1, 0, 1]) {
    const n = nearestSwara(slotCents(s, o, t), t);
    assert.equal(n.slot, s); assert.equal(n.oct, o); assert.ok(Math.abs(n.off) < 1e-9);
  }
});
test('nearestSwara: signed offset and octave wrap', () => {
  const n = nearestSwara(1180, 'equal'); // 20 cents flat of taar Sa
  assert.equal(n.slot, 0); assert.equal(n.oct, 1); assert.ok(Math.abs(n.off + 20) < 1e-9);
  const m = nearestSwara(-30, 'just');
  assert.equal(m.slot, 0); assert.equal(m.oct, 0); assert.ok(Math.abs(m.off + 30) < 1e-9);
});
test('just intonation reference values', () => {
  const c = TUNINGS.just.cents;
  assert.ok(Math.abs(c[7] - 701.955) < 0.01); // Pa 3/2
  assert.ok(Math.abs(c[4] - 386.314) < 0.01); // Ga 5/4
  assert.ok(Math.abs(c[11] - 1088.269) < 0.01); // Ni 15/8
});
test('raga data: structure consistent', () => {
  assert.deepEqual(RAGA_ORDER.sort(), Object.keys(RAGAS).sort());
  for (const r of Object.values(RAGAS)) {
    for (const t of [...r.aroha, ...r.avaroha, ...r.phrase.map((p) => p[0])]) {
      const { slot } = parseNote(t);
      assert.ok(r.allowedSet.has(slot), `${r.name}: ${t} must be allowed`);
    }
    assert.ok(r.allowed.includes(r.vadi), r.name + ' vadi allowed');
    assert.ok(r.allowed.includes(r.samvadi), r.name + ' samvadi allowed');
  }
});
test('raga data: documented facts', () => {
  assert.deepEqual(varjitKeys(RAGAS.yaman), ['r', 'g', 'm', 'd', 'n']); // shuddha Ma not used; only tivra Ma
  assert.ok(RAGAS.yaman.allowed.includes('M') && !RAGAS.yaman.allowed.includes('m'));
  assert.equal(RAGAS.bhupali.allowed.length, 5);
  assert.equal(RAGAS.durga.allowed.length, 5);
  assert.deepEqual(RAGAS.bhupali.allowed, ['S', 'R', 'G', 'P', 'D']);
  assert.deepEqual(RAGAS.durga.allowed, ['S', 'R', 'm', 'P', 'D']);
  assert.deepEqual(RAGAS.bhairav.allowed, ['S', 'r', 'G', 'm', 'P', 'd', 'N']);
  assert.deepEqual(RAGAS.kafi.allowed, ['S', 'R', 'g', 'm', 'P', 'D', 'n']);
  assert.equal(RAGAS.yaman.vadi, 'G'); assert.equal(RAGAS.yaman.samvadi, 'N');
  assert.equal(RAGAS.bhairav.vadi, 'd'); assert.equal(RAGAS.bhairav.samvadi, 'r');
  for (const r of ['yaman', 'bhairav', 'kafi']) assert.equal(RAGAS[r].allowed.length, 7);
});
test('labels', () => { assert.equal(swaraLabel(6, 0), 'Ma♯'); assert.ok(swaraLabel(0, -1).length > 2); });

import { omittedKeys, outsideVariantKeys } from '../js/ragas.js';
test('M3: omitted swaras are a subset of the outside-scale set; sampurna ragas omit nothing', () => {
  for (const r of Object.values(RAGAS)) {
    const out = varjitKeys(r);
    for (const k of omittedKeys(r)) assert.ok(out.includes(k), r.name + ' omitted ' + k);
    assert.equal(omittedKeys(r).length + outsideVariantKeys(r).length, out.length);
  }
  assert.equal(omittedKeys(RAGAS.kafi).length, 0); assert.equal(omittedKeys(RAGAS.bhairav).length, 0); assert.equal(omittedKeys(RAGAS.yaman).join(''), 'm');
  assert.ok(/strict|basic/i.test(RAGAS.kafi.note) && /touch|context/i.test(RAGAS.kafi.note));
  assert.ok(/Pa/.test(RAGAS.yaman.note) && /recognised/.test(RAGAS.yaman.note));
  assert.ok(!/some traditions give Pa/i.test(RAGAS.durga.note));
});
