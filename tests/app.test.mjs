import test from 'node:test';
import assert from 'node:assert/strict';
import { appHarness, deferred, flush } from './helpers/app-harness.mjs';
import { slotCents } from '../js/swara.js';

const wavResponse = { arrayBuffer: async () => new ArrayBuffer(1) };
const assertIdle = (h) => { assert.equal(h.S.running, false); assert.equal(h.S.source, null); assert.equal(h.starts.length, 0); };
function hold(h, slot, count = 61, start = 0) {
  for (let i = 0; i < count; i++) h.pushFrame(start + i / 60, h.S.sa * 2 ** (slotCents(slot, 0) / 1200), 0.1);
  h.refreshAnalysis(false);
  h.render(start + (count - 1) / 60);
}

for (const cancel of ['stopSource', 'clear']) {
  test(`R1 actual app: ${cancel} cancels a demo waiting for its manifest without changing the session`, async () => {
    const manifest = deferred(), h = appHarness({ manifest: manifest.promise });
    const start = h.playDemo(1); h[cancel]();
    manifest.resolve({ json: async () => [{}, { file: 'b.wav', raga: 'bhupali', sa: 220 }] });
    await start; assertIdle(h); assert.equal(h.S.raga.id, 'bhupali');
  });
  test(`R1 actual app: ${cancel} cancels delayed audio decode before Sa/raga/history mutation`, async () => {
    const decoded = deferred(), h = appHarness({ decode: () => decoded.promise });
    await flush(); hold(h, 0); const frames = h.S.frames;
    const start = h.playDemo(1); await flush(); h[cancel](); decoded.resolve({}); await start;
    assertIdle(h); assert.equal(h.S.raga.id, 'bhupali'); assert.ok(Math.abs(h.S.sa - 146.83) < 0.01);
    assert.equal(h.S.frames.length, cancel === 'clear' ? 0 : frames.length);
  });
  test(`R1 actual app: ${cancel} cancels a delayed WAV download`, async () => {
    const download = deferred(), h = appHarness({ fetchDemo: () => download.promise });
    await flush(); const start = h.playDemo(1); await flush(); h[cancel](); download.resolve(wavResponse); await start;
    assertIdle(h); assert.equal(h.S.raga.id, 'bhupali');
  });
}
test('R1 actual app: older successful download cannot replace a newer demo or its frames', async () => {
  const old = deferred(), h = appHarness({ fetchDemo: (url) => url.endsWith('a.wav') ? old.promise : Promise.resolve(wavResponse) });
  await flush(); const first = h.playDemo(0); await flush(); await h.playDemo(1);
  hold(h, 4); const frames = h.S.frames; old.resolve(wavResponse); await first;
  assert.equal(h.S.frames, frames); assert.equal(h.S.raga.id, 'bhupali'); assert.equal(h.S.sa, 220); assert.equal(h.starts.length, 1);
});
test('R1 actual app: newest demo wins out-of-order downloads and stale failures cannot replace status', async () => {
  const a = deferred(), b = deferred(), h = appHarness({ fetchDemo: (url) => url.endsWith('a.wav') ? a.promise : b.promise });
  await flush(); const first = h.playDemo(0); await flush(); const second = h.playDemo(1); await flush();
  b.resolve(wavResponse); await second;
  a.reject(new Error('old download failed')); await first;
  assert.equal(h.S.raga.id, 'bhupali'); assert.equal(h.S.sa, 220); assert.equal(h.starts.length, 1);
  assert.match(h.$('status').textContent, /Playing demo: B/);
});
for (const source of ['toggleMic', 'playReference']) {
  test(`R1 actual app: ${source} supersedes a demo waiting on decode`, async () => {
    const decoded = deferred(), h = appHarness({ decode: () => decoded.promise, getUserMedia: async () => ({ getTracks: () => [] }) });
    await flush(); const start = h.playDemo(1); await flush(); await h[source]();
    const frames = h.S.frames; decoded.resolve({}); await start;
    assert.equal(h.S.source, source === 'toggleMic' ? 'mic' : 'play');
    assert.equal(h.S.raga.id, 'bhupali'); assert.equal(h.S.frames, frames);
  });
}
test('actual app: Stop rejects late mic permission and stops every late track', async () => {
  const permission = deferred(); let stopped = 0;
  const h = appHarness({ getUserMedia: () => permission.promise });
  const start = h.toggleMic(); h.stopSource();
  permission.resolve({ getTracks: () => [{ stop() { stopped++; } }] }); await start;
  assertIdle(h); assert.equal(stopped, 1);
});
test('actual app: a demo awaiting its manifest displays cancellable loading after superseding mic permission', async () => {
  const manifest = deferred(), permission = deferred();
  const h = appHarness({ manifest: manifest.promise, getUserMedia: () => permission.promise });
  const mic = h.toggleMic(), demo = h.playDemo(1);
  assert.match(h.$('status').textContent, /demo.*Stop/i); assert.equal(h.$('btnMic').textContent, 'Use my voice');
  h.clear(); manifest.resolve({ json: async () => [] }); permission.resolve({ getTracks: () => [] });
  await Promise.all([mic, demo]); assertIdle(h); assert.equal(h.$('status').textContent, 'Cleared.');
});
test('R2 actual HUD: held Ma stays red between analyses; correction and silence clear it', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic'); hold(h, 5);
  for (let i = 61; i < 66; i++) {
    h.pushFrame(i / 60, h.S.sa * 4 / 3, 0.1); h.render(i / 60);
    assert.match(h.$('bigSwara').className, /slip/); assert.match(h.$('chips').innerHTML, /Varjit/);
  }
  h.pushFrame(66 / 60, null, 0); h.render(66 / 60);
  assert.equal(h.$('bigSwara').textContent, '·'); assert.equal(h.$('chips').innerHTML, '');
  hold(h, 4, 30, 67 / 60); assert.equal(h.$('bigSwara').className, 'bigSwara ok');
});
test('R2 actual app: raga, tonic and tuning changes invalidate previous feedback metadata', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic'); hold(h, 5);
  h.setRaga('durga'); h.render(1);
  assert.equal(h.$('bigSwara').className, 'bigSwara ok');
  assert.equal(h.S.tail, h.S.analysis);
  h.setSa(h.S.sa * 4 / 3); h.render(1); assert.equal(h.$('bigSwara').textContent, 'Sa');
  h.pushFrame(61 / 60, h.S.sa, 0.1);
  assert.ok(Math.abs(h.S.frames.at(-1).cents) < 0.001, 'old tonic cents must not leak through the glitch filter');
  h.setTuning('equal'); assert.equal(h.S.tail, h.S.analysis);
});
test('actual HUD: Clear removes classes, cents, needle and cached chips before a new session', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic'); hold(h, 5);
  h.clear();
  assert.equal(h.$('bigSwara').className, 'bigSwara'); assert.equal(h.$('chips').innerHTML, '');
  assert.equal(h.$('bigCents').textContent, 'your note appears here'); assert.equal(h.$('bigCents').className, 'bigCents idle'); assert.equal(h.$('needle').style.left, '50%');
  h.beginSession('mic'); hold(h, 5); assert.match(h.$('chips').innerHTML, /Varjit/);
});
test('R2 actual HUD: a passing Ma never becomes red; a new session has no inherited decision', () => {
  const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic'); hold(h, 4, 30);
  hold(h, 5, 5, 0.5); assert.doesNotMatch(h.$('bigSwara').className, /slip/);
  hold(h, 5, 40, 1); assert.match(h.$('bigSwara').className, /slip/);
  h.beginSession('play'); h.render(0); assert.equal(h.$('chips').innerHTML, ''); assert.equal(h.$('bigSwara').className, 'bigSwara');
});
test('actual labels distinguish omitted Ma from komal Re in Bhupali and shuddha Ma in Yaman', () => {
  const h = appHarness(); h.setRaga('bhupali'); assert.equal(h.slipWord(5), 'Varjit'); assert.equal(h.slipWord(1), 'Outside basic scale');
  h.setRaga('yaman'); assert.equal(h.slipWord(5), 'Outside basic scale');
});

