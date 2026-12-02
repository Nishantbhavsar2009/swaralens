// Canvas rendering of the "melody river": time on x, pitch (cents above Sa) on y, raga overlay.
import { SWARAS, TUNINGS } from './swara.js';
import { DEFAULTS } from './analysis.js';

export const COLORS = {
  bg: '#0a0c16', ok: '#3be3c1', off: '#ffb347', slip: '#ff4d5e', glide: '#6ac8ff', neutral: '#c9d1ff',
  gold: '#f5c04a', line: 'rgba(245,192,74,0.55)', varjit: 'rgba(255,77,94,0.22)', text: '#e8ebff', dim: '#8a90b8',
};

/**
 * opts: {tMin, tMax, base, range, raga, tuning, now (glow head), gutter, fontScale, showVarjit}
 * frames: [{t, cents|null, st}]
 */
export function drawRiver(ctx, w, h, frames, opts) {
  const { tMin, tMax, base, range, raga, tuning = 'just', gutter = 74, fontScale = 1, glow = true, now = null, blooms = [] } = opts;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#10132a'); g.addColorStop(1, '#070812');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const X = (t) => gutter + ((t - tMin) / (tMax - tMin)) * (w - gutter - 16);
  const Y = (c) => h - 14 - ((c - base) / range) * (h - 28);
  const table = TUNINGS[tuning].cents;
  const allowed = raga ? raga.allowedSet : null;
  const fs = Math.round(15 * fontScale);

  // swara lines
  ctx.textBaseline = 'middle';
  for (let o = Math.floor(base / 1200) - 1; o <= Math.ceil((base + range) / 1200); o++) {
    for (let s = 0; s < 12; s++) {
      const c = table[s] + 1200 * o;
      if (c < base - 10 || c > base + range + 10) continue;
      const y = Y(c), on = allowed ? allowed.has(s) : true;
      if (on) {
        // glow band for allowed swara
        ctx.fillStyle = s === 0 || s === 7 ? 'rgba(245,192,74,0.10)' : 'rgba(245,192,74,0.05)';
        ctx.fillRect(gutter, y - 11, w - gutter - 16, 22);
        ctx.strokeStyle = s === 0 ? 'rgba(245,192,74,0.85)' : COLORS.line;
        ctx.lineWidth = s === 0 || s === 7 ? 1.6 : 1;
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(gutter, y); ctx.lineTo(w - 16, y); ctx.stroke();
        ctx.fillStyle = COLORS.gold; ctx.font = `600 ${fs + 2}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText(SWARAS[s].label + (o < 0 ? '̣' : o > 0 ? '̇' : ''), gutter - 10, y);
      } else if (raga) {
        ctx.strokeStyle = COLORS.varjit; ctx.lineWidth = 1; ctx.setLineDash([2, 7]);
        ctx.beginPath(); ctx.moveTo(gutter, y); ctx.lineTo(w - 16, y); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,120,135,0.55)'; ctx.font = `${fs - 3}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText(SWARAS[s].label + ' ×', gutter - 10, y);
      }
    }
  }
  // trail (clipped to the plot area so it never overlaps the swara labels)
  ctx.save(); ctx.beginPath(); ctx.rect(gutter, 0, w - gutter, h); ctx.clip();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const drawSeg = (pts, color, width, blur) => {
    if (pts.length < 2) { if (pts.length === 1) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], width / 2, 0, 7); ctx.fill(); } return; }
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.shadowColor = color; ctx.shadowBlur = blur;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  };
  let cur = [], curSt = null;
  const flush = () => { if (cur.length) { const col = COLORS[curSt] || COLORS.neutral; drawSeg(cur, col, curSt === 'slip' ? 6 : 4.5, glow ? 14 : 0); } cur = []; };
  let prev = null;
  for (const f of frames) {
    if (f.t < tMin - 0.5 || f.t > tMax + 0.1) continue;
    if (f.cents == null || f.cents < base - 150 || f.cents > base + range + 150) { flush(); curSt = null; prev = null; continue; }
    const st = f.st || 'neutral';
    const p = [X(f.t), Y(f.cents)];
    if (prev && Math.abs(f.t - prev.t) > DEFAULTS.maxFrameGap) { flush(); }
    if (st !== curSt) { const last = cur[cur.length - 1]; flush(); curSt = st; if (last) cur.push(last); }
    cur.push(p); prev = f;
  }
  flush();
  ctx.shadowBlur = 0;
  // note blooms: expanding, fading rings where a note settled (decorative)
  for (const b of blooms) {
    const col = COLORS[b.st] || COLORS.neutral, e = 1 - (1 - b.age) ** 3;
    ctx.globalAlpha = 0.55 * (1 - b.age); ctx.strokeStyle = col; ctx.lineWidth = 2.5 * fontScale;
    ctx.beginPath(); ctx.arc(X(b.t), Y(b.cents), (10 + 44 * e) * fontScale, 0, 7); ctx.stroke();
    ctx.globalAlpha = 0.25 * (1 - b.age);
    ctx.beginPath(); ctx.arc(X(b.t), Y(b.cents), (6 + 22 * e) * fontScale, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // head dot
  if (now && now.cents != null) {
    const x = X(now.t), y = Y(now.cents);
    const col = COLORS[now.st] || COLORS.neutral;
    ctx.shadowColor = col; ctx.shadowBlur = 28; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = col; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}
