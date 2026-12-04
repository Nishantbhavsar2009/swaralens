import { yin, rms, freqToCents } from './pitch.js';
import { SWARAS, NOTE_NAMES, noteFreq, nearestSwara, swaraLabel } from './swara.js';
import { RAGAS, RAGA_ORDER, parseNote, outsideVariantKeys } from './ragas.js';
import { analyzeFrames, DEFAULTS } from './analysis.js';
import { renderMelody, phraseEvents, renderTanpura } from './synth.js';
import { drawRiver } from './river.js';
import { renderPoster } from './poster.js';
import { createGuard } from './micguard.js';
import { provisional as provisionalStatus, inheritHeld, applyAnalysis } from './hud.js';
import { micFailure, micSilence, SILENCE_TEXT } from './micfail.js';
import { explainNew } from './explain.js';
const micGuard = createGuard();

const $ = (id) => document.getElementById(id);
const WINDOW_S = 10, RANGE = 1900, MAX_FRAMES = 36000; // about 10 minutes at 60 fps
const S = {
  raga: RAGAS.bhupali, sa: 146.83, tuning: 'just', frames: [], t0: 0, running: false, source: null, srcNode: null,
  gate: 0.008, base: -500, baseShown: -500, analysis: null, tail: null, announced: new Set(), heldAlert: null, droneOn: false, explained: new Set(), captionQueue: [], captionAt: -Infinity, silenceShown: null,
  captureSa: null, lastAnalysis: 0, lastFull: 0, lastStrip: -1, demos: [], endTimer: null, micStream: null, micNode: null, recent: [],
};
window.__swara = S; // exposed for the smoke test and debugging

/* ---------------- audio ---------------- */
let ctx, analyser, outGain, droneGain, droneNode, tbuf;
function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)(); S.ctx = ctx;
  analyser = ctx.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0;
  tbuf = new Float32Array(analyser.fftSize); S.analyser = analyser;
  const mute = ctx.createGain(); mute.gain.value = 0; analyser.connect(mute); mute.connect(ctx.destination);
  outGain = ctx.createGain(); outGain.gain.value = 0.9; outGain.connect(ctx.destination);
  droneGain = ctx.createGain(); droneGain.gain.value = 0.55; droneGain.connect(ctx.destination);
}
function status(msg) { $('status').textContent = msg; }

