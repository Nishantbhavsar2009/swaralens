// Headless smoke test: node scripts/smoke.mjs <baseUrl>   (uses bundled demo audio; fake mic = demo wav)
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const base = (process.argv[2] || 'http://127.0.0.1:8137').replace(/\/$/, '');
const root = path.dirname(fileURLToPath(import.meta.url)) + '/..';
// Screenshots go to $SHOTS_DIR (default: a temp dir) so the committed shots/ are never overwritten by accident.
const shots = process.env.SHOTS_DIR || path.join(tmpdir(), 'swaralens-smoke'); mkdirSync(shots, { recursive: true });
const cache = path.join(homedir(), 'Library/Caches/ms-playwright');
// Browser: set CHROME=/path/to/chrome, or install one with `npx playwright-core install chromium` (then we use Playwright's default).
const guess = [`${cache}/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`];
const exe = process.env.CHROME || guess.find(existsSync) || undefined;
const fakeWav = path.resolve(root, 'demo/yaman-clean.wav');
const browser = await chromium.launch({ executablePath: exe, headless: true, args: [
  '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${fakeWav}`] });
const results = []; const ok = (n, c, d = '') => { results.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); };
const errors = [];
async function newPage(w = 1440, h = 900) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, permissions: ['microphone'] });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(base + '/'); return p;
}
const summary = (p) => p.evaluate(() => { const a = window.__swara.analysis; return a && { notes: a.notes.length, slips: a.slips.map((s) => s.slot), meends: a.meends.length, adherence: a.ragaAdherence, frames: window.__swara.frames.length, flat: a.notes.some((n) => n.slot === 4 && n.medOff < -22) }; });

let p = await newPage();
await p.screenshot({ path: shots + '/01-home.png' });
ok('page title', (await p.title()).includes('SwaraLens'));
ok('5 ragas listed', (await p.locator('#raga option').count()) === 5);
// Demo 2: Bhupali with slips
await p.click('.demo[data-i="1"]');
await p.waitForTimeout(5500);
await p.screenshot({ path: shots + '/02-demo-live.png' });
await p.waitForTimeout(6500);
let s = await summary(p); console.log(JSON.stringify(s));
ok('demo bhupali: notes found', s && s.notes >= 10, 'notes=' + (s && s.notes));
ok('demo bhupali: exactly one varjit slip (Ma)', s && s.slips.length === 1 && s.slips[0] === 5);
ok('demo bhupali: flat Ga flagged', s && s.flat);
await p.screenshot({ path: shots + '/03-demo-slips.png' });
// export
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#btnExport')]);
await dl.saveAs(shots + '/04-session-poster.png');
ok('export png downloaded', statSync(shots + '/04-session-poster.png').size > 20000);
// Demo 1 + presenter
await p.click('.demo[data-i="0"]'); await p.waitForTimeout(13500);
s = await summary(p); ok('demo yaman: no slips', s && s.slips.length === 0 && s.notes >= 12, JSON.stringify(s));
await p.keyboard.press('p'); await p.waitForTimeout(400);
await p.screenshot({ path: shots + '/05-presenter.png' });
// Reference phrase
await p.keyboard.press('p'); await p.selectOption('#raga', 'bhairav'); await p.click('#btnRef'); await p.waitForTimeout(17000);
s = await summary(p); ok('reference phrase bhairav: no slips', s && s.slips.length === 0 && s.notes >= 8, JSON.stringify(s));
await p.screenshot({ path: shots + '/06-reference-bhairav.png' });
// Fake mic (plays yaman-clean.wav as microphone)
await p.selectOption('#raga', 'yaman'); await p.selectOption('#sa', { index: 2 }); await p.click('#btnMic'); await p.waitForTimeout(11000);
s = await summary(p); ok('fake mic: notes detected', s && s.notes >= 6, JSON.stringify(s));
await p.screenshot({ path: shots + '/07-mic.png' });
// Demo 3: glides found, no false slips
await p.click('.demo[data-i="2"]'); await p.waitForTimeout(13500);
s = await summary(p); ok('demo bhairav: meends found, no slips', s && s.meends >= 2 && s.slips.length === 0, JSON.stringify(s));
// M5 regression: Start mic -> Stop -> permission resolves later must NOT start a session
const q = await newPage();
await q.evaluate(() => { window.__tracksStopped = 0; window.__resolveMic = null;
  navigator.mediaDevices.getUserMedia = () => new Promise((res) => { window.__resolveMic = () => { const c = new AudioContext(); const d = c.createMediaStreamDestination(); const st = d.stream; st.getTracks().forEach((t) => { const o = t.stop.bind(t); t.stop = () => { window.__tracksStopped++; o(); }; }); res(st); }; }); });
