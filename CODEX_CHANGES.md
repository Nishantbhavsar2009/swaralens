# SwaraLens local review completion — 2 December 2026

Completed the remaining local code/docs work from REVIEW.md and REVIEW2.md, ordered by likely score gain per hour. Read the hard rules in ../../CLAUDE.md and ../../AGENTS.md and the local reviews/NOTES before editing. The pre-existing Round 2 implementation was already present and the baseline suite passed **33 tests**; this report distinguishes that work from changes made now.

## Changes made and why

| Priority | Review items | Work completed now |
|---|---|---|
| 1 | R4; presentation edits; top-three presentation result | Removed residual every-note steadiness and unlimited whole-session claims; described tuning as a reference model and references as original illustrations, without phrase comparison. Sharpened the Bhupali mistake → feedback → correction opening. Both scripts now explicitly **Stop → export the human result before switching sources**, explain colors before the short clip, and label fallback audio synthetic. Corrected SPEC's old suggestion that the clean Yaman demo contains a slip. |
| 2 | R1/R2; top-three reliability work; clean source states | Added actual-app-function tests for Stop/Clear during delayed manifest, WAV fetch and decode; older successful downloads and stale failures; mic/reference superseding demo decode; late mic permission cleanup. Existing source generation guards passed these checks. Added visible cancellable demo preparation/loading status and reset the superseded permission-button label. |
| 3 | R2 and held-note feedback | Reproduced and fixed stale HUD behavior on silence, Clear and full reanalysis. Silence now removes the live head immediately. Clear resets the color, cents, needle, chips/cache and alert. Full analysis refreshes chip metadata after raga/Sa/tuning changes. Changing Sa also clears raw cents from the old tonic, preventing the glitch filter from inserting an old-coordinate pitch. Tests cover stable held Ma, correction, short passing Ma, source reset and model changes. |
| 4 | REVIEW2 SHOULD FIX 3 and 7; earlier mobile/smoke items | Moved existing mic/demo controls and status before the river/cards on narrow screens using CSS. Kept mobile presenter mode in one column. Extended smoke assertions for first-screen actions, overflow/overlap, both mobile modes, held-Ma HUD/chip consistency through Ga correction, and three exported PNGs with actual saved-file/header/dimension checks. Smoke artifacts use a unique temporary directory. **Browser execution is blocked here; these assertions are not claimed to have passed.** |
| 5 | REVIEW2 SHOULD FIX 4–6; retention/provenance | Existing note-specific Varjit labels, Yaman omission data and corrected Durga source URL were already present; added app-level label regressions and rechecked cited teaching pages. Added the missing poster retention disclosure, retained-duration title, tuning model and oscillation qualification; the denominator now travels with the image. README/help/spec consistently distinguish omitted swaras from other excluded variants. Musical inventories, aroha/avaroha and vadi/samvadi pairs were preserved. |

Previously implemented R3 jump-dominated-glide rejection and actual-tuning cents-span checks still pass, alongside the positive gradual-glide and slow/fast oscillation regressions. They were not rebuilt or credited as new work.

The local plan is in [docs/PRD_REVIEW_COMPLETION.md](docs/PRD_REVIEW_COMPLETION.md). No new product features, dependencies, trained models or datasets were added.

## Files touched

- App/result: `js/app.js`, `js/poster.js`, `style.css`.
- Tests: `tests/app.test.mjs`, `tests/helpers/app-harness.mjs`, `tests/poster.test.mjs`, `scripts/smoke.mjs`.
- Claims/presentation/provenance: `README.md`, `SUBMISSION_PACKAGE.md`, `SPEC.md`, `index.html` (help text), `js/ragas.js` (source comment only), `docs/RAGA_SOURCES.md`.
- Handoff: `NOTES.md`, this report, `docs/PRD_REVIEW_COMPLETION.md`.

`SUBMISSION_PACKAGE.md` and `NOTES.md` are gitignored existing local files; their updates will not appear in normal git diff output. No ignore settings were changed.

## Tests run and results

