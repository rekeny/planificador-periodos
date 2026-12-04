# Codex review

- Date: 2026-12-04 09:20
- Branch: 002-match-screen-improvements against main
- Commit: 963bdef

Reviewed `git diff main...HEAD` at `963bdef`, including the required documents and all files in spec 002.

**No BLOCKING findings. Two IMPORTANT findings and one MINOR finding.**

1. **IMPORTANT — E-057 does not test actual scrolling.**  
   [e2e/002-lock.yaml:148](/Users/fernandorequeninacher/code/planificador-periodos/e2e/002-lock.yaml:148) uses three players, six periods and no overtime. The grid fits entirely, and the assertions only check content already visible. This flow can pass with scrolling broken while locked; the static Jest check preserves that gap.

   **Fix:** exercise E-057 with eight periods, two overtimes and enough rows to overflow. Assert that targets start offscreen and become visible after horizontal, vertical and warning-strip scrolling, while marks and lock state remain unchanged.

2. **IMPORTANT — Navigation hints can pass using an earlier hint.**  
   [e2e/002-lock.yaml:131](/Users/fernandorequeninacher/code/planificador-periodos/e2e/002-lock.yaml:131) checks for the hint after navigation without first waiting for the hint from «Editar» to disappear. The header-back assertion has the same problem with the preceding swipe or Back action. These checks do not prove that each navigation attempt shows its own hint, as RF-105 requires.

   **Fix:** wait until the hint disappears before each navigation attempt, then assert that it reappears. Require those waits in the static flow test too.

3. **MINOR — The standalone unlock component is unused.**  
   [src/ui/grid/unlock-control.tsx:99](/Users/fernandorequeninacher/code/planificador-periodos/src/ui/grid/unlock-control.tsx:99) exports `UnlockControl`, but production code now renders `LockSlot` using `useHold` and `UnlockTrack`. The unused wrapper duplicates accessibility and rendering logic.

   **Fix:** remove the unused wrapper and move its remaining test scenarios to `LockSlot` or `useHold`, preserving coverage.

| Review category                                | Result                                                                                                                                               |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Requirements, examples and scope               | E-057 coverage gap above. No additional implementation or scope findings.                                                                            |
| Constitution, layers, conventions and glossary | No findings.                                                                                                                                         |
| Test preservation and effectiveness            | Two gaps above. No deleted, skipped or weakened existing tests found.                                                                                |
| Security                                       | No findings in the diff: no new network calls, player logging, dependencies or permissions; clearing uses existing parameterised repository queries. |
| Explanations and reports                       | Available task reports match the changes. `summary.md` is absent, with T021 still pending, so its explanation cannot yet be assessed.                |
| Simplicity and efficiency                      | Unused component noted above; no additional findings.                                                                                                |

Independent checks passed: traceability, focused/skipped-test scan and ESLint on changed TypeScript files. Jest could not start because its cache write was denied by the read-only sandbox. TypeScript failed at the unchanged `tests/app/not-found.test.tsx:92`, consistent with the documented generated-route issue.

Android runs, device/accessibility checks and the closing report remain pending; this review does not establish completion of T018–T021.
