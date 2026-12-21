# Review · SMALL-30 · CI verification timeout

## Codex review

Source: `codex-review.md` in this folder (commit fa4167d, branch fix/ci-verify-timeout against origin/main, run 2026-12-21 10:04).

Verdict from Codex: no implementation defects; no BLOCKING or MINOR findings; one IMPORTANT documentation finding.

| ID           | Severity  | Finding                                                                                                                                                                                                                                                                                   | Status |
| ------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| F-SMALL30-01 | IMPORTANT | The SMALL-30 folder has no `review.md` or `summary.md`. The form lacks the required verification output and implementation report. Fix: add `review.md` with the full `scripts/verify.sh` output and `summary.md` explaining the changes, the validation and the pending CI confirmation. | Fixed  |

Checks reported by Codex, with no findings: requirements and scope, constitution and architecture, tests (none deleted, skipped or weakened), security (no dependencies, network calls, logging, queries or permissions added), simplicity.

Codex validation: `git diff --check origin/main...HEAD` passed. Read-only assertions rejected limits of 40 and 59, a missing timeout and duplicate timeouts. Jest could not start because the sandbox denied its temporary cache write, so the full verification suite was not run in the review.

## Verification

Run on 2026-12-21, commit `fa4167d` (branch `fix/ci-verify-timeout`), with `scripts/verify.sh` (no `FORCE_MUTATION`). Result: green, exit code 0.

Steps, in order, all passed:

- Route types
- Types
- Lint
- Format
- Focused or skipped tests
- Tests and coverage: 445 suites passed, 5376 tests passed, statements 98.91 % (2096/2119)
- Traceability: OK (4 specs checked)
- Database schema and migrations
- Expo Doctor: 20/20 checks passed
- Mutation testing: skipped, no domain changes (`src/domain/` is not touched by this small change)
- Dependencies: passed, with the approved exceptions of the Security audit
- Secrets
- Static analysis

Final line of the output: `✔ All checks passed`

Earlier mutation run: the same code before the commit, at `342a047` (equal to `origin/main`, so mutation testing ran), was green with a mutation score of 94.98 over 840 mutants.

## Verdict

No blocking finding. F-SMALL30-01 is fixed, without code: the verification output is in this file, under "Verification", and `summary.md` was written after the review. Classification and severity are as given by Codex.

## Security

Audit of `fa4167d` against `origin/main` (`342a047`), 2026-12-21, by the Security role.

**No findings: none blocking, important or minor.**

What changes: `timeout-minutes` of the `verify` job goes from 40 to 60, with a comment, plus one test that reads the workflow as text and the form. No dependency, lock file, `app.json`, script, `src/` or plugin change, so the app items of "Audit of each change" in `docs/security.md` (permissions, backups, database, routes, deletions) do not apply.

The longer limit, in a public repository:

- A hung or abusive run can now hold a runner for 20 more minutes. The job declares `permissions: contents: read`, uses no repository secrets and runs on `pull_request`, not `pull_request_target`, so the extra time gives no new access. The repository's default token permission is also `read`.
- The limit is not a control against fork pull requests: a fork can edit its own copy of the workflow. The repository asks for approval before running workflows of first-time contributors (`first_time_contributors`).
- The test sets only a lower bound (at least 60), so a later raise would pass it. Such a change is still audited as any change in `.github/`.

Workflow controls, unchanged: minimal token permissions, actions pinned by commit SHA, gitleaks and OSV-Scanner binaries checked by SHA-256, Semgrep pinned by version.

Checks run on the branch:

| Check                                                               | Result                                                          |
| ------------------------------------------------------------------- | --------------------------------------------------------------- |
| `npx jest tests/scripts/verify-workflow`                            | 2 suites, 6 tests passed                                        |
| `npm audit --omit=dev` with `scripts/check-npm-audit.mjs`           | No unapproved high or critical advisories                       |
| `npm audit`, development included                                   | 36 moderate, below the threshold; the lock file does not change |
| `osv-scanner scan source --lockfile=package-lock.json`              | No issues (14 filtered by the approved exceptions)              |
| `gitleaks git`                                                      | 486 commits, no leaks                                           |
| `semgrep` (`p/typescript`, `p/react`, `p/secrets` on `src scripts`) | Exit 0, no findings                                             |

The full `scripts/verify.sh` was not run in this audit.
