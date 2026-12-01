# SPEC — SwaraLens (InnovArt 2027: Art and Technology Hack Day)

**Problem.** Learning a raga by ear is hard: students cannot see whether they hit the right swara, slipped into a
*varjit* (excluded) note, or held a steady shruti. Teachers are not always there; tuner apps show Western note names, not swaras.

**Target user.** A student of Hindustani music (voice or instrument) practising alone; a teacher showing a class on a shared screen;
anyone curious about how a raga is built.

**Wow moment (under 30 s).** Press "Demo: Yaman". A synthesized voice sings; the pitch draws itself as a glowing line on a scrolling
"melody river" over the raga's allowed swaras, a big swara letter lights up, and when the singer slips into a varjit note the river flashes red.
With a mic: sing "Sa Re Ga" and it draws itself.

**Features -> likely criteria (InnovArt criteria unpublished; assumed: artistic relevance, technical quality, creativity, presentation).**
| Feature | Criterion |
|---|---|
| Real-time in-browser YIN pitch detection, Sa calibration, swara mapping (equal/just) | technical quality |
| Melody river canvas, raga overlay, varjit flagging, glow/trail visuals, session poster export | creativity, artistic relevance |
| Meend (glide) detection, per-swara intonation and steadiness, andolan/vibrato recognition | technical depth, learning value |
| 5 ragas with aroha/avaroha, vadi/samvadi, varjit, time; reference-phrase playback | accuracy, teaching value |
| 3 bundled synthetic demo recordings + no-mic mode | presentability (works first time, live) |
| Presenter mode (large HUD, hide chrome, fullscreen, shortcuts) | live presentation |

**Sponsor tech.** None required. No server, no API keys, no data leaves the browser.

**Non-goals.** Not a raga *recogniser*; no ML model (YIN is classical DSP); no polyphonic input (voice/one melodic instrument; drone
should be quiet); no scoring against a teacher's recording; not a replacement for a guru. No accounts, no storage.

**Stack.** Static HTML/CSS + vanilla ES modules, Web Audio API, Canvas 2D. Tests with `node --test`. Hosted on Vercel (static).

**Time budget.** Build 1-6 Dec 2026; polish/review by 10 Dec 2026 (hard cap). Devpost/presentation deadline 2 Jan 2027 22:30 IST.
