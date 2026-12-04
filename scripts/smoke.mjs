// Headless smoke test: node scripts/smoke.mjs <baseUrl>   (uses bundled demo audio; fake mic = demo wav)
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const base = (process.argv[2] || 'http://127.0.0.1:8137').replace(/\/$/, '');
const root = path.dirname(fileURLToPath(import.meta.url)) + '/..';
// Screenshots go to $SHOTS_DIR (default: a temp dir) so the committed shots/ are never overwritten by accident.
const outputRoot = process.env.SHOTS_DIR || tmpdir(); mkdirSync(outputRoot, { recursive: true });
const shots = mkdtempSync(path.join(outputRoot, 'swaralens-smoke-'));
console.log('Smoke artifacts: ' + shots);
const cache = path.join(homedir(), 'Library/Caches/ms-playwright');
// Browser: set CHROME=/path/to/chrome, or install one with `npx playwright-core install chromium` (then we use Playwright's default).
const guess = [`${cache}/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`];
const exe = process.env.CHROME || guess.find(existsSync) || undefined;
const fakeWav = path.resolve(root, 'demo/yaman-clean.wav');
const browser = await chromium.launch({ executablePath: exe, headless: true, args: [
  '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${fakeWav}`] });
const results = []; const ok = (n, c, d = '') => { results.push(c); console.log((c ? 'PASS ' : 'FAIL ') + n + (d ? ' - ' + d : '')); };
const errors = [];
async function chooseDemo(p, i) {
  if (!(await p.locator('#practiceTools').evaluate((el) => el.open))) await p.locator('#practiceTools summary').click();
  await p.click(`.demo[data-i="${i}"]`);
}
async function exportPng(p, name) {
  try {
    await p.click('#btnExport'); await p.locator('#posterView').waitFor({ state: 'visible' });
    await p.waitForFunction(() => { const i = document.getElementById('posterImg'); return i.complete && i.naturalWidth === 1600; });
    const [download] = await Promise.all([p.waitForEvent('download'), p.click('#posterDownload')]);
    await p.click('#posterView form button');
    const target = path.join(shots, name);
    await download.saveAs(target);
    const png = readFileSync(target);
    const valid = png.length > 20000 && png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      && png.toString('ascii', 12, 16) === 'IHDR' && png.readUInt32BE(16) === 1600 && png.readUInt32BE(20) === 1100
      && png.subarray(-8, -4).toString('ascii') === 'IEND';
    ok(name + ': saved PNG signature and 1600×1100 poster', valid && download.suggestedFilename().endsWith('.png') && await download.failure() === null, `bytes=${png.length}`);
  } catch (e) { ok(name + ': saved PNG', false, e.message); }
}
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
ok('first use defaults to Bhupali; secondary settings are collapsed', await p.inputValue('#raga') === 'bhupali'
  && !(await p.locator('#practiceTools').evaluate((el) => el.open)) && !(await p.locator('#tuning').isVisible()));
ok('first screen: hero demo button and colour key visible', await p.locator('#heroDemo').isVisible() && await p.locator('.legend').isVisible());
{ const hp = await newPage(); await hp.click('#heroDemo'); await hp.waitForTimeout(2500);
  const st = await hp.evaluate(() => ({ source: window.__swara.source, raga: window.__swara.raga.id || window.__swara.raga.name, frames: window.__swara.frames.length }));
  ok('primary example starts Bhupali; actions persist and idle hint hides', st.source === 'play' && /bhup/i.test(st.raga) && st.frames > 0
    && await hp.locator('#heroDemo').isVisible() && await hp.locator('#btnMic').isVisible() && !(await hp.locator('#overlayHint').isVisible()), JSON.stringify(st));
  await hp.context().close(); }
// Demo 2: Bhupali with slips
await p.click('#heroDemo');
await p.waitForTimeout(2500);
ok('colour caption explains the first teal note on the river', /^Teal: .* in tune/.test(await p.locator('#caption').textContent()) || (await p.evaluate(() => window.__swara.explained.has('ok'))));
await p.waitForTimeout(3000);
await p.screenshot({ path: shots + '/02-demo-live.png' });
await p.waitForTimeout(6500);
let s = await summary(p); console.log(JSON.stringify(s));
ok('demo bhupali: amber and red captions were shown', await p.evaluate(() => ['ok', 'off', 'slip'].every((k) => window.__swara.explained.has(k))));
ok('demo bhupali: notes found', s && s.notes >= 10, 'notes=' + (s && s.notes));
ok('demo bhupali: exactly one varjit slip (Ma)', s && s.slips.length === 1 && s.slips[0] === 5);
ok('demo bhupali: flat Ga flagged', s && s.flat);
await p.screenshot({ path: shots + '/03-demo-slips.png' });
// export
await exportPng(p, '04-session-poster.png');
// Demo 1 + presenter
await chooseDemo(p, 0); await p.waitForTimeout(13500);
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
await chooseDemo(p, 2); await p.waitForTimeout(13500);
s = await summary(p); ok('demo bhairav: meends found, no slips', s && s.meends >= 2 && s.slips.length === 0, JSON.stringify(s));
// M5 regression: Start mic -> Stop -> permission resolves later must NOT start a session
const q = await newPage();
await q.evaluate(() => { window.__tracksStopped = 0; window.__resolveMic = null;
  navigator.mediaDevices.getUserMedia = () => new Promise((res) => { window.__resolveMic = () => { const c = new AudioContext(); const d = c.createMediaStreamDestination(); const st = d.stream; st.getTracks().forEach((t) => { const o = t.stop.bind(t); t.stop = () => { window.__tracksStopped++; o(); }; }); res(st); }; }); });
await q.click('#btnMic'); await q.click('#btnStop'); await q.evaluate(() => window.__resolveMic()); await q.waitForTimeout(600);
const st1 = await q.evaluate(() => ({ running: window.__swara.running, source: window.__swara.source, stopped: window.__tracksStopped }));
ok('M5: Stop cancels a pending mic start', !st1.running && st1.source === null && st1.stopped >= 1, JSON.stringify(st1));
await q.click('#btnMic'); await chooseDemo(q, 0); await q.waitForTimeout(500); await q.evaluate(() => window.__resolveMic()); await q.waitForTimeout(800);
const st2 = await q.evaluate(() => ({ source: window.__swara.source }));
ok('M5: demo started while mic pending is not replaced by late permission', st2.source === 'play', JSON.stringify(st2));
// R1: Stop while a demo is still downloading must not restart it; the newest click wins when downloads finish out of order
const d1 = await newPage();
await d1.route('**/demo/yaman-clean.wav', async (r) => { await new Promise((x) => setTimeout(x, 2500)); r.continue(); });
await chooseDemo(d1, 0); await d1.waitForTimeout(300); await d1.click('#btnStop'); await d1.waitForTimeout(3500);
const r1 = await d1.evaluate(() => ({ running: window.__swara.running, source: window.__swara.source }));
ok('R1: Stop during demo download keeps it stopped', !r1.running && r1.source === null, JSON.stringify(r1));
const d2 = await newPage();
await d2.route('**/demo/yaman-clean.wav', async (r) => { await new Promise((x) => setTimeout(x, 2500)); r.continue(); });
await chooseDemo(d2, 0); await d2.waitForTimeout(200); await d2.click('#heroDemo'); await d2.waitForTimeout(4000);
const r2 = await d2.evaluate(() => ({ raga: document.getElementById('raga').value, source: window.__swara.source }));
ok('R1: older slow demo does not override the newer one', r2.raga === 'bhupali' && r2.source === 'play', JSON.stringify(r2));
// R2: sample the whole Ma and the following Ga correction, including chip state on every animation frame.
const h = await newPage(); await h.click('#heroDemo');
await h.waitForFunction(() => window.__swara.running && window.__swara.source === 'play');
const samples = await h.evaluate(() => new Promise((res) => {
  const out = [], t0 = performance.now();
  const f = () => {
    const b = document.getElementById('bigSwara'), frames = window.__swara.frames;
    out.push({ t: frames.at(-1)?.t || 0, note: b.textContent, cls: b.className,
      chips: document.getElementById('chips').textContent, bad: !!document.querySelector('#chips .bad') });
    if (performance.now() - t0 < 8000) requestAnimationFrame(f); else res(out);
  }; f();
}));
const firstSlip = samples.findIndex((s) => s.note === 'Ma' && s.cls.includes('slip'));
const correction = firstSlip < 0 ? [] : samples.slice(firstSlip + 1).filter((s) => s.note === 'Ga' && s.t < 7);
const correctionStart = correction[0]?.t ?? 0;
const held = firstSlip < 0 ? [] : samples.slice(firstSlip).filter((s) => s.note === 'Ma' && s.t < correctionStart);
ok('R2: held Ma stays red throughout its held interval', held.length >= 6 && held.at(-1).t - held[0].t >= 0.15
  && held.every((s) => s.cls.includes('slip')), `held=${held.length} firstSlip=${firstSlip}`);
ok('R2: held Ma chip agrees with red HUD on every frame', held.length >= 6
  && held.every((s) => s.bad && s.chips.includes('Varjit in Bhupali') && !s.chips.includes('Passing')));
ok('R2: correction back to Ga clears slip HUD and chip', correction.length >= 3
  && correction.filter((s) => s.cls.includes('ok')).length >= 3
  && correction.every((s) => !s.cls.includes('slip') && !s.bad && s.chips.includes('In Bhupali')),
  `correctedGa=${correction.length}`);
// Every repeated export must save a real, correctly sized PNG; no unconditional pass.
for (let k = 1; k <= 3; k++) await exportPng(h, `09-repeat-export-${k}.png`);
// presenter mode still shows the status line
await q.keyboard.press('p'); ok('presenter mode keeps status visible', await q.locator('#status').isVisible()); await q.keyboard.press('p');
// Native details must open with Space without invoking the body-level microphone shortcut.
const native = await newPage(); await native.locator('#practiceTools summary').focus(); await native.keyboard.press('Space');
ok('secondary controls open with native keyboard activation, without mic', await native.locator('#tuning').isVisible()
  && await native.evaluate(() => window.__swara.source === null));
// Denial uses a controlled platform boundary, not a real permission/device check.
const denied = await newPage();
await denied.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Test denial', 'NotAllowedError'); }; });
await denied.click('#btnMic'); await denied.waitForFunction(() => document.getElementById('status').textContent.includes('Microphone unavailable'));
ok('denied permission explains the cause and highlights the example', /blocked/.test(await denied.locator('#status').textContent())
  && await denied.locator('#heroDemo').evaluate((b) => b.classList.contains('nudge')));
await denied.click('#heroDemo'); await denied.waitForFunction(() => window.__swara.source === 'play');
ok('denied permission retains usable primary example', await denied.locator('#btnMic').isVisible());
const nomic = await newPage();
await nomic.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('No device', 'NotFoundError'); }; });
await nomic.click('#btnMic'); await nomic.waitForFunction(() => document.getElementById('status').textContent.includes('Microphone unavailable'));
ok('missing microphone is reported as no microphone found', /no microphone was found/.test(await nomic.locator('#status').textContent()));
// A meaningful river area AND colour key must share the first viewport with the primary actions.
for (const [width, height] of [[390, 844], [360, 740]]) {
const m = await newPage(width, height);
for (const presenter of [false, true]) {
  if (presenter) await m.click('#btnPresent');
  await m.screenshot({ path: `${shots}/mobile-${width}-${presenter ? 'presenter' : 'normal'}.png` });
  const geo = await m.evaluate(() => {
    const rect = (sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right }; };
    const inside = (b) => b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth;
    const river = rect('#river'), stage = rect('.stage'), side = rect('.side'), actions = rect('.practiceActions'), status = rect('#status'), legend = rect('.legend');
    const cards = [...document.querySelector('.side').children].filter((el) => getComputedStyle(el).display !== 'none').map((el) => el.getBoundingClientRect());
    return { micFirstScreen: inside(rect('#btnMic')), demoFirstScreen: inside(rect('#heroDemo')),
      keyFirstScreen: inside(legend), visibleRiverHeight: Math.max(0, Math.min(river.bottom, innerHeight) - Math.max(0, river.top)),
      noOverflow: document.documentElement.scrollWidth <= innerWidth,
      oneColumn: side.top >= stage.bottom && Math.abs(side.left - stage.left) <= 1 && Math.abs(side.right - stage.right) <= 1
        && cards.every((b, i) => !i || b.top >= cards[i - 1].bottom),
      controlsBeforeRiver: actions.bottom <= status.top + 1 && status.bottom <= legend.top + 1 && legend.bottom <= river.top + 1 };
  });
  const mode = `${width}px mobile${presenter ? ' presenter' : ''}`;
  ok(mode + ': mic and main demo actions on first screen', geo.micFirstScreen && geo.demoFirstScreen, JSON.stringify(geo));
  ok(mode + ': one column, no horizontal overflow', geo.oneColumn && geo.noOverflow, JSON.stringify(geo));
  ok(mode + ': controls and status do not overlap river', geo.controlsBeforeRiver, JSON.stringify(geo));
  ok(mode + ': colour key and >=180px of river on first screen', geo.keyFirstScreen && geo.visibleRiverHeight >= 180, JSON.stringify(geo));
}
await m.context().close();
}
ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
process.exit(results.every(Boolean) ? 0 : 1);
