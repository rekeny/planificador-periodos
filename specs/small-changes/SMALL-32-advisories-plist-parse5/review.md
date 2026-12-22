# Review · SMALL-32 · Two high advisories in `plist` and `parse5`

## Verification

- **Date:** 2026-12-22 (run started 07:33 CET)
- **Commit:** `5b764be` (branch `fix/advisories-plist-parse5`), worktree clean before the run
- **Command:** `npm run verify` (runs `scripts/verify.sh`), output saved outside the repository. Mutation testing skipped by the script: no change under `src/domain/`
- **Exit status:** 0, `All checks passed`, `20/20` Expo Doctor checks

### Steps

| Step                                    | Result                                                                                                                                                                                                            |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route types                             | passed (`expo customize tsconfig.json` wrote the route types, no diff)                                                                                                                                            |
| Types                                   | passed (no output)                                                                                                                                                                                                |
| Lint                                    | passed (no output)                                                                                                                                                                                                |
| Format                                  | passed: "All matched files use Prettier code style!"                                                                                                                                                              |
| Focused or skipped tests                | passed                                                                                                                                                                                                            |
| Tracked files under `.claude/worktrees` | passed (no output)                                                                                                                                                                                                |
| Tests and coverage                      | passed: 448 of 448 suites, 5431 of 5431 tests. Coverage: statements 98.91 % (2096/2119), branches 95.9 % (1008/1051), functions 98.84 % (686/694), lines 99.16 % (1890/1906)                                      |
| Traceability                            | passed: "Traceability OK (4 specs checked)"                                                                                                                                                                       |
| Database schema and migrations          | passed: "Everything's fine"                                                                                                                                                                                       |
| Expo Doctor                             | passed: 20/20 checks                                                                                                                                                                                              |
| Mutation testing                        | skipped: no domain changes                                                                                                                                                                                        |
| Dependencies (audit)                    | passed: "npm audit: no unapproved high or critical advisories", then "No issues found" from OSV-Scanner. Filtered by the approved list: 13 vulnerabilities, including GHSA-rwwr-mcmf-whxp and GHSA-wp8c-jm64-5g84 |
| Secrets (gitleaks)                      | passed: "no leaks found"                                                                                                                                                                                          |
| Static analysis                         | passed: "All checks passed"                                                                                                                                                                                       |

Test count: main at `df817db` had 447 suites and 5429 tests. This change adds one suite (`tests/scripts/advisory-exceptions.test.ts`) and two tests, giving 448 and 5431. No test was deleted, skipped or weakened.

### Notes from the output

- OSV-Scanner prints `osv-scanner.toml has unused ignores: GHSA-c6wh-w8c3-cv3g`. This is the known note recorded in `form.md` ("Pending"), not a failure: the step still passes. It is not part of this change.

### Errors

None. No Jest test failed, and the verification exit status is 0.

### Not run here

- Maestro flows: not part of phase 7 (the change does not touch `e2e/`).
- Mutation testing: skipped by the script, no domain change.

## Reproduction of the "before" state

- **Date:** 2026-12-22
- **Command:** `osv-scanner scan source --lockfile=package-lock.json --config=<original toml>`, run in the worktree at `5b764be`. The original toml is `osv-scanner.toml` from `origin/main` (`bf64cfb`), copied to `/private/tmp/claude-501/s/713362961715/scratchpad/osv-main.toml`. The temporary file stays outside the repository.
- **Result:** the scan reports both advisories, as the form says:

| OSV URL                             | CVSS | PACKAGE      | VERSION | FIXED VERSION |
| ----------------------------------- | ---- | ------------ | ------- | ------------- |
| https://osv.dev/GHSA-wp8c-jm64-5g84 | 8.7  | parse5 (dev) | 7.3.0   | 8.1.1         |
| https://osv.dev/GHSA-rwwr-mcmf-whxp | 8.7  | plist        | 3.1.1   | 5.0.1         |

The summary reads "2 packages affected by 2 known vulnerabilities (0 Critical, 2 High ...)" and "2 vulnerabilities can be fixed". The original toml also reports `GHSA-c6wh-w8c3-cv3g` as an unused ignore, the same note as above.

- **Exit status:** not captured in this run; the report table is the evidence.
- **Verdict on the premise:** confirmed. The two advisories fail on `main`'s lockfile without the exceptions, and with the new `osv-scanner.toml` the same scan is clean (the full verification above).

## Code review (Codex)

- **Date:** 2026-12-22 07:46
- **Commit reviewed:** `f0b2d93` (branch `fix/advisories-plist-parse5` against `main`)
- **Command:** `scripts/review.sh specs/small-changes/SMALL-32-advisories-plist-parse5`. Full output in `codex-review.md` of this folder.
- **Verdict (Codex):** changes required. One BLOCKING and one IMPORTANT finding. No MINOR findings.

| ID  | Severity  | Finding                                                                                                                                                                                                                                                                                        | Location       | Status                                                   |
| --- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------- |
| F-1 | BLOCKING  | The committed verification report breaks the format check. Running the format check against this file exits 1, so the current HEAD cannot pass `verify.sh`. The recorded successful run predates this report. Fix: format `review.md` with Prettier, rerun verification and record the result. | `review.md:12` | Fixed: formatted with Prettier; verification rerun below |
| F-2 | IMPORTANT | The required completion explanation is missing. SMALL-32 has no `summary.md`. AGENTS.md requires it. Fix before closing: add `summary.md` explaining the two exceptions, their expiry and justification, the test guards, verification results and remaining work.                             | `form.md:56`   | Fixed: `summary.md` added                                |

Codex also reported, with no severity: no findings in requirements and scope, constitution and conventions (other than F-1), test integrity, security, simplicity and efficiency. It noted that the local `main` predates SMALL-27 to SMALL-31, which are already in `origin/main`. It did not rerun the full Jest suite, the dependency scans or `verify.sh` in its read-only environment.

Both findings were fixed after the review. They are about documents only, so Codex was not run a second time. The rerun of the verification is under "Verification", round 2.

## Security

- Not run yet. The change touches dependencies and configuration (`osv-scanner.toml`), so the Security role audits it (phase 8).
