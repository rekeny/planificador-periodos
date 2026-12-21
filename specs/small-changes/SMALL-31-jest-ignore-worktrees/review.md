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

### Amendment (the guard of SEC-SMALL31-1)

- **Commit:** `df817db`, worktree clean after the commit
- **Command:** `npm run verify`, run by the Implementer before committing, on the files of `df817db`
- **Exit status:** 0, `All checks passed`
- **Results:** 447 of 447 suites and 5429 of 5429 tests. Coverage: statements 98.91 %, branches 95.9 %, functions 98.84 %, lines 99.16 %. Traceability OK (4 specs), database schema fine, Expo Doctor 20/20, audit "No issues found", gitleaks no leaks, static analysis passed. The new step "Tracked files under .claude/worktrees" ran and passed.
- **Mutation testing:** skipped, no domain changes. The amendment touches no file that Stryker uses, so the run above (94.98) still stands.
- CI runs the whole verification again on the PR.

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
  - **IMPORTANT** (`codex-review.md`, finding 1), "Verification records exclude the amendment": `review.md` line 6 records verification of `fda033d`, and the security audit covers `2ccf322`; both precede `df817db`, which adds the tracked-file guard and its tests. The approved amendment requires a new `npm run verify` and another security audit, recorded here. Status: fixed (F-1): both are now recorded, under "Verification" and "Security".
  - **IMPORTANT** (`codex-review.md`, finding 2), "The summary contradicts the implementation": `summary.md` line 51 says SEC-SMALL31-1 is "not fixed here" and proposes the guard already implemented in `scripts/verify.sh` lines 69-78; its file inventory omits that guard and its regression tests. Status: fixed (F-2) in `summary.md`.
  - No BLOCKING or MINOR findings. Codex reported no findings in requirements and scope, constitution, layers and conventions, test integrity, security implementation, or simplicity and efficiency.
- **Limitation noted by Codex:** Jest could not start inside the read-only sandbox (cache write denied), so the full verification was not rerun in this round.
- **Verdict:** no blocking finding, so the review does not prevent closing. The two IMPORTANT findings were fixed afterwards. Both were about documents only, so Codex was not run a third time.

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

### Second audit: the guard (amendment)

- **Date:** 2026-12-21
- **Audited:** `git diff 2ccf322..572a171` (`scripts/verify.sh` and `tests/scripts/verify-tracked-worktrees.test.ts`, commit `df817db`), against "Amendment" in `form.md`
- **Verdict:** SEC-SMALL31-1 is closed. No new finding. Security does not prevent closing.

| ID            | Severity | Status                    | Why                                                                                                                                                                  |
| ------------- | -------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-SMALL31-1 | Minor    | Closed (fixed, `df817db`) | `verify.sh`, which CI runs, stops before the tests when the Git index holds any path under `.claude/worktrees/`, so such a file can no longer reach `main` unnoticed |

**Attempts to get past the guard**, running its step after the header of `verify.sh` in scratch repositories:

| Case                                                                  | Result                                                                                             |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Tracked file in the folder, also when the script is started elsewhere | Stops                                                                                              |
| Staged file, or a nested repository recorded as a gitlink             | Stops (new tests)                                                                                  |
| Tracked symlink `.claude/worktrees`                                   | Stops                                                                                              |
| `git` itself fails (no repository)                                    | Stops with exit 128: the plain assignment lets `set -e` act, so it does not fail open              |
| Symlink elsewhere under `.claude/` pointing to tracked content        | Passes, and rightly: that content is checked at its real path                                      |
| Folder spelled `.claude/Worktrees/` or `.Claude/worktrees/`           | Passes. Jest and ESLint do not leave these out, so they still check them; only Prettier skips them |

The last row is not raised as a finding: it loses formatting only, on a folder deliberately misspelled, and no check of what the code does.

**Can it break CI?** Nothing in the step depends on the platform: it only needs `git`, which the checkout already uses. Nothing is tracked there, so it passes; run from the root of this worktree it passed. CI itself was not run in this audit.

**The script and its test.** The step only reads the index: no network, no write and no evaluation of the listed names. The new test runs the header and the guard step in temporary repositories, with the user's Git configuration and the `GIT_` variables left out. Note, not a finding: like the two earlier tests of `verify.sh`, it takes the header as the text before `require_tool gitleaks`; if that line were ever renamed, the cut would take in almost the whole script, `npx` steps included.

On `572a171`: gitleaks "no leaks found" (497 commits), Semgrep exit 0, and the four related test files pass (66 tests). OSV-Scanner and `npm audit` were not run again: the lockfile has not changed since `2ccf322`. The full `npm run verify` of the amendment belongs to the verification, not to this audit.