| Check | Result |
|---|---|
| Baseline `npm test` | **33 passed, 0 failed** (~10.6 s). |
| New focused app/poster tests | **18 passed, 0 failed** after reproducing failures first and fixing them. The VM executes the actual app functions with mocked DOM/audio/network boundaries. |
| Final full `npm test` | **51 passed, 0 failed, 0 skipped** (~10.6 s). Includes synthetic accuracy thresholds, bundled WAVs, synthesis/detection/analysis pipelines, theory consistency, guards, app-state and poster assertions. |
| `node --test --experimental-test-coverage tests/` | An intermediate 47-test snapshot passed; reported **98.46% lines / 87.99% branches / 93.23% functions** across instrumented modules/helpers. The later four app regressions also pass in the final 51-test suite. VM-evaluated app source and browser smoke are not included in these coverage percentages; this is not whole-app/browser coverage. |
| `node --check js/app.js`, `node --check scripts/smoke.mjs`, `git diff --check` | Passed. |
| `python3 -m http.server 8137 --bind 127.0.0.1` | Blocked by sandbox socket permissions (`PermissionError: Operation not permitted`). No local server was started. |
| `node scripts/smoke.mjs http://127.0.0.1:8137` | Blocked at Chromium launch (`SIGABRT` / `EPERM`), before UI assertions or server access. **No browser, geometry, download or fake-mic pass claimed for this revision.** |
| Read-only code review | No actionable P1/P2 findings in the final changes. |

No WAVs, accuracy tables or committed gallery images were regenerated. Historical gallery screenshots are not evidence of a browser pass for these changes.

## Source checks and claim boundaries

Re-opened [Tanarang Yaman](https://tanarang.com/raag-yaman/), [Hindi Yaman](https://tanarang.com/%E0%A4%B0%E0%A4%BE%E0%A4%97-%E0%A4%AF%E0%A4%AE%E0%A4%A8/), [Bhairav](https://tanarang.com/raag-bhairav/), [Bhoopali](https://tanarang.com/raag-bhoopali/), [Durga](https://tanarang.com/raag-durga/), [Kafi](https://tanarang.com/raag-kafi/) and [Sangeetapriya's Durga classroom](https://sangeetapriya.com/raga-study/raga-durga/?post_id=116). Selected variants remain documented in [docs/RAGA_SOURCES.md](docs/RAGA_SOURCES.md); automated consistency tests are not musicological validation.

Rechecked criteria, the 10-minute presentation including approximately three minutes Q&A, and submission/presentation-registration dates against the [official event page](https://innovart2027.devpost.com/). Both deadlines remain **2 January 2027, 12:00 EST / 22:30 IST**. Read only; no forms or registration actions taken.

Accuracy figures remain explicitly synthetic. No real singer, teacher endorsement, user count, learning gain, deployed fix or award probability is claimed.

## Items skipped and why

| Item | Why it remains open / next action |
|---|---|
| R5 / original M6: actual presentation laptop, mic, permission denial, calibration, deliberate Ma and correction, reference-to-mic, repeated export | Requires the owner's real setup and voice. Record dated observations and failures in [docs/VALIDATION.md](docs/VALIDATION.md). Mocked tests do not close this release check. |
| Top-three validation example / original SHOULD FIX teacher review and 2–3 singer trials | Requires consent, a Hindustani teacher and real volunteers. Keep actual corrections, device/room details and task completion; no invented testimonials or efficacy claims. Existing validation kit retained. |
| Top-three rehearsal, Zoom shared audio, video/PNG fallback and final demo recording | Requires human performance, audio routing and recording. Scripts/checklists are ready; recording/upload was not performed. |
| Browser smoke, updated gallery captures, physical phones, Safari/Firefox | Local server and Chromium are sandbox-blocked. Run the strengthened smoke script on an allowed machine, inspect normal/presenter mobile layouts, then refresh gallery artifacts from that observed run. |
| Presenter identity/contact/affiliation, final slot conversion, video link | Personal information and human scheduling/recording remain owner tasks. Placeholders preserved. |
| Register, accept terms, save Devpost draft, presentation form, final submission | Explicitly prohibited agent actions; owner only. |
| Deploy / commit / push | Explicitly excluded by this request. Local changes have not been published. |

## Risks, how to verify and next recommended step

The main remaining risk is unobserved browser/device behavior, especially the changed mobile order and poster appearance. On a permitted machine: start the local static server, run `node scripts/smoke.mjs http://127.0.0.1:8137` (with Chromium installed or `CHROME` set), inspect the printed temporary artifact directory, then complete the owner real-device checklist. No deployment is needed for that local verification. Human validation remains the largest potential impact-score improvement; more features would not close it.