function stopSource() {
  micGuard.cancel(); // invalidates any pending microphone permission request
  clearTimeout(S.endTimer);
  if (S.srcNode) {
    try { S.srcNode.onended = null; S.srcNode.stop(); } catch (e) { /* already stopped */ }
    try { S.srcNode.disconnect(); } catch (e) { /* ignore */ }
    S.srcNode = null;
  }
  if (S.micStream) { S.micStream.getTracks().forEach((t) => t.stop()); S.micStream = null; }
  if (S.micNode) { S.micNode.disconnect(); S.micNode = null; }
  S.running = false; S.source = null; S.captureSa = null;
  $('btnMic').textContent = 'Use my voice'; $('btnMic').classList.remove('live');
}
function beginSession(source) {
  clearBanner();
  clearCaption(); S.explained = new Set(); S.captionQueue = []; S.silenceShown = null;
  S.frames = []; S.recent = []; S.announced = new Set(); S.heldAlert = null; S.analysis = null; S.tail = null; S.t0 = performance.now() / 1000;
  S.source = source; S.running = true; S.base = S.baseShown = -500; S.lastStrip = -1; lastVoiced = null;
  $('overlayHint').style.display = 'none';
}
async function toggleMic() {
  if (S.source === 'mic') { stopSource(); refreshAnalysis(true); status('Mic stopped.'); return; }
  if (micGuard.pending) { stopSource(); status('Microphone request cancelled.'); return; } // second press cancels the pending one
  stopSource(); ensureAudio();
  const token = micGuard.begin();
  status('Waiting for microphone permission... (press Stop to cancel)');
  $('btnMic').textContent = 'Starting...';
  let stream;
  const env = { hasApi: !!navigator.mediaDevices?.getUserMedia, secure: window.isSecureContext !== false };
  try {
    if (!env.hasApi) throw new TypeError('getUserMedia unavailable');
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
  } catch (e) {
    micGuard.finish(token);
    if (micGuard.isCurrent(token)) {
      $('btnMic').textContent = 'Use my voice';
      status(micFailure(e, env).message);
      $('heroDemo').classList.add('nudge'); // point at the no-mic path
    }
    return;
  }
  micGuard.finish(token);
  if (!micGuard.isCurrent(token)) { stream.getTracks().forEach((t) => t.stop()); return; } // user pressed Stop / chose a demo meanwhile
  $('heroDemo').classList.remove('nudge');
  S.micStream = stream;
  stream.getTracks().forEach((t) => { // unplugged headset, revoked permission, or another app took the device
    t.onended = () => {
      if (S.micStream !== stream) return;
      stopSource(); refreshAnalysis(true);
      status('The microphone disconnected, so listening stopped. Reconnect it and press Use my voice, or press Try example.');
    };
  });
  S.micNode = ctx.createMediaStreamSource(stream); S.micNode.connect(analyser);
  beginSession('mic');
  $('btnMic').textContent = 'Stop mic'; $('btnMic').classList.add('live');
  status(LISTENING);
}
const LISTENING = 'Listening. Press "Set Sa from voice" and hold your Sa for 2 seconds, then sing. Use headphones if the drone is on.';
function playBuffer(buf, label) {
  stopSource(); ensureAudio();
  const src = ctx.createBufferSource(); src.buffer = buf;
  src.connect(analyser); src.connect(outGain);
  beginSession('play'); S.srcNode = src;
  src.onended = () => {
    S.endTimer = setTimeout(() => {
      S.running = false; S.source = null; S.srcNode = null; refreshAnalysis(true);
      status(label + ' finished. Export the session image or try another.');
    }, 400);
  };
  src.start();
}
let demosReady = Promise.resolve();
async function playDemo(i) {
  const token = micGuard.supersede(); // newer source choice: invalidates pending mic permission and older demo downloads
  if (S.source !== 'mic') $('btnMic').textContent = 'Use my voice';
  status('Preparing demo... (press Stop to cancel)');
  await demosReady; // a click right after page load waits for the demo list
  if (!micGuard.isCurrent(token)) return;
  const d = S.demos[i]; if (!d) { status('Demo list unavailable: check your connection and reload.'); return; }
  ensureAudio(); status('Loading ' + d.title + '... (press Stop to cancel)');
  try {
    const ab = await (await fetch('demo/' + d.file)).arrayBuffer();
    if (!micGuard.isCurrent(token)) return; // Stop / Clear / another source was chosen while downloading
    const buf = await ctx.decodeAudioData(ab);
    if (!micGuard.isCurrent(token)) return;
    setSa(d.sa, 'Demo voice'); setRaga(d.raga);
    playBuffer(buf, d.title);
    status('Playing demo: ' + d.title + '. ' + d.blurb);
  } catch (e) { if (micGuard.isCurrent(token)) status('Could not load demo: ' + e.message); }
}
function playReference() {
  ensureAudio();
  const ev = [{ rest: true, dur: 0.4 }, ...phraseEvents(S.raga.phrase, { tuning: S.tuning })];
  const sig = renderMelody(ev, S.sa, 32000);
  const buf = ctx.createBuffer(1, sig.length, 32000); buf.copyToChannel(sig, 0);
  playBuffer(buf, 'Reference phrase for ' + S.raga.name);
  status('Playing the reference phrase for ' + S.raga.name + ' at your Sa. Sing it back with the mic!');
}
function setDrone(on) {
  ensureAudio(); S.droneOn = on;
  if (droneNode) { try { droneNode.stop(); } catch (e) { /* ignore */ } droneNode.disconnect(); droneNode = null; }
  if (on) {
    const sr = 22050, data = renderTanpura(S.sa, sr);
    const b = ctx.createBuffer(1, data.length, sr); b.copyToChannel(data, 0);
    droneNode = ctx.createBufferSource(); droneNode.buffer = b; droneNode.loop = true; droneNode.connect(droneGain); droneNode.start();
  }
  $('btnDrone').textContent = 'Drone: ' + (on ? 'on' : 'off'); $('btnDrone').setAttribute('aria-pressed', String(on));
}

