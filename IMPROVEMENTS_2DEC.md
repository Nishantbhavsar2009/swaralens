# SwaraLens: improvement pass, 2 Dec 2026

Goal: raise the odds of winning InnovArt 2027 (deadline Sat 2 Jan 2027, 12:00 EST = 22:30 IST; live presentation 3 Jan EST).
Official criteria: Impact, Creativity and innovation, Execution, Presentation.

## Mock panel (3 judges, 3 minutes each, official criteria, /10)

| Criterion | Before | After | Why |
|---|---:|---:|---|
| Impact | 5 | 5 | Unchanged. No real singer or teacher has used it yet, and only the owner can supply that evidence. |
| Creativity and innovation | 6 | 7 | The note blooms and the colour key make the river read as a visual artwork, not a tuner graph. |
| Execution | 8 | 8 | Already solid: 55 unit tests and a 30-check browser smoke test. This pass adds new checks but no new capability. |
| Presentation | 7 | 8 | A judge now sees one obvious action ("Watch a demo, no mic needed") and a colour key explaining what they see. |
| **Total** | **26/40** | **28/40** | This is an internal estimate only. It is not an official score and does not predict placement. |

"Before" matches the round-3 Codex review (REVIEW3.md, 26/40).

## The 5 highest-value changes for a judge with 3 minutes
1. **Done.** First screen: the empty river used to show one small grey hint line. It now shows a headline and a big **Watch a demo (no mic needed)** button, which plays the Bhupali-slips demo (teal, amber and red within ~6 s). The button hides once audio starts and comes back on Clear.
2. **Done.** Colour key on the river (in tune / off pitch / outside raga (held) / meend). Before this, the colours were only explained in the help dialog and the spoken script. The key is also an accessibility aid: each colour has a text label, and the red line is thicker.
3. **Done.** Artistic "wow": a soft ring blooms where a note settles (same nearest swara for 0.15 s, not during glides), coloured by its status, fading over 1.1 s. It is decorative only and does not touch the analysis. It is disabled under `prefers-reduced-motion`. The idle HUD now says "your note appears here" instead of "-".
4. **Owner.** A 15-second real-voice clip: hold Ma in Bhupali, see red, return to Ga. This is the single biggest Impact lever. No code can substitute for it (docs/VALIDATION.md).
5. **Owner.** A short note from one music teacher on the raga cards and the feedback wording, quoted honestly (or "not yet reviewed").

## AI decision (honest)
**No ML model was added.** We considered two options:
- **A raga recogniser** (which raga is a phrase closest to?). We have no labelled real-voice recordings to train or test it on. Any accuracy figure would come from our own synthetic demos, which would be circular. Several of the five ragas also share most of their notes (Bhupali's five notes are all inside Yaman's scale), so a scale-only classifier would often be ambiguous. It is also easy to overclaim in front of musicians.
- **A neural pitch tracker (CREPE/SPICE) as a comparison.** This would mean shipping MBs of weights (the CSP is `connect-src 'self'`, so we would have to self-host them) and adding a runtime. It could only be evaluated on the same synthetic tones where YIN already does well, so it would add risk and load time without a real-voice benefit we could show.

The README now has a short "Why no machine-learning model (yet)?" section citing YIN (de Cheveigné & Kawahara 2002) and CREPE (Kim et al. 2018). A judge who asks about AI gets a straight answer. For an art+tech panel, the visual and the live demo carry more weight than an ML label.

## What changed (commits on main)
- `d22e507` feat(ui): first-screen demo button, on-river colour key, note blooms (`index.html`, `style.css`, `js/app.js`, `js/river.js`, one test assertion updated for the new idle text).
- `097ae92` test(smoke): two new checks. The hero button and colour key are visible on the first screen, and the hero button starts the Bhupali demo and hides itself.
- `d8cb900` docs: refreshed `shots/01-home.png`, `03-demo-slips.png` and `08-mobile.png` from an observed headless-Chromium run of this version. Added the README note on ML and the hero button.
- SUBMISSION_PACKAGE.md (git-ignored): judge testing step 2, the presentation and video cues, and the owner checklist item now mention the Watch-a-demo button and the colour key.

## Verification (this pass)
- `npm test`: 55 passed, 0 failed.
- `node scripts/smoke.mjs http://127.0.0.1:8137`: all 30 checks PASS, including the export PNG x4, the mobile/presenter geometry and no page errors.
- Deployed with `vercel --prod --yes`. The live https://swaralens.vercel.app serves the new HTML (`heroDemo`) and JS (`blooms`). `node scripts/smoke.mjs https://swaralens.vercel.app`: 30 PASS, 0 FAIL.
- Still headless Chromium with synthetic audio and a fake mic. No Safari, Firefox, real phone or real mic was tested.

## Left for the owner
- Real-mic rehearsal on the presentation laptop, plus a 15 s real-voice correction clip (docs/VALIDATION.md). Keep the synthetic fallback disclosed.
- Look at the new first screen and the blooms yourself on a real display and phone. If the blooms feel distracting, say so: they are a 10-line change to remove.
- Optional: one teacher's comment on the raga cards.
- Devpost submission, presentation-registration form, video and live slot: all owner-only (see the SUBMISSION_PACKAGE.md checklist).
