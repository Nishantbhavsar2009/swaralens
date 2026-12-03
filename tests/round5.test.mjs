// Round-5 regressions: frame-rate-independent Sa calibration and one alert per held forbidden note.
// These run the actual js/app.js functions through the harness; they are not real microphone/browser tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { appHarness } from './helpers/app-harness.mjs';
import { slotCents } from '../js/swara.js';

async function calibrate(frames) {
  const h = appHarness({ getUserMedia: async () => ({ getTracks: () => [] }) });
  await h.toggleMic(); await h.$('btnSa').onclick();
  for (const [t, f] of frames) { h.now(t); h.pushFrame(t, f, f ? 0.1 : 0.001); }
  return h;
}
// [t, freq] observations from 0 to 2.35 s at a given rate; freqAt(t) may return null (unvoiced).
const series = (fps, freqAt = () => 220, keep = () => true) => {
  const out = [];
  for (let i = 0; i <= Math.ceil(2.35 * fps); i++) { const t = i / fps; if (keep(i, t)) out.push([t, freqAt(t)]); }
  return out;
};
const accepted = (h) => Math.abs(h.S.sa - 220) < 0.5 && /Sa set to 220\.0 Hz/.test(h.$('status').textContent);
const rejected = (h) => Math.abs(h.S.sa - 146.83) < 0.01 && /Not enough steady voice/.test(h.$('status').textContent);

for (const fps of [15, 20, 30, 60]) {
  test(`round 5: Sa calibration accepts a steady 220 Hz voice at ${fps} fps`, async () => {
    assert.ok(accepted(await calibrate(series(fps))));
  });
}
test('round 5: Sa calibration accepts a steady voice with dropped frames and render hitches (30 fps)', async () => {
  // drop every third frame, plus a 160 ms hitch around 1.0 s
  const h = await calibrate(series(30, () => 220, (i, t) => i % 3 !== 2 && !(t > 0.95 && t < 1.11)));
  assert.ok(accepted(h));
});
test('round 5: Sa calibration accepts 15 fps with occasional dropped frames', async () => {
  assert.ok(accepted(await calibrate(series(15, () => 220, (i) => i % 5 !== 4))));
});
test('round 5: Sa calibration still rejects silence', async () => {
  assert.ok(rejected(await calibrate(series(60, () => null))));
  assert.ok(rejected(await calibrate(series(15, () => null))));
});
test('round 5: Sa calibration rejects too little voice at any frame rate', async () => {
  for (const fps of [15, 60]) assert.ok(rejected(await calibrate(series(fps, (t) => (t < 0.8 ? 220 : null)))));
});
test('round 5: Sa calibration never counts a timestamp gap (suspended time) as singing', async () => {
  // 0.5 s voice, 1.2 s with no observations at all, 0.6 s voice: only ~1.1 s observed
  for (const fps of [15, 60]) assert.ok(rejected(await calibrate(series(fps, () => 220, (i, t) => t < 0.5 || t > 1.7))));
});
test('round 5: Sa calibration rejects an unstable pitch that never holds one note', async () => {
  assert.ok(rejected(await calibrate(series(30, (t) => (Math.floor(t * 30) % 2 ? 220 : 330)))));
});

/* ---------- alerts ---------- */
const freqOf = (h, slot) => h.S.sa * 2 ** (slotCents(slot, 0) / 1200);
// Each segment: [slot or null for silence, seconds]; refreshes analysis about every 100 ms, as the app does.
function sing(h, segments, fps = 60, { t = 0, drop = () => false } = {}) {
  let next = 0;
  for (const [slot, secs] of segments) {
    const end = t + secs;
    for (; t < end - 1e-9; t += 1 / fps) {
      if (!drop(t)) h.pushFrame(t, slot == null ? null : freqOf(h, slot), slot == null ? 0.001 : 0.1);
      if (t >= next) { h.refreshAnalysis(false); next = t + 0.1; }
    }
  }
  return t;
}
const alerts = (h) => h.S.announced.size;

for (const fps of [60, 30, 15]) {
  test(`round 5: one continuous 12 s Ma alerts exactly once (${fps} fps)`, () => {
    const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic');
    sing(h, [[5, 12]], fps);
    assert.equal(alerts(h), 1);
  });
}
test('round 5: a held Ma with dropped frames is still one held event', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic');
  sing(h, [[5, 11]], 60, { drop: (t) => (t % 1.5) < 0.11 && t > 0.5 }); // a 110 ms render stall every 1.5 s
  assert.equal(alerts(h), 1);
});
test('round 5: the alert banner timer is not restarted by the same held note', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic');
  sing(h, [[5, 3]]);
  const text = h.$('banner').textContent, timers = new Set(h.timers.keys());
  sing(h, [[5, 9]], 60, { t: 3 });
  assert.equal(h.$('banner').textContent, text);
  assert.deepEqual(new Set(h.timers.keys()), timers, 'no new dismissal timer while the same note is held');
});
test('round 5: a later distinct Ma after a different note alerts again', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic');
  sing(h, [[5, 10], [4, 1], [5, 3]]);
  assert.equal(alerts(h), 2);
});
test('round 5: a later distinct Ma after silence alerts again', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic');
  sing(h, [[5, 10], [null, 1], [5, 3]]);
  assert.equal(alerts(h), 2);
});
test('round 5: a later Ma after an observation gap alerts again', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic');
  const t = sing(h, [[5, 4]]);
  sing(h, [[5, 3]], 60, { t: t + 1 }); // one second with no observations at all
  assert.equal(alerts(h), 2);
});
test('round 5: a different forbidden note right after Ma alerts', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic');
  sing(h, [[5, 3], [1, 2]]); // Ma then komal Re, both outside Bhupali
  assert.equal(alerts(h), 2);
});
test('round 5: a new session rearms the alert for the same note', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic');
  sing(h, [[5, 3]]); assert.equal(alerts(h), 1);
  h.beginSession('mic'); assert.equal(h.S.heldAlert, null);
  sing(h, [[5, 3]]); assert.equal(alerts(h), 1);
  assert.ok(h.$('banner').classList.contains('show'));
});