/* ---------------- state setters ---------------- */
function setRaga(id) { S.raga = RAGAS[id]; $('raga').value = id; renderRagaCard(); restyleAll(); }
function setSa(freq, why) {
  S.sa = freq;
  S.recent = []; // raw cents from the previous tonic are not valid in this coordinate system
  const sel = $('sa');
  const hit = [...sel.options].find((o) => !o.dataset.custom && Math.abs(+o.value - freq) < 0.02);
  if (hit) sel.value = hit.value;
  else {
    let c = [...sel.options].find((o) => o.dataset.custom);
    if (!c) { c = document.createElement('option'); c.dataset.custom = '1'; sel.appendChild(c); }
    c.value = String(freq); c.textContent = `${why || 'Custom'} ${freq.toFixed(1)} Hz`; sel.value = String(freq);
  }
  for (const f of S.frames) if (f.freq) f.cents = freqToCents(f.freq, S.sa);
  if (S.droneOn) setDrone(true);
  restyleAll();
}
function setTuning(t) { S.tuning = t; restyleAll(); }

/* ---------------- analysis & styling ---------------- */
const provisional = (f) => provisionalStatus(f, S.raga, S.tuning);
const opts = () => ({ tuning: S.tuning });
function restyleAll() { S.frames.forEach(provisional); refreshAnalysis(true); }
function refreshAnalysis(full) {
  if (full) {
    const a = analyzeFrames(S.frames, S.raga, opts());
    S.analysis = a; S.tail = a; applyAnalysis(S.frames, a); S.lastFull = performance.now(); renderStats(); renderStrip(); return a;
  }
  const n = S.frames.length; if (!n) return null;
  let i = n - 1; const tMin = S.frames[n - 1].t - 8;
  while (i > 0 && S.frames[i - 1].t > tMin) i--;
  const slice = S.frames.slice(i); // shares frame objects, so style changes propagate
  const a = analyzeFrames(slice, S.raga, opts());
  applyAnalysis(slice, a);
  S.tail = a;
  const lastT = S.frames[n - 1].t;
  S.captionQueue.push(...explainNew(a, S.explained, S.raga));
  pumpCaption();
  for (const nt of a.notes) {
    if (!nt.inRaga && lastT - nt.t1 < 0.4) {
      if (continuesHeldAlert(nt, a.notes)) { S.heldAlert.t1 = Math.max(S.heldAlert.t1, nt.t1); continue; }
      const key = nt.id + '@' + nt.t0.toFixed(2);
      S.heldAlert = { id: nt.id, t1: nt.t1 }; S.announced.add(key);
      banner(`${slipWord(nt.slot)}: ${SWARAS[nt.slot].label} is not in ${S.raga.name}`, false);
    }
  }
  return a;
}
// One alert per held event. The rolling 8 s slice truncates a long note's start time, so identity is tracked by
// continuity instead: same swara, no different note in between, and no silence/observation gap over ALERT_REARM_S.
const ALERT_REARM_S = 0.25;
function continuesHeldAlert(nt, notes) {
  const h = S.heldAlert;
  if (!h || h.id !== nt.id || nt.t0 - h.t1 > ALERT_REARM_S) return false;
  return !notes.some((o) => o !== nt && o.id !== h.id && o.t1 > h.t1 && o.t0 < nt.t0); // a different note intervened
}
let captionT;
function clearCaption() { clearTimeout(captionT); $('caption').classList.remove('show'); $('caption').textContent = ''; }
// Several colours can appear in one analysis pass (e.g. after a raga change): show them in time order, each for at
// least CAPTION_MIN_S so it can be read.
const CAPTION_MIN_S = 2.5;
function pumpCaption() {
  const now = performance.now() / 1000;
  if (!S.captionQueue.length || now - S.captionAt < CAPTION_MIN_S) return;
  const c = S.captionQueue.shift(); S.captionAt = now; caption(c.text, c.kind);
}
function caption(msg, kind) {
  const c = $('caption'); c.textContent = msg; c.dataset.kind = kind || ''; c.classList.add('show');
  clearTimeout(captionT); captionT = setTimeout(() => c.classList.remove('show'), 4500);
}
// Mic on but no pitch for a while: say why (no signal vs. no clear pitch) once per silent stretch.
function checkMicSilence(tNow) {
  if (S.source !== 'mic') return;
  const kind = micSilence(S.frames, tNow);
  if (!kind) {
    if (S.silenceShown && S.frames.length && S.frames[S.frames.length - 1].cents != null) { S.silenceShown = null; status(LISTENING); }
    return;
  }
  if (kind !== S.silenceShown) { S.silenceShown = kind; status(SILENCE_TEXT[kind]); }
}
let bannerT;
function clearBanner() {
  clearTimeout(bannerT); bannerT = null;
  $('banner').classList.remove('show'); $('banner').classList.remove('ok'); $('banner').textContent = '';
}
function banner(msg, ok) {
  const b = $('banner'); b.textContent = msg; b.classList.toggle('ok', !!ok); b.classList.add('show');
  clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), 1800);
}

