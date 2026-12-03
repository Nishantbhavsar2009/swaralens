// 1:1 Devpost thumbnail from the gallery's held-Ma screenshot: node scripts/make-thumbnail.mjs [galleryDir]
import { chromium } from 'playwright-core';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const dir = path.resolve(process.argv[2] || 'media/gallery');
const src = 'data:image/png;base64,' + readFileSync(path.join(dir, '02-varjit-held-ma-red.png')).toString('base64');
const cache = path.join(homedir(), 'Library/Caches/ms-playwright');
const exe = process.env.CHROME || [`${cache}/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`].find(existsSync);
const browser = await chromium.launch({ executablePath: exe, headless: true });
const p = await browser.newPage({ viewport: { width: 1080, height: 1080 } });
// Crop of the river (x 425-1210, y 283-812 in the 1600x900 screenshot): red held Ma, return to Ga, varjit alert.
await p.setContent(`<body style="margin:0;width:1080px;height:1080px;background:radial-gradient(900px 600px at 70% 0,#1a1f45,#0a0c16 60%);
  font-family:system-ui,sans-serif;color:#e8ebff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px">
  <div style="display:flex;align-items:center;gap:18px"><svg width="78" height="78" viewBox="0 0 32 32"><path d="M3 20c4-10 8 8 12-2s8 6 12-6" fill="none" stroke="#f5c04a" stroke-width="3" stroke-linecap="round"/></svg>
  <span style="font-size:84px;font-weight:800;color:#f5c04a">SwaraLens</span></div>
  <div style="width:980px;height:660px;overflow:hidden;border-radius:22px;border:3px solid #2b3262;position:relative">
    <img src="${src}" style="position:absolute;width:1997px;left:-530px;top:-353px"></div>
  <div style="font-size:40px">See your raga as you sing it</div></body>`);
await p.waitForTimeout(300);
await p.screenshot({ path: path.join(dir, 'thumbnail-1x1.png') });
await browser.close();
console.log('saved thumbnail-1x1.png');
