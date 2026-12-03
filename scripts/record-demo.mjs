// DRAFT silent demo video: node scripts/record-demo.mjs <url> [outDir]
// Follows the demo-video shot list in SUBMISSION_PACKAGE.md using ONLY the bundled synthetic demo audio.
// The real-voice shot (0:35-1:20) is a labelled stand-in: Chromium's fake microphone plays a bundled synthetic file.
// The owner must replace that shot with their own voice. Never upload this draft.
// Writes <outDir>/raw.webm, <outDir>/shots.json (shot start/end seconds) and <outDir>/draft-demo.srt.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const base = (process.argv[2] || 'https://swaralens.vercel.app').replace(/\/$/, '');
const out = path.resolve(process.argv[3] || 'media/video');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(out, { recursive: true });
const cache = path.join(homedir(), 'Library/Caches/ms-playwright');
const guess = [`${cache}/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`];
const exe = process.env.CHROME || guess.find(existsSync) || undefined;
const fakeMic = path.join(root, 'demo/bhupali-slips.wav'); // synthetic stand-in for the owner's voice
const browser = await chromium.launch({ executablePath: exe, headless: true, args: [
  '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream',
  `--use-file-for-fake-audio-capture=${fakeMic}`] });
const W = 1920, H = 1080;
const tmpVideo = path.join(out, 'tmp-video'); rmSync(tmpVideo, { recursive: true, force: true });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, acceptDownloads: true, permissions: ['microphone'],
  recordVideo: { dir: tmpVideo, size: { width: W, height: H } } });
const t0 = Date.now();
const p = await ctx.newPage();
const now = () => (Date.now() - t0) / 1000;
const wait = (ms) => p.waitForTimeout(ms);
const shots = [];
const begin = (id, say) => { shots.push({ id, start: now(), say }); console.log(now().toFixed(1), id); };
const end = () => { shots[shots.length - 1].end = now(); };

// Visual helpers injected into the page (DOM only; CSP allows inline styles, not inline scripts).
const ring = async (sel) => {
  await p.evaluate((s) => {
    const el = document.querySelector(s); if (!el) return;
    const r = el.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'draftRing';
    Object.assign(d.style, { position: 'fixed', left: r.left - 8 + 'px', top: r.top - 8 + 'px', width: r.width + 16 + 'px', height: r.height + 16 + 'px',
      border: '4px solid #6ac8ff', borderRadius: '16px', boxShadow: '0 0 24px #6ac8ff', zIndex: 9999, pointerEvents: 'none' });
    document.body.appendChild(d); setTimeout(() => d.remove(), 1300);
  }, sel);
  await wait(900);
};
const clickRing = async (sel) => { await ring(sel); await p.click(sel); };
const badge = (text) => p.evaluate((t) => {
  let b = document.getElementById('draftBadge');
  if (!t) { b?.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'draftBadge'; document.body.appendChild(b); }
  Object.assign(b.style, { position: 'fixed', left: '50%', bottom: '18px', transform: 'translateX(-50%)', zIndex: 10000, padding: '10px 22px',
    background: '#000c', border: '2px solid #ffb347', color: '#ffb347', borderRadius: '999px', font: '600 22px system-ui', pointerEvents: 'none' });
  b.textContent = t;
}, text);
const card = (html) => p.evaluate((h) => {
  let c = document.getElementById('draftCard');
  if (!h) { c?.remove(); return; }
  if (!c) { c = document.createElement('div'); c.id = 'draftCard'; document.body.appendChild(c); }
  Object.assign(c.style, { position: 'fixed', inset: 0, zIndex: 9998, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    gap: '28px', textAlign: 'center', padding: '80px', background: 'radial-gradient(1200px 700px at 70% -10%,#1a1f45,#0a0c16 60%)', color: '#e8ebff',
    font: '40px/1.35 system-ui' });
  c.innerHTML = h;
}, html);

await p.goto(base + '/'); await wait(1200);

// 0:00-0:15 Bhupali home / river
begin('home', "Sa is the singer's home note. Bhupali leaves out Ma. This first example is synthetic: watch amber, then red, then a return to Ga.");
await badge('First example: synthetic demo audio');
await wait(3500); await ring('.legend'); await wait(4500); await ring('#heroDemo'); await wait(5200);
end();

// 0:15-0:35 Try example; frozen trace
begin('example', 'Amber marks a pitch offset; red marks held Ma outside this basic scale. The trace stays visible.');
await clickRing('#heroDemo');
await wait(19000);
end();

// 0:35-1:20 Real-voice shot: OWNER MUST RECORD. Labelled synthetic stand-in through the fake microphone.
begin('voice', '[Owner, own voice] I set my Sa. This is my own voice: a deliberate held Ma, then back to Ga.');
await badge('');
await card(`<div style="color:#ffb347;font-weight:800;font-size:54px">OWNER SHOT GOES HERE</div>
  <div>Use my voice &rarr; Set Sa from voice (hold 2 s, show Hz) &rarr; prepared phrase &rarr; <b>held Ma</b> &rarr; back to Ga</div>
  <div style="color:#a3a9cf;font-size:30px">Below: a stand-in only. A bundled synthetic file is fed through a simulated microphone.<br>It is not a voice and must not be presented as one.</div>`);
