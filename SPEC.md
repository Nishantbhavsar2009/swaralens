# SPEC — SwaraLens (InnovArt 2027: Art and Technology Hack Day)

**Problem.** Between lessons, a beginner may hear a mistake without knowing which note caused it. A Bhupali practice exercise
can make one correction visible: sustain omitted Ma, see red, then return to Ga. General-purpose tuners often show Western note names;
SwaraLens combines swara-relative pitch, a basic-raga overlay and a shareable practice image. Established Indian-music tuners also exist.

**Target user.** A student of Hindustani music (voice or instrument) practising alone; a teacher showing a class on a shared screen;
anyone curious about how a raga is built.

**Demo moment (under 30 s).** Explain amber then red; press **2 · Bhupali slips**. The bundled synthetic voice produces a flat Ga
(amber, about 4 s), then a held omitted Ma (red, about 6 s). The ~10-second clip ends and its picture remains. This is synthetic audio,
not a singer recording. The intended human workflow is Start mic → Set Sa from voice → hold Sa 2 s → confirm Hz → allowed note →
held Ma → correction back to Ga → Stop → export that result. Real microphone/singer validation remains open.

**Features -> official InnovArt criteria (Impact; Creativity and innovation; Execution; Presentation). Live slot: 10 minutes, about 3 of them Q&A.**
| Feature | Criterion |
|---|---|
| Real-time in-browser YIN pitch detection, Sa calibration, swara mapping (equal/just) | Execution |
| Melody river canvas, raga overlay, out-of-scale flagging, glow/trail visuals, session poster export | Creativity and innovation, Presentation |
| Meend (glide) detection, held-note intonation, steadiness for non-oscillating notes, pitch-oscillation estimate (fast vibrato vs slow, andolan-like) | Execution, Impact (learning value) |
| 5 ragas with aroha/avaroha, vadi/samvadi, omitted swaras, outside-scale variants, time; original illustrative reference-phrase playback | Impact (teaching value), Execution (accuracy) |
| 3 bundled synthetic demo recordings + no-mic mode | Presentation |
| Presenter mode (large HUD, hide chrome, fullscreen, shortcuts) | Presentation |

**Musical and retention boundaries.** The 12 swara positions in just intonation or equal temperament are reference models, not a universal account of swara intonation. Red means sustained pitch outside the selected basic scale; only traditionally omitted swaras are called varjit. Reference phrases illustrate the selected form: listen, then practise singing back; no phrase comparison is computed. Cards, phrases and feedback have not been musician-reviewed; selected forms and citations are in [docs/RAGA_SOURCES.md](docs/RAGA_SOURCES.md). Session statistics and exports cover retained history (36,000-frame cap, about 10 minutes at 60 fps or 5 at 120 fps), not unlimited history.

**Sponsor tech.** None required. No server, no API keys, no data leaves the browser.

**Non-goals.** Not a raga *recogniser*; no ML model (YIN is classical DSP); no polyphonic input (voice/one melodic instrument; drone
should be quiet); no scoring against a teacher's recording; not a replacement for a guru. No accounts, no storage.

**Stack.** Static HTML/CSS + vanilla ES modules, Web Audio API, Canvas 2D. Tests with `node --test`. Hosted on Vercel (static).

**Time budget.** Build 1-6 Dec 2026; polish/review by 10 Dec 2026 (hard cap). Devpost/presentation deadline 2 Jan 2027 22:30 IST.
