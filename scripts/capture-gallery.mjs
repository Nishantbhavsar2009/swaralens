// Devpost gallery capture: node scripts/capture-gallery.mjs <url> [outDir]
// Drives the site with the bundled SYNTHETIC demo voices (no microphone) and saves 16:9 PNGs plus raw material
// for the 1:1 thumbnail. Every image shows synthetic demo audio, never a real singer.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const base = (process.argv[2] || 'https://swaralens.vercel.app').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'media/gallery');
mkdirSync(out, { recursive: true });
const cache = path.join(homedir(), 'Library/Caches/ms-playwright');
const guess = [`${cache}/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`];
const exe = process.env.CHROME || guess.find(existsSync) || undefined;
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const W = 1600, H = 900;

async function page(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, acceptDownloads: true, ...opts });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.error('pageerror', e.message));
  await p.goto(base + '/'); await p.waitForTimeout(700);
  return p;
}
async function chooseDemo(p, i) {
  if (!(await p.locator('#practiceTools').evaluate((el) => el.open))) await p.locator('#practiceTools summary').click();
  await p.click(`.demo[data-i="${i}"]`);
  await p.locator('#practiceTools summary').click(); // collapse again so the river stays the focus
}
async function waitFor(p, fn, timeout = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { if (await p.evaluate(fn)) return true; await p.waitForTimeout(40); }
  return false;
}
const shot = (p, name) => p.screenshot({ path: path.join(out, name) }).then(() => console.log('saved', name));

// 1. Melody river with the raga overlay: clean Yaman demo, near its end.
let p = await page();
await chooseDemo(p, 0); await p.waitForTimeout(11000);
await shot(p, '01-river-raga-overlay.png');
await p.context().close();

// 2. Held varjit Ma turns red (Bhupali example via the first-screen button); capture while the alert is showing.
p = await page();
await p.click('#heroDemo');
const red = await waitFor(p, () => document.getElementById('banner').classList.contains('show')
  && !document.getElementById('banner').classList.contains('ok'));
await p.waitForTimeout(350);
console.log('varjit alert seen:', red);
await shot(p, '02-varjit-held-ma-red.png');
// 5. Exported session poster from the same synthetic Bhupali run (after the clip ends).
await p.waitForTimeout(6000);
const [download] = await Promise.all([p.waitForEvent('download'), p.click('#btnExport')]);
const posterRaw = path.join(out, 'session-poster-export-unedited.png');
await download.saveAs(posterRaw);
await p.context().close();

// 3. Meend / oscillation labels: Bhairav demo; capture while a meend chip is visible.
p = await page();
await chooseDemo(p, 2);
await p.waitForTimeout(5000);
const glide = await waitFor(p, () => !!document.querySelector('#chips .chip.glide')
  && /oscillation|Vibrato/.test(document.getElementById('strip').textContent + document.getElementById('chips').textContent), 9000)
  || await waitFor(p, () => !!document.querySelector('#chips .chip.glide'), 4000);
console.log('meend chip seen:', glide, await p.locator('#chips').innerText());
await shot(p, '03-meend-oscillation-labels.png');
await p.context().close();

// 4. Presenter mode during the Bhupali example (big type for screen sharing).
p = await page();
await p.keyboard.press('p'); await p.waitForTimeout(300);
await p.click('#heroDemo').catch(async () => { await p.keyboard.press('2'); });
await waitFor(p, () => document.getElementById('banner').classList.contains('show')
  && !document.getElementById('banner').classList.contains('ok'));
await p.waitForTimeout(1000); // let the Session card count the held Ma before capturing
await shot(p, '04-presenter-mode.png');
await p.context().close();

// 5. Poster, framed in 16:9 for the gallery (the export itself is 1600x1100).
const posterData = 'data:image/png;base64,' + readFileSync(posterRaw).toString('base64');
const frame = await browser.newPage({ viewport: { width: W, height: H } });
await frame.setContent(`<body style="margin:0;background:#0a0c16;display:flex;align-items:center;justify-content:center;height:100vh;gap:40px;font:22px system-ui;color:#c3c8e8">
  <img src="${posterData}" style="height:800px;flex:none;border-radius:12px;box-shadow:0 0 40px #000">
  <div style="flex:0 0 330px;line-height:1.45"><div style="color:#f5c04a;font-size:30px;font-weight:700;margin-bottom:14px">Exported session image</div>
  One PNG of the retained attempt, to keep or discuss with a teacher.<br><br><span style="font-size:18px;color:#8a90b8">Shown: bundled synthetic Bhupali example (not a real singer). Exported unedited from swaralens.vercel.app; framed here for the gallery.</span></div></body>`);
await frame.waitForTimeout(300);
await shot(frame, '05-session-poster.png');
await frame.close();

// 6. Mobile: two 390x844 phone views (first screen, after the example) on one 16:9 canvas.
const phone = async (play) => {
  const q = await page({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  if (play) { await q.click('#heroDemo'); await q.waitForTimeout(11500); }
  const b = await q.screenshot(); await q.context().close(); return 'data:image/png;base64,' + b.toString('base64');
};
const [m1, m2] = [await phone(false), await phone(true)];
const mf = await browser.newPage({ viewport: { width: W, height: H } });
await mf.setContent(`<body style="margin:0;background:radial-gradient(900px 600px at 70% 0,#1a1f45,#0a0c16 60%);display:flex;align-items:center;justify-content:center;height:100vh;gap:70px;font:22px system-ui;color:#c3c8e8">
  <img src="${m1}" style="height:844px;border-radius:26px;border:3px solid #2b3262">
  <img src="${m2}" style="height:844px;border-radius:26px;border:3px solid #2b3262">
  <div style="max-width:340px;line-height:1.45"><div style="color:#f5c04a;font-size:30px;font-weight:700;margin-bottom:14px">On a phone</div>
  Controls first, then the river. Left: first screen. Right: after the synthetic Bhupali example.<br><br><span style="font-size:18px;color:#8a90b8">Headless Chromium at a 390x844 phone viewport; not yet checked on a physical phone.</span></div></body>`);
await mf.waitForTimeout(300);
await shot(mf, '06-mobile.png');
await mf.close();
await browser.close();
