# SPEC — SwaraLens (InnovArt 2027: Art and Technology Hack Day)

**Problem.** Learning a raga by ear is hard: students cannot see whether they hit the right swara, slipped into a
*varjit* (excluded) note, or held a steady shruti. Teachers are not always there; tuner apps show Western note names, not swaras.

**Target user.** A student of Hindustani music (voice or instrument) practising alone; a teacher showing a class on a shared screen;
anyone curious about how a raga is built.

**Wow moment (under 30 s).** Press "Demo: Yaman". A synthesized voice sings; the pitch draws itself as a glowing line on a scrolling
"melody river" over the raga's allowed swaras, a big swara letter lights up, and when the singer slips into a varjit note the river flashes red.
With a mic: sing "Sa Re Ga" and it draws itself.

**Features -> official InnovArt criteria (Impact; Creativity and innovation; Execution; Presentation). Live slot: 10 minutes, about 3 of them Q&A.**
| Feature | Criterion |
|---|---|
| Real-time in-browser YIN pitch detection, Sa calibration, swara mapping (equal/just) | Execution |
| Melody river canvas, raga overlay, out-of-scale flagging, glow/trail visuals, session poster export | Creativity and innovation, Presentation |
| Meend (glide) detection, per-swara intonation and steadiness, pitch-oscillation estimate (fast vibrato vs slow, andolan-like) | Execution, Impact (learning value) |
| 5 ragas with aroha/avaroha, vadi/samvadi, omitted swaras, time; reference-phrase playback | Impact (teaching value), Execution (accuracy) |
| 3 bundled synthetic demo recordings + no-mic mode | Presentation |
| Presenter mode (large HUD, hide chrome, fullscreen, shortcuts) | Presentation |

**Sponsor tech.** None required. No server, no API keys, no data leaves the browser.

**Non-goals.** Not a raga *recogniser*; no ML model (YIN is classical DSP); no polyphonic input (voice/one melodic instrument; drone
should be quiet); no scoring against a teacher's recording; not a replacement for a guru. No accounts, no storage.

**Stack.** Static HTML/CSS + vanilla ES modules, Web Audio API, Canvas 2D. Tests with `node --test`. Hosted on Vercel (static).

**Time budget.** Build 1-6 Dec 2026; polish/review by 10 Dec 2026 (hard cap). Devpost/presentation deadline 2 Jan 2027 22:30 IST.
