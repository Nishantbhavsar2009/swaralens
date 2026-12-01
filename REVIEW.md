# SwaraLens — InnovArt 2027 review

Reviewed **1 December 2026** against `../../AGENTS.md`, `../../CLAUDE.md`, `BRIEF.md`, `SPEC.md`, the implementation, tests, supplied screenshots and `SUBMISSION_PACKAGE.md`. This is a review, not an implementation plan approved for building. Only this file was created; no fixes, commits, pushes, registrations or submissions were made.

**Verdict: promising arts demonstration, not yet award-ready.** The strongest feature is an immediately understandable picture of a singing mistake. The weakest point is presenting pitch heuristics as musical understanding. Correct the feedback labels, prove the real microphone workflow, and build the presentation around a student noticing and correcting one mistake. Adding more ragas is lower value.

## Verification and limits

| Check | Result |
|---|---|
| Automated tests | `node --test tests/`: **20 passed, 0 failed**. Includes bundled WAVs and synthesis → pitch → analysis integration. |
| Published accuracy figures | Re-ran `runAccuracy()` directly without rewriting `docs/ACCURACY.md`. Results match: clean median **0.0173 cents**, vibrato median **2.7136**, vibrato p95 **5.7745**; all six conditions matched. These measure the detector on synthetic signals, not real singers or the complete live UI. |
| Additional negative cases | Reproduced false meend detection, slow-oscillation penalty and pending-mic cancellation race described below. These checks did not modify project files. |
| Public source | [GitHub repository](https://github.com/Nishantbhavsar2009/swaralens) is publicly readable and shows an MIT license. |
| Local setup | Dependencies were already present. No install was necessary. `npm start` was attempted but this sandbox blocks socket binding: `PermissionError: [Errno 1] Operation not permitted`. |
| Live site / browser | Attempted the supplied HTTPS URL. Web fetch could not access it; terminal DNS resolution failed; the browser connector required unavailable approval; computer-use browser host was unavailable. A local Playwright launch also aborted under the environment restrictions. **No interactive live-demo pass is claimed. These failures do not establish that the deployment is broken.** |
| Visual assessment | Inspected the existing home, Bhupali, presenter and mobile screenshots. They are builder-provided evidence, not screenshots captured during this review. |
| Secrets / privacy | No hardcoded credentials or audio-upload path found in the reviewed source. Audio processing is local; fetches load demo assets. Runtime network behavior was not independently observed. |

I did not run `npm run accuracy`, `npm run demos`, or the original smoke script because they overwrite documentation, WAVs or `shots/`. The existing smoke script also uses synthetic Yaman audio as its fake microphone; it cannot prove real-microphone performance. `NOTES.md` reports a historical export-download timeout in one of four runs; that remains an unverified reliability concern, not a newly reproduced failure.

## Official criteria and submission readiness

The event now publishes **Impact, Creativity and innovation, Execution, and Presentation**. The “criteria unpublished” statements in the project documents are stale. Its slot is **10 minutes total, approximately 3 for Q&A**; a five-minute talk is acceptable but can use the remaining space deliberately. All three eligibility steps matter: Devpost submission and presentation-form registration by **2 January 2027, 12:00 EST / 22:30 IST**, then the live presentation on **3 January EST**. The provisional kickoff is 10:00 EST / 20:30 IST; use the assigned slot, not the kickoff, as your appointment. [Official event requirements and criteria](https://innovart2027.devpost.com/).

Scores are provisional because live behavior could not be independently exercised. No official weights are assumed.

| Official criterion | Score / 10 | Judge's reasoning |
|---|---:|---|
| Impact | **5** | Clear solo-practice use case, but no real-singer evidence, teacher review or measured learning outcome supports the benefit yet. |
| Creativity and innovation | **6** | Raga overlays, the river and a shareable poster form a coherent combination; pitch tracking and Indian-music practice tools already exist. |
| Execution | **7** | Small, inspectable architecture, real DSP, useful synthetic tests and no account barrier; ornament errors and missing real-device verification reduce confidence. |
| Presentation | **6** | Visual output and fallbacks are promising; the script spends too long explaining vocabulary and omits a required calibration action. Delivery has not been observed. |
| **Unweighted total** | **24 / 40** | Useful readiness indicator, not the organizer's scoring formula or a placement probability. |

Compliance observations:

- Artistic theme fit is strong. No mandatory technology stack or general AI-use restriction was found on the reviewed public pages. AI assistance is disclosed in README, app help and the submission draft. The [rules page](https://innovart2027.devpost.com/rules) is brief; do not infer additional requirements from it.
- `SUBMISSION_PACKAGE.md:63–64` confuses expected project topics with prize categories. Music/teaching/heritage are subject fit, not verified named award tracks. The actual award list includes Creativity, Innovation and Emerging Talent; pursue those through the quality of the work. Sponsor awards need their own verified eligibility; coding with an AI assistant does not establish sponsor-tech use. [Official award list](https://innovart2027.devpost.com/).
- The repository provides public evidence of actual work. The package still has presenter/contact/affiliation placeholders and no uploaded-video URL. Registration, form completion, final submission and attendance are **owner tasks not verified by this review**.
- Keep the 2:30 video target as a production choice; no video-duration rule was found in the inspected public requirements. Do not describe that target as an organizer requirement.

## MUST FIX

### M1 — Ordinary voiced jumps are falsely recognized as meend

**Priority: P1.** `js/analysis.js:93–101` checks voiced continuity, endpoint span and a maximum gap, but never requires gradual movement or a minimum glide duration. At 60 frames/second, 60 frames of exact Sa followed immediately by 60 frames of exact Ga produce **one meend lasting 0.0167 seconds**. There are no intermediate pitches.

This weakens the central technical-depth claim and the reported meend count. Require evidence of a sampled, gradual transition and reject abrupt steps. Add a negative step-transition test alongside the existing positive glide test; a heuristic that only passes examples generated to contain glides is insufficient.

Minimal reproduction from this folder:

```js
import { analyzeFrames } from './js/analysis.js';
import { RAGAS } from './js/ragas.js';
import { slotCents } from './js/swara.js';
const frames = Array.from({ length: 120 }, (_, i) => ({
  t: i / 60, cents: i < 60 ? 0 : slotCents(4, 0),
}));
console.log(analyzeFrames(frames, RAGAS.yaman).meends);
// Current: one 16.7 ms meend. Expected: no meend.
```

### M2 — Fast vibrato is called andolan; slow oscillation is penalized

**Priority: P1 for teaching credibility.** `js/analysis.js:24–35` recognizes only 2.5–9 Hz oscillation, and `js/app.js:254` labels it “Andolan.” A four-second **1 Hz, ±24-cent** oscillation centered on just-intonation komal Re returns `vibrato: null` and **steadiness 43/100**. The app's own Bhairav note describes slow andolan (`js/ragas.js:26`).

The [Ali Akbar Khan Library glossary](https://aliakbarkhanlibrary.com/glossary/) describes andolan as slow oscillation. A frequency-band vibrato detector is not evidence that a raga-specific ornament was executed correctly. The smallest honest fix is to label the present output **“pitch oscillation” / “vibrato estimate”**, qualify the steadiness metric, and remove unvalidated andolan-recognition claims from app and scripts. Teacher-reviewed slow examples are needed before restoring the stronger claim; merely lowering a threshold would not validate ornament quality.

### M3 — Qualify the musical judgments, especially Kafi's “forbidden” notes

**Priority: P1 for accuracy.** `js/ragas.js:63` calls shuddha Ga and shuddha Ni Kafi “varjit slips” without qualification. [Tanarang's Kafi reference](https://tanarang.com/raag-kafi/) explicitly allows occasional use of both. A strict seven-note beginner exercise is defensible; saying those notes are always mistakes in Kafi is not. Keep the core scale, but identify the exercise as strict/basic Kafi and explain the contextual exception. Do not simply add both notes to the allowed set, which would also overgeneralize.

More generally, `varjitKeys()` (`js/ragas.js:87–89`) computes the complement of twelve pitch slots. `ragaAdherence` (`js/analysis.js:118`) is only the fraction of recognized held-note time inside that set. It does not check aroha/avaroha direction, characteristic phrases, emphasis or expression. A performance consisting entirely of Sa gets 100%. Label it **“allowed-note adherence”** and explain its denominator. Distinguish **traditional omitted swaras** from **pitch variants outside this exercise's scale** in the card. The README's limitations are good, but users need that distinction beside the score.

### M4 — Repair the live and video demo instructions before rehearsal

**Priority: P1 for the presentation.** `SUBMISSION_PACKAGE.md:89,114` implies that starting the microphone and holding Sa sets the tonic. It does not: calibration starts only when **Set Sa from voice** is clicked (`js/app.js:346–350`). Starting mic alone leaves the preceding demo's D3 tonic active. Both scripts need the exact button action, a two-second hold and confirmation of the resulting Hz value.

Also fix the demo cues. In demo 2, the synthetic **flat Ga event starts about 4.03 s after playback begins**, then the **Ma event at 5.65 s** (`scripts/make-demos.mjs` plus `phraseEvents`). The current narration names Ma before Ga. Explain the two colors before pressing `2`, then point to amber followed by red; allow for detector/display latency. The entire clip lasts only 10.4 s, not the script's 45-second section. Freeze/export its result or deliberately replay rather than narrating as if it were still singing.

### M5 — Stop does not cancel a pending microphone start

**Priority: P2.** `toggleMic()` awaits `getUserMedia()` without a cancellation/generation guard (`js/app.js:50–58`). In a controlled test of the actual functions with deferred permission resolution, **Start mic → Stop → permission resolves** changes state from stopped back to `running: true, source: 'mic'`, with the returned stream still active. A late permission result can also replace a subsequently started demo session.

Invalidate pending requests when changing/stopping sources, stop tracks from stale responses, and prevent overlapping microphone-start requests. Verify Stop-before-permission-resolution and demo-before-permission-resolution. This is a local capture/state bug; no audio exfiltration was found.

### M6 — Complete a real-device release check; do not equate synthetic tests with readiness

**Priority: presentation release gate, not a proven deployment bug.** The live demo could not be certified here, and `NOTES.md` explicitly says real singers and a real laptop microphone were not tested. Before calling this ready, reproduce on the presentation laptop: fresh-page demo 2, permission denied → demo fallback, real mic → explicit Sa calibration → correct note → deliberate Ma in Bhupali → correction, reference playback → return to mic, and three consecutive PNG exports. Rehearse through Zoom with shared computer audio and the same headphones/microphone intended for 3 January. Keep a locally saved demonstration video and PNG available if the network or audio routing fails.

## Raga-data audit

Notation here matches the code: `S R G m P D N` are shuddha, `r g d n` komal, `M` tivra Ma, `.N` mandra Ni, and `S'` upper Sa. The checks below concern published teaching forms; they do not certify the synthesized reference phrases as authoritative pakad or a musician-approved rendition.

Primary teaching references used are the Tanarang raga pages, which publish the composer's teaching material and bandishes, and Sangeetapriya's named-artist classroom material. These are more useful than treating a Wikipedia summary or an uncited “Bhatkhande school” label as final authority.

| Raga / code | Aroha and avaroha audit | Vadi / samvadi | Varjit / excluded-note audit | Finding |
|---|---|---|---|---|
| **Yaman**, `js/ragas.js:7–19` | Current `.N R G M D N S'` omits Pa. This is a recognized ascending treatment; it should not be called categorically wrong. A Pa-inclusive teaching ascent also exists. Current descent `S' N D P M G R S` is supported. | **G / N** supported. | Tivra Ma and shuddha R/G/D/N are correct for the selected plain-Yaman form; shuddha Ma lies outside it. Distinguish Yaman Kalyan rather than generalizing to every related interpretation. | Clarify the Pa-omitting variant beside the **7/7** label. [Tanarang Yaman](https://tanarang.com/raag-yaman/), [Tanarang's Hindi explanation of reduced ascending Pa](https://tanarang.com/%E0%A4%B0%E0%A4%BE%E0%A4%97-%E0%A4%AF%E0%A4%AE%E0%A4%A8/), [published handbook discussion of the hexatonic ascent](https://books.openbookpublishers.com/10.11647/obp.0313.pdf#page=103). |
| **Bhairav**, `js/ragas.js:20–32` | `S r G m P d N S'` / `S' N d P m G r S`: supported basic forms. | **d / r** supported: komal Dha, komal Re. | Correct seven-note inventory. Outside-scale variants are `R g M D n`; this is not the same as omitting a generic scale degree from a sampurna raga. | Main requested fields pass. The slow-andolan description is consistent with the source; the implementation is the problem. [Tanarang Bhairav](https://tanarang.com/raag-bhairav/). |
| **Bhupali**, `js/ragas.js:33–44` | `S R G P D S'` / `S' D P G R S`: supported basic forms; fuller descents may continue through lower Dha. | **G / D** supported. | **Ma and Ni omitted**, all used swaras shuddha. Rejecting both Ma/Ni variants in this exercise is reasonable. The other rejected komal variants arise from the twelve-slot implementation. | Main requested fields pass. Its identity also depends on phrase/resting-note treatment; the set alone does not distinguish it from Deshkar. [Tanarang Bhoopali](https://tanarang.com/raag-bhoopali/). |
| **Durga**, `js/ragas.js:45–56` | `S R m P D S'` / `S' D P m R S`: supported simple forms. Tanarang also gives a turning descent through `P D m` and lower Dha; that does not make the simple version wrong. | **m / S** supported. **Do not “correct” this pair as an obvious error.** | **Ga and Ni omitted**; used swaras all shuddha. The strict allowed set is correct. | Sangeetapriya's material attributed to Vidushi Shruti Sadolikar agrees with the implemented ascent, descent and pair. The aside “some traditions give Pa as vadi” was **not substantiated by the consulted references**; cite its exact source or remove it. [Artist classroom](https://sangeetapriya.com/raga-study/raga-durga/?post_id=116), [Tanarang Durga](https://tanarang.com/raag-durga/). |
| **Kafi**, `js/ragas.js:57–68` | `S R g m P D n S'` / `S' n D P m g R S`: supported basic forms. | **P / S** supported. | Core komal Ga/Ni inventory is correct. Unqualified rejection of **G / N** is too strong because contextual use is documented. | Fix the wording/model boundary in M3. Also resolve the time-source mismatch: code says **third** night prahar, while Tanarang gives **second, 21:00–00:00**; label a chosen tradition rather than claim universal agreement. [Tanarang Kafi](https://tanarang.com/raag-kafi/). |

The other time descriptions and thaats agree with the cited basic forms. Do not add Pa to Yaman solely to make a test pass, or replace Durga's Ma/Sa pair because another source differs. Pick and cite a coherent teaching convention. `tests/theory.test.mjs:24–46` currently checks internal consistency and selected constants; it does not independently validate cultural/musicological facts, and it does not test the displayed aroha/jati relationship.

For reproducibility, each raga should eventually have a direct source URL, checked date, selected variant and a note explaining any disagreement. README currently names a broad book series without edition/page and a website without per-raga links. That is not enough provenance for “we follow Bhatkhande” to settle a disputed field.

## SHOULD FIX — ordered by likely score gain per hour

| Order | Change | Approximate effort | Why it matters |
|---|---|---|---|
| 1 | Correct stale criteria/prize guidance and rewrite the opening around one mistake and its correction. | 30–60 min | Immediately improves the actual presentation criterion without expanding scope. |
| 2 | Have one Hindustani teacher review the five cards and feedback wording; have two or three singers attempt the core workflow. Record permissioned observations, devices and failures honestly. | 2–4 hours plus scheduling | Addresses the weakest impact/execution evidence. A small documented pilot is useful; it is not proof of learning efficacy. |
| 3 | Rename metrics/ornaments, add the negative tests above, then rehearse the corrected microphone flow. | 2–4 hours | Makes what the audience sees consistent with what the presenter claims. |
| 4 | Make clean loading/active states and stop/pending-source behavior obvious. Avoid depending on hidden status text in presenter mode (`style.css:55`). | 1–2 hours | Reduces awkward silence or repeated clicks during permission/loading failures. |
| 5 | Gate the live “Varjit” chip using the same held-note decision as the alert. | 30–60 min | `js/app.js:250` marks every instantaneous out-of-set nearest pitch as bad, including glide crossings, despite the sustained-note policy used elsewhere. |
| 6 | Fix and recheck the mobile layout; keep desktop as the verified presentation target. | 1–2 hours | Existing `shots/08-mobile.png` visibly overlaps the river with demo controls and hides the primary microphone control. The smoke script takes a screenshot but asserts no mobile layout behavior. This is screenshot evidence, not a newly reproduced phone test. |
| 7 | Make the smoke test portable and let it write artifacts to a temporary/output directory. Document Chromium installation or `CHROME` explicitly. | 30–60 min | `scripts/smoke.mjs:10–15` overwrites committed shots and guesses one macOS Chromium build; `npm install` alone does not supply that browser. |
| 8 | Disclose the history cap or retain/downsample complete sessions. | 30 min for wording; longer for implementation | `js/app.js:177` drops 2,000 frames above 20,000. At 60 fps, retained history is roughly 5–5.5 minutes; faster refresh rates shorten it. Statistics and “whole session” posters silently lose earlier singing. |

Do not spend the remaining build window on more ragas, accounts, an LLM, 22-shruti mode or a teacher dashboard. The highest-value work is evidence, correctness and a rehearsed live result.

## Write-up and video script edits

Suggested wording below is a draft for later editing, not a claim that those files were changed.

- **Inspiration:** “Between lessons, a beginner can hear that something went wrong without knowing where. SwaraLens makes pitch visible relative to their chosen Sa and a selected raga's basic swara set.” This gives a specific user and task without inventing personal musical experience.
- **Novelty:** replace “Tuner apps speak Western note names, not swaras” with “General-purpose tuners often show note names; our focus is a free browser workflow that combines swara-relative pitch, a raga overlay and a shareable practice image.” Indian-music tuning tools already exist: [NaadSadhana's own site](https://www.naadsadhana.com/) demonstrates a tuner following Ahir Bhairav and sargam-labelled keys. Do not claim to have invented this category.
- **What it does:** say “estimates pitch and highlights sustained notes outside the selected basic scale.” Describe fixed just-intonation positions as a model/reference choice, not the definitive pitch of every swara in every performance.
- **Results:** keep the synthetic qualification immediately beside every cents figure. Add a real-device observation only after it exists. “Works first time” is a universal claim the current evidence does not support.
- **Reference feature:** change “sing it back and compare” to “listen, then practise singing it back.” `playReference()` and starting mic both create new sessions; the app does not retain an overlaid reference or compute phrase similarity (`js/app.js:44,66,91`).
- **Closing:** “This is a visual practice mirror for basic notes, not a judge of raga artistry. The next step is musician-reviewed feedback and real-singer testing.” This is more credible than promising a list of unrelated features.

For the 2:30 video: lead with demo 2 and the amber → red result, show an actual corrected microphone note after explicit calibration, then export that same result. A short Yaman contrast is optional. Do not let switching demos erase the session you intend to export. The current recording instructions say presenter mode while asking to show the recent-notes strip; presenter CSS hides it. Toggle `P` off for that shot or use the poster instead. Close the help dialog before the export shot if it was opened.

## Live presentation judgment for 3 January

**Current script: 6/10 on paper.** It has honest synthetic-audio disclosure, a visible result, a privacy story and a fallback. But the audience must learn raga, swara, varjit, meend, cents and andolan before understanding the benefit. The two long synthetic-demo sections postpone proof that a human can use it. There is no demonstrated improvement, and the 32-cent cue is out of order.

Keep a tight five-minute core and use another minute for evidence when available, leaving timing slack and Q&A. A useful revised run of show:

| Time | Action and suggested words |
|---|---|
| 0:00–0:20 | **Start with the problem and result.** “A beginner practising alone may hear a mistake without knowing which note caused it. SwaraLens gives that moment a picture. Watch for amber, then red.” Define a raga briefly as a melodic framework. |
| 0:20–0:45 | **Demo 2.** Press `2`. “This example is synthesized. Amber marks a flat Ga; red marks a held Ma outside Bhupali's basic notes.” Point at the actual events around seconds 4 and 6, then the persistent result. |
| 0:45–1:15 | **Explain only the essentials.** “Sa is the singer's chosen home pitch. These lanes are the selected swaras. This number is pitch offset relative to our tuning model.” Avoid treating “gold” as musical correctness in every context. |
| 1:15–2:15 | **Real voice, one correction.** Select Bhupali, start mic, click **Set Sa from voice**, hold two seconds and confirm the value. Sing a prepared allowed note, deliberately sustain Ma, then return to an allowed note. “That line is my microphone input. Here is the mistake, and here is the correction.” Use this only after a successful real rehearsal. |
| 2:15–2:45 | **Export that session.** “The picture can become a record for discussion with a teacher.” Keep it on screen; do not replace it with another demo first. |
| 2:45–3:30 | **Technical explanation.** Show a prepared simple diagram: audio frame → YIN frequency estimate → cents relative to Sa → basic-scale comparison → river. “The pitch detector runs locally in JavaScript. On our synthetic vibrato benchmark, median error was 2.7 cents; real-voice performance still needs broader validation.” |
| 3:30–4:15 | **Music boundary and one contrast.** “Ragas depend on phrases and expression, not just these lanes. We support five basic teaching forms and do not grade musical authenticity.” Optionally show the Yaman overlay briefly. Avoid claiming reliable ornament recognition before M1/M2 are resolved. |
| 4:15–5:00 | **Evidence and close.** Show real test observations if collected; otherwise state the remaining validation clearly. “No account or audio upload is required. Built with Claude Code and Codex under human direction and review. Try swaralens.vercel.app.” End on the practice result and URL. |
| Optional 5:00–6:00 | One short teacher-reviewed example or genuine pilot finding, if available. Otherwise finish early; do not fill time with roadmap promises. |

Operational details: pre-warming demo 2 changes the active raga and Sa; explicitly reset to the intended starting state. Presenter mode hides the status line, so permission/load errors may not be visible. Use headphones and a tested shared-audio route; a local microphone can work while remote judges hear silence. If capture fails, say “The microphone demonstration is unavailable; this is the same detector processing a bundled synthesized file,” then continue. Keep saved video/PNG fallback available, and never present it as live capture.

Prepare concise Q&A answers:

- **“Is this AI?”** Pitch detection is classical YIN DSP; AI tools assisted development. No trained model performs inference here.
- **“Can it tell whether I sang the raga correctly?”** It checks sustained-note membership and offset, not phrase grammar or authenticity.
- **“How accurate is it on people?”** Give only recorded real-device results, if collected. The published cents table is synthetic.
- **“Why not an existing tuner?”** Emphasize browser access, the chosen overlay and the session picture; acknowledge established Indian-music tools.
- **“Who validated the theory?”** Cite the linked teaching references, explain variants, and state accurately whether a musician has reviewed this version.

## Placement verdict

SwaraLens could plausibly contend for an Emerging Talent or Creativity award after the fixes and a convincing real-voice demonstration, but the reviewed evidence does not support calling it a likely overall winner. Its coherent arts use case, small local implementation and visual clarity are strengths; validated usefulness and musical trust are missing. The biggest improvement is not another feature: it is a teacher-checked explanation and a rehearsed mistake → visible feedback → corrected note, backed by honest real-device evidence. Treat the live presentation as the main product experience, with the submitted package supporting it.
