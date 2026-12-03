# SwaraLens — ROUND-5 bug-hunt review

Reviewed **3 December 2026**, local HEAD **`348332e`**, following `../../AGENTS.md` and its referenced `../../CLAUDE.md`. Read `BRIEF.md`, `SPEC.md`, `REVIEW4.md`, `CODEX_CHANGES.md`, current source/tests, `README.md`, `SUBMISSION_PACKAGE.md`, gallery captions/images, draft-video captions, `media/presentation/slides.html`, and musical/validation documentation.

**Verdict: one material defect remains: Sa calibration fails at a sustained 15 Hz sampling rate despite a continuous steady input.** Two lower-severity findings follow. No P0/P1 defect, new material raga-data error, fabricated human-validation claim, or confirmed submission-rule violation was found within this review. This is a bug/claims review, not another competitive scorecard.

Only `REVIEW5.md` was added. No other project file was modified; no commit, push, deployment, registration, submission, or external message was performed.

## Verification and limits

| Check | Observed result |
|---|---|
| `npm test` | **73 passed, 0 failed, 0 skipped**, approximately 5.4 seconds. Existing dependencies sufficed. Includes temporary-directory release builds, bundled-audio pipelines, actual-app functions with mocked platform boundaries, and round-4 regressions. |
| Additional reproductions | Executed the existing app harness against actual `js/app.js`, without creating tests or changing source. Calibration and long-hold results are below. These are deterministic function-level reproductions, not real-microphone/browser observations. |
| Live URL | **Could not independently reach/interact with https://swaralens.vercel.app.** `curl` failed DNS resolution; the web tool reported it inaccessible; Chrome DevTools navigation was refused because it required approval unavailable under this session's policy. These environment failures do **not** establish that the deployment is down. |
| Browser smoke | `node scripts/smoke.mjs https://swaralens.vercel.app` failed at Chromium launch with `SIGABRT`/permission errors, before navigation/assertions. No browser pass claimed. Artifacts were directed to a temporary directory. |
| Local server | `python3 -m http.server 8137 --bind 127.0.0.1` failed to bind with `PermissionError`. No local browser/audio session was possible. |
| Public source | The [GitHub repository](https://github.com/Nishantbhavsar2009/swaralens) is publicly readable. Fresh raw reads of [README](https://raw.githubusercontent.com/Nishantbhavsar2009/swaralens/main/README.md?round5=20261203), [app source](https://raw.githubusercontent.com/Nishantbhavsar2009/swaralens/main/js/app.js?round5=20261203) and [slides](https://raw.githubusercontent.com/Nishantbhavsar2009/swaralens/main/media/presentation/slides.html?round5=20261203) exposed the current labels/materials. Public source does not identify the running Vercel version. |

Did not run the WAV/accuracy/gallery/video generators or the default build that writes `dist/`. Existing build tests operate in temporary directories. Supplied screenshots were inspected as supplied evidence, not counted as a fresh runtime pass.

## Numbered findings

### 1. P2 — Sa calibration rejects a steady voice solely because rendering is slower

**Location:** `js/app.js:206–211`, `tick()` at `215–226`, and the `btnSa` handler.

Calibration collects pitches for about 2.2 seconds, then requires **more than 40 observations**. Pitch sampling runs once per animation frame. At 15 frames/second, even a perfectly continuous, stable, audible note cannot reach the required count before the capture expires. The user receives “Not enough steady voice heard. Hold one note for 2 seconds and try again.” Repeating the instructions at the same frame rate fails again. This can block the demonstrated voice-calibration workflow on a slow or throttled presentation device; the defect does not require bad audio.

**Repro, from the project directory:**

```sh
node --input-type=module <<'JS'
import { appHarness } from './tests/helpers/app-harness.mjs';
for (const fps of [15, 20, 30, 60]) {
  const h = appHarness({
    getUserMedia: async () => ({ getTracks: () => [] }),
  });
  await h.toggleMic();
  await h.$('btnSa').onclick();
  for (let i = 0; i <= Math.ceil(2.3 * fps); i++) {
    h.now(i / fps);
    h.pushFrame(i / fps, 220, 0.1);
  }
  console.log(fps, h.S.sa, h.$('status').textContent);
}
JS
```

**Observed:** at 15 Hz, Sa remains approximately **146.83 Hz** and calibration fails. At 20, 30 and 60 Hz, the identical continuous **220 Hz** input succeeds. All observations in the failing case are only 66.7 ms apart, well inside the existing 200 ms continuity tolerance. Manual Sa selection is a workaround.

**Fix:** qualify calibration by sufficient observed voiced duration/coverage and pitch stability, using timestamps and rejecting observation gaps, with a sensible minimum sample count. Alternatively collect until the required evidence exists and accurately report the extended wait. Add actual-handler regressions at 15/30/60 Hz plus silence and timestamp-gap negatives; do not simply remove evidence requirements or count suspended time as singing.

### 2. P3 — One long held forbidden note repeatedly retriggers its alert

**Location:** `js/app.js:159–169`, alert deduplication in the rolling eight-second analysis window.

The deduplication key is the note's start time **inside the rolling slice**. Once a held note exceeds eight seconds, each slice gives the same continuing note a later start time. It is treated as a new alert roughly every 100 ms. The banner's dismissal timer is continually restarted. This is visible on an ordinary long-note exercise; the alert is also an assertive live region, although actual screen-reader announcement behavior was not tested.

**Repro:**

```sh
node --input-type=module <<'JS'
import { appHarness } from './tests/helpers/app-harness.mjs';
for (const seconds of [3, 7, 10]) {
  const h = appHarness();
  h.beginSession('mic'); // default Bhupali
  for (let i = 0; i <= seconds * 60; i++) {
    h.pushFrame(i / 60, h.S.sa * 4 / 3, 0.1); // one continuous Ma
    if (i % 6 === 0) h.refreshAnalysis(false);
  }
  console.log(seconds, h.S.announced.size, [...h.S.announced].slice(-3));
}
JS
```

**Observed:** 3 s and 7 s each produce **one** announced key. A single uninterrupted 10 s Ma produces **21** keys, ending `1.8`, `1.9`, `2.0`. No new note was sung. This does not inflate the full-session slip count; the defect is repeated notification.

**Fix:** track the identity/continuity of the active held-note alert independently of the slice boundary. Rearm after an actual note change, silence, observation gap or session reset. Verify that a 10–12 s continuous Ma alerts once and a later distinct Ma can alert again.

### 3. P3 — Release/handoff wording still describes parts of the previous setup

**Locations:** `README.md:40`; `SUBMISSION_PACKAGE.md`, “How we built it” and testing step 2; `docs/VALIDATION.md:7`.

**Repro/evidence:**

- README and the submission architecture paragraph say **“no build step.”** Local source serving needs none, but the actual release now has `package.json` → `npm run build`, and `vercel.json` requires that build and serves `dist/`. This is stale as an unqualified description of deployment.
- Judge testing step 2 places the colour key at the **bottom right of the river**. Current `index.html` places `.legend` before `.riverView`; the supplied refreshed desktop/mobile gallery images show it **above** the river.
- The validation introduction says the existing gallery predates the round-4 layout. `media/gallery/CAPTIONS.md` identifies the refreshed 3 December captures, and the inspected images visibly contain the new action row and collapsed secondary controls. The separate statement that real-singer validation is absent remains correct.

**Impact:** these are small factual inconsistencies in the material a judge/presenter follows, not evidence that calibration, rendering or deployment fails generally.

**Fix:** say “No transpilation/framework build is needed to serve source locally; deployment packages and validates an allowlisted `dist/` release with `npm run build`”; place the key “above the river”; update the gallery-history sentence while preserving the explicit absence of real-device/singer validation. Keep `CODEX_CHANGES.md`'s dated historical test results as history rather than replacing them with this review's counts.

## Previously reported defects and musical/rule checks

- **Round-4 F1 is closed for its reported cases:** the glide validator now rejects timestamp gaps at both endpoints and internally. Its positive continuous-glide control, configurable tolerance/silence tests and held-slip inheritance regression pass. The previous new-session stale-banner case also has passing mic/play regressions. Finding 2 concerns a different, within-session deduplication path.
- **No new material raga-data defect found.** Inventories, thaat, jati, vadi/samvadi and time descriptions match the selected qualified forms in [Tanarang Yaman](https://tanarang.com/raag-yaman/), [Bhairav](https://tanarang.com/raag-bhairav/), [Bhupali](https://tanarang.com/raag-bhoopali/), [Durga](https://tanarang.com/raag-durga/) and [Kafi](https://tanarang.com/raag-kafi/). Durga's straight descent/Ma–Sa treatment also has support in [Sangeetapriya's classroom](https://sangeetapriya.com/raga-study/raga-durga/?post_id=116). Documented alternatives are not counted as errors. Tests establish internal consistency; teacher review of phrase authenticity and raga-specific intonation remains absent and disclosed.
- **Claims generally stay within evidence.** README, package, captions and slides distinguish synthetic audio/benchmarks from human results, basic-scale checks from raga grammar, and estimated oscillation from musical evaluation. The draft video's own-voice narration is explicitly a replacement cue with a labelled synthetic stand-in and “never upload” handoff warning; it is not completed human evidence. Slide 1's presenter placeholder is an acknowledged owner fill-in. No fabricated singer result was identified.
- **No new confirmed rule gap.** The [official event overview](https://innovart2027.devpost.com/) and [rules page](https://innovart2027.devpost.com/rules) agree with the package's required Devpost submission and presentation registration by **2 January 2027, 12:00 EST / 22:30 IST**, followed by a live presentation on **3 January EST**. The overview requires a publicly accessible actual outcome and allocates ten minutes including approximately three for Q&A. The source repository is public; live-demo accessibility remains unverified here. No general mandatory sponsor technology or video limit was found. Registration, final presenter details/slot, final media and submission remain owner tasks, not completed actions certified by this review.

**Priority:** repair finding 1, address findings 2–3, then verify the intended laptop/microphone and deployed build. The existing blank validation log does not supply that runtime evidence. No further material defect was verified within this review's access limits.
