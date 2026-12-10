# Review · SMALL-23

## Verification (phase 7)

2026-12-10, commit `e877921` (branch `claude/laughing-mayer-nr1xom`, clean working tree before the run), `PATH=$HOME/.local/bin:$PATH scripts/verify.sh`.

**Result: red at Expo Doctor, for a network reason. The run stopped there (exit 1), so the steps after it were run one by one, as `scripts/verify.sh` runs them.** Every step that ran here passed, except the two that could not reach their hosts from this cloud session (Expo Doctor, Semgrep) and osv-scanner, which could not query its database. None of the failures comes from the code. Each one must be confirmed by the GitHub Actions run of the PR, which runs `scripts/verify.sh` on a machine with network access.

| Step (as in `scripts/verify.sh`)            | Result here                | Why                                                                                                       |
| ------------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------- |
| Types (`tsc --noEmit`)                      | Passed                     |                                                                                                           |
| Lint (`eslint . --max-warnings 0`)          | Passed                     |                                                                                                           |
| Format (`prettier --check .`)               | Passed                     | "All matched files use Prettier code style!"                                                              |
| Focused or skipped tests                    | Passed                     |                                                                                                           |
| Tests and coverage (`jest --ci --coverage`) | Passed                     | 440 suites, 5331 tests, all passed                                                                        |
| Traceability                                | Passed                     | "Traceability OK (4 specs checked)."                                                                      |
| Database schema and migrations              | Passed                     | `drizzle-kit check`: "Everything's fine"                                                                  |
| Expo Doctor (`expo-doctor@1.21.6`)          | **2 of 20 failed, network** | Needs exp.host and the Expo directory API; this session cannot reach them (see below)                     |
| Mutation testing                            | Skipped by the script      | `src/domain/` has no change since `origin/main` (merge-base `6118d5d`), so `FORCE_MUTATION` was not needed |
| Dependencies: `npm audit` + `check-npm-audit.mjs` | Passed (run by hand)  | "npm audit: no unapproved high or critical advisories." Exit 0                                           |
| Dependencies: `osv-scanner`                 | **Could not run here, network** | `api.osv.dev` is blocked, so it found nothing to check; its "0 known vulnerabilities" is not valid       |
| Secrets (`gitleaks git`)                    | Passed (run by hand)       | "233 commits scanned", "no leaks found", exit 0                                                           |
| Static analysis (`semgrep`)                 | **Could not run here, network** | `semgrep.dev` is blocked, so the rule packs `p/typescript`, `p/react`, `p/secrets` could not be downloaded |

### Expo Doctor (network)

Output tail of the run that stopped the script:

```
Running 20 checks on your project...
Unexpected error while running 'Check Expo config (app.json/ app.config.js) schema' check:
TypeError: fetch failed
Error: getaddrinfo ENOTFOUND exp.host
This check requires a connection to the Expo API. Ensure your network connection is stable.
Warning: Could not fetch bundled native modules
18/20 checks passed. 2 checks failed. Possible issues detected:
✖ Check Expo config (app.json/ app.config.js) schema
✖ Validate packages against React Native Directory package metadata
Directory check failed with unexpected server response
2 checks failed, indicating possible issues with the project.
```

Both failed checks need a remote host (exp.host for the config schema, the React Native Directory metadata for the package check). The proxy refused `api.expo.dev` and `cdp.expo.dev` during the same run. The 18 local checks passed. To confirm: the GitHub Actions run of the PR.

### osv-scanner (network)

```
Scanned /home/user/planificador-periodos/package-lock.json file and found 1294 packages
Error during extraction: (extracting as vulnmatch/osvdev) max retries exceeded: attempt 4: request failed: Post "https://api.osv.dev/v1/querybatch": Forbidden (agent proxy: no rule or network setting allows this host)
/home/user/planificador-periodos/osv-scanner.toml has unused ignores: (10 GHSA entries)
Total 0 packages affected by 0 known vulnerabilities (0 Critical, 0 High, 0 Medium, 0 Low, 0 Unknown) from 0 ecosystems.
```

The process exited with status 127 (repeated, same result). The "0 known vulnerabilities" and the "unused ignores" warnings are a consequence of the failed query, not a clean result: no package was checked against the database. To confirm: the GitHub Actions run of the PR, where `api.osv.dev` is reachable.

### Semgrep (network)

```
requests.exceptions.ProxyError: HTTPSConnectionPool(host='semgrep.dev', port=443): Max retries exceeded with url: /c/p/typescript (Caused by ProxyError('Unable to connect to proxy', OSError('Tunnel connection failed: 403 Forbidden (agent proxy: no rule or network setting allows this host)')))
```

Exit status 2. No finding was reported, because no rule was loaded. To confirm: the GitHub Actions run of the PR.

### Tests and coverage (tail of the Jest run)

```
Statements   : 98.91% ( 2095/2118 )
Branches     : 95.9% ( 1008/1051 )
Functions    : 98.84% ( 686/694 )
Lines        : 99.16% ( 1889/1905 )
Test Suites: 440 passed, 440 total
Tests:       5331 passed, 5331 total
```

### Scope check

`git diff --name-only 6118d5d -- src/domain` is empty, so mutation testing was correctly skipped and the domain coverage threshold is not affected by this change. This change touches no file in `src/`.

### Result for the orchestrator

- **Green:** types, lint, format, focused tests, Jest (440 suites, 5331 tests), traceability, database, npm audit, gitleaks, Mutation (skipped: no domain change).
- **Not confirmed here (network):** Expo Doctor (2 of 20 checks), osv-scanner, Semgrep. The verification is not complete until the GitHub Actions run of the PR is green on these three.
- **Blocking failures found in the code:** none.
