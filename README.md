# SwaraLens: see your raga as you sing it

In a basic Bhupali exercise, hold Ma, see red, then return to Ga to make the correction visible. SwaraLens makes that
practice moment visible: sing, hum or play one melody line and watch your **swaras** draw themselves on a live, scrolling *melody river*.
Held notes outside the selected raga's basic scale flash red; **varjit** means a traditionally omitted swara, such as Ma in Bhupali.
The app estimates **meend** (gradual glides) and fast or slow pitch oscillation (andolan-like for the slow estimate, without judging ornament quality).
It reports intonation in cents, with steadiness for non-oscillating held notes. Export the retained session as an image.

Made for **InnovArt 2027: Art and Technology Hack Day** (music / analysing and visualising artistic expression / teaching creative skills).

- **Live demo:** https://swaralens.vercel.app (no sign-up, no server, no keys; audio never leaves your device)
- **Try it with no microphone:** press **Try example** on the first screen (Bhupali with two deliberate mistakes), or `1`, `2`, `3` for the bundled demo voices, or `R` for the raga's reference phrase. A colour key on the river explains teal / amber / red / blue, and the first time each colour appears a short caption on the river names the note behind it (for example "Amber: Ga is in the raga but 32¢ flat of the tuning model").

![SwaraLens: the bundled synthetic Bhupali example. Ga drifts flat (amber), a held Ma turns red, then the line returns to Ga](media/hero.gif)

*Above: the live site playing the bundled **synthetic** Bhupali example (not a real singer). More screenshots: [media/gallery](media/gallery/CAPTIONS.md).*

## What it does
- Real-time pitch detection in the browser (YIN, Web Audio `AnalyserNode`, ~43 ms window).
- Calibrate your **Sa** (pick a note, or start the mic, press *Set Sa from voice*, then hold your Sa for two seconds).
- Maps pitch to 12 reference positions in **just intonation** (5-limit) or equal temperament, across mandra / madhya / taar octaves. These are tuning models, not definitive pitches for every swara in every performance.
- **5 ragas**: Yaman, Bhairav, Bhupali, Durga, Kafi, each with aroha, avaroha, vadi, samvadi, traditionally omitted swaras, outside-scale variants and time of day.
- **Outside-basic-scale flagging** (only for notes held >= 150 ms, which reduces false alarms from glides but is a heuristic, not a guarantee), out-of-tune notes in amber, **meend** detection, a pitch-oscillation estimate (rate/extent, fast or slow; an estimate, not a judgement of ornament quality), steadiness for non-oscillating held notes and **allowed-note adherence %** (share of held-note time on notes of the basic scale; it does not check phrases, direction or expression).
- **Reference phrase** button per raga: an original illustrative phrase synthesised at your Sa. Listen, then practise singing it back; there is no overlaid reference or phrase-similarity score.
- Optional synthesised **tanpura** drone (Pa-Sa-Sa-Sa).
- Soft rings "bloom" where a note settles (decorative only; they do not change any analysis, and are off when the system asks for reduced motion).
- **Presenter mode** (`P`), fullscreen (`F`), big visuals, keyboard shortcuts, dark theme.
- **Export session image** (PNG poster of retained history): it opens as a full-size preview first, then **Download PNG** saves it. Press **Stop** before exporting a microphone result.
- If the microphone is blocked, missing, busy in another app (e.g. a video call), on an insecure page, or silent, the status line names the likely cause and one fix, and the **Try example** button is highlighted as the no-mic path. A disconnected mic stops listening cleanly.
- 3 bundled **demo recordings** (synthesised voices, see below) so it demos instantly without a mic.

## Run locally
```
npm install          # only needed for the headless smoke test
npm test             # unit + pipeline tests (node --test)
npm run accuracy     # re-measure pitch accuracy -> docs/ACCURACY.md
npm run demos        # regenerate demo/*.wav
npm start            # python3 -m http.server 8080  -> http://localhost:8080
node scripts/smoke.mjs http://localhost:8080   # headless Chromium end-to-end test (needs playwright-core + a Chromium: set CHROME=/path/to/chrome or run `npx playwright-core install chromium`; screenshots go to $SHOTS_DIR or a temp dir)
```
No transpilation or framework build is needed to serve the source locally (static HTML + ES modules). The deployed site is different: `npm run build` (`scripts/build.mjs`) packages and validates an allowlisted `dist/` release, and Vercel serves that `dist/` (see `vercel.json`). Microphone access needs `https://` or `localhost`.

