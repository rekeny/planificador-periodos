# Codex review

- Date: 2026-12-04 20:38
- Branch: fix/android-keyboard-after-fling against main
- Commit: b44995c

Review of `git diff main...HEAD`: **changes requested**. No confirmed functional or security defect was found, but verification evidence and required reports are missing.

**BLOCKING:** No findings.

**IMPORTANT — Missing verification and completion reports.**  
[form.md:44](specs/small-changes/SMALL-20-android-keyboard-after-fling/form.md) lists `review.md` and `summary.md`, but neither exists. The recorded green verification concerns the first implementation, which the form says did not fix the defect. There is no attached verification output for the final revision or results for its required Release Maestro runs.

Concrete fix: add `review.md` with final-revision `scripts/verify.sh` output, repeated Android reproduction results, and the unchanged `us2-match-and-call-up` results on Android and iOS. Add `summary.md` explaining the actual changes, validation and remaining device checks.

**MINOR — Tests still describe the discarded diagnosis as fact.**  
[form-scroll.keyboard.test.tsx:12](tests/app/form-scroll.keyboard.test.tsx) attributes the defect to stale scroll events after a fling, contradicting the revised form and production comments.

Concrete fix: describe these cases as coverage for measuring the actual position; identify the cancelled animation during layout resizing as the observed cause.

Results against the six requested checks:

1. **Requirements and scope:** No implementation findings. RF-076 is referenced consistently; the small-change form introduces no new RF/E IDs. Added cases cover interrupted scrolling, keyboard lifecycle and iOS isolation.
2. **Constitution, layers and conventions:** No code findings. Required reporting is incomplete as noted above.
3. **Tests:** No tests were deleted, skipped or weakened. The changed assertions retain previous coverage and check both listener removals.
4. **Security:** No findings. No network calls, logs, database queries, dependencies or permissions were added.
5. **Explanations:** Findings above. Missing reports prevent checking the completed implementation against its final explanation.
6. **Simplicity and efficiency:** No findings.

Validation: diff whitespace, focused/skipped-test detection and traceability checks passed. Jest could not run because dependencies are absent (`jest: command not found`); runtime behavior and full verification remain unconfirmed.
