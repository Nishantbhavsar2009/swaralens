# Validation log — blank collection kit

**Status: not yet tested.** SwaraLens has no documented real-singer trials or teacher review. The pitch-accuracy figures in `docs/ACCURACY.md` and bundled examples are synthetic. Blank fields below are requests for observations, not completed evidence. Do not mark a check passed without observing it; record failures and get permission before recording or publishing anyone.

A prepared deliberate Ma → Ga demonstration establishes only that the observed workflow operated. A learner independently noticing and correcting a mistake is a different outcome. Neither a short trial nor successful exports establish learning gains, general pitch accuracy or musical authenticity.

The gallery in `media/gallery/` was refreshed on 3 Dec 2026 from the live site with the round-4 layout (synthetic demo audio only; see its CAPTIONS.md). No real-device, real-microphone or real-singer evidence is supplied by this blank log. Primary calibration, **Stop** and **Export session image** are beside the river; secondary demos, reference, drone, tuning, gate and **Clear** are under **More controls & examples**.

## A. Intended-release record

- Observer / date / time zone: ____
- Exact URL (local or live): ____
- Build identifier (commit plus uncommitted changes, if any): ____
- Device / OS / browser and version: ____
- Actual mic / headphones / room / background sound: ____
- Audio source: real microphone / bundled synthetic / recorded real voice / other: ____
- Permission to record and publish (scope; no private contact information): ____
- Saved screen recording / screenshot / PNG paths, with source labels: ____
- Failures, workarounds and unresolved issues: ____

Do not infer that a public source commit identifies a deployed build. Record how the tested runtime was identified, or say unknown: ____.

## B. Owner real-device check

Use the presentation laptop, mic and headphones. Record each result as pass / fail / not run, with the observed result. A fake microphone fed from a demo WAV is synthetic testing and cannot complete the real-mic rows.

| Step | Result and observation | Artifact / timestamp |
|---|---|---|
| Fresh intended page: Bhupali default; **Try example** and **Use my voice** beside the river; example gives amber Ga (~4 s), red Ma (~6 s), then Ga | | |
| Deny mic permission: useful message appears and example still works | | |
| Press **Use my voice**, allow real mic (active label **Stop mic**); Bhupali; **Set Sa from voice**, hold 2 s: Sa menu shows measured Hz | | |
| Sing prepared Sa Re Ga Pa: compare visible notes with what was actually sung | | |
| Hold Ma 1 s: red persists, then return to Ga: green; note missed/incorrect feedback | | |
| Stop after that correction; export the same retained human session before changing sources | | |
| **Play reference phrase** under **More controls & examples** (or `R`), then **Use my voice**: new source starts cleanly | | |
| During demo loading, press **Stop** beside the river or **Clear** under **More controls & examples** (or `C`): no late playback or state change | | |
| Trigger held-Ma red alert, then begin a new source: prior alert disappears immediately | | |
| Suspend/resume during a held note: river breaks at missing samples; no invented held duration | | |
| Suspend/resume during a gradual glide: no meend bridges missing observations | | |
| Mobile normal and presenter views: **Try example**, **Use my voice**, meaningful river portion and colour key visible together; record viewport/device | | |
| Zoom/event platform computer-audio share: another listener confirms demo sound; record routing failures | | |

For gap checks, record the suspension method and actual observation gap if available. A tab switch that did not interrupt sampling is not a successful gap test. Automated sparse-timestamp regressions support the algorithm but do not substitute for this device check.

### Three exports of the same human result

Press Stop first. Do not start another source between exports. Open each saved PNG; check that the held Ma, Ga return, source/raga/Sa, retained-history limits and text are legible and correspond to the attempt. Record failure rather than retrying until a clean result hides it.

| Export | Saved path | Download succeeded? | Opened / image and text inspected? | Problems |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

### Three complete presentation rehearsals

Target real voice by 0:45, saved result by 1:45, actual evidence status and limitation before 3:00. Timing is a script target, not an organizer rule. Use shared computer audio; record the result of each full run.

| Run / date | Build | Voice start / PNG shown | Audio heard by listener? | Failure / fallback source | Artifact |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |

## C. Teacher review

Reviewer (publishable name/role or anonymous): ____  Date / build: ____
Permission and publishing scope: ____

- Are the five scales, vadi/samvadi and notes in `docs/RAGA_SOURCES.md` acceptable as **selected basic teaching forms**? Corrections / disagreements: ____
- Is “outside basic scale” / “varjit” appropriate for this exercise? ____
- Are the selected just-intonation positions acceptable as an explicitly limited reference? ____
- Does the held Ma → Ga exercise make pedagogical sense? Which claims or instructions would mislead a student? ____
- Feedback on original illustrative phrases and ornament-estimate wording: ____
- Changes applied / still unresolved, with file or issue reference: ____

## D. Singer trials (2–3 permissioned volunteers)

Use anonymous IDs. Note experience level, device and environment. Do not publish identifying recordings without permission. Capture the task prompt verbatim and whether assistance was supplied.

| ID / level / date / build | Device / room | Task prompt; deliberate error or independent practice? | Set Sa without help? | Saw held-note feedback? | Correction independent / prompted / failed? | Problems / artifact permission |
|---|---|---|---|---|---|---|
| | | | | | | |

For each trial, separately record what the singer said they heard, what they sang, what the river showed, and any observer assistance. Do not treat agreement with the display as a reference pitch measurement.

### Report with denominators

- Attempted calibration: ____; completed without assistance ____ / ____; with assistance ____ / ____; failed ____ / ____.
- Attempted deliberate correction task: ____; completed ____ / ____; failed ____ / ____.
- Independent practice trials: ____; independently noticed and corrected a held-note issue ____ / ____; prompted corrections ____ / ____.
- Task completion definition (set before trials): ____.
- Exclusions / incomplete attempts and reasons: ____.
- Teacher-reviewed changes and unresolved concerns: ____.
- One supportable observation and its boundary: ____.

Until filled, the publishable status is **“Real-singer trials and teacher review are not yet complete.”** A presenter demonstrating a prepared error is not a user study. Report task completion and failure counts; do not extrapolate learning gains, general accuracy or endorsements.

## E. Comparison with tools actually used

**Status: not yet tested.** Ask the teacher/student which tool or method they currently use before choosing a comparator. Avoid a broad competitor ranking or superiority claim.

- Participant ID / date / existing tool and version / source for checked capabilities: ____
- Same practice task, setup and success definition used for both: ____
- Existing tool: what worked better (e.g. musical instruction, accompaniment, recording, tuning detail): ____
- SwaraLens: what helped this observed task, if anything: ____
- Failures / setup cost / assistance / time observations, with denominator: ____
- Specific distinction supported by this comparison, and what remains unknown: ____

Keep a future comparison promise separate from observed evidence. The current description can explain SwaraLens's browser workflow without claiming other tools lack those capabilities.
