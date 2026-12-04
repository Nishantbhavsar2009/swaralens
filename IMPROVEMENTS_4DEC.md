# SwaraLens: improvement pass, 4 Dec 2026 (branch `ecc-pass-4dec`, not pushed or deployed)

Goal: raise the judge score on the live 3 Jan presentation. Official criteria: Impact, Creativity and innovation, Execution, Presentation.
Method: ECC `product-lens` (journey audit of the first screen, demo path and microphone failure paths), then `tdd-workflow` for the logic.
Only code/content work; owner-only items (registration, video, real voice/mic, teacher review) are unchanged.

## Changes and the criterion each targets

1. **Colour captions on the river** (Presentation; Creativity and innovation). The first time each colour appears in a session
   (teal, amber, red, blue), a caption at the bottom of the river explains it using the note just analysed, e.g.
   "Amber: Ga is in the raga but 32¢ flat of the tuning model." / "Red: Ma was held, but it is varjit (omitted) in Bhupali."
   A judge watching the example, or the screen share, understands the colours without the presenter narrating them.
   Wording only: it reuses the existing analysis (`js/explain.js`, pure) and adds no new judgement or accuracy claim.
   Excluded variants that are not traditionally omitted say "outside the basic scale", never "varjit".
2. **Microphone failure guidance** (Execution; Presentation). Before: any failure showed "Microphone unavailable (NotAllowedError)".
   Now `js/micfail.js` (pure) names the likely cause and one fix for: blocked permission, no microphone, mic busy in another app
   (a real risk while on a video call during the live slot), insecure page, and browsers without `getUserMedia` (previously this
   surfaced as "TypeError"). Every message points at **Try example**, which gets a short highlight. A mic that disconnects
   mid-session now stops listening cleanly with a message. After 6 s of mic time with no detected pitch, the status line says
   whether there is no signal at all (mute switch / wrong input) or sound without a clear pitch (move closer, lower Mic gate),
   once per silent stretch.
3. **In-app poster preview** (Creativity and innovation; Presentation). Export now opens the session poster full size in a
   dialog, with **Download PNG** and **Close**. During a screen-shared presentation the "artwork" moment is visible on screen
   instead of disappearing into a downloads folder. Shortcuts no longer act behind an open dialog (previously `C` could clear
   the session while the help dialog was open).

## Tests and checks (this pass)
- New `tests/round6.test.mjs` (12 tests): error classification for every error name, missing API / insecure page, silence
  windows (too early, silent, unpitched, recent vs. old voice), captions once per colour, varjit vs. outside-scale wording,
  and app-level wiring through the existing harness (denied mic, no `mediaDevices`, track ended, silence hint once and
  re-armed, caption reset on new session, preview markup). RED confirmed before implementation (modules missing; app harness
  failed on `checkMicSilence`).
- `tests/app.test.mjs`: the denied-mic fallback assertion now expects "Try example" (the button's actual label) instead of "demo".
- `scripts/smoke.mjs`: export goes through the preview (image 1600 px wide, then Download PNG, still checks 1600×1100 PNG);
  new checks for the teal caption, ok/amber/red captions during the Bhupali example, the denied-mic cause + highlight, and
  "no microphone was found" for `NotFoundError`.
- Results: `npm test` 105/105 (93 before + 12 new). `npm run build` validated `dist/` (no tests/scripts in it). `node scripts/smoke.mjs http://127.0.0.1:8137` against `dist/`: 47/47, 45/47 (only the two known CPU-load "R2 held Ma" checks, load avg ~5), 47/47 on rerun.

## Review fixes (ECC code review of this branch, same day)
- MEDIUM: several colours appearing in one analysis pass (e.g. switching raga mid-session) were marked explained but only
  one was captioned. Captions are now queued in time order and each stays at least 2.5 s before the next replaces it.
- MEDIUM: the silent-mic hint stayed after pitch returned; it is now replaced by the normal listening status (other
  status messages are left alone).
- LOW: `SecurityError` gets its own message (browser or embedding page policy; open SwaraLens in its own tab); the help
  dialog is labelled by its heading; the poster's object URL is released when the preview closes; a failed image encode
  (`toBlob` returning null) shows a message instead of an empty preview.
- 6 more tests in `tests/round6.test.mjs` (RED first: 7 failing, including the updated SecurityError case). `npm test`
  111/111; `npm run build` OK; smoke against `dist/` 47/47 on the first run.

## Not verified
- Real microphones, a real permission prompt, a real busy-device error or unplugging a headset: all mocked (unit harness and
  Chromium fake device). Safari/Firefox/phones still unverified.
- axe-core was not re-run (it is not a project dependency); the new dialog has a heading-labelled `aria-labelledby`, an `alt`
  text and native buttons, but no automated audit backs that here.
- Not deployed: the live site still runs the 3 Dec build until the owner (or a later pass) merges and deploys.
