# Codex review

- Date: 2026-12-04 11:16
- Branch: 002-match-screen-improvements against main
- Commit: 8cecf68

Reviewed `git diff main...HEAD` at `8cecf68`.

**No BLOCKING findings. One IMPORTANT finding and two MINOR findings.**

1. **IMPORTANT — E-057 scrolling coverage remains incomplete.**  
   [e2e/002-lock.yaml:229](/Users/fernandorequeninacher/code/planificador-periodos/e2e/002-lock.yaml:229): the updated flow proves horizontal scrolling, but still uses only three players, so it cannot prove vertical scrolling. The warning-strip target is never asserted offscreen before `scrollUntilVisible`, which can succeed without scrolling. Jest checks flags and injected events rather than actual movement. F-C-01 is therefore only partially fixed.

   **Fix:** add a locked scenario with eight periods, two overtimes, enough players and overflowing warnings. Assert targets are initially offscreen and become visible after vertical and warning-strip scrolling, with marks and lock unchanged. Run on both platforms and preserve these steps in the static tests.

2. **MINOR — The standalone unlock component remains unused.**  
   [src/ui/grid/unlock-control.tsx:99](/Users/fernandorequeninacher/code/planificador-periodos/src/ui/grid/unlock-control.tsx:99): production renders `LockSlot`, which shares `useHold` and `UnlockTrack` but duplicates the wrapper’s accessibility and rendering logic. Tests maintain a second control that users never encounter.

   **Fix:** remove `UnlockControl` and move its remaining scenarios to `LockSlot` or a test harness around `useHold`, preserving coverage. This retains F-C-03.

3. **MINOR — The current review verdict contradicts its finding statuses.**  
   [specs/002-match-screen-improvements/review.md:329](/Users/fernandorequeninacher/code/planificador-periodos/specs/002-match-screen-improvements/review.md:329) says all three previous findings are open, while their individual entries mark two fixed and one awaiting developer confirmation. Line 325 also says Android runs remain pending despite the recorded Android results.

   **Fix:** update the current verdict and pending-work notes, marking F-C-01 partially fixed, F-C-02 fixed, and F-C-03 awaiting the developer’s decision.

| Review category                                | Result                                                                                                                                                    |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Requirements, examples and scope               | E-057 gap above; no other implementation or scope findings.                                                                                               |
| Constitution, layers, conventions and glossary | No findings.                                                                                                                                              |
| Test preservation and effectiveness            | Coverage gap above; no deleted, skipped or weakened existing tests found.                                                                                 |
| Security                                       | No findings: no new network calls, player logging, dependencies or permissions. Clearing uses existing parameterised repository queries and confirmation. |
| Explanations and reports                       | Stale verdict above. `summary.md` is absent, with T021 pending, so its explanation cannot yet be assessed.                                                |
| Simplicity and efficiency                      | Unused component above; no additional findings.                                                                                                           |

Independent checks passed: ESLint, traceability and focused/skipped-test scan. Jest could not start because the read-only sandbox denied its cache write. Typecheck failed at unchanged `tests/app/not-found.test.tsx:92`, consistent with the documented generated-route issue.

T020 device checks and T021 remain pending; this review does not certify their completion.
