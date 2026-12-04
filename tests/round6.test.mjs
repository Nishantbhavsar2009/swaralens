// 4 Dec 2026 pass: microphone-failure guidance, silent-microphone hint, first-occurrence colour captions,
// and their wiring into the actual app (mocked platform boundaries; not a real device or browser test).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { micFailure, micSilence } from '../js/micfail.js';
import { explainNew } from '../js/explain.js';
import { RAGAS } from '../js/ragas.js';
import { appHarness, flush } from './helpers/app-harness.mjs';

const env = { hasApi: true, secure: true };
const err = (name) => ({ name, message: 'x' });

test('mic failure: each browser error gets its own cause and every message offers the no-mic example', () => {
  const cases = [
    [err('NotAllowedError'), 'denied', /blocked|allow/i],
    [err('SecurityError'), 'policy', /page|embed/i],
    [err('NotFoundError'), 'nodevice', /no microphone/i],
    [err('OverconstrainedError'), 'nodevice', /no microphone/i],
    [err('NotReadableError'), 'busy', /another app|in use/i],
    [err('AbortError'), 'busy', /another app|in use/i],
    [err('WeirdError'), 'other', /WeirdError/],
    [{}, 'other', /error/],
  ];
  for (const [e, kind, re] of cases) {
    const r = micFailure(e, env);
    assert.equal(r.kind, kind, e.name);
    assert.match(r.message, re, e.name);
    assert.match(r.message, /^Microphone unavailable/);
    assert.match(r.message, /Try example/);
  }
});

test('mic failure: missing API and insecure pages are explained before any error name', () => {
  assert.equal(micFailure(null, { hasApi: false, secure: false }).kind, 'insecure');
  assert.match(micFailure(null, { hasApi: false, secure: false }).message, /https/i);
  assert.equal(micFailure(null, { hasApi: false, secure: true }).kind, 'unsupported');
  assert.match(micFailure(null, { hasApi: false, secure: true }).message, /browser/i);
  // a TypeError from calling a missing API is reported as unsupported, not as "TypeError"
  assert.equal(micFailure(new TypeError('undefined'), { hasApi: false, secure: true }).kind, 'unsupported');
});

const fr = (t, cents, level) => ({ t, cents, level });
const series = (from, to, cents, level, fps = 30) => { const out = []; for (let t = from; t <= to + 1e-9; t += 1 / fps) out.push(fr(t, cents, level)); return out; };

test('silent mic: no hint until 6 s of mic time without any pitch', () => {
  assert.equal(micSilence(series(0, 5, null, 0), 5), null, 'too early');
  assert.equal(micSilence(series(0, 7, null, 0), 7), 'silent', 'digital silence (muted / wrong input)');
  assert.equal(micSilence(series(0, 7, null, 0.004), 7), 'unpitched', 'sound below the gate or no clear pitch');
  assert.equal(micSilence([], 7), null, 'no observations: no claim');
});

test('silent mic: any voiced frame in the last 6 s suppresses the hint; older voice does not', () => {
  const voicedRecently = [...series(0, 6.5, null, 0), fr(6.6, 200, 0.05), ...series(6.7, 8, null, 0)];
  assert.equal(micSilence(voicedRecently, 8), null);
  const voicedLongAgo = [fr(0.1, 200, 0.05), ...series(0.2, 9, null, 0)];
  assert.equal(micSilence(voicedLongAgo, 9), 'silent');
});

const note = (slot, t0, t1, { inRaga = true, inTune = true, medOff = 0, oct = 0 } = {}) => ({ id: slot + 12 * oct, slot, oct, t0, t1, inRaga, inTune, medOff });

