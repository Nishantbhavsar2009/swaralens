# SwaraLens — InnovArt 2027 round-3 judge review

Reviewed **2 December 2026**, local HEAD **`9421520`**, following `../../AGENTS.md` and `../../CLAUDE.md`. Read `BRIEF.md`, `SPEC.md`, `REVIEW.md`, `REVIEW2.md`, `CODEX_CHANGES.md`, current implementation/tests, presentation package and validation materials.

**Verdict: stronger implementation, still missing proof of usefulness. Score: 26/40, up from 25/40 in round 2.** R1–R4 are genuinely addressed in the reviewed code and wording. The remaining release check is still open, and a new sampling-gap bug can invent held-note duration. The best next investment is a reliable, teacher-checked human correction demonstrated on the actual presentation setup. More features will not supply that evidence.

Only `REVIEW3.md` was added. No application files were modified; no commit, push, deployment, registration, submission, dataset download or retraining was performed.

## Verification and limits

| Check | Observed result |
|---|---|
| Automated suite | `npm test`: **51 passed, 0 failed, 0 skipped**, about 11.1 seconds; round 2 had 28. Includes actual-app functions executed in a VM with mocked platform boundaries, cancellation, HUD state, negative/positive glide cases, bundled WAVs, synthetic pitch accuracy, theory consistency and poster text. Existing dependencies sufficed; no installation was needed. |
| Additional negative test | Read-only inline Node reproduction against the actual `analyzeFrames()` confirms the sampling-gap defect below. No regression file was added. |
| Live demo | **Could not reach or interact with https://swaralens.vercel.app from this environment.** Web fetch reported inaccessible; terminal `curl` failed DNS resolution. The browser connector required approval unavailable under this session's policy. These are access limitations, not proof that the site is down. This is primarily a code/materials review. |
| Local runtime | Attempted the project's Python static-server approach on port 8137; socket binding failed with `PermissionError: Operation not permitted`. No local browser session was available. |
| Browser smoke | `node scripts/smoke.mjs https://swaralens.vercel.app` failed at Chromium launch with `SIGABRT`/permission errors, before navigation or UI assertions. **No round-3 browser, mobile-geometry, PNG-download or microphone pass is claimed.** The script's temporary artifact directory is not evidence of completed screenshots. |
| Public source | The repository is publicly readable. Initial unqualified web reads returned older source; fresh query URLs returned the current HUD import, demo cancellation guards and corrected README wording. This supports public availability of the inspected changes, not which build Vercel serves. [Public app source](https://raw.githubusercontent.com/Nishantbhavsar2009/swaralens/main/js/app.js?round3=20261202), [README](https://raw.githubusercontent.com/Nishantbhavsar2009/swaralens/main/README.md?round3=20261202). |
| Human evidence | `docs/VALIDATION.md` explicitly says nothing has been done yet; owner device results, teacher feedback and singer trials are blank. `CODEX_CHANGES.md` accurately leaves these open. A prepared checklist does not establish successful use. |
| Privacy/claims | Inspected application audio paths remain local; reviewed fetches load local demo assets. Synthetic audio and benchmark limits are disclosed. No embedded credential or audio-upload path was identified in inspected runtime code. This is not a full history/security audit. |

The passing tests provide useful implementation evidence. VM DOM mocks do not establish layout, real Web Audio timing, microphone quality, download success or teaching value. Existing gallery screenshots predate this completion pass and are not a fresh verification of it. I did not run the file-writing accuracy/demo generators or regenerate gallery assets.

## Updated scores against the official criteria

Same integer scale and four criteria as round 2. Scores assess the reviewed local implementation and prepared materials; live delivery remains unobserved. The total is an unweighted reviewer indicator, not an official formula or placement probability. [Official judging criteria](https://innovart2027.devpost.com/).

| Criterion | Round 2 /10 | Round 3 /10 | Change | Judge's reasoning |
|---|---:|---:|---:|---|
| Impact | 5 | **5** | 0 | The practice problem is concrete, but no singer has demonstrably used the feedback to correct a mistake and no teacher has reviewed it. Potential benefit remains an assumption. |
| Creativity and innovation | 6 | **6** | 0 | The swara river, basic-scale overlay and shareable result make a coherent arts tool. Correctness and disclosure improvements do not establish additional originality over existing music-practice tools. |
| Execution | 7 | **8** | +1 | The two round-2 state bugs now have substantive fixes and actual-function regressions; glide rejection and result disclosures are stronger. The new timestamp-gap defect and missing browser/device verification keep this below 9. |
| Presentation | 7 | **7** | 0 | Scripts now explain colors before playback and preserve the human result before switching sources. Those are real improvements within this score band; a recorded correction, refreshed visuals and observed delivery are still missing. |
| **Unweighted total** | **25/40** | **26/40** | **+1** | Better code readiness; human and deployed evidence have not advanced. |

## Which round-2 items are truly fixed?

“Fixed” means verified within the stated evidence boundary, not certified in the deployed demo.

| Round-2 item | Round-3 status | Evidence / remaining boundary |
|---|---|---|
| **R1 — late demo download overrides Stop/new input** | **Fixed in code and controlled tests** | `js/app.js:92–108` supersedes older starts and checks the shared generation after the manifest, WAV download and decode, before Sa/raga/session changes. Tests cover Stop/Clear at all three stages, older success, stale failure and mic/reference taking over. Original pending-mic cleanup also still passes. Cold-connection browser execution remains unobserved. |
| **R2 — held Ma flickers back to “not held yet”** | **Fixed in code and controlled tests** | `js/hud.js` retains a held-slip classification only while the same swara continues; silence/pitch changes invalidate it. `refreshAnalysis(true)` refreshes `S.tail`; tonic changes clear raw cents history. Actual-app tests verify Ma across intervening frames, Ga correction, silence, short passing Ma, Clear, new source and raga/tonic/tuning changes. Browser visual behavior is not independently observed. |
| **R3 — jump plus settling still counted as meend; incorrect span** | **Fixed for the reported cases** | `js/analysis.js:45–61` rejects transitions dominated by a single step, capped at 35% of the selected tuning's endpoint span. Original jump-plus-settling and two-jump negative tests pass; gradual positives remain detected. Line 124 uses tuning-specific cents for span. This closes the reported false positives, not all possible ornament errors or musician validation. |
| **R4 — contradictory ornament/steadiness/false-alarm claims** | **Fixed in current local materials** | README and `SUBMISSION_PACKAGE.md` distinguish fast/slow oscillation estimates from ornament quality; steadiness excludes detected oscillation. Glide false-alarm guarantees are replaced by heuristic limits. Accuracy figures stay explicitly synthetic. Fresh public README fetch also reflects the corrected opening. |
| **R5 / original M6 — prove actual human/presentation workflow** | **Still open** | No dated device record, real-singer correction, Zoom audio rehearsal or final fallback recording is supplied. Tests and scripts cannot close this. See release gate below. |

Round-2 SHOULD FIX follow-through:

- **Presentation timing and export order: fixed in both scripts.** Explain amber/red before the roughly ten-second clip; Start mic → Set Sa → hold → confirm Hz; Stop and export the human result before changing sources.
- **Mobile entry actions and presenter specificity: addressed in CSS, not browser-verified.** `style.css:60–68` puts controls/status ahead of the river and explicitly makes `body.presenter main` one column. The smoke script checks both modes at 390×844. Added assertions are not passing evidence until executed.
- **Varjit versus outside-scale labels: fixed in code.** `slipWord(slot)` uses the actual note. Regressions distinguish omitted Ma from komal Re in Bhupali and shuddha Ma in Yaman; sampurna omission data is consistent.
- **Durga provenance typo: fixed in the document.** The link now uses `/raga-study/`; no new musical inventory or tradition was invented to resolve the earlier concern.
- **Result limits: fixed in generated text/code.** Session text and poster carry the held-note denominator, retention boundary and model limits; the poster includes retained duration and excludes oscillation from steadiness. The poster test inspects drawing calls, not a rendered PNG's legibility.
- **Smoke coverage: substantially improved, execution still open.** Cancellation and HUD assertions are present, and repeated export checks inspect saved PNG signatures/dimensions rather than asserting success unconditionally. Gallery refresh, physical devices and browser execution remain undone.

Original M1–M5 are therefore closed for their specific reported reproductions and wording problems. Original M6 remains open. Neither this closure nor the passing tests makes the musical heuristics universally correct.

## Remaining or NEW MUST FIX

### N1 — NEW P2: unobserved time becomes a held note

**Location:** `js/analysis.js:80–85`, especially the unconditional same-label continuation at line 81; sampling in `js/app.js:210–224`.

The run builder checks `gapTol` when a label changes, but extends a run with the same swara without checking the timestamp gap. It can therefore classify a held mistake from two isolated observations:

```js
import { analyzeFrames } from './js/analysis.js';
import { RAGAS } from './js/ragas.js';
import { slotCents } from './js/swara.js';

const ma = slotCents(5, 0);
const a = analyzeFrames([
  { t: 0, cents: ma },
  { t: 2, cents: ma },
], RAGAS.bhupali);
console.log(a.notes.length, a.slips.length, a.noteTime, a.voicedTime);
// Observed: 1, 1, 2, 0.1
```

A less minimal reproduction uses 30 Ma frames at `i/60`, then 30 at `2.5+i/60`: one **2.983-second** note is reported. Filling the missing interval with explicit null frames correctly produces two notes totaling **0.967 seconds**. **Normally sampled silence works; the defect concerns missing samples.**

This matters because the app samples in `requestAnimationFrame()` using elapsed wall-clock timestamps. Background tabs commonly pause those callbacks; a long stall can also leave a gap. A resumed same-note observation can consequently inflate held-note duration and scale statistics. The algorithm failure is reproduced; the actual browser suspension scenario is inferred, not tested here. [Browser callback behavior](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame).

**Required outcome:** split runs across unobserved timestamp gaps before applying hold, slope and oscillation analysis. Use a documented tolerance suitable for supported sampling rates; do not infer a continuous hold through seconds without samples. Ensure the river also does not visually imply measured continuity across the gap. Add sparse-timestamp negatives alongside ordinary 30/60 fps positives and explicit-silence cases; verify suspend/resume in a permitted browser. This is a bounded correctness repair, not a reason to rebuild the DSP stack.

### R5 — REMAINING release gate: verify the version judges will actually use

**This is missing evidence, not a verified deployment failure or rule violation.** Complete `docs/VALIDATION.md` against the intended release on the actual laptop/browser/mic/headphones:

1. Fresh page → demo 2 → amber Ga then red Ma; denied mic permission → usable demo fallback.
2. Real microphone → explicit Sa calibration and Hz confirmation → prepared allowed phrase → held Ma → stable red → corrected Ga/green.
3. Reference playback → return to microphone; Stop/Clear during loading; suspend/resume without invented note duration after N1 is repaired.
4. Stop → export that human correction three consecutive times; inspect the saved PNGs and their text. Check mobile normal/presenter geometry and refresh screenshots from the tested version.
5. Rehearse screen share with computer audio through Zoom; retain a labelled fallback recording and PNG. Record date, build, device, browser and failures honestly.

Use synthetic fallback disclosure if the human workflow fails. Do not describe this review, fake-mic tests, source availability or a prepared script as a live-demo pass. No additional P1 defect, fabricated usage metric or new disqualifying rule breach was verified in the reviewed scope.

## Rule and submission readiness

The arts use case fits the published topics. AI assistance is disclosed. No mandatory general sponsor stack or general AI-use prohibition was identified on the inspected pages; optional sponsor-prize eligibility must be verified separately. The sparse [rules page](https://innovart2027.devpost.com/rules) does not establish extra requirements.

The official overview still requires **all three**: Devpost submission and presentation-registration form by **2 January 2027, 12:00 EST / 22:30 IST**, then an online presentation on **3 January EST** at the assigned slot. The slot is ten minutes including approximately three minutes Q&A. A publicly accessible link must show actual work. [Official requirements](https://innovart2027.devpost.com/).

Owner registration, form submission, attendance availability and personal placeholders remain unverified. There is no final uploaded-video link in the package; finish it for the planned handoff, but do not mislabel the self-imposed 2:30 target as an organizer limit. No organizer video-length requirement was found in the inspected pages. Do not assume a public repository proves that the revised UI is deployed.

## Top 3 changes most likely to win

| Rank | Change | Concrete finish line | Why it raises the entry |
|---|---|---|---|
| **1** | **Obtain one teacher review and 2–3 honest singer trials.** | Permissioned, dated observations; actual teacher corrections to the wording/cards; whether singers could calibrate and identify/correct a held mistake; device/room and failures recorded. Include one consented correction recording. | Impact is still 5 because the intended benefit is unobserved. Small credible evidence beats another synthetic precision table. Do not claim learning gains from a short trial. |
| **2** | **Close N1, then verify the actual release end to end.** | Sparse-gap regressions pass; browser smoke runs successfully; real mic, denial fallback, stable feedback, suspend/resume, three exports and both mobile modes are observed on the intended build. | Turns improved source code into a demonstrable outcome. Reliability matters more than adding ragas or another analysis label. |
| **3** | **Make a rehearsed human mistake → correction → exported result the presentation's centerpiece.** | Explain colors, show the short synthetic example, calibrate visibly, perform the human correction, Stop/export it, show the result and state limits. Rehearse audio routing and Q&A; save clearly labelled fallbacks and fresh gallery/video assets. | Gives judges a memorable result they can assess. The current scripts are ready to support this; an unperformed script earns less than an observed result. |

Suggested result wording after a real successful trial: **“In this basic Bhupali exercise, a held Ma was flagged; the singer returned to Ga, and this image preserves that attempt.”** Until observed, say **“The synthetic example demonstrates the feedback; real-singer validation remains open.”** Retain the explicit limits on scale membership, tuning references and ornament estimates.

## Placement verdict

SwaraLens is a credible arts prototype and a plausible Creativity or Emerging Talent contender, but the evidence does not justify calling it a likely winner. Round 3 earns an execution increase because the earlier fixes are real. It does not earn an impact increase because no human outcome has been demonstrated. Repair the sampling-gap error, verify the release, and spend the remaining effort on a teacher-checked, rehearsed correction with an exported result. That is the strongest route from an attractive technical demo to a persuasive entry.
