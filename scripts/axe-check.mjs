// Accessibility check with axe-core: node scripts/axe-check.mjs <url> [path/to/axe.min.js]
// axe-core is not a project dependency; install it in a scratch directory (npm i axe-core) and pass its axe.min.js.
// bypassCSP lets the audit inject axe; it does not change the page under test.
// Checks the first screen, the page after the Bhupali example has played, the open help dialog and a 390 px mobile view.
import { chromium } from 'playwright-core';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const base = (process.argv[2] || 'http://127.0.0.1:8137').replace(/\/$/, '');
const axePath = process.argv[3] || process.env.AXE || path.resolve('node_modules/axe-core/axe.min.js');
const axeSource = readFileSync(axePath, 'utf8');
const cache = path.join(homedir(), 'Library/Caches/ms-playwright');
const guess = [`${cache}/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`];
const exe = process.env.CHROME || guess.find(existsSync) || undefined;
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });

async function audit(page, label) {
  await page.addScriptTag({ content: axeSource });
  const result = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }));
  console.log(`## ${label}: ${result.violations.length} violation(s)`);
  for (const v of result.violations) {
    console.log(`- [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`);
    for (const n of v.nodes.slice(0, 4)) console.log(`    ${n.target.join(' ')} :: ${(n.failureSummary || '').split('\n').slice(1, 2).join(' ').trim()}`);
  }
  return result.violations.length;
}

let total = 0;
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, bypassCSP: true });
let page = await desktop.newPage();
await page.goto(base + '/'); await page.waitForTimeout(800);
total += await audit(page, 'first screen (1440x900)');
await page.click('#heroDemo'); await page.waitForTimeout(11500);
total += await audit(page, 'after Bhupali example');
await page.click('#btnHelp'); await page.waitForTimeout(300);
total += await audit(page, 'help dialog open');
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, bypassCSP: true });
page = await mobile.newPage();
await page.goto(base + '/'); await page.waitForTimeout(800);
total += await audit(page, 'mobile first screen (390x844)');
await browser.close();
console.log(`TOTAL violations: ${total}`);