/* ---------------- main loop ---------------- */
let lastVoiced = null;
function pushFrame(t, freq, level) {
  const f = { t, freq: freq || null, cents: freq ? freqToCents(freq, S.sa) : null, st0: 'neutral', st: 'neutral', level };
  const r = S.recent; r.push(f.cents); if (r.length > 3) r.shift(); // raw (unfiltered) cents history
  if (r.length === 3 && r.every((x) => x != null)) { // 3-point median removes single-frame glitches
    const m = [...r].sort((a, b) => a - b)[1];
    if (Math.abs(f.cents - m) > 150) { f.cents = m; f.freq = S.sa * Math.pow(2, m / 1200); }
  }
  provisional(f);
  inheritHeld(S.frames[S.frames.length - 1], f); // keeps a held-note classification across frames between analysis updates
  S.frames.push(f);
  if (S.frames.length > MAX_FRAMES) S.frames.splice(0, 3000); // oldest frames dropped: see README limits
  if (f.cents != null) {
    lastVoiced = f;
    const v = S.frames.slice(-20).filter((x) => x.cents != null).map((x) => x.cents).sort((a, b) => a - b);
    if (v.length >= 15) { // follow the voice by whole octaves
      const med = v[v.length >> 1];
      if (med < S.base + 60 && S.base > -1700) S.base -= 1200;
      else if (med > S.base + RANGE - 60 && S.base < 1400) S.base += 1200;
    }
  }
  if (S.captureSa) {
    S.captureSa.obs.push({ t, freq: freq || null });
    if (t > S.captureSa.until) {
      const obs = S.captureSa.obs; S.captureSa = null;
      const m = saFromObservations(obs);
      if (m) { setSa(m, 'From voice'); status(`Sa set to ${m.toFixed(1)} Hz from your voice.`); banner('Sa set', true); }
      else status('Not enough steady voice heard. Hold one note for 2 seconds and try again.');
    }
  }
}
// Sa calibration is judged on elapsed audio time, not on how many frames were rendered, so a slow or throttled
// laptop (15 fps, dropped frames) accepts the same steady note as a 60 fps one. Evidence required: at least
// SA_MIN_STEADY_S of voiced time within SA_STABLE_CENTS of the median, counting only intervals between consecutive
// observations no more than DEFAULTS.maxFrameGap apart (suspended or missing time never counts as singing).
const SA_MIN_STEADY_S = 1.2, SA_STABLE_CENTS = 100, SA_MIN_SAMPLES = 8;
function saFromObservations(obs) {
  const voiced = obs.filter((o) => o.freq).map((o) => o.freq).sort((a, b) => a - b);
  if (voiced.length < SA_MIN_SAMPLES) return null;
  const med = voiced[voiced.length >> 1];
  const stable = (o) => o.freq && Math.abs(1200 * Math.log2(o.freq / med)) <= SA_STABLE_CENTS;
  let steady = 0;
  for (let i = 1; i < obs.length; i++) {
    const dt = obs[i].t - obs[i - 1].t;
    if (dt > 0 && dt <= DEFAULTS.maxFrameGap + 1e-9 && stable(obs[i]) && stable(obs[i - 1])) steady += dt;
  }
  return steady >= SA_MIN_STEADY_S ? med : null;
}
function tick() {
  requestAnimationFrame(tick);
  const nowS = performance.now() / 1000;
  if (S.running && analyser) {
    analyser.getFloatTimeDomainData(tbuf);
    const level = rms(tbuf);
    let freq = null;
    if (level > S.gate) {
      const r = yin(tbuf, ctx.sampleRate);
      if (r && r.clarity > 0.82) freq = r.freq;
    }
    pushFrame(nowS - S.t0, freq, level);
    checkMicSilence(nowS - S.t0);
    const pn = performance.now();
    if (pn - S.lastAnalysis > 100) { S.lastAnalysis = pn; refreshAnalysis(false); }
    if (pn - S.lastFull > 700) { S.lastFull = pn; S.analysis = analyzeFrames(S.frames, S.raga, opts()); renderStats(); renderStrip(); }
  }
  render(nowS - S.t0);
  pumpCaption(); // queued captions still appear after a demo ends
}

