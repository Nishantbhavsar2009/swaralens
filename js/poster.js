// Session poster: renders the retained history as a shareable PNG.
import { drawRiver, COLORS } from './river.js';
import { SWARAS } from './swara.js';

export function renderPoster(session, raga, tuning, analysis) {
  const W = 1600, H = 1100;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#0d1030'); g.addColorStop(1, '#05060f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // title
  ctx.fillStyle = COLORS.gold; ctx.font = '700 54px ui-sans-serif, system-ui, sans-serif'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('SwaraLens', 60, 90);
  ctx.fillStyle = COLORS.text; ctx.font = '400 30px ui-sans-serif, system-ui, sans-serif';
  const dur = session.length ? session[session.length - 1].t - session[0].t : 0;
  ctx.fillText(`Raga ${raga.name}  ·  ${raga.thaat} thaat  ·  ${dur.toFixed(0)} s retained`, 60, 138);
  ctx.fillStyle = COLORS.dim; ctx.font = '22px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`Allowed: ${raga.allowed.map((k) => SWARAS.find((s) => s.key === k).label).join(' ')}   ·   Vadi ${SWARAS.find((s) => s.key === raga.vadi).label}, Samvadi ${SWARAS.find((s) => s.key === raga.samvadi).label}`, 60, 176);
  // river
  const rc = document.createElement('canvas'); rc.width = 1480; rc.height = 520;
  const cs = session.filter((f) => f.cents != null).map((f) => f.cents);
  let lo = Math.min(...cs, 0), hi = Math.max(...cs, 1200);
  if (!cs.length) { lo = 0; hi = 1200; }
  const base = Math.floor((lo - 100) / 100) * 100, top = Math.ceil((hi + 100) / 100) * 100;
  const t0 = session.length ? session[0].t : 0, t1 = session.length ? session[session.length - 1].t : 1;
  drawRiver(rc.getContext('2d'), rc.width, rc.height, session, { tMin: t0, tMax: Math.max(t1, t0 + 1), base, range: Math.max(1200, top - base), raga, tuning, glow: false, fontScale: 1 });
  ctx.drawImage(rc, 60, 200);
  ctx.strokeStyle = 'rgba(245,192,74,0.4)'; ctx.lineWidth = 2; ctx.strokeRect(60, 200, rc.width, rc.height);
  // swara time bars
  const per = analysis.perSwara; let maxT = 0.001;
  for (const k in per) maxT = Math.max(maxT, per[k].time);
  const bx = 60, by = 760, bw = 1480 / 12;
  SWARAS.forEach((s, i) => {
    const p = per[s.id], t = p ? p.time : 0, hgt = (t / maxT) * 130;
    const ok = raga.allowedSet.has(s.id);
    ctx.fillStyle = !p ? 'rgba(255,255,255,0.07)' : ok ? COLORS.ok : COLORS.slip;
    ctx.fillRect(bx + i * bw + 12, by + 140 - hgt - 20, bw - 24, Math.max(3, hgt));
    ctx.fillStyle = ok ? COLORS.gold : 'rgba(255,120,135,0.8)'; ctx.font = '600 22px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(s.label, bx + i * bw + bw / 2, by + 150);
    if (p) { ctx.fillStyle = COLORS.dim; ctx.font = '16px ui-sans-serif, system-ui, sans-serif'; const m = p.offs.reduce((a, b) => a + b, 0) / p.offs.length; ctx.fillText((m >= 0 ? '+' : '') + m.toFixed(0) + '¢', bx + i * bw + bw / 2, by + 176); }
  });
  ctx.textAlign = 'left';
  // stats
  const A = analysis;
  const stats = [
    ['Allowed-note adherence', A.ragaAdherence == null ? '-' : Math.round(A.ragaAdherence * 100) + '%'],
    ['Notes outside scale', String(A.slips.length)],
    ['Meends', String(A.meends.length)],
    ['Avg steadiness', A.meanSteadiness == null ? '-' : Math.round(A.meanSteadiness) + '/100'],
    ['Avg intonation error', A.meanAbsOff == null ? '-' : A.meanAbsOff.toFixed(0) + ' cents'],
  ];
  stats.forEach(([k, v], i) => {
    const x = 60 + i * 300;
    ctx.fillStyle = COLORS.text; ctx.font = '700 40px ui-sans-serif, system-ui, sans-serif'; ctx.fillText(v, x, 1030);
    ctx.fillStyle = COLORS.dim; ctx.font = '20px ui-sans-serif, system-ui, sans-serif'; ctx.fillText(k, x, 1058);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = '15px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Allowed-note adherence = share of held-note time on the basic scale; not phrases or direction. Steadiness excludes detected oscillation.', 60, 1078);
  const model = tuning === 'just' ? 'Just intonation' : 'Equal temperament';
  ctx.fillText(`${model} reference model. Latest ~36,000 frames only; duration depends on frame rate. Bundled demo voices are synthetic.`, 60, 1096);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '16px ui-sans-serif, system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('Made with SwaraLens · runs entirely in your browser', W - 60, 60);
  return c;
}
