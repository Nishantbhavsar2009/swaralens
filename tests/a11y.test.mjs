// Static regressions for accessibility issues found by axe-core and Lighthouse (3 Dec 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL('../' + file, import.meta.url), 'utf8');

test('card headings follow the page h1 without skipping a level', async () => {
  const [html, app] = await Promise.all([read('index.html'), read('js/app.js')]);
  assert.match(html, /<h1>/);
  assert.doesNotMatch(app, /<h3>/, 'raga/session cards should use h2 directly under the page h1');
  assert.match(app, /<h2>Raga /);
  assert.match(app, /<h2>Session<\/h2>/);
});

test('scrollable side panel and recent-notes strip are keyboard reachable and named', async () => {
  const html = await read('index.html');
  assert.match(html, /<aside class="side" tabindex="0" aria-label="[^"]+">/);
  assert.match(html, /<div id="strip" tabindex="0" role="group" aria-label="[^"]+">/);
  const css = await read('style.css');
  assert.match(css, /\.side:focus-visible/);
  assert.match(css, /#strip:focus-visible/);
});

test('links and the page canvas have explicit dark-theme colours', async () => {
  const css = await read('style.css');
  // Without an html background colour, contrast tools assume white behind elements on the body gradient.
  assert.match(css, /html\{background-color:#0a0c16/);
  // Default link blue (#0000ee) is 1.9:1 on the dialog panel; links must use a light theme colour.
  assert.match(css, /(^|\})a\{color:var\(--cyan\)\}/m);
});