/* ---------------- rendering ---------------- */
const canvas = $('river'), cx = canvas.getContext('2d');
function fit() {
  const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(300, Math.floor(r.width * d)), h = Math.max(200, Math.floor(r.height * d));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  return d;
}
// Visual only: a soft ring "blooms" where a note settles (same nearest swara for BLOOM_SETTLE s). It does not affect analysis.
const BLOOM_SETTLE = 0.15, BLOOM_LIFE = 1.1;
const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let blooms = [], bloomCand = null, bloomLast = '';
function updateBlooms(head, tNow) {
  if (!head) { bloomCand = null; bloomLast = ''; }
  else if (!reducedMotion()) {
    const n = nearestSwara(head.cents, S.tuning), key = n.slot + '/' + n.oct;
    if (!bloomCand || bloomCand.key !== key) bloomCand = { key, since: head.t };
    else if (key !== bloomLast && head.t - bloomCand.since >= BLOOM_SETTLE && head.st !== 'glide') {
      bloomLast = key; blooms.push({ t: head.t, cents: head.cents, st: head.st, born: tNow });
    }
  }
  blooms = blooms.filter((b) => tNow - b.born < BLOOM_LIFE && tNow >= b.born);
  return blooms.map((b) => ({ t: b.t, cents: b.cents, st: b.st, age: (tNow - b.born) / BLOOM_LIFE }));
}
function render(tNow) {
  const d = fit(), pres = document.body.classList.contains('presenter');
  S.baseShown += (S.base - S.baseShown) * 0.12;
  const last = S.frames[S.frames.length - 1];
  const tEnd = S.running ? tNow : (last ? last.t : WINDOW_S);
  const head = lastVoiced && last === lastVoiced && S.running && tNow - lastVoiced.t < 0.2 ? lastVoiced : null;
  drawRiver(cx, canvas.width, canvas.height, S.frames, {
    tMin: tEnd - WINDOW_S, tMax: tEnd, base: S.baseShown, range: RANGE, raga: S.raga, tuning: S.tuning,
    now: head, fontScale: d * (pres ? 1.35 : 1), gutter: 74 * d * (pres ? 1.25 : 1), blooms: updateBlooms(head, tNow),
  });
  const big = $('bigSwara'), bc = $('bigCents'), needle = $('needle');
  if (head) {
    const n = nearestSwara(head.cents, S.tuning);
    const inZone = Math.abs(n.off) <= DEFAULTS.zone, allowed = S.raga.allowedSet.has(n.slot);
    big.textContent = swaraLabel(n.slot, n.oct);
    big.className = 'bigSwara ' + (head.st === 'slip' ? 'slip' : !inZone || !allowed ? '' : Math.abs(n.off) <= DEFAULTS.inTune ? 'ok' : 'off');
    const o = Math.round(n.off);
    bc.className = 'bigCents';
    bc.textContent = Math.abs(o) <= 3 ? 'in tune' : `${Math.abs(o)}¢ ${o > 0 ? 'sharp' : 'flat'}`;
    needle.style.left = (50 + Math.max(-50, Math.min(50, n.off)) * 0.9) + '%';
    renderChips(n, head);
  } else if (S.running) {
    big.textContent = '·'; big.className = 'bigSwara'; bc.innerHTML = '&nbsp;'; needle.style.left = '50%'; $('chips').innerHTML = ''; chipKey = '';
  }
}
let chipKey = '';
const slipWord = (slot) => (S.raga.omitted.includes(SWARAS[slot].key) ? 'Varjit' : 'Outside basic scale');
function renderChips(n, head) {
  const a = S.tail, chips = [];
  if (head.st === 'slip') chips.push([`${slipWord(n.slot)} in ${S.raga.name}`, 'bad']); // only once held (same rule as the alert)
  else if (S.raga.allowedSet.has(n.slot)) chips.push([`In ${S.raga.name}`, 'good']);
  else chips.push(['Passing / not held yet', '']);
  if (a && S.frames.length) {
    const lastT = S.frames[S.frames.length - 1].t, cur = a.notes[a.notes.length - 1];
    if (cur && lastT - cur.t1 < 0.2) {
      if (cur.vibrato) chips.push([cur.vibrato.kind === 'slow' ? `Slow oscillation ${cur.vibrato.rate.toFixed(1)} Hz (andolan-like)` : `Vibrato ${cur.vibrato.rate.toFixed(1)} Hz ±${Math.round(cur.vibrato.extent / 2)}¢`, '']);
      else if (cur.steadiness != null && cur.dur > 0.5) chips.push([`Steady ${cur.steadiness}/100`, cur.steadiness > 75 ? 'good' : '']);
    }
    const m = a.meends[a.meends.length - 1];
    if (m && lastT - m.t1 < 1.5) chips.push([`Meend ${nm(m.from)} → ${nm(m.to)}`, 'glide']);
  }
  const key = JSON.stringify(chips); if (key === chipKey) return; chipKey = key;
  $('chips').innerHTML = chips.map(([t, c]) => `<span class="chip ${c}">${esc(t)}</span>`).join('');
}
const nm = (id) => swaraLabel(((id % 12) + 12) % 12, Math.floor(id / 12));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function swSpan(k, x) { const s = SWARAS.find((q) => q.key === k); return `<span class="sw${x ? ' x' : ''}">${s.label}</span>`; }
function renderRagaCard() {
  const r = S.raga, seq = (a) => a.map((t) => { const { slot, oct } = parseNote(t); return `<span class="sw">${esc(swaraLabel(slot, oct))}</span>`; }).join('');
  $('ragaCard').innerHTML = `<h2>Raga ${esc(r.name)}</h2><dl>
    <dt>Thaat</dt><dd>${r.thaat} · ${r.jati}</dd>
    <dt>Aroha</dt><dd>${seq(r.aroha)}</dd><dt>Avaroha</dt><dd>${seq(r.avaroha)}</dd>
    <dt>Vadi</dt><dd>${swSpan(r.vadi)}</dd><dt>Samvadi</dt><dd>${swSpan(r.samvadi)}</dd>
    <dt>Omitted (varjit)</dt><dd>${r.omitted.map((k) => swSpan(k, true)).join('') || 'none: all seven swaras are used'}</dd>
    <dt>Outside this scale</dt><dd>${outsideVariantKeys(r).map((k) => swSpan(k, true)).join('') || 'none'}</dd>
    <dt>Time</dt><dd>${esc(r.time)}</dd></dl><p class="small" style="margin:8px 0 0">${esc(r.note)}</p>`;
}
function renderStats() {
  const a = S.analysis;
  if (!a) { $('stats').innerHTML = '<h2>Session</h2><p class="small">Nothing yet. Sing, or play a demo.</p>'; return; }
  const per = a.perSwara; let mx = 0.001; for (const k in per) mx = Math.max(mx, per[k].time);
  const bars = SWARAS.map((s) => {
    const p = per[s.id], h = p ? Math.max(6, (p.time / mx) * 100) : 4, cls = !p ? 'z' : S.raga.allowedSet.has(s.id) ? '' : 'x';
    return `<div class="${cls}" style="height:${h}%" title="${s.name}: ${p ? p.time.toFixed(1) : 0}s"></div>`;
  }).join('');
  const labels = SWARAS.map((s) => `<span>${s.label}</span>`).join('');
  const pc = (v) => (v == null ? '-' : Math.round(v * 100) + '%');
  $('stats').innerHTML = `<h2>Session</h2><dl>
    <dt title="Share of held-note time spent on notes in this raga's basic scale. It does not check phrases, direction or expression.">Allowed-note adherence</dt><dd>${pc(a.ragaAdherence)}</dd>
    <dt>Notes outside scale</dt><dd>${a.slips.length}</dd>
    <dt>Meends</dt><dd>${a.meends.length}</dd>
    <dt>Steadiness</dt><dd>${a.meanSteadiness == null ? '-' : Math.round(a.meanSteadiness) + '/100'}</dd>
    <dt>Intonation</dt><dd>${a.meanAbsOff == null ? '-' : '±' + a.meanAbsOff.toFixed(0) + '¢ avg'}</dd></dl>
    <div class="bars" aria-label="Time on each swara">${bars}</div><div class="barlabels">${labels}</div>
    <p class="small" style="margin:8px 0 0">Adherence = share of held-note time on this raga's basic-scale notes; not phrases or direction. Only the latest ~36,000 frames are kept (minutes, depends on frame rate).</p>`;
}
function renderStrip() {
  const a = S.analysis; if (!a) { $('strip').innerHTML = ''; return; }
  const items = [];
  a.notes.forEach((n, i) => {
    const m = i > 0 && a.meends.find((x) => x.to === n.id && Math.abs(x.t1 - n.t0) < 0.8);
    if (m) items.push(`<span class="nchip mend">${esc(nm(m.from))} ⤳</span>`);
    const cls = !n.inRaga ? 'slip' : !n.inTune ? 'off' : 'ok', o = Math.round(n.medOff);
    items.push(`<span class="nchip ${cls}">${esc(swaraLabel(n.slot, n.oct))}<small>${o > 0 ? '+' : ''}${o}¢${n.vibrato ? ' ~' : n.steadiness != null ? ' · ' + n.steadiness : ''}</small></span>`);
  });
  const el = $('strip'); el.innerHTML = items.slice(-24).join(''); el.scrollLeft = el.scrollWidth;
}

