# PRD: Round 4 reliability and first-use completion

## 1. Problem
REVIEW4 identifies a glide that bridges unobserved time, stale source alerts, a settings-heavy mobile opening, and missing human evidence.

## 2. Goal
Close all locally actionable defects and make the existing Bhupali correction exercise easier to try and present honestly.

## 3. Success Criteria
Glides reject gaps at the start, middle and end while continuous controls pass. Analysis, river and held-note inheritance use the same 0.2 s tolerance. New sessions clear alerts. Main actions, a meaningful river area and colour key fit the mobile opening. Full tests and static release build pass; browser evidence is recorded only if observed.

## 4. Users
Singers practising basic notes; judges and presenters trying the browser workflow.

## 5. Scope
In scope: regression tests, continuity/alert fixes, existing-control layout, three-minute script, evidence log, accurate README and local static packaging.
Out of scope: humans' validation work, new ragas/models, frozen benchmark or demo changes, commits/pushes/deployment/registration/submission.

## 6. Existing System Check
Read parent operating rules, reviews 1–4, NOTES, app/analysis/HUD/river, existing actual-function and pipeline tests, UI, README and smoke script. Extend existing handlers, source guard and validation kit. Static HTML/ES modules need no transpilation; add a dependency-free packaging check for reproducible local builds.

## 7. Constraints
No invented evidence, secrets, external writes or benchmark edits. Real devices/singers/teacher/Zoom require the owner. Browser execution may be restricted. Preserve musical inventories and tuning-model limits.

## 8. Proposed Approach
Prioritise correctness, then the first-use exercise and evidence-centred presentation. Keep secondary settings/examples collapsed and reuse current mic/demo handlers.

## 9. Implementation Plan
1. Add failing continuity and source-alert regressions; repair smallest shared-tolerance/state paths.
2. Put example/voice actions beside the river; move secondary settings/examples into native expandable controls. Strengthen mobile/browser assertions and handler tests.
3. Rewrite script and blank validation log; qualify screenshots/claims and distinguish existing tools without unverified comparisons.
4. Add/test static release packaging. Run full suite, build, smoke if possible, review diff and overwrite CODEX_CHANGES.md with results and owner-only gaps.

## 10. Risks
Mocked functions do not prove actual audio capture. CSS needs browser geometry checks. A synthetic example is a demonstration, not a human outcome. A packaged build is not a deployment.

## 11. Open Questions
Owner-only: teacher review, permissioned singer observations, actual mic/device/Zoom rehearsal, real correction media and final submission details.

## 12. Approval
The owner's current instruction explicitly pre-approves this scoped plan and asks for implementation without another approval stop. No external actions are authorized.
