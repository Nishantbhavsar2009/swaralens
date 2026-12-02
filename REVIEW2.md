# SwaraLens — InnovArt 2027 re-review

Reviewed **1 December 2026**, after the fixes, against `../../AGENTS.md`, `../../CLAUDE.md`, `BRIEF.md`, `SPEC.md`, the previous `REVIEW.md`, current source at local HEAD `70ce6fa`, tests, existing screenshots and `SUBMISSION_PACKAGE.md`.

**Verdict: improved, but not ready to call award-ready. Updated score: 25/40, previously 24/40.** The fixes materially improve honesty, source provenance and microphone cancellation. However, the held-note feedback now loses its classification between analysis updates, demo downloads can override Stop or a newer demo, and the glide detector still accepts a mostly abrupt jump. Most importantly, a real singer's successful practice workflow remains unverified. These are more valuable to resolve than expanding the feature list.

Only `REVIEW2.md` was added. No application files were changed, no commit/push/deployment/submission was performed, and no datasets were downloaded or models trained.

## Verification and limits

| Check | This review's evidence |
|---|---|
| Existing automated suite | `npm test`: **28 passed, 0 failed**, up from 20 in the previous review. Includes the bundled WAVs, synthesis → detector → analysis pipeline, new abrupt-step/zigzag and slow-oscillation regressions, scale-data checks and microphone-guard tests. Dependencies were already installed; no installation was needed. |
| Additional negative checks | Ran read-only inline Node experiments against the actual analysis module and actual app functions in a VM with mocked DOM/audio/permission/network timing. Reproduced the demo-loading race, held-note feedback reset and residual meend false positive below. These are deterministic source-level reproductions, **not browser or real-audio observations**. |
| Original microphone race | Actual `toggleMic()`/`stopSource()` functions with deferred permission: Stop left `running:false, source:null` and stopped the late stream; starting a demo before permission resolved left `source:'play'` and stopped the late mic stream. The original M5 cases pass in this controlled harness. |
| Original slow-oscillation example | Four seconds of 1 Hz, ±24-cent movement around komal Re now returns `kind:'slow'`, rate about **0.879 Hz**, and `steadiness:null`. The earlier 43/100 penalty is gone. Rate remains a rough estimate, not a validated musical judgment. |
| Accuracy evidence | The passing suite reruns the synthetic accuracy harness and checks thresholds. It does not validate real singers. I did not run the documentation-writing `npm run accuracy` or regenerate WAVs. |
| Local runtime | `npm start` fails here because the sandbox forbids socket binding (`PermissionError: Operation not permitted`). This is an environment limitation. |
| Live URL and smoke test | Attempted [the live demo](https://swaralens.vercel.app), its app script and a fresh query URL. Web fetch could not access them; terminal DNS resolution failed; the computer-use browser host was unavailable. `node scripts/smoke.mjs https://swaralens.vercel.app` aborted at Chromium launch with `SIGABRT`, before any UI assertions. **No independent deployed-demo, download or real-microphone pass is claimed. These failures do not establish that the site is down.** |
| Public source | The [repository](https://github.com/Nishantbhavsar2009/swaralens) is public and MIT licensed. Direct reads of the [current raw app](https://raw.githubusercontent.com/Nishantbhavsar2009/swaralens/main/js/app.js) and [README](https://raw.githubusercontent.com/Nishantbhavsar2009/swaralens/main/README.md) show the revised guard and wording. The repository landing-page rendering initially showed older text; that is insufficient evidence of an unpushed fix. Public source does not prove which version Vercel serves. |
| Visual evidence | Inspected existing `shots/08-mobile.png`, `shots/04-session-poster.png` and `shots/05-presenter.png`. The mobile river no longer visibly overlaps controls, poster terminology is updated, and presenter status is visible. These are builder-produced artifacts, not captures from this review. |
| Privacy/security scope | Reviewed source still processes audio locally; the inspected fetches load demo assets. No embedded credential or audio-upload path was found in the reviewed application code. Runtime network behavior and full repository history were not independently audited. |

`NOTES.md` reports successful builder smoke checks, but still explicitly leaves real mic/voice testing, teacher review and a pilot open. A checklist and a passing fake-mic test do not close those gaps.

## Updated official-criterion scores

Scores use the same four criteria and integer scale as `REVIEW.md`. They assess the reviewed implementation and presentation materials; live delivery remains unobserved. No official weighting or placement probability is implied. [Official criteria](https://innovart2027.devpost.com/).

| Criterion | Previous /10 | Now /10 | Change | Reason |
|---|---:|---:|---:|---|
| Impact | 5 | **5** | 0 | The solo-practice problem is clearer, but there is still no real-singer observation, teacher feedback or demonstrated successful correction to support usefulness. |
| Creativity and innovation | 6 | **6** | 0 | The river, basic-raga overlay and session picture remain a coherent combination; correctness fixes and more careful claims do not establish additional originality. |
| Execution | 7 | **7** | 0 | Eight additional passing tests and a working mic guard deserve credit. New feedback-state and demo-loading findings, residual glide misclassification and unverified live behavior prevent an increase. |
| Presentation | 6 | **7** | +1 | The package now opens with a concrete mistake, explicitly calibrates Sa, orders amber before red, explains limits and includes useful Q&A/fallbacks. Timing and an actual human correction still need rehearsal. |
| **Unweighted total** | **24/40** | **25/40** | **+1** | Readiness estimate, not the organizer's scoring formula. |

## Which previous MUST FIX items are truly fixed?

“Fixed” below means verified in the reviewed code/materials, not certified on the deployed site.

| Previous item | Status | Evidence and remaining boundary |
|---|---|---|
| **M1: ordinary voiced jumps counted as meend** | **Original reproduction fixed; broader gradualness claim only partly fixed** | Exact Sa → Ga steps at 30/60 fps, a single intermediate frame and the included zigzag case are now rejected. Positive gradual-glide tests still pass. A large instantaneous jump followed by a short settling ramp still passes: see R3. |
| **M2: fast vibrato called andolan; slow oscillation penalized** | **Core code fixed; one submission claim remains** | `vibrato()` now distinguishes slow/fast bands and excludes detected oscillation from steadiness scoring. The HUD says “Vibrato” or qualified “andolan-like”; README describes an estimate. `SUBMISSION_PACKAGE.md:39` still equates “vibrato (andolan)”: see R4. No teacher validation was added. |
| **M3: musical judgments and Kafi exclusions overstated** | **Main requested corrections fixed** | Kafi is explicitly a strict/basic exercise and acknowledges contextual shuddha Ga/Ni; adherence is renamed and its held-note denominator is explained in the UI tooltip. Cards separate omitted swaras from outside-scale variants. The poster also says “Allowed-note adherence.” Yaman's ascent variant, Kafi's sourced time and Durga's unsupported Pa aside are addressed; per-raga URLs now exist. Minor consistency issues remain under SHOULD FIX. |
| **M4: incorrect calibration action and demo cues** | **Instructions fixed; presentation timing still needs cleanup** | Both scripts explicitly click **Set Sa from voice**, hold for two seconds and confirm Hz. Demo 2 cues correctly name flat Ga before Ma and acknowledge its ~10-second duration. The live run-of-show still starts playback before the row that says to point at its events; see presentation edits. |
| **M5: Stop fails to cancel a pending mic start** | **Fixed for the original cases** | Generation invalidation, stale-track stopping and pending-request handling are present, with guard tests and controlled actual-function checks passing. This fix does not cover pending demo downloads: R1 is a related, separate remaining source-start race. |
| **M6: real-device release check** | **Open** | The package now contains the right checklist, but the reviewed materials still provide no completed real-voice/device/Zoom/export evidence. See R5. |

The previous SHOULD FIX list also received real work: published criteria/prize guidance is corrected; presenter status is no longer hidden; smoke artifacts default to a temporary directory and browser setup is documented; mobile flow CSS and an overlap assertion were added; and the 36,000-frame history cap is disclosed. The held-note chip change introduced R2, so that item cannot be marked successfully closed. Teacher review and singer trials remain undone.

For the theory changes, I re-opened the teaching references: the Kafi qualification agrees with [Tanarang Kafi](https://tanarang.com/raag-kafi/); the retained Durga Ma/Sa pair and basic ascent/descent agree with [Sangeetapriya's named-artist classroom material](https://sangeetapriya.com/raga-study/raga-durga/?post_id=116). The basic inventories and pairs remain consistent with [Yaman](https://tanarang.com/raag-yaman/), [Bhairav](https://tanarang.com/raag-bhairav/), [Bhoopali](https://tanarang.com/raag-bhoopali/) and [Durga](https://tanarang.com/raag-durga/) teaching pages. This does not certify the app's invented reference phrases as authoritative pakad.

## Remaining or NEW MUST FIX

### R1 — NEW: a pending demo can restart after Stop and overwrite newer input

**P1 — demo reliability.** `js/app.js:91–101` awaits the manifest, WAV fetch and audio decode without an invalidation token. `stopSource()` cancels only the mic guard. After loading, `playDemo()` unconditionally changes Sa/raga and starts a fresh session, clearing its frames.

Controlled reproduction using actual functions with deferred fetch responses:

```text
playDemo(A) → Stop
  running:false, source:null
resolve A's download
  running:true, source:'play'       ← Stop is undone

playDemo(A) → playDemo(B)
resolve B first
  raga:'bhupali', sa:220
resolve A later
  raga:'yaman', sa:146.83           ← older click wins
```

The same late `playBuffer()` path can stop a mic/reference session started while the download was pending. On a cold connection, this can erase the real-voice result the presenter intends to export.

**Required outcome:** one source-start generation policy covering manifest wait, fetch and decode as well as mic permission. Stop, Clear and a newer source choice must invalidate older starts before any tonic/raga/session mutation. Test delayed-manifest and delayed-decode cancellation as well as out-of-order downloads. The existing smoke test covers late mic permission, not these cases.

### R2 — NEW regression: a held wrong note becomes “not held yet” on each new frame

**P1 — central feedback behavior.** `pushFrame()` initializes every frame with `st:'neutral'` (`js/app.js:185–193`). `provisional()` sets only `st0`. The new red HUD and chip checks read `head.st` (`js/app.js:255,267`), while `refreshAnalysis(false)` only runs roughly every 100 ms (`js/app.js:226`). Most new head frames therefore have no held-note classification yet, even during an uninterrupted established note.

Controlled actual-function reproduction, with Bhupali selected and one second of exact Ma:

```text
push 61 frames of Ma → refreshAnalysis(false) → render
  bigSwara: 'bigSwara slip'
  chip: 'Varjit in Bhupali (Bhoop)'

push the next identical Ma frame → render, before the next analysis
  bigSwara: 'bigSwara '
  chip: 'Passing / not held yet'
```

**Implication:** at normal animation rates, sustained red feedback can flash for an analysis frame then disappear on subsequent frames. The historical river and banner can still be red, producing contradictory feedback. This is a source-level reproduction; its visual severity needs a browser check.

**Required outcome:** retain a valid current held-note decision across intervening frames, then invalidate it when pitch/source/raga/tonic changes or voicing stops. Do not restore instantaneous outside-scale alarms. Verify a sustained Ma stays classified after crossing the hold threshold, while a genuine short passing tone never becomes a slip. Also verify the allowed-note HUD after correction.

### R3 — REMAINING M1: sample count and direction do not prove a gradual glide

**P2 — ornament credibility.** `isGradualGlide()` (`js/analysis.js:45–60`) checks intermediate-frame count, elapsed time and directional agreement, but not how much of the movement occurs in one jump. This input still returns one meend:

```js
import { analyzeFrames } from './js/analysis.js';
import { RAGAS } from './js/ragas.js';
import { slotCents } from './js/swara.js';
const cents = [
  ...Array(60).fill(0),
  300, 310, 320, 330,
  ...Array(60).fill(slotCents(4, 0)),
];
const frames = cents.map((c, i) => ({ t: i / 60, cents: c }));
console.log(analyzeFrames(frames, RAGAS.yaman).meends);
// One meend, duration 0.0833 s; 300 of the 386 cents happened in one frame.
```

About 78% of this transition is an abrupt jump followed by settling. The exact-step regression is fixed, but “sampled, gradual” remains too strong for the detector's acceptance rule.

**Required outcome:** reject transitions dominated by a discontinuity, with tolerances chosen for frame spacing and tracking noise; preserve the existing positive glide tests. Alternatively, present the output explicitly as a candidate transition estimate and narrow the meend claim. Add this negative case before calling M1 fully closed. The reported `span` also uses semitone-slot distance rather than the selected tuning's actual cents (`js/analysis.js:123`); correct that before displaying it as a measured cents span.

### R4 — REMAINING M2 / claims: remove contradictory ornament and scoring wording

**P2 — submission accuracy; small edit.** `SUBMISSION_PACKAGE.md:39` still says the analysis “detects ... vibrato (andolan).” That undoes the otherwise careful distinction introduced by the fix. Use **“estimates fast or slow pitch oscillation; it does not assess raga-specific ornament quality.”**

`README.md:5` also promises that **every** note receives a steadiness score, although detected oscillations deliberately return `steadiness:null`. Say **“reports intonation, with steadiness for non-oscillating held notes.”** Keep the synthetic qualifier beside all accuracy figures. Avoid promising that glides can never cause false alarms (`README.md:20`); the threshold is a heuristic, not a guarantee for all slow or expressive movement.

These are residual wording errors, not evidence of fabricated users or metrics. No such fabrication was found in the reviewed materials.

### R5 — STILL OPEN M6: prove the human workflow on the actual presentation setup

**Release gate, not a reproduced deployment failure.** A real microphone result is still absent, and this environment cannot independently certify the live demo. Complete the existing owner checklist and retain a dated record of browser/device, mic/headphones, observed behavior and failures. Minimum evidence:

- Fresh live page → demo 2 → amber Ga then red Ma; denied mic permission → working demo fallback.
- Real mic → explicit Sa calibration and Hz confirmation → prepared allowed phrase → held Ma in Bhupali → correction back to Ga.
- Reference playback → return to mic; Stop/Clear while demo loading; three consecutive PNG exports.
- One rehearsal through Zoom with shared computer audio, plus a saved local video and PNG fallback.

Do not report fake-mic success as real-singer testing or rename synthetic pitch-error figures as real-world accuracy. This check can establish usability on the tested setup; it cannot establish general learning efficacy.

## Rule and submission readiness

No newly verified disqualifying rule violation was found. Artistic fit is strong; the public source and functioning implementation provide evidence of actual work. AI assistance is disclosed, and no mandatory sponsor stack was found on the inspected public pages. [Event overview](https://innovart2027.devpost.com/), [rules](https://innovart2027.devpost.com/rules).

The package now correctly identifies **Impact, Creativity and innovation, Execution, Presentation**, distinguishes award names from topic examples, and allows a **10-minute slot including about three minutes of Q&A**. The mandatory Devpost submission and presentation-registration form are both due **2 January 2027, 12:00 EST / 22:30 IST**; the live presentation is **3 January EST**, at the assigned slot. These remain owner actions, not completed steps verified here. [Official requirements](https://innovart2027.devpost.com/).

Presenter/contact/affiliation placeholders and the missing uploaded-video link remain handoff tasks. I found no organizer video-duration requirement on the inspected pages; the 2:30 target is correctly described as a production choice. Do not claim sponsor-award eligibility from use of an AI coding assistant alone.

## Top 3 changes most likely to move this into the winners

| Rank | Change | Concrete finish line | Why it moves the score |
|---|---|---|---|
| **1** | **Collect a small, honest teacher-and-singer validation example.** Ask one Hindustani teacher to review the feedback/teaching cards and have two or three singers attempt the basic workflow. | Dated, permissioned observations; device/room details; the teacher's actual corrections; one recorded attempt showing mistake → feedback → correction. Report failures and task completion, not invented accuracy or learning gains. | Impact is still the weakest evidence. A believable instance of usefulness is more persuasive than more synthetic precision or more ragas. Scheduling dominates the effort. |
| **2** | **Make source switching and held-note feedback dependable; close R1–R4.** | Regression checks pass for late downloads/decode, Stop/Clear/new-source ordering, stable held-Ma classification and jump-with-settling rejection; then perform R5 on the live build. | Execution is otherwise held at 7. A polished performance cannot compensate for the demo unexpectedly replacing a session or calling a sustained mistake “not held yet.” Likely a focused half-day, subject to debugging. |
| **3** | **Rehearse one human correction as the presentation's central result.** | Open with the two demo colors, calibrate visibly, sing one deliberate mistake and correction, then export **that human session**. Have the fallback clip ready and labelled synthetic. Time the actual clicks/narration against the 10-second clip. | Improves clarity and memorability while making the impact claim assessable. Current scripts still devote space to switching synthetic examples instead of proving a person's outcome. |

Do not add accounts, an LLM, more ragas, a dashboard or a new trained model. None addresses the current score bottlenecks.

## SHOULD FIX and presentation edits

1. **Keep the color explanation before the short clip starts.** The live script presses `2` immediately in its 0:00–0:30 row, then says to point at the live amber/red events in the 0:30–1:15 row. The clip has already finished. Explain the colors first, play once, point at ~4/~6 seconds, then discuss the frozen result. A practical opening: “A student practising alone can hear a mistake without knowing where it happened. Watch the amber note, then the red one. This first example is synthesized.”
2. **Preserve the real correction for export.** The short video currently switches to demo 3 at 1:55 before exporting. That is honest, but sacrifices the strongest evidence. Export the human session first; use the Bhairav example only afterward if it adds a specific point. Keep the current calibration steps, limits and Q&A.
3. **Mobile is less broken, but still slow to start.** The existing 390×844 screenshot shows the river and only the beginning of the HUD; mic/demo controls are below the cards. Put a primary demo/mic action near the first screen. Check mobile presenter mode separately: `body.presenter main` has higher selector specificity than the media-query `main`, so the fixed 420px sidebar can defeat the one-column mobile layout (`style.css:56,60`). This is a source-level concern, not a reproduced phone test.
4. **Make “outside scale” and “omitted” consistent throughout.** The cards distinguish them, but the banner/chip choose “Varjit” for *every* excluded variant whenever `raga.omitted.length` is nonzero (`js/app.js:172,267`). For example, komal Re in Bhupali gets the same label as omitted Ma. Choose the label based on the actual note, or use “Outside basic scale” universally. Reconsider calling Yaman's shuddha-Ma variant an omitted degree while displaying sampurna; the core note inventory should stay unchanged.
5. **Repair the new provenance link typo.** `docs/RAGA_SOURCES.md` links Durga to `/raag-study/`; that URL was inaccessible here. The [working classroom page](https://sangeetapriya.com/raga-study/raga-durga/?post_id=116) uses `/raga-study/`. Keep the dated variant notes; they are a useful improvement.
6. **Put model/retention limits in the user's result.** The adherence denominator is currently a hover tooltip and the frame cap is only explained in README. A short visible note in Session and on the poster would travel with the exported image. At 120 fps, 36,000 frames cover about five minutes, so retain the frame-rate qualification rather than promising a fixed ten-minute history.
7. **Extend smoke coverage where this review found gaps.** The revised script's temporary output and mobile-overlap assertion are useful. It still cannot prove stable per-frame HUD semantics, cold-load cancellation, real mic usability or repeated-export reliability. Add targeted assertions for those behaviors rather than treating “no page errors” as functional coverage. Refresh gallery artifacts after those checks; do not use screenshots as evidence of an unperformed live pass.

## Placement verdict

SwaraLens remains a plausible Emerging Talent or Creativity contender, but the current evidence does not justify calling it a likely winner. The strongest improvements are honest musical boundaries, corrected demo instructions and a working mic-permission guard. The remaining gap is dependable feedback used successfully by a real person. Close the specific state bugs, obtain one teacher-checked human example, and make that correction the centerpiece of a rehearsed presentation. That is the clearest path to a substantially stronger entry.
