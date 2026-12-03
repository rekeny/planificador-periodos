# Review · SMALL-19 Instructions review

## Pre-implementation analysis (phase 4)

| #   | Finding | Severity | Status |
| --- | ------- | -------- | ------ |

## Verification (phase 7)

### First run (red)

- Date and commit: 2026-12-03, commit `254888e`
- Result: **red**. `scripts/verify.sh` stops at the step "Dependencies" with exit code 130. The local `osv-scanner` is 2.7.0 and does not load `osv-scanner.toml` (it reports `unknown keys in config file: IgnoredVulns.effectiveUntil`), so the 11 accepted medium advisories are reported as failures. CI pins `osv-scanner` 2.7.1, which loads the same file: in the CI run of `main` (run 47050650526, 2026-12-03) the log shows `Loaded filter from: .../osv-scanner.toml` and the step passes. The steps after Dependencies (Secrets, Static analysis) did not run in `verify.sh`; they were run directly afterwards (see below).
- Steps that passed in `scripts/verify.sh`: Types, Lint, Format, Focused or skipped tests, Tests and coverage (4543 passed, 4543 total), Traceability (3 specs checked), Database schema and migrations, Expo Doctor (20/20 checks), Mutation testing skipped (no change in `src/domain/`), Dependencies: `npm audit` with no unapproved high or critical advisories.
- Steps run directly, outside the script, because the script stopped before them: `gitleaks git --redact --no-banner` exit 0, "no leaks found" (343 commits); `semgrep scan` with the three rule sets of the script exit 0.
- Local environment fixes, made before the final run and not in the repository: (1) `npm ci` reinstalled `node_modules` from `package-lock.json`, because the local install from 2026-11-10 lacked `zustand`, `drizzle-orm`, `drizzle-kit` and `better-sqlite3`; (2) the git-ignored `.expo/types/router.d.ts`, generated on 2026-11-10 and listing only two routes, was moved to `/private/tmp/claude-501/-Users-rekeny--claude-spares-spare-OnH1mS/c75ecc03-1b6f-4a87-b7ea-93f6dd3eea71/scratchpad/router.d.ts.stale-backup`; without it the Types step failed with 17 route errors that CI does not have. No file under version control was changed.
- Next step to turn it green locally: install `osv-scanner` 2.7.1 (the version CI pins) and rerun `scripts/verify.sh`. Not done here, because it changes a tool installed on the developer's machine.

```text
Types ................ passed (tsc --noEmit, 0 errors)
Lint ................. passed (eslint . --max-warnings 0)
Format ............... passed (prettier --check .)
Focused/skipped ...... passed
Tests and coverage ... passed: Tests: 4543 passed, 4543 total
Traceability ......... passed: Traceability OK (3 specs checked)
Database ............. passed: Everything's fine
Expo Doctor .......... passed: 20/20 checks passed
Mutation testing ..... skipped (no domain changes)
Dependencies ......... FAILED (exit 130)
  npm audit: no unapproved high or critical advisories.
  osv-scanner 2.7.0: Ignored invalid config file .../osv-scanner.toml
    (unknown keys in config file: IgnoredVulns.effectiveUntil)
  Total 6 packages affected by 11 known vulnerabilities (0 Critical, 0 High, 11 Medium, 0 Low, 0 Unknown)
  The 11 advisories are the ones listed as exceptions in osv-scanner.toml.
Secrets (run directly) ... passed: gitleaks, no leaks found
Static analysis (run directly) ... passed: semgrep exit 0
```

Full logs: `/private/tmp/claude-501/-Users-rekeny--claude-spares-spare-OnH1mS/c75ecc03-1b6f-4a87-b7ea-93f6dd3eea71/scratchpad/verify-SMALL-19-final.log`

### Second run (green)

- Date and commit: 2026-12-03, commit `254888e` (the same commit as the first run; nothing was changed in the repository between them)
- osv-scanner: 2.7.1 (`osv-scanner --version`: osv-scanner 2.7.1, the version CI pins)
- Command: `scripts/verify.sh` from the repository root, exit code 0
- Result: **green**. Every step passed, the Mutation testing step was skipped because `src/domain/` did not change, and no `FORCE_MUTATION` was used.
- Environment: the same local fixes of the first run (`npm ci`, and the stale `.expo/types/router.d.ts` moved out of the repository). No other change.

```text
Types ................ passed (tsc --noEmit, no output)
Lint ................. passed (no output)
Format ............... passed (Prettier: all matched files use Prettier code style)
Focused/skipped ...... passed
Tests and coverage ... passed: Test Suites 380 passed, 380 total; Tests 4543 passed, 4543 total
                       Coverage: statements 98.85 %, branches 95.68 %, functions 98.9 %, lines 99.13 %
Traceability ......... passed: Traceability OK (3 specs checked)
Database ............. passed: Everything's fine
Expo Doctor .......... passed: 20/20 checks passed
Mutation testing ..... skipped (no domain changes)
Dependencies ......... passed
  npm audit: no unapproved high or critical advisories.
  osv-scanner 2.7.1: Loaded filter from .../osv-scanner.toml; scanned 1294 packages in package-lock.json
  Filtered 11 vulnerabilities from output (the exceptions listed in osv-scanner.toml, each with its approval date)
  No issues found
Secrets .............. passed: 343 commits scanned, no leaks found
Static analysis ...... passed: All checks passed
```

Full log: `/private/tmp/claude-501/-Users-rekeny--claude-spares-spare-OnH1mS/c75ecc03-1b6f-4a87-b7ea-93f6dd3eea71/scratchpad/verify-run2.log` (70 lines, no errors).

## Codex review (phase 8)

Full file: [codex-review.md](codex-review.md)

| #   | Finding | File | Severity | Status |
| --- | ------- | ---- | -------- | ------ |

Codex review at commit `3b4366b` (2026-12-03): no findings. BLOCKING: none. IMPORTANT: none. MINOR: none.

## Security (phase 8)

| #         | Finding                                                                                                                                                                                                                                                                                                                                                                          | Severity | Status |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------ |
| SEC-S19-1 | `e2e/README.md`, "How to run them", step 2: the Release build made with `npx expo run:*` does not set `APP_VARIANT=production`, so it keeps `android.permission.INTERNET` and the dev-client residue; it could be taken for the artifact to check or publish. Fix: say it is for testing only and that the release checks of `docs/security.md` run on the EAS production build. | Minor    | Fixed  |

Security audit of `main...3b4366b` (2026-12-03): no blocking or important findings. No rule that protects data, dependencies, the device or CI was weakened or lost; the new texts agree with `docs/security.md`; `e2e/README.md` holds no secret, personal path or unsafe command.

## Maestro (phase 9)

Not run: SMALL-19 changes only documentation, templates and comments. It touches no screen and no flow in `e2e/` (`AGENTS.md`, "Workflow").

## Verdict

- [x] No open blocking finding
- [x] Important findings fixed or accepted as pending by the developer (there were none; the minor SEC-S19-1 is fixed)
