# PRD: Review completion, 2 December 2026

## 1. Problem
Review 2 leaves reliability, mobile first-use and presentation gaps. Round 2 code is present but some required regressions are absent.

## 2. Goal
Complete the remaining local code/docs fixes without expanding the product or claiming human validation.

## 3. Success Criteria
- Actual app functions pass delayed manifest/download/decode and source-switch cancellation checks.
- Held-note feedback survives analysis intervals and resets on silence and model changes.
- Mobile mic/demo controls are accessible before the cards, including presenter mode.
- Claims describe retained history, conditional steadiness and basic-scale limits accurately.
- Full Node suite passes; browser checks are attempted and any environment blockers recorded.

## 4. Users
Students practising basic notes; presenters and judges trying the browser demo.

## 5. Scope
In scope: targeted regressions, small reliability fixes, mobile ordering, result limits and presentation copy.
Out of scope: more ragas, accounts, models, deployment, submission, human tests or invented evidence.

## 6. Existing System Check
Read REVIEW.md, REVIEW2.md, NOTES.md, SPEC.md, app/analysis/HUD/guard code, smoke tests and submission materials. Existing Round 2 guard, inheritance, glide and provenance fixes will be extended rather than rebuilt. Baseline: 33 passing Node tests. Existing docs/ is the documentation location.

## 7. Constraints
Local workspace only; no commits/push/deploy/register/submit. No secrets. Browser/server execution may be sandbox-blocked. Musical inventories stay unchanged; cite the selected teaching references.

## 8. Proposed Approach
Order by score gain per hour: correct contradictory claims; close regression gaps and feedback state bugs; expose mobile entry actions; strengthen browser assertions and handoff evidence.

## 9. Implementation Plan
1. Add deterministic tests of actual app functions with controlled DOM/audio/network timing.
2. Fix only reproduced state issues.
3. Adjust mobile control order and smoke assertions.
4. Polish submission scripts and result/provenance wording.
5. Run full tests, review diff and record outcomes in CODEX_CHANGES.md.

## 10. Risks
Mocked app tests cannot certify browser audio or real singers. CSS needs browser verification. History-limited results must not be described as whole-session evidence.

## 11. Open Questions
Human-only: microphone/device/Zoom rehearsal, musician review, singer trials, recording and personal submission details.

## 12. Approval
The current user request explicitly authorizes implementation of these review fixes. No external action is authorized. This document records that scoped plan; no additional feature is proposed.