/* ---------------- export, UI wiring ---------------- */
function exportImage() {
  if (!S.frames.length) { status('Nothing to export yet: sing or play a demo first.'); return; }
  const a = analyzeFrames(S.frames, S.raga, opts());
  const c = renderPoster(S.frames, S.raga, S.tuning, a);
  const name = `swaralens-${S.raga.id}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`;
  c.toBlob((b) => {
    if (!b) { status('Could not create the session image in this browser. Try again, or take a screenshot of the river.'); return; }
    if (posterUrl) URL.revokeObjectURL(posterUrl);
    posterUrl = URL.createObjectURL(b); posterName = name;
    $('posterImg').src = posterUrl;
    if (!$('posterView').open) $('posterView').showModal();
    status('Session image ready. Download it from the preview.');
  }, 'image/png');
}
// The poster is shown in-app first (a full-screen moment during a live demo), then saved on request.
let posterUrl = null, posterName = '';
function releasePoster() { if (posterUrl) URL.revokeObjectURL(posterUrl); posterUrl = null; $('posterImg').src = ''; }
function downloadPoster() {
  if (!posterUrl) return;
  const el = document.createElement('a'); el.href = posterUrl; el.download = posterName;
  document.body.appendChild(el); el.click(); el.remove();
  status('Session image saved: ' + posterName);
}
const togglePresent = () => document.body.classList.toggle('presenter');
function toggleFull() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => status('Fullscreen is not available here.'));
}

