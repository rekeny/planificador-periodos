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

### Round 2

- **Date:** 2026-12-22 (run started 07:58 CET, finished about 08:03 CET)
- **Commit:** `98485d0` (branch `fix/advisories-plist-parse5`), worktree clean before the run. This run follows finding F-1 of the Codex review and the documents added after it.
- **Command:** `npm run verify` (runs `scripts/verify.sh`), output saved outside the repository
- **Exit status:** 0, `All checks passed`, `20/20` Expo Doctor checks
- **Totals:** 448 of 448 suites, 5431 of 5431 tests. Coverage: statements 98.91 % (2096/2119), branches 95.9 % (1008/1051), functions 98.84 % (686/694), lines 99.16 % (1890/1906). Traceability OK (4 specs), database schema "Everything's fine", audit "No issues found" (13 approved filtered), gitleaks "no leaks found", static analysis passed. Format: "All matched files use Prettier code style!". Mutation testing skipped: no domain change.
- **Prettier on the whole repository:** `npx prettier --check .` run after the last edit to any file: "All matched files use Prettier code style!", exit 0.
- **Errors:** none.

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

- **Date:** 2026-12-22
- **Commit audited:** `28d068b`, `git diff origin/main...HEAD`
- **Verdict:** passes. No blocking and no important finding. Two minor findings.

### Audit of each change (`docs/security.md`)

- The diff holds `osv-scanner.toml`, one test and the records of this folder. It does not change `package.json`, `package-lock.json`, `app.json`, `app.config.js`, the workflows, the scripts or `src/`. So there is no new dependency, licence, permission, native code, network call, log, query, route or deletion to review.
- **Exception rules:** met. Both entries have a reason, a single full `effectiveUntil` (`2027-03-21T00:00:00Z`, 89 days from the approval) and the approval (Fernando, 2026-12-22, option (a) in chat, also recorded in `form.md`).
- **Scans:** `scripts/check-npm-audit.mjs` on `npm audit --omit=dev --json` passes. OSV-Scanner with the new file reports "No issues found". With an empty configuration it reports 2 high (these two) and 11 medium, so the header comment about severities is true. In the full `npm audit`, development dependencies included, these two are the only high or critical advisories. gitleaks on `origin/main..HEAD`: no leaks. The new test passes (2 of 2).

### Claims of the reasons, checked independently

| Claim                                       | Check                                                                                                                                                                                                                                                                                             | Result    |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Installed versions and who asks for them    | `package-lock.json` and `npm ls`: one `plist` 3.1.1, asked only by `simple-plist` 1.3.1 (`^3.0.5`), under `xcode` 4.0.0 and `@expo/config-plugins` 58.0.14. One `parse5` 7.3.0 (dev), asked by `jsdom` 26.1.0 (`^7.2.1`) and `@types/jsdom` 21.1.7 (`^7.0.0`)                                     | Confirmed |
| `plist` 3.1.1 has no binary parser          | No `parseBinary` or `bplist` in its `lib/` or `dist/`. In the published packages, `parseBinary` is absent from 3.1.0, 3.1.1 and 4.0.0 and first seen in 5.0.0 (of those, 5.0.0 and 5.0.1 have it). 3.1.1 is the last 3.x                                                                          | Confirmed |
| No fix within the declared ranges           | `npm audit fix --package-lock-only` on a scratch copy leaves `plist` 3.1.1 and `parse5` 7.3.0; the latest `jest-environment-jsdom` (30.5.2) still asks for `jsdom ^26.1.0`                                                                                                                        | Confirmed |
| `plist` runs only at build time             | Its only user is `xcode`, loaded by the config plugins; the only call of `xcode` into `simple-plist` reads a Core Data model version, and the advisory's code is not there. `expo prebuild` was not run again                                                                                     | Confirmed |
| `parse5` is development only and not loaded | `dev: true` in the lockfile. The effective Jest environment is the native one of `jest-expo`, with no environment override in the tests. A full run (448 suites, 5431 tests) with file loads logged saw the native environment and no load of `parse5`, `jsdom`, `plist`, `simple-plist`, `xcode` | Confirmed |
| Neither is in the app's bundle              | `expo export` for iOS and Android with source maps: 2003 and 2067 sources, none from either chain (only the runtime files of `expo-splash-screen`), and no `parseBinary`, `_processSurrogate` or `bplist00` in the code                                                                           | Confirmed |

### Findings

| ID            | Severity | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Location                                                               | Status |
| ------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | ------ |
| SEC-SMALL32-1 | minor    | Each reason names only one way in. `@types/jsdom` also asks for `parse5`, so updating `jsdom` alone would not remove it (the table of `form.md` says so, `osv-scanner.toml` does not). `@expo/config-plugins`, the parent of the `plist` chain, is also asked for by `expo`, `@expo/cli`, `@expo/config`, `@expo/prebuild-config` and `@expo/inline-modules`, so removing `expo-splash-screen` would not remove `plist`. The risk assessment does not change. Worth knowing when the exceptions are reviewed | `osv-scanner.toml`, the two new entries                                | Open   |
| SEC-SMALL32-2 | minor    | The test guards part of the premises. It fails on a `plist` outside 3.x or a `parse5` outside development, but not if `parse5` starts to run (a test with the `jsdom` environment, or the web or universal preset of `jest-expo`) or if app code starts to import either chain. The exceptions hide the advisory by ID, so those two facts need a look at the expiry. Low risk: the input of `parse5` would be test HTML of this repository, and `plist` 3.x has no vulnerable code wherever it is           | `tests/scripts/advisory-exceptions.test.ts`, `jest.config.js` (preset) | Open   |

Outside this change: the unused exception for GHSA-c6wh-w8c3-cv3g (`glob`), already noted in `form.md`, would silently hide that advisory if an affected `glob` arrived. Removing it when convenient avoids that.
