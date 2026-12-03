# SwaraLens: Devpost gallery

Captured on 3 Dec 2026 from the live site (https://swaralens.vercel.app, commit 240dc8a) in headless Chromium, with
`node scripts/capture-gallery.mjs https://swaralens.vercel.app media/gallery` and `node scripts/make-thumbnail.mjs`.
**Every image uses the bundled synthetic demo voices. None shows a real singer.** Images 05 and 06 put unedited app
output on a plain 16:9 background with a short label; nothing inside the app area was edited.

| File | Caption (one line, paste into Devpost) |
|---|---|
| `01-river-raga-overlay.png` | The melody river: pitch drawn against Raga Yaman's swara lanes relative to Sa (synthetic demo voice). |
| `02-varjit-held-ma-red.png` | Bhupali leaves out Ma: a held Ma turns red with a "Varjit" alert, then the line returns to Ga (synthetic example). |
| `03-meend-oscillation-labels.png` | Raga Bhairav: glides are labelled as meend and oscillation is estimated (rate and extent), not judged (synthetic demo voice). |
| `04-presenter-mode.png` | Presenter mode (P): bigger note and alert, fewer panels, for screen sharing (synthetic Bhupali example). |
| `05-session-poster.png` | Export a session image: one PNG of the retained attempt to keep or discuss with a teacher (synthetic example). |
| `06-mobile.png` | On a phone-sized screen, controls come first and the river follows (390x844 browser viewport; not yet checked on a physical phone). |

Extras:
- `thumbnail-1x1.png` (1080x1080): Devpost thumbnail; a crop of image 02 with the app name. Caption if needed: "SwaraLens: see your raga as you sing it (synthetic example)."
- `session-poster-export-unedited.png` (1600x1100): the exported PNG exactly as the app saved it, for anyone who wants the unframed export.
- `../hero.gif`: 9 s of the synthetic Bhupali example for the README.

Suggested Devpost order: 02, 01, 03, 05, 04, 06. When a permissioned real-voice correction has been recorded, lead with
that image instead, labelled with source, date and build, and link it to `docs/VALIDATION.md`.