function init() {
  $('raga').innerHTML = RAGA_ORDER.map((id) => `<option value="${id}">${RAGAS[id].name}</option>`).join('');
  $('raga').value = S.raga.id;
  const sa = $('sa'); let html = '';
  for (const oct of [3, 4]) NOTE_NAMES.forEach((n, i) => { html += `<option value="${noteFreq(i, oct)}">${n}${oct} · ${noteFreq(i, oct).toFixed(1)} Hz</option>`; });
  sa.innerHTML = html; S.sa = noteFreq(2, 3); sa.value = String(S.sa); // D3 = 146.83 Hz
  $('raga').onchange = (e) => setRaga(e.target.value);
  sa.onchange = (e) => setSa(+e.target.value);
  $('tuning').onchange = (e) => setTuning(e.target.value);
  $('gate').oninput = (e) => { S.gate = +e.target.value / 1000; };
  S.gate = +$('gate').value / 1000;
  $('btnMic').onclick = toggleMic;
  document.querySelectorAll('.demo').forEach((b) => (b.onclick = () => playDemo(+b.dataset.i)));
  $('heroDemo').onclick = () => playDemo(1); // Bhupali slips: shows in-tune, off-pitch and outside-raga colours in one clip
  $('btnRef').onclick = playReference;
  $('btnDrone').onclick = () => setDrone(!S.droneOn);
  $('btnStop').onclick = () => { stopSource(); refreshAnalysis(true); status('Stopped.'); };
  $('btnClear').onclick = () => {
    stopSource(); S.frames = []; S.analysis = null; S.tail = null; S.announced = new Set(); S.heldAlert = null; lastVoiced = null;
    S.explained = new Set(); S.captionQueue = []; S.silenceShown = null; clearCaption(); $('heroDemo').classList.remove('nudge');
    renderStats(); renderStrip(); $('overlayHint').style.display = '';
    $('bigSwara').textContent = '-'; $('bigSwara').className = 'bigSwara'; $('bigCents').textContent = 'your note appears here'; $('bigCents').className = 'bigCents idle';
    $('needle').style.left = '50%'; $('chips').innerHTML = ''; chipKey = '';
    clearBanner(); status('Cleared.');
  };
  $('btnExport').onclick = exportImage;
  $('posterDownload').onclick = downloadPoster;
  $('posterView').onclose = releasePoster;
  $('btnPresent').onclick = togglePresent; $('btnFull').onclick = toggleFull;
  $('btnHelp').onclick = () => $('help').showModal();
  $('btnSa').onclick = async () => {
    if (S.source !== 'mic') await toggleMic();
    if (S.source !== 'mic') return;
    S.captureSa = { until: performance.now() / 1000 - S.t0 + 2.2, obs: [] };
    status('Hold your Sa steadily for 2 seconds...');
  };
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('select,input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    if ([...document.querySelectorAll('dialog')].some((d) => d.open)) return; // shortcuts never act behind an open dialog
    const k = e.key.toLowerCase();
    if (k === ' ' && e.target.matches('button,summary,a')) return; // preserve native keyboard activation
    if (k === ' ') { e.preventDefault(); toggleMic(); }
    else if (k >= '1' && k <= '3') playDemo(+k - 1);
    else if (k === 'r') playReference();
    else if (k === 'd') setDrone(!S.droneOn);
    else if (k === 'p') togglePresent();
    else if (k === 'f') toggleFull();
    else if (k === 'e') exportImage();
    else if (k === 'c') $('btnClear').click();
    else if (k === '?' || k === '/') $('help').showModal();
  });
  demosReady = fetch('demo/demos.json').then((r) => r.json()).then((d) => { S.demos = d; }).catch(() => status('Demo list failed to load.'));
  renderRagaCard(); renderStats();
  if (new URLSearchParams(location.search).has('present')) togglePresent();
  requestAnimationFrame(tick);
}
init();
