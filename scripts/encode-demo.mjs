// Encode the DRAFT demo recorded by record-demo.mjs: node scripts/encode-demo.mjs [videoDir] [heroGifPath]
// Produces draft-demo.mp4 (silent), draft-demo-captioned.mp4 (captions burned in from captions/*.png) and a hero GIF
// cut from the "Try example" shot (synthetic Bhupali demo). Needs ffmpeg (FFMPEG=/path or /opt/homebrew/bin/ffmpeg).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const dir = path.resolve(process.argv[2] || 'media/video');
const gif = path.resolve(process.argv[3] || 'media/hero.gif');
const ffmpeg = process.env.FFMPEG || (existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg');
const run = (args) => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
const { shots, cues } = JSON.parse(readFileSync(path.join(dir, 'shots.json'), 'utf8'));
const raw = path.join(dir, 'raw.webm');
const mp4 = path.join(dir, 'draft-demo.mp4');
const enc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', '-an'];

run(['-i', raw, ...enc, mp4]);

const inputs = ['-i', mp4]; let graph = ''; let last = '0:v';
cues.forEach((c, k) => {
  inputs.push('-i', path.join(dir, 'captions', String(k).padStart(2, '0') + '.png'));
  const next = `v${k}`;
  graph += `[${last}][${k + 1}:v]overlay=0:0:enable='between(t,${c.start.toFixed(2)},${c.end.toFixed(2)})'[${next}];`;
  last = next;
});
run([...inputs, '-filter_complex', graph.replace(/;$/, ''), '-map', `[${last}]`, ...enc, path.join(dir, 'draft-demo-captioned.mp4')]);

// Hero GIF: 9 s of the Try-example shot (amber Ga, then red held Ma, then Ga), cropped to the river and colour key, 900 px wide, 12 fps.
const ex = shots.find((s) => s.id === 'example');
const start = (ex.start + 2.6).toFixed(2);
run(['-ss', start, '-t', '9', '-i', mp4, '-vf',
  'crop=1568:882:0:128,fps=12,scale=900:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', gif]);
for (const f of [mp4, path.join(dir, 'draft-demo-captioned.mp4'), gif]) console.log(f, (statSync(f).size / 1e6).toFixed(2) + ' MB');