for (const source of ['play', 'mic']) {
  test(`round 4: new ${source} session clears the old red alert and its timeout`, () => {
    const h = appHarness(); h.setRaga('bhupali'); h.beginSession('mic'); hold(h, 5);
    assert.ok(h.$('banner').classList.contains('show'));
    assert.ok(h.timers.size > 0);
    h.beginSession(source);
    assert.equal(h.$('banner').classList.contains('show'), false);
    assert.equal(h.$('banner').textContent, '');
    assert.equal(h.timers.size, 0);
    hold(h, 5); assert.ok(h.$('banner').classList.contains('show'), 'fresh session can announce its own slip');
  });
}

test('first-use actions share the existing demo/mic paths and default to the Bhupali exercise', async () => {
  const h = appHarness({ getUserMedia: async () => ({ getTracks: () => [] }) });
  assert.equal(h.S.raga.id, 'bhupali'); assert.equal(h.$('raga').value, 'bhupali');
  await h.$('heroDemo').onclick();
  assert.equal(h.S.raga.id, 'bhupali'); assert.equal(h.S.sa, 220); assert.equal(h.S.source, 'play');
  assert.equal(h.$('overlayHint').style.display, 'none');
  await h.$('btnMic').onclick();
  assert.equal(h.S.source, 'mic'); assert.equal(h.$('btnMic').textContent, 'Stop mic');
  h.setRaga('durga'); await h.$('btnMic').onclick(); await h.$('btnMic').onclick();
  assert.equal(h.S.raga.id, 'durga', 'voice action preserves a deliberately chosen raga');
});
test('denied first-use microphone leaves a usable labelled example fallback', async () => {
  const h = appHarness(); await h.$('btnMic').onclick();
  assertIdle(h); assert.match(h.$('status').textContent, /Microphone unavailable.*Try example/);
  assert.equal(h.$('btnMic').textContent, 'Use my voice');
  await h.$('heroDemo').onclick(); assert.equal(h.S.source, 'play');
});
test('Space on expandable controls or a button keeps native activation; body shortcut still starts mic', async () => {
  const h = appHarness({ getUserMedia: async () => ({ getTracks: () => [] }) });
  for (const target of ['summary', 'button', 'a']) {
    const e = h.key(' ', target); await flush(); assertIdle(h); assert.equal(e.prevented, false);
  }
  const e = h.key(' ', 'body'); await flush(); assert.equal(e.prevented, true); assert.equal(h.S.source, 'mic');
});
