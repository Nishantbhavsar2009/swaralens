# SwaraLens — InnovArt 2027 ROUND-4 judge review

Reviewed **2 December 2026**, local HEAD **`72bd09c`**, following `../../AGENTS.md` and `../../CLAUDE.md`. Read `BRIEF.md`, `SPEC.md`, `REVIEW.md`, `REVIEW2.md`, `REVIEW3.md`, `CODEX_CHANGES.md`, `IMPROVEMENTS_2DEC.md`, current source/tests, submission materials and validation log.

**Verdict: 27/40. Better first impression; still insufficient evidence to rank FIRST.** The new demo button and colour key solve a real presentation problem. The original round-3 held-note sampling defect is fixed. However, the main product promise remains untested with a real singer, and a related continuity defect survives in meend analysis. Against a polished arts entry with a convincing human outcome, this currently loses on demonstrated impact and differentiation.

What would make me consider it for first: **a teacher-checked, real-person mistake → visible feedback → correction → saved result, delivered reliably and explained in plain language within three minutes.** The river supplies the visual hook. A person using it successfully must supply the reason to care. This is a competitive standard, not a prediction about an unseen field.

Only `REVIEW4.md` was added. No application or other project file was changed; no commit, push, deployment, registration, submission, dataset download or retraining was performed.

## Evidence and limits