test('captions: each colour is explained once, from the analysed notes and meends', () => {
  const raga = RAGAS.bhupali, seen = new Set();
  const a1 = { notes: [note(0, 0, 1)], meends: [] };
  assert.deepEqual(explainNew(a1, seen, raga).map((c) => c.kind), ['ok']);
  assert.deepEqual(explainNew(a1, seen, raga), [], 'already explained');
  const a2 = { notes: [note(0, 0, 1), note(4, 1.2, 2, { inTune: false, medOff: -32 })], meends: [{ from: 2, to: 4, t0: 1, t1: 1.2 }] };
  const c2 = explainNew(a2, seen, raga);
  assert.deepEqual(c2.map((c) => c.kind), ['glide', 'off']);
  assert.match(c2[1].text, /Ga/); assert.match(c2[1].text, /32¢ flat/); assert.match(c2[1].text, /[Aa]mber/);
  assert.match(c2[0].text, /Re/); assert.match(c2[0].text, /Ga/); assert.match(c2[0].text, /meend/i);
  const c3 = explainNew({ notes: [note(5, 3, 4, { inRaga: false })], meends: [] }, seen, raga);
  assert.equal(c3[0].kind, 'slip'); assert.match(c3[0].text, /Ma/); assert.match(c3[0].text, /varjit/i); assert.match(c3[0].text, /Bhupali/);
  assert.match(c2.concat(c3).map((c) => c.text).join(' '), /^(?!.*\b\d+%)/, 'no accuracy claims in captions');
});

test('captions: an excluded variant that is not traditionally omitted is called outside the basic scale, not varjit', () => {
  const raga = RAGAS.yaman; // Ma shuddha is outside Yaman's basic scale; Yaman lists no varjit swara
  const [c] = explainNew({ notes: [note(5, 0, 1, { inRaga: false })], meends: [] }, new Set(), raga);
  assert.equal(c.kind, 'slip'); assert.doesNotMatch(c.text, /varjit/i); assert.match(c.text, /outside the basic scale/i);
});

test('app: denied permission explains the cause and highlights the no-mic example', async () => {
  const h = appHarness({ getUserMedia: () => Promise.reject({ name: 'NotAllowedError' }) });
  await h.toggleMic(); await flush();
  assert.match(h.$('status').textContent, /blocked/i);
  assert.ok(h.$('heroDemo').classList.contains('nudge'));
  assert.equal(h.S.source, null);
});

test('app: a browser without getUserMedia reports unsupported instead of throwing', async () => {
  const h = appHarness({ noMediaDevices: true });
  await h.toggleMic(); await flush();
  assert.match(h.$('status').textContent, /^Microphone unavailable/);
  assert.doesNotMatch(h.$('status').textContent, /TypeError/);
  assert.ok(h.$('heroDemo').classList.contains('nudge'));
});

test('app: a microphone that disconnects mid-session stops cleanly with a message', async () => {
  const track = { stop() {}, onended: null };
  const h = appHarness({ getUserMedia: async () => ({ getTracks: () => [track] }) });
  await h.toggleMic(); await flush();
  assert.equal(h.S.source, 'mic');
  track.onended();
  assert.equal(h.S.source, null); assert.equal(h.S.running, false);
  assert.match(h.$('status').textContent, /disconnected|stopped/i);
});

test('app: silent mic hint appears once after 6 s, clears when a pitch arrives, then can return', async () => {
  const h = appHarness({ getUserMedia: async () => ({ getTracks: () => [] }) });
  await h.toggleMic(); await flush();
  for (let i = 0; i <= 7 * 30; i++) { h.pushFrame(i / 30, null, 0); h.checkMicSilence(i / 30); }
  assert.match(h.$('status').textContent, /No sound/);
  h.$('status').textContent = 'other';
  h.checkMicSilence(7.1);
  assert.equal(h.$('status').textContent, 'other', 'hint is not repeated every frame');
  h.pushFrame(7.2, 220, 0.1); h.checkMicSilence(7.2);
  for (let i = 0; i <= 7 * 30; i++) { const t = 7.3 + i / 30; h.pushFrame(t, null, 0.004); h.checkMicSilence(t); }
  assert.match(h.$('status').textContent, /no clear pitch/i);
});

test('app: captions follow the rolling analysis and reset on a new session', () => {
  const h = appHarness();
  h.beginSession('play'); // Bhupali default
  for (let i = 0; i <= 90; i++) h.pushFrame(i / 60, h.S.sa, 0.1); // 1.5 s of Sa
  h.refreshAnalysis(false);
  assert.match(h.$('caption').textContent, /Teal/);
  assert.ok(h.$('caption').classList.contains('show'));
  h.beginSession('play');
  assert.equal(h.S.explained.size, 0);
  assert.equal(h.$('caption').textContent, '');
});

