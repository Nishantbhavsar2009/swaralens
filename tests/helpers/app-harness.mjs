// Executes the real app functions with controlled platform boundaries. This is not a browser/audio-device test.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as pitch from '../../js/pitch.js';
import * as swara from '../../js/swara.js';
import * as ragas from '../../js/ragas.js';
import * as analysis from '../../js/analysis.js';
import * as synth from '../../js/synth.js';
import * as hud from '../../js/hud.js';
import { createGuard } from '../../js/micguard.js';
import * as micfail from '../../js/micfail.js';
import * as explain from '../../js/explain.js';

export function deferred() {
  let resolve, reject;
  const promise = new Promise((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}
export const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

export function appHarness({ manifest, fetchDemo, decode, getUserMedia, noMediaDevices, posterBlob = {} } = {}) {
  const revoked = [];
  let nextUrl = 1;
  const elements = new Map(), starts = [], timers = new Map(), listeners = new Map();
  let nextTimer = 1;
  let clock = 0;
  function element() {
    const classes = new Set();
    return {
      textContent: '', innerHTML: '', className: '', value: '', options: [], style: {}, dataset: {},
      classList: { add: (k) => classes.add(k), remove: (k) => classes.delete(k), contains: (k) => classes.has(k), toggle(k, force) { const on = force ?? !classes.has(k); if (on) classes.add(k); else classes.delete(k); return on; } },
      appendChild(o) { this.options.push(o); }, setAttribute() {},
      getBoundingClientRect: () => ({ width: 800, height: 500 }), getContext: () => ({}),
      showModal() { this.open = true; }, close() { this.open = false; if (this.onclose) this.onclose(); },
    };
  }
  const $ = (id) => { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); };
  $('gate').value = '8';
  const audioNode = () => ({ connect() {}, disconnect() {}, stop() {}, start() { starts.push(this); }, gain: { value: 0 } });
  class AudioContext {
    state = 'running'; sampleRate = 48000; destination = {};
    createAnalyser() { return { ...audioNode(), fftSize: 2048, getFloatTimeDomainData() {} }; }
    createGain = audioNode;
    createBufferSource = audioNode;
    createMediaStreamSource = audioNode;
    createBuffer() { return { copyToChannel() {} }; }
    decodeAudioData(ab) { return decode ? decode(ab) : Promise.resolve({}); }
  }
  const document = { getElementById: $, body: element(), createElement: element, querySelectorAll: () => [], addEventListener: (type, fn) => listeners.set(type, fn) };
  const context = vm.createContext({
    ...pitch, ...swara, ...ragas, ...analysis, ...synth, ...hud, ...micfail, ...explain,
    provisionalStatus: hud.provisional, createGuard, drawRiver() {}, renderPoster: () => ({ toBlob: (cb) => cb(posterBlob) }),
    URL: { createObjectURL: () => 'blob:' + nextUrl++, revokeObjectURL: (u) => revoked.push(u) },
    window: { AudioContext }, document,
    navigator: noMediaDevices ? {} : { mediaDevices: { getUserMedia: getUserMedia || (() => Promise.reject({ name: 'NotAllowedError' })) } },
    performance: { now: () => clock * 1000 }, requestAnimationFrame() {},
    setTimeout(fn) { const id = nextTimer++; timers.set(id, fn); return id; },
    clearTimeout(id) { timers.delete(id); }, location: { search: '' }, URLSearchParams,
    fetch: (url) => url.endsWith('demos.json')
      ? (manifest || Promise.resolve({ json: async () => [{ file: 'a.wav', raga: 'yaman', sa: 146.83, title: 'A' }, { file: 'b.wav', raga: 'bhupali', sa: 220, title: 'B' }] }))
      : fetchDemo ? fetchDemo(url) : Promise.resolve({ arrayBuffer: async () => new ArrayBuffer(1) }),
  });
  const source = readFileSync(new URL('../../js/app.js', import.meta.url), 'utf8').replace(/^import .*;\n/gm, '');
  vm.runInContext(source + '\nglobalThis.app = { S, playDemo, toggleMic, playReference, stopSource, beginSession, pushFrame, refreshAnalysis, render, setRaga, setSa, setTuning, slipWord, checkMicSilence, exportImage };', context);
  return { ...context.app, $, starts, timers, revoked, now(t) { clock = t; }, clear() { $('btnClear').onclick(); },
    key(key, tag) {
      const e = { key, target: { matches: (selectors) => selectors.split(',').includes(tag) }, prevented: false, preventDefault() { this.prevented = true; } };
      listeners.get('keydown')(e); return e;
    },
  };
}