await q.click('#btnMic'); await q.click('#btnStop'); await q.evaluate(() => window.__resolveMic()); await q.waitForTimeout(600);
const st1 = await q.evaluate(() => ({ running: window.__swara.running, source: window.__swara.source, stopped: window.__tracksStopped }));
ok('M5: Stop cancels a pending mic start', !st1.running && st1.source === null && st1.stopped >= 1, JSON.stringify(st1));
await q.click('#btnMic'); await q.click('.demo[data-i="0"]'); await q.waitForTimeout(500); await q.evaluate(() => window.__resolveMic()); await q.waitForTimeout(800);
const st2 = await q.evaluate(() => ({ source: window.__swara.source }));
ok('M5: demo started while mic pending is not replaced by late permission', st2.source === 'play', JSON.stringify(st2));
// R1: Stop while a demo is still downloading must not restart it; the newest click wins when downloads finish out of order
const d1 = await newPage();
await d1.route('**/demo/yaman-clean.wav', async (r) => { await new Promise((x) => setTimeout(x, 2500)); r.continue(); });
await d1.click('.demo[data-i="0"]'); await d1.waitForTimeout(300); await d1.click('#btnStop'); await d1.waitForTimeout(3500);
const r1 = await d1.evaluate(() => ({ running: window.__swara.running, source: window.__swara.source }));
ok('R1: Stop during demo download keeps it stopped', !r1.running && r1.source === null, JSON.stringify(r1));
const d2 = await newPage();
await d2.route('**/demo/yaman-clean.wav', async (r) => { await new Promise((x) => setTimeout(x, 2500)); r.continue(); });
await d2.click('.demo[data-i="0"]'); await d2.waitForTimeout(200); await d2.click('.demo[data-i="1"]'); await d2.waitForTimeout(4000);
const r2 = await d2.evaluate(() => ({ raga: document.getElementById('raga').value, source: window.__swara.source }));
ok('R1: older slow demo does not override the newer one', r2.raga === 'bhupali' && r2.source === 'play', JSON.stringify(r2));
// R2: during the held Ma of demo 2, once the HUD shows red it must stay red (no flicker back to "not held yet")
const h = await newPage(); await h.click('.demo[data-i="1"]'); await h.waitForTimeout(5000);
const samples = await h.evaluate(() => new Promise((res) => { const out = []; const t0 = performance.now(); const f = () => { const b = document.getElementById('bigSwara'); out.push([b.textContent, b.className]); if (performance.now() - t0 < 1800) requestAnimationFrame(f); else res(out); }; f(); }));
const firstSlip = samples.findIndex(([t, c]) => t === 'Ma' && c.includes('slip'));
const flicker = samples.slice(Math.max(0, firstSlip)).slice(0, 12).some(([t, c]) => t === 'Ma' && !c.includes('slip'));
ok('R2: held wrong note stays red on consecutive frames', firstSlip >= 0 && !flicker, `firstSlip=${firstSlip} samples=${samples.length}`);
// repeated export x3
for (let k = 0; k < 3; k++) { const [d] = await Promise.all([h.waitForEvent('download'), h.click('#btnExport')]); if (!d.suggestedFilename().endsWith('.png')) ok('export ' + k, false); }
ok('export x3 downloads', true);
// presenter mode still shows the status line
await q.keyboard.press('p'); ok('presenter mode keeps status visible', await q.locator('#status').isVisible()); await q.keyboard.press('p');
// mobile layout: river must not overlap the controls
const m = await newPage(390, 844); await m.screenshot({ path: shots + '/08-mobile.png' });
const geo = await m.evaluate(() => { const r = document.getElementById('river').getBoundingClientRect(), c = document.querySelector('.controls').getBoundingClientRect(); return { riverBottom: r.bottom, controlsTop: c.top + window.scrollY - window.scrollY }; });
ok('mobile: river does not overlap controls', geo.riverBottom <= geo.controlsTop + 1, JSON.stringify(geo));
ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