| Check | Round-4 observation |
|---|---|
| Automated suite | **`npm test`: 55 passed, 0 failed, 0 skipped**, about 5.7 seconds. Existing dependencies sufficed; no installation was needed. Includes four new sampling-gap regressions, actual-app functions with mocked platform boundaries, bundled audio pipelines and synthetic accuracy checks. |
| Live URL | **Could not reach or interact with https://swaralens.vercel.app from this environment.** Web fetch reported inaccessible; terminal `curl` failed DNS resolution; browser navigation was blocked by the tool's approval policy. These access failures do **not** establish that the deployment is down. This is a code/materials review, not an independent live-demo pass. |
| Local runtime / browser smoke | Attempted the static server on port 8137: socket binding failed with `PermissionError`. Attempted `node scripts/smoke.mjs https://swaralens.vercel.app`: Chromium aborted at launch with `SIGABRT`/permission errors, before navigation or assertions. No browser or microphone pass is claimed here. |
| Builder's newer evidence | `IMPROVEMENTS_2DEC.md` reports **30/30 local and deployed smoke checks**, four PNG exports, refreshed screenshots and a deployment. That is stronger supplied evidence than existed in round 3. I inspected the current smoke assertions and refreshed home/Bhupali/mobile images; I could not independently repeat the reported run. Its fake microphone is bundled synthetic audio. |
| Public source | The [repository](https://github.com/Nishantbhavsar2009/swaralens) is publicly readable. Fresh raw reads show the [held-note gap guard](https://raw.githubusercontent.com/Nishantbhavsar2009/swaralens/main/js/analysis.js?round4=20261202) and [hero button/legend](https://raw.githubusercontent.com/Nishantbhavsar2009/swaralens/main/index.html?round4=20261202). This verifies public source availability, not the Vercel runtime version. |
| Human/musical evidence | `docs/VALIDATION.md` still explicitly says nothing has been done yet. Owner-device results, teacher review and singer trials are blank. No demonstrated human correction, learning gain or musical endorsement can be credited. |
| Claims/privacy | Current materials disclose synthetic demos/benchmarks, tuning-model limits, basic-scale-only feedback and absence of musician review. Inspected audio processing stays in-browser; demo fetches are local assets. No embedded credential or audio-upload path was identified in the inspected runtime code. This was not a full security/history audit. |

I did not run the generators that rewrite accuracy documentation or demo WAVs, and did not overwrite gallery images. The browser attempt created only a temporary smoke directory outside the project. Passing mocked tests and inspecting supplied screenshots do not prove real-device usability.

## Current per-criterion scores

The four criteria are the [published InnovArt criteria](https://innovart2027.devpost.com/). Integers maintain continuity with prior reviews. The unweighted total is my review indicator; no official weighting or placement probability is implied.

| Criterion | Round 3 /10 | Round 4 /10 | Reason |
|---|---:|---:|---|
| **Impact** | 5 | **5** | A specific between-lessons problem and accessible, private workflow; still no observed singer outcome or teacher check. Potential remains unproven. |
| **Creativity and innovation** | 6 | **6** | Swara-relative pitch, scale lanes and a portable practice image form a coherent combination. Decorative blooms improve finish, but do not establish a distinctive new practice capability or superiority to existing tools. |
| **Execution** | 8 | **8** | The original timestamp-gap fix and stronger supplied smoke evidence deserve credit within this band. A new gap-related glide false positive and untested human audio path keep it below 9. |
| **Presentation** | 7 | **8** | The prominent no-mic button, on-river colour key and refreshed screenshots materially improve comprehension. The presentation still lacks a recorded human result; mobile prioritises many controls ahead of the visual payoff. |
| **Total** | **26/40** | **27/40** | Presentation has advanced; impact evidence has not. |

`IMPROVEMENTS_2DEC.md` estimates 28/40 internally, including a creativity increase. I do not award that extra point: a bloom animation is polish, and the published innovation criterion asks about originality, creative combination or meaningful improvement. The existing combination earns credit; rings alone do not establish a stronger contribution.

## Three-minute judge reaction

This is a walkthrough of supplied screens, code and script, **not observed live interaction**.

- **First 30 seconds:** desktop now has an obvious action. The synthetic disclosure is visible; amber/red can appear within the first ten seconds of playback. This is the strongest opening asset.
- **By 60 seconds:** I understand the example, but ask, “Can someone use this with their own voice?” Another synthetic clip adds less than answering that question.
- **By 120 seconds:** I need to see calibration, the deliberate held Ma and correction to Ga. The current long presentation script does not begin the human section until 1:45 and does not export until 3:15. A three-minute reviewer may leave before the strongest result.
- **At 180 seconds:** I want one actual outcome, one reason to choose this workflow, and one honest limitation. More raga cards, synthetic precision decimals and ornament labels cannot substitute for those answers.

## Remaining or NEW MUST FIX

### F1 — NEW P2: meend analysis still bridges unobserved time

**Location:** `js/analysis.js:46–62`, `isGradualGlide()`.

The new `maxFrameGap: 0.2` check correctly splits held-note runs. The glide validator checks voiced samples, pitch increments and total duration, but never checks adjacent timestamps. It can label a transition continuous despite a large hole in its observations.

Read-only reproduction against the actual module:

```js
import { analyzeFrames } from './js/analysis.js';
import { RAGAS } from './js/ragas.js';
import { slotCents } from './js/swara.js';
const ga = slotCents(4, 0);
const frames = Array.from({ length: 140 }, (_, i) => ({
  t: i / 60 + (i >= 70 ? 0.8 : 0),
  cents: i < 60 ? 0 : i >= 80 ? ga : (i - 60) / 20 * ga,
}));
console.log(analyzeFrames(frames, RAGAS.yaman).meends);
```

**Observed:** one Sa → Ga meend, duration **1.0833 s**, span **386.31 cents**, although consecutive observations inside the transition are **0.8167 s apart**. The uninterrupted control yields one 0.2833 s meend. The existing “gap between two different notes” regression has no intermediate glide samples, so it does not exercise this case.

**Why it matters:** the app can report a measured continuous gesture where continuity was not observed. Background/stalled sampling is a plausible trigger, but that browser scenario was not reproduced here. This is a bounded analysis bug, not evidence that ordinary demos fail.

**Required outcome:** reject a meend if any adjacent observation across its full candidate interval exceeds the documented sampling tolerance. Add this negative beside the normal gradual-glide positive; check gap placement at the start, middle and end. Keep held-note duration and rendered continuity consistent. **Estimate: 30–60 minutes for repair/regressions; browser suspend/resume verification is additional.**

### F2 — REMAINING release gate: prove the human workflow on the intended build

The original **M6 / R5** remains open. The new builder-reported browser pass partially closes the earlier automated-browser gap; it does not establish performance with a human voice, actual mic or Zoom audio routing.

Complete the existing validation log on the presentation laptop/browser/headphones: denied permission → usable fallback; real mic → Set Sa → confirm Hz → allowed phrase → held Ma → stable red → Ga correction; reference → mic; Stop/export the human result three times; rehearse shared computer audio. Record date, build, device, failures and saved output. Include a gap/resume check after F1 is repaired.

This is missing release evidence, **not a verified deployment failure or organizer rule violation**. Do not relabel fake-mic success as real-singer validation. If human testing fails, narrow the presentation to what works and disclose the synthetic fallback.

### Submission gates and claim check

No new disqualifying rule violation or fabricated usage claim was verified. AI assistance is disclosed; no mandatory general sponsor stack or general ban on AI assistance was identified on the inspected [overview](https://innovart2027.devpost.com/) and [rules page](https://innovart2027.devpost.com/rules). Optional sponsor awards require their own eligibility checks; using a coding assistant does not establish sponsor integration.

**Owner must complete all three:** Devpost submission and the Discord-linked presentation-registration form by **2 January 2027, 12:00 EST / 22:30 IST**, then present on **3 January EST** at the assigned slot. The slot is ten minutes including about three minutes Q&A. A public project link must show actual work. Registration, attendance availability and submission are unverified. [Official requirements](https://innovart2027.devpost.com/).

Personal placeholders and final video link remain unfinished handoff items. The package's approximately 2:30 video target is a production choice; no organizer video-duration requirement was found. Keep synthetic benchmark qualifiers beside the numbers, and do not pitch basic-scale adherence as raga recognition or performance quality.

## Prior findings: what is actually closed?

| Finding | Round-4 status |
|---|---|
| Round-3 N1: sparse samples invent held-note duration | **Closed for the reported cases.** Two isolated Ma observations produce zero notes; separated Ma blocks split. Four regressions pass, including ordinary 15/30/60 fps and explicit silence. `drawRiver()` also breaks long timestamp gaps. F1 is a separate remaining glide path. |
| Round-2 source races, unstable held-note HUD, jump-dominated meends | **Remain closed for their specific reproductions.** Relevant actual-app/pipeline tests pass. No regression was identified in this review. |
| Ornament wording, varjit distinction, result denominator/retention limits | **Remain addressed in reviewed source/materials.** No return to the earlier universal musical claims was found. |
| Mobile first actions and automated browser verification | **Improved supplied evidence.** Updated screenshot shows reachable mic/demo actions, and the builder reports passing geometry checks. Yet the river begins roughly 600 px down the 844 px phone screenshot, with its legend/HUD further down. Reachability alone does not make this a strong mobile demonstration. |
| Real voice, teacher feedback and presentation rehearsal | **Still open.** The prepared validation kit is not completed evidence. |

One smaller consistency issue: a red banner can survive into a fresh source session. In the actual-function harness, held Ma → `refreshAnalysis(false)` → `beginSession('play')` leaves the old “Varjit: Ma…” banner visible. `beginSession()` clears analysis but not the banner/timer; it expires after its old 1.8-second timeout. Clear transient alerts when a new session begins. **SHOULD FIX, about 15–30 minutes**, with a source-switch regression; I would not block an otherwise sound submission over this brief stale message alone.

## The five highest-impact improvements to WIN

Ordered by expected competitive value. Effort means focused work, excluding time waiting for volunteers. These are recommendations only; no feature implementation is authorized by this review.

| Rank | Improvement | Concrete finish line | Effort | Scoring payoff |
|---|---|---|---|---|
| **1** | **Produce one credible human-use case, reviewed by a teacher.** | One Hindustani teacher checks the exercise, feedback wording and selected teaching forms; 2–3 volunteers attempt calibration and a correction. Preserve permissioned observations, failures and one real correction clip. Report actual task completion with its denominator, not learning gains or general accuracy. | **3–5 h**, plus scheduling | Largest unresolved **Impact** gap; also gives the presentation an actual result. A rehearsed deliberate error proves operation; a learner independently noticing/correcting one is stronger usefulness evidence. |
| **2** | **Close F1 and verify the complete intended release.** | Sparse-glide negatives pass, the successful glide control remains, stale source alerts clear, and the real-device checklist is completed. Save a labelled fallback clip and inspect three human-session PNG exports; retain the tested build/date. | **2–4 h**, including human rehearsal; variable if mic failures emerge | Protects **Execution** and avoids losing the room to incorrect feedback or audio routing. Existing reported smoke checks provide a starting point. |
| **3** | **Make the three-minute demo about one person's correction.** | Real voice begins by about **0:45**, saved human result appears by **1:45**, and one genuine validation observation plus limits appears before **3:00**. Explain colours before playback; export before changing sources. Rehearse three complete runs with Zoom computer audio. | **2–3 h** after the workflow passes | Raises **Presentation** and makes impact assessable before a judge moves on. One complete story beats a tour of three synthetic clips. |
| **4** | **Reduce first-use choices around the existing Bhupali exercise.** | Put “Try example” and “Use my voice” beside the river with one sentence: “Hold Ma, notice red, return to Ga.” Keep tuning/gate/secondary demos in secondary controls. On mobile, show the main action **and a meaningful part of the river/colour key** immediately; measure that, rather than only whether buttons are reachable. Reuse current handlers; no new analysis engine. | **2–4 h** plus focused visual/browser checks | Improves product clarity and **Presentation**. The desktop hero is good; the phone screenshot still reads as a settings panel before an artwork. |
| **5** | **Rewrite the submission around evidence and a specific distinction.** | First gallery image: an annotated real correction, labelled by source. First paragraph: user, task, observed result, boundary. Add a brief checked comparison with the tools the teacher/student actually uses; explain where this browser workflow helps and what those tools do better. Replace any unfilled evidence claim with “not yet tested.” | **1–2 h** once evidence exists | Makes **Impact** and **Creativity** defensible. Show why someone would choose it; avoid unsupported “first”, “unique”, “AI understands ragas” or superiority claims. |

Do not spend the remaining sprint adding ragas, accounts, an LLM, datasets or a trained model. Those do not answer the current judging objections. If a teacher cannot be scheduled, complete the honest owner-device demonstration and keep the lack of musical review explicit; do not manufacture a validation story.

## Write-up and demo edits

Suggested opening now, without inventing evidence:

> Between lessons, a singer may hear a mistake without knowing where it happened. SwaraLens draws pitch relative to the singer's Sa and highlights held notes outside a selected basic raga scale. A synthetic Bhupali example shows Ma turning red and the line returning to Ga; real-singer and teacher validation remain open. Audio processing stays in the browser, and the retained attempt can be exported for discussion with a teacher.

After validation, replace the final evidence status with the **actual** observed result and sample size. Keep the distinction between a deliberate demonstration and independent learner success.

Suggested three-minute sequence:

| Time | Show / say |
|---|---|
| **0:00–0:15** | “Sa is the singer's home note. Bhupali leaves out Ma. Watch red mark the held Ma, then watch the return to Ga.” Label the first example synthetic. |
| **0:15–0:35** | Play demo 2 once. Point at amber then red while they happen; briefly show the frozen trace. |
| **0:35–1:20** | Start mic, set Sa visibly, perform the prepared held-Ma → Ga correction. Narrate only what actually happens. |
| **1:20–1:45** | Stop and export **that human session**. Point to the mistake and correction on its image. |
| **1:45–2:15** | Give one recorded validation observation, including sample size and a limitation. If none exists, say so; do not imply the presenter is a user study. |
| **2:15–2:40** | Explain why swara-relative lanes, a basic-scale exercise and a shareable image help this practice task. A single audio → pitch → scale → image diagram is enough technical detail. |
| **2:40–3:00** | “This checks sustained pitches against a basic scale, not raga grammar. It uses classical DSP, not a trained AI model.” Close on the observed result and URL. |

Use the remaining live slot for musical context, genuine findings and questions. Synthetic median pitch error belongs in supporting evidence or Q&A, not the central impact claim. If the mic fails, explicitly switch to the labelled fallback; never narrate a recording as live capture.

## Final judge verdict

I would currently consider SwaraLens for a creativity/emerging-talent discussion, but would not put it first on this evidence. The presentation improvement earns a point; it does not resolve the missing human outcome. Repair the small remaining analysis defect, prove one useful practice interaction, and make that result visible before minute two. That would give me a substantially stronger reason to choose it over a prettier visualizer or a broader but unproven arts prototype.
