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

### Round 2 (amendment SEC-SMALL31-1)

- **Command:** `scripts/review.sh specs/small-changes/SMALL-31-jest-ignore-worktrees` on commit `df817db` (clean tree), output in `codex-review.md` (overwrites round 1, which stays in git history)
- **Date:** 2026-12-21 12:06
- **Findings:**
  - **IMPORTANT** (`codex-review.md`, finding 1), "Verification records exclude the amendment": `review.md` line 6 records verification of `fda033d`, and the security audit covers `2ccf322`; both precede `df817db`, which adds the tracked-file guard and its tests. The approved amendment requires a new `npm run verify` and another security audit, recorded here. Status: open.
  - **IMPORTANT** (`codex-review.md`, finding 2), "The summary contradicts the implementation": `summary.md` line 51 says SEC-SMALL31-1 is "not fixed here" and proposes the guard already implemented in `scripts/verify.sh` lines 69-78; its file inventory omits that guard and its regression tests. Status: open.
  - No BLOCKING or MINOR findings. Codex reported no findings in requirements and scope, constitution, layers and conventions, test integrity, security implementation, or simplicity and efficiency.
- **Limitation noted by Codex:** Jest could not start inside the read-only sandbox (cache write denied), so the full verification was not rerun in this round.
- **Verdict:** no blocking finding, so the review does not prevent closing. The two IMPORTANT findings must be fixed, or the developer accepts them as pending, before closing.

## Security

- **Date:** 2026-12-21
- **Audited:** `git diff c2a03ee...HEAD` at `2ccf322`, against `form.md`, the role and "Audit of each change" in `docs/security.md`
- **Verdict:** no blocking and no important finding; one minor finding. Security does not prevent closing.

### Findings

| ID            | Severity | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-SMALL31-1 | Minor    | A file **committed** under `.claude/worktrees/` would now escape Jest, ESLint and Prettier, also in CI, where no worktree should exist. `tsc` and Semgrep did not read such a file before either (`tsc` only follows it if something imports it, and Semgrep only reads `src` and `scripts`); gitleaks still scans it. Probe in a scratch copy: a `.ts` file there with a `fetch` call, imported from `src/state/`, passed `eslint . --max-warnings 0`, `prettier --check` and `tsc --noEmit`. With the `c2a03ee` ESLint configuration the same file failed, but only on general rules (`no-var`, unused variable): the project's no-network and layer rules did not report it or its importer then either, so that part is not new. It takes a deliberate act: `git add -A` records a real nested worktree as a gitlink without its files, and `.git/info/exclude` on this machine ignores the folder (the tracked `.gitignore` does not). Nothing is tracked there today, in `HEAD` or in any ref. Suggested follow-up: make `scripts/verify.sh` fail when `git ls-files .claude/worktrees` prints anything. |

### Can code escape a check?

| Check                                      | Result                                                                                                                                                    |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Jest                                       | The checkout keeps every test: `--listTests` gives the same 446 files as the tracked test files. Both lists are anchored to `<rootDir>`                   |
| ESLint                                     | Of 714 tracked JS and TS files, only `src/data/migrations/bundle.ts` is ignored, as before                                                                |
| Prettier                                   | The new line only covers `.claude/worktrees/`; the tracked `.claude/agents/` and `.claude/settings.json` are still checked (new test)                     |
| Stryker                                    | `mutate` is unchanged (`src/domain/`); the new pattern only keeps the worktrees at the root out of the sandbox, so their local files are no longer copied |
| Secret scan (`gitleaks git`)               | Not changed. It reads the Git history whatever the path: in a scratch repository it found a random fake key committed under `.claude/worktrees/`          |
| Static analysis (`semgrep`, `src scripts`) | Not changed. In this worktree it still scans 402 files, the 402 tracked under `src/` and `scripts/`                                                       |
| Traceability, focused or skipped tests     | Not changed; they only read `src/`, `tests/`, `e2e/` and `specs/`                                                                                         |

Uncommitted files in another worktree are not checked from the main checkout by any of these tools. That is the intent of the change: each branch is checked in its own worktree and by CI on its PR.

### Audit of each change

- No new or updated dependency, and no change to `package.json` or `package-lock.json`.
- No change to `app.json`, `app.config.js`, `eas.json`, `plugins/`, `.github/` or `scripts/`, so permissions, backup settings and workflow permissions are as before.
- No change to `src/`: no network call, log, database query, route or deletion is added.
- The new test runs the local Prettier with fixed arguments and no shell, loads the project's own configuration files and writes nothing.
- On `2ccf322`: gitleaks "no leaks found" (492 commits), OSV-Scanner "No issues found" (with the approved exceptions, none added), `npm audit` through `scripts/check-npm-audit.mjs` with no unapproved high or critical advisory, and Semgrep exit 0.
