# Review · SMALL-31 · The checks leave out the git worktrees under `.claude/`

## Verification

- **Date:** 2026-12-21 (run finished 11:36 CET)
- **Commit:** `fda033d` (branch `fix/jest-ignore-worktrees`), worktree clean before the run
- **Command:** `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` (runs `scripts/verify.sh`), output saved outside the repository
- **Exit status:** 0, `All checks passed`, `20/20` Expo Doctor checks, `Final mutation score of 94.98` against a break threshold of 80

### Steps

| Step                           | Result                                                                                                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route types                    | passed (`expo customize tsconfig.json` wrote the route types)                                                                                                                         |
| Types                          | passed (no output)                                                                                                                                                                    |
| Lint                           | passed (no output)                                                                                                                                                                    |
| Format                         | passed: "All matched files use Prettier code style!"                                                                                                                                  |
| Focused or skipped tests       | passed                                                                                                                                                                                |
| Tests and coverage             | passed: 446 of 446 suites, 5420 of 5420 tests, 274.4 s. Coverage: statements 98.91 % (2096/2119), branches 95.9 % (1008/1051), functions 98.84 % (686/694), lines 99.16 % (1890/1906) |
| Traceability                   | passed: "Traceability OK (4 specs checked)"                                                                                                                                           |
| Database schema and migrations | passed: "Everything's fine"                                                                                                                                                           |
| Expo Doctor                    | passed: 20/20 checks                                                                                                                                                                  |
| Mutation testing               | passed: 840 mutants, 6 min 30 s, about 46.4 tests per mutant on average. Final score 94.98 (threshold 80): killed 492, timeout 19, survived 27, no coverage 0, errors 302             |
| Dependencies (audit)           | passed: "No issues found" (14 advisories filtered by the approved list)                                                                                                               |
| Secrets (gitleaks)             | passed: 490 commits scanned, no leaks found                                                                                                                                           |
| Static analysis                | passed: "All checks passed"                                                                                                                                                           |

Mutation arithmetic: killed plus timeout is 511, and 511 / (511 + 27 survived) = 94.98 %, which matches the reported score. The 27 survived mutants are listed in the log, as Stryker reports them; the score is above the threshold, so they do not block.

The test files went from 445 (`c2a03ee`) to 446: the new one is `tests/scripts/worktrees-ignored.test.ts`. No test was deleted, skipped or weakened.

### Errors

None. No Jest test failed, and none timed out. The 19 Stryker "timeout" mutants are mutant timeouts counted as killed by the score, not test failures.

### Not run here

- Maestro flows: not part of phase 7 (the change does not touch `e2e/`).
- The Stryker run used `STRYKER_INCREMENTAL=1` with `STRYKER_FORCE=1`, as the approved form requires for this change.

## Reproduction

The steps of "Why" in `form.md`, repeated after commit `fda033d` with a copy of the project in `.claude/worktrees/probe/` holding a bad file and a dangling symlink. The copy was removed afterwards. Results obtained by the orchestrator:

| Check                                | Before (`c2a03ee`)                                             | After (`fda033d`)                                  |
| ------------------------------------ | -------------------------------------------------------------- | -------------------------------------------------- |
| Jest (`--listTests`)                 | 890 test files, 445 from the copy, plus a haste name collision | 446 test files, 0 from the copy, no name collision |
| ESLint                               | 2 errors, from files of the copy                               | exit 0                                             |
| Prettier (`prettier --check .`)      | 4 files of the copy reported                                   | clean                                              |
| Stryker (`stryker run --dryRunOnly`) | Stops with `ENOENT ... copyfile` on the dangling symlink       | exit 0, 1221 tests                                 |

## Code review (Codex)

- **Command:** `scripts/review.sh specs/small-changes/SMALL-31-jest-ignore-worktrees` on commit `643ffba` (clean tree), output in `codex-review.md`
- **Date:** 2026-12-21 11:37
- **Findings:** none. Codex reported no BLOCKING, IMPORTANT or MINOR findings in requirements and scope, constitution, layers and conventions, test integrity, security, explanations and reports, or simplicity and efficiency.
- **Limitation noted by Codex:** Jest could not start inside the read-only sandbox (cache write denied), so Codex did not rerun the full verification and relied on the recorded run above (5,420 passing tests, mutation score 94.98).
- **Verdict:** no blocking finding, so the review does not prevent closing. The verification run above is the one that counts for the Jest result.