test('export opens an in-app poster preview with a download action', async () => {
  const [html, app] = await Promise.all([readFile(new URL('../index.html', import.meta.url), 'utf8'), readFile(new URL('../js/app.js', import.meta.url), 'utf8')]);
  assert.match(html, /<dialog id="posterView" aria-labelledby="posterTitle">/);
  assert.match(html, /<img id="posterImg" alt="[^"]+">/);
  assert.match(html, /id="posterDownload"/);
  assert.match(html, /id="caption" class="caption" aria-live="polite"/);
  assert.match(app, /\$\('posterView'\)\.showModal\(\)/);
});

// ---- review fixes (ECC code review, 4 Dec) ----
const flatGa = (sa) => sa * 2 ** ((1200 * Math.log2(5 / 4) - 32) / 1200);
test('captions: several colours appearing in one analysis pass are all shown, one at a time', () => {
  const h = appHarness();
  h.beginSession('play'); // Bhupali
  let t = 0; const push = (f, s) => { for (const end = t + s; t < end; t += 1 / 60) h.pushFrame(t, f, 0.1); };
  push(h.S.sa, 1); push(flatGa(h.S.sa), 1); push(h.S.sa * 4 / 3, 1); // Sa (teal), flat Ga (amber), held Ma (red)
  const shown = [];
  for (let k = 0; k < 6; k++) {
    h.now(k * 3); h.refreshAnalysis(false);
    const txt = h.$('caption').textContent; if (txt && shown.at(-1) !== txt) shown.push(txt);
  }
  assert.ok(shown.some((x) => /^Teal/.test(x)), shown.join(' | '));
  assert.ok(shown.some((x) => /^Amber/.test(x)), shown.join(' | '));
  assert.ok(shown.some((x) => /^Red/.test(x)), shown.join(' | '));
  h.now(18.1); h.refreshAnalysis(false);
  const before = h.$('caption').textContent;
  h.now(18.2); h.refreshAnalysis(false);
  assert.equal(h.$('caption').textContent, before, 'no caption is repeated once the queue is empty');
});

test('captions: a queued caption waits for the current one to be readable', () => {
  const h = appHarness();
  h.beginSession('play');
  let t = 0; const push = (f, s) => { for (const end = t + s; t < end; t += 1 / 60) h.pushFrame(t, f, 0.1); };
  push(h.S.sa, 1); push(flatGa(h.S.sa), 1);
  h.now(0); h.refreshAnalysis(false);
  const first = h.$('caption').textContent;
  h.now(0.5); h.refreshAnalysis(false);
  assert.equal(h.$('caption').textContent, first, 'second caption does not replace the first after 0.5 s');
  h.now(3); h.refreshAnalysis(false);
  assert.notEqual(h.$('caption').textContent, first);
});

test('silent-mic hint is replaced by the listening status when pitch returns', async () => {
  const h = appHarness({ getUserMedia: async () => ({ getTracks: () => [] }) });
  await h.toggleMic(); await flush();
  for (let i = 0; i <= 7 * 30; i++) { h.pushFrame(i / 30, null, 0); h.checkMicSilence(i / 30); }
  assert.match(h.$('status').textContent, /No sound/);
  h.pushFrame(7.1, 220, 0.1); h.checkMicSilence(7.1);
  assert.match(h.$('status').textContent, /^Listening/);
  h.$('status').textContent = 'Sa set';
  h.pushFrame(7.2, 220, 0.1); h.checkMicSilence(7.2);
  assert.equal(h.$('status').textContent, 'Sa set', 'only the silence hint is replaced, not other messages');
});

test('poster: a failed image encode shows a message instead of an empty preview', () => {
  const h = appHarness({ posterBlob: null });
  h.beginSession('play'); h.pushFrame(0, 220, 0.1);
  h.exportImage();
  assert.match(h.$('status').textContent, /Could not create the session image/);
  assert.ok(!h.$('posterView').open);
});

test('poster: closing the preview releases its object URL', () => {
  const h = appHarness();
  h.beginSession('play'); h.pushFrame(0, 220, 0.1);
  h.exportImage();
  assert.ok(h.$('posterView').open);
  const url = h.$('posterImg').src; assert.match(url, /^blob:/);
  h.$('posterView').close();
  assert.deepEqual(h.revoked, [url]);
});

test('help dialog is labelled by its heading', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<dialog id="help" aria-labelledby="helpTitle">\s*<h2 id="helpTitle">/);
});