## Architecture
```
js/pitch.js     YIN fundamental-frequency estimator (pure)
js/swara.js     12 swara slots, tunings, frequency <-> swara mapping
js/ragas.js     raga data + reference phrases
js/analysis.js  frames -> notes, meends, oscillation, steadiness, out-of-scale notes, session stats (pure)
js/micguard.js  guards async mic/demo starts (Stop cancels pending permission/download/decode)
js/micfail.js   microphone failure and silent-mic guidance (pure)
js/explain.js   first-occurrence colour captions from the analysed notes (pure)
js/hud.js       per-frame provisional and held-note display status
js/synth.js     offline synthesis of sung-like melodies and tanpura (pure)
js/river.js     canvas melody river renderer   js/poster.js  session image renderer
js/app.js       Web Audio wiring, UI, presenter mode
scripts/        demo generator, accuracy harness, headless smoke test
tests/          node --test suites
```
Audio graph: mic or demo buffer -> `AnalyserNode` (muted to the speakers for the mic, so no feedback) -> 2048-sample frames -> YIN -> cents above Sa -> analysis.
The tanpura drone goes to the speakers only, never to the analyser (a loud drone confuses single-pitch tracking).

## Pitch accuracy (measured, synthetic tones)
Full table in [`docs/ACCURACY.md`](docs/ACCURACY.md). Harmonic test tones from 82 to 880 Hz at 44.1 and 48 kHz:

| Condition | Median error | 95th percentile |
|---|---|---|
| Clean tone | 0.02 cents | 0.45 cents |
| Vibrato +/-25 cents | 2.7 cents | 5.8 cents |
| Wide gamak +/-60 cents | 4.8 cents | 10.1 cents |
| White noise, SNR 20 dB | 0.3 cents | 1.5 cents |
| White noise, SNR 10 dB | 2.7 cents | 27 cents |

These are synthetic signals, not real voices or microphones. The vibrato rows include the unavoidable smoothing of a 43 ms window.
Real-world accuracy depends on the singer, microphone and room.

## Demo "recordings" are synthetic
`demo/*.wav` are generated by `scripts/make-demos.mjs` using additive synthesis (harmonics, formant-like bumps, vibrato, glides, breath noise).
They are **not** recordings of a real singer, and no third-party audio is used. They exist so the app can be shown without a microphone.
The "Bhupali slips" demo contains a deliberate Ma slip and a Ga sung 32 cents flat.

## Limits (honest)
- History is capped at 36,000 frames (about 10 minutes at 60 fps, 5 at 120 fps); older frames are dropped in batches. Statistics and posters cover retained history, so long sessions lose their earliest part. Starting a new mic/demo/reference session also replaces the preceding result.
- Meend needs sampled, gradual movement (no single frame may carry about a third or more of the pitch change) between two held notes (a bare jump is not a glide); very fast glides may be missed.
- Red means a held note outside the selected basic scale. Only traditionally omitted swaras are called **varjit**; other excluded variants are labelled outside basic scale. Yaman, Bhairav and Kafi omit no scale degrees in this model. Artists may use variants in context (notably shuddha Ga/Ni in Kafi), so a flag does not establish a musical mistake.
- Monophonic only: one voice or melodic instrument. A loud tanpura/harmonium in the same mic will degrade tracking; use headphones for the drone.
- Pitch only, not timbre or rhythm. It is not a raga *recogniser* and does not grade authenticity of phrases (pakad).
- Real gamaka and shruti practice are richer than a 12-slot model; notes are matched to the nearest of 12 positions within +/-55 cents.
- Raga data uses the selected teaching forms and sources in [`docs/RAGA_SOURCES.md`](docs/RAGA_SOURCES.md). Traditions can differ; a musician has not reviewed these cards or original illustrative reference phrases.
- Tested in desktop Chromium (headless, with a fake microphone fed from synthetic demo audio). Real laptop-mic/singer tests and teacher review remain open. Safari/Firefox and physical phones remain unverified.

## Sources
- Raga teaching data: Tanarang's individual raga pages and Sangeetapriya's named-artist Durga classroom material, linked per raga with chosen variants and audit date in [`docs/RAGA_SOURCES.md`](docs/RAGA_SOURCES.md).
- A. de Cheveign&eacute; and H. Kawahara, "YIN, a fundamental frequency estimator for speech and music", *J. Acoust. Soc. Am.* 111(4), 2002.
- 5-limit just-intonation ratios (16/15, 9/8, 6/5, 5/4, 4/3, 45/32, 3/2, 8/5, 5/3, 9/5, 15/8) for swara positions.

Per-raga source URLs, variants and open disagreements are in [`docs/RAGA_SOURCES.md`](docs/RAGA_SOURCES.md).

The raga data was entered from these references by the authors and cross-checked by unit tests for internal consistency; it was not
reviewed by a classically trained musician. Corrections welcome.

## Why no machine-learning model (yet)?
Pitch is found with YIN, a published signal-processing method (de Cheveigné & Kawahara, 2002, *J. Acoust. Soc. Am.* 111(4)), not a neural network.
We considered an in-browser raga recogniser and a neural pitch tracker (CREPE, Kim et al., ICASSP 2018). We did not ship either:
we have no labelled recordings of real singers to train or test a raga recogniser, so we could not report an honest accuracy with a stated denominator,
and on our synthetic test tones YIN already meets the accuracy reported below. A neural pitch tracker is a sensible future comparison once real-voice recordings exist.

## AI use
Built with Claude Code and Codex; the team reviewed, directed and tested all code.

## Built during the hackathon
All code in this repository was written in December 2026 for InnovArt 2027. MIT licence.