await wait(7000);
await card('');
await p.keyboard.press('c'); await wait(600);
await badge('DRAFT STAND-IN: synthetic file via simulated mic, not a real voice');
await clickRing('#btnMic');
await wait(4000); await ring('#btnSa'); // shown, not pressed: the stand-in file does not start on Sa
await wait(26000);
end();

// 1:20-1:45 Stop, export, show the PNG
begin('export', 'This image preserves this attempt for discussion with a teacher.');
await clickRing('#btnStop'); await wait(1200);
await ring('#btnExport');
const [download] = await Promise.all([p.waitForEvent('download'), p.click('#btnExport')]);
const poster = path.join(out, 'draft-poster.png'); await download.saveAs(poster);
const dataUrl = 'data:image/png;base64,' + readFileSync(poster).toString('base64');
await wait(1500);
await card(`<img src="${dataUrl}" style="max-height:860px;max-width:1500px;border-radius:14px;box-shadow:0 0 50px #000">
  <div style="font-size:26px;color:#ffb347">Exported PNG of the stand-in session (synthetic audio)</div>`);
await badge('');
await wait(19500);
end();

// 1:45-2:05 Evidence status
begin('evidence', 'Real-singer trials and teacher review are not yet complete. A deliberate demonstration is not proof of learning benefit.');
await card(`<div style="color:#f5c04a;font-weight:800;font-size:56px">Evidence status</div>
  <div>Real-singer trials and teacher review: <b>not yet complete</b>.</div>
  <div>Pitch-error figures come from synthetic test tones only.</div>
  <div style="color:#a3a9cf;font-size:30px">Replace with dated x/n observations from docs/VALIDATION.md only after they exist.</div>`);
await wait(20000);
end();

// 2:05-2:30 Diagram + URL
begin('close', 'Swara-relative lanes, one basic-scale exercise and a shareable image. It checks sustained pitches, not raga grammar, using classical signal processing. swaralens.vercel.app. Built with Claude Code and Codex under human direction and testing.');
const box = (t, s, gold) => `<div style="background:#12162b;border:4px solid ${gold ? '#f5c04a' : '#2b3262'};border-radius:24px;padding:28px 34px;min-width:300px"><div>${t}</div><div style="font-size:26px;color:#a3a9cf">${s}</div></div>`;
const arrow = '<div style="color:#f5c04a;font-size:60px">&rarr;</div>';
await card(`<div style="display:flex;align-items:center;gap:22px">${box('Audio', 'your voice')}${arrow}${box('Pitch vs Sa', 'YIN, cents')}${arrow}${box('Basic scale', 'held notes')}${arrow}${box('Image', 'river + PNG', true)}</div>
  <div style="font-size:34px">Checks sustained pitches against a basic scale, not raga grammar. Classical signal processing, no trained model.</div>
  <div style="color:#f5c04a;font-size:64px;font-weight:800">swaralens.vercel.app</div>
  <div style="color:#a3a9cf;font-size:28px">Built with Claude Code and Codex under human direction and testing. Demo audio is synthetic.</div>`);
await wait(25000);
end();

await ctx.close();
const [video] = readdirSync(tmpVideo).filter((f) => f.endsWith('.webm'));
renameSync(path.join(tmpVideo, video), path.join(out, 'raw.webm')); rmSync(tmpVideo, { recursive: true, force: true });

const ts = (s) => { const ms = Math.max(0, Math.round(s * 1000)); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
// Split long lines into caption-sized cues (<= ~90 chars) spread evenly across the shot.
const cues = [];
for (const s of shots) {
  const parts = s.say.match(/.+?(?:[.:;](?=\s|$)|$)/g).map((x) => x.trim()).filter(Boolean).reduce((acc, x) => {
    if (acc.length && (acc[acc.length - 1] + ' ' + x).length <= 90) acc[acc.length - 1] += ' ' + x; else acc.push(x); return acc; }, []);
  const span = (s.end - s.start) / parts.length;
  parts.forEach((text, k) => cues.push({ start: s.start + k * span + 0.3, end: s.start + (k + 1) * span - 0.2, text }));
}
writeFileSync(path.join(out, 'draft-demo.srt'), cues.map((c, k) => `${k + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join('\n'));
writeFileSync(path.join(out, 'shots.json'), JSON.stringify({ base, recorded: new Date().toISOString(), shots, cues }, null, 2));
// Caption overlays (transparent 1920x1080 PNGs) for the burned-in version; this ffmpeg build has no subtitles/drawtext filter.
const capDir = path.join(out, 'captions'); rmSync(capDir, { recursive: true, force: true }); mkdirSync(capDir);
const cp = await browser.newPage({ viewport: { width: W, height: H } });
for (const [k, c] of cues.entries()) {
  await cp.setContent(`<body style="margin:0;background:transparent;width:${W}px;height:${H}px;position:relative">
    <div style="position:absolute;left:50%;bottom:78px;transform:translateX(-50%);max-width:1500px;padding:14px 28px;border-radius:14px;
      background:rgba(0,0,0,.78);color:#fff;font:600 40px/1.3 system-ui,sans-serif;text-align:center"></div></body>`);
  await cp.evaluate((t) => { document.querySelector('div').textContent = t; }, c.text);
  await cp.screenshot({ path: path.join(capDir, String(k).padStart(2, '0') + '.png'), omitBackground: true });
}
await browser.close();
console.log('done', now().toFixed(1), 's');
