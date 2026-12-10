# Review · SMALL-23

## Verification (phase 7)

2026-12-10, commit `e877921` (branch `claude/laughing-mayer-nr1xom`, clean working tree before the run), `PATH=$HOME/.local/bin:$PATH scripts/verify.sh`.

**Result: red at Expo Doctor, for a network reason. The run stopped there (exit 1), so the steps after it were run one by one, as `scripts/verify.sh` runs them.** Every step that ran here passed, except the two that could not reach their hosts from this cloud session (Expo Doctor, Semgrep) and osv-scanner, which could not query its database. None of the failures comes from the code. Each one must be confirmed by the GitHub Actions run of the PR, which runs `scripts/verify.sh` on a machine with network access.

| Step (as in `scripts/verify.sh`)                  | Result here                     | Why                                                                                                        |
| ------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Types (`tsc --noEmit`)                            | Passed                          |                                                                                                            |
| Lint (`eslint . --max-warnings 0`)                | Passed                          |                                                                                                            |
| Format (`prettier --check .`)                     | Passed                          | "All matched files use Prettier code style!"                                                               |
| Focused or skipped tests                          | Passed                          |                                                                                                            |
| Tests and coverage (`jest --ci --coverage`)       | Passed                          | 440 suites, 5331 tests, all passed                                                                         |
| Traceability                                      | Passed                          | "Traceability OK (4 specs checked)."                                                                       |
| Database schema and migrations                    | Passed                          | `drizzle-kit check`: "Everything's fine"                                                                   |
| Expo Doctor (`expo-doctor@1.21.6`)                | **2 of 20 failed, network**     | Needs exp.host and the Expo directory API; this session cannot reach them (see below)                      |
| Mutation testing                                  | Skipped by the script           | `src/domain/` has no change since `origin/main` (merge-base `6118d5d`), so `FORCE_MUTATION` was not needed |
| Dependencies: `npm audit` + `check-npm-audit.mjs` | Passed (run by hand)            | "npm audit: no unapproved high or critical advisories." Exit 0                                             |
| Dependencies: `osv-scanner`                       | **Could not run here, network** | `api.osv.dev` is blocked, so it found nothing to check; its "0 known vulnerabilities" is not valid         |
| Secrets (`gitleaks git`)                          | Passed (run by hand)            | "233 commits scanned", "no leaks found", exit 0                                                            |
| Static analysis (`semgrep`)                       | **Could not run here, network** | `semgrep.dev` is blocked, so the rule packs `p/typescript`, `p/react`, `p/secrets` could not be downloaded |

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

### Re-run on the Mac (2026-12-10)

2026-12-10, commit `37b4eef` (`SMALL-23: merge main into claude/laughing-mayer-nr1xom`, which brought in `main` with SMALL-24 and the Expo SDK 58 updates), branch `claude/laughing-mayer-nr1xom`, `npm run verify` on the developer's Mac, after `npm ci`. The tree was clean before the run; `.expo/` is git-ignored and `expo-env.d.ts` did not exist, so nothing had to be moved out of the repository.

**Result: green. `npm run verify` exit code 0, "All checks passed".** Output saved in the session scratchpad (`/private/tmp/claude-501/s/344667261843/scratchpad/verify1.log`), not in the repository.

This run supersedes the network-dependent results above. Expo Doctor, osv-scanner and Semgrep were now run for real, and what they reported:

| Step                                              | Result on the Mac                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Types, lint, format                               | Passed ("All matched files use Prettier code style!")                                                                                                                                                                                                                                                            |
| Focused or skipped tests                          | Passed                                                                                                                                                                                                                                                                                                           |
| Tests and coverage (`jest --ci --coverage`)       | Passed: 441 suites, 5363 tests, all passed (the cloud run had 440 and 5331, before the merge of SMALL-24)                                                                                                                                                                                                        |
| Coverage                                          | Statements 98.91%, branches 95.9%, functions 98.84%, lines 99.16%                                                                                                                                                                                                                                                |
| Traceability                                      | Passed ("Traceability OK (4 specs checked).")                                                                                                                                                                                                                                                                    |
| Database schema and migrations                    | Passed ("Everything's fine")                                                                                                                                                                                                                                                                                     |
| Expo Doctor                                       | **Passed: "20/20 checks passed. No issues detected!"** (the cloud run had 2 of 20 failing for network reasons; that failure no longer applies)                                                                                                                                                                   |
| Mutation testing                                  | Skipped by the script: no domain changes                                                                                                                                                                                                                                                                         |
| Dependencies: `npm audit` + `check-npm-audit.mjs` | Passed: "no unapproved high or critical advisories."                                                                                                                                                                                                                                                             |
| Dependencies: `osv-scanner`                       | **Passed: "No issues found"**, 1279 packages scanned; 14 advisories filtered by `osv-scanner.toml`, each one with an approval by Fernando dated 2026-11-10, 2026-12-01 or 2026-12-05 (the cloud run found 0 packages because the database was unreachable; that result is not valid and is replaced by this one) |
| Secrets (`gitleaks`)                              | Passed: "432 commits scanned", "no leaks found" (the cloud run scanned 233)                                                                                                                                                                                                                                      |
| Static analysis (`semgrep`)                       | **Passed: "All checks passed"** (the cloud run could not download the rule packs)                                                                                                                                                                                                                                |

Statements of the earlier verification that are now outdated: the "Expo Doctor 2 of 20 failed, network" row and its section, the "osv-scanner could not run" row and its section, the "Semgrep could not run" row and its section, and the item "not confirmed here" in "Result for the orchestrator". They are kept as recorded. The pending check "GitHub Actions run of the PR is green on Expo Doctor, osv-scanner and Semgrep" in the Security section can now be confirmed by this local run, but the GitHub Actions run of the PR is still the reference for the merge.

Blocking findings from this run: none. No file in `src/` or in the tests was changed by this run; only this file was edited.

## Security (phase 8)

2026-12-10, Security role, `git diff main...HEAD` of branch `claude/laughing-mayer-nr1xom` against the "Audit of each change" list of `docs/security.md`. The change touches configuration (`eas.json`, a comment in `app.config.js`) and documentation. No dependency is added and no file in `src/` changes.

**Result: no BLOCKING finding. 3 IMPORTANT and 4 MINOR.** The three IMPORTANT ones are documentation or `.gitignore` gaps around the signing key and the install instructions, cheap to fix before the first APK is shared.

### What was checked and holds

- **The `production` profile gives the hardened build.** `eas.json` lines 7 to 11: `env.APP_VARIANT` is exactly `"production"`, no `developmentClient`, `android.buildType: "apk"`, `autoIncrement: true`. EAS applies the profile `env` while it evaluates `app.config.js` (on the CLI and on the build worker), and `app.config.js` reads `process.env.APP_VARIANT` at every call and compares it with `!== "production"`. The `android.permission.INTERNET` block, `addGeneratedScheme: false` and the ATS replacement then apply. `app.config.js` changed only in its header comment (no code change, lines 9 to 11).
- **The tests would catch a profile that ships INTERNET.** `tests/plugins/eas-profile-checks.ts` resolves `extends` and per-platform `android.env` / `ios.env` overrides and requires exactly `"production"` for every profile that does not set `developmentClient: true`. Covered by `eas-production-profile-variant.test.ts` (missing env, wrong value, child dropping env, chains, cycles, a profile named "development" without the flag) and `eas-production-profile-platform.test.ts` (platform overrides, `buildType`, `autoIncrement`, `developmentClient`, missing `cli` block). They read the real `eas.json`. The `INTERNET` block itself is already tested in `tests/plugins/blocked-permissions-config.test.ts`. See SEC-S23-5 for what they do not cover.
- **No secret in the repository.** The diff has no keystore, password or token. `git ls-files` shows no `credentials.json`, keystore or `.env` file. gitleaks was green in the verification. `.gitignore` already covers `*.jks`, `*.p12`, `*.p8`, `*.key`, `*.pem`, `*.mobileprovision` (see SEC-S23-1 for what it does not).
- **`cli.requireCommit: true`** (`eas.json` line 5) is a valid key of `@expo/eas-json` 28.2.0 and makes EAS refuse a dirty tree. It does not prove the commit is pushed (SEC-S23-4).
- **`npx eas-cli@28.2.0`** (`docs/release.md` line 5 and all commands). Checked on the npm registry on 2026-12-10: the version exists and is the current `latest`; it was published on 2026-12-05 by the Expo maintainers; it carries a SLSA provenance attestation; it declares no `preinstall`, `install` or `postinstall` script; its direct dependencies are mostly exact versions. Keeping it out of `package.json` keeps its tree out of `npm audit` and OSV-Scanner, as ADR-009 says; the cost is that nothing scans it (SEC-S23-6).
- **Permissions, backup, state, data:** `app.json` is unchanged, so `allowBackup: false`, the four blocked permissions and the backup-exclusion plugin stay. No network call, no data in logs, no route, no database or navigation change.
- **Workflows:** untouched.
- **Commands run here:** `npm view eas-cli` (registry only). `npm audit`, osv-scanner, gitleaks and Semgrep results are those of the verification section above (osv-scanner and Semgrep still to be confirmed by the GitHub Actions run).

### Findings

**SEC-S23-1 · IMPORTANT · `.gitignore` does not cover the files EAS writes when credentials are downloaded**

- File: `/home/user/planificador-periodos/.gitignore` (native block, lines 14 to 19) and `docs/release.md` lines 32 to 38.
- `eas credentials` can write `credentials.json` (plain text: keystore path, keystore password, key alias, key password) and the keystore under `credentials/android/`, and a keystore saved by hand often ends as `*.keystore`. `.gitignore` covers `*.jks` only, so `credentials.json` and `*.keystore` would show up as untracked files. With `cli.requireCommit: true`, EAS complains about an unclean tree, which pushes whoever sees it toward `git add -A`. A committed `credentials.json` on a public repository (`rekeny/planificador-periodos`) exposes the key of every coach's installation, and a force-push does not undo it. gitleaks scans after the commit, not before.
- Fix: add to `.gitignore` `credentials.json`, `credentials/`, `*.keystore` and `*.pfx`. Add to the backup step of `docs/release.md` that the downloaded files must be moved out of the repository folder at once, and that `git status` must be clean afterwards.

**SEC-S23-2 · IMPORTANT · The keystore backup instructions are not enough to restore the key, and the account that holds it is not protected**

- File: `docs/release.md` lines 32 to 38 and 93 to 95; `docs/security.md` line 45 (backup item).
- The loss of the key is the one irreversible failure of this change (ADR-009, Consequences). The guide says to "download the keystore" and keep "its passwords", but:
  - it does not say that the CLI prints three values that are needed together with the file (keystore password, key alias, key password) and that the file alone is useless;
  - it does not say where the file lands (the current folder, which is the repository, see SEC-S23-1);
  - it does not ask to check the backup (`keytool -list -keystore <file>` opens it with the password) nor to keep two copies in different places;
  - it does not record the certificate fingerprint of the first APK (`apksigner verify --print-certs app.apk`, SHA-256), so "check that the build used the keystore of the first build" (line 95) has nothing to compare with;
  - the Expo account holds the key and starts every build, so a taken-over account can sign an APK that every coach's phone accepts as an update. Nothing asks for two-factor authentication on the Expo and GitHub accounts.
- Fix: extend step 4 of "Once" with the three values, "move the file out of the repository", the `keytool -list` check and two copies. Add the SHA-256 of the signing certificate to the first row of "Published versions" (or a line under it) and the same check to "Each release" step 5. Add "turn on two-factor authentication on the Expo and GitHub accounts" to "Once". Add the same to the backup item of `docs/security.md`.

**SEC-S23-3 · IMPORTANT · The instructions for the coaches leave "install unknown apps" on and say nothing about where the APK comes from**

- File: `docs/release.md` lines 84 to 91 and line 66 ("Share the APK with the coaches").
- Coaches are told to allow their messaging or files app to install unknown apps, and never to turn it off again. That permission stays for every file that app ever opens. The only thing that tells a coach the file is genuine is that Fernando sent it, and the guide does not say so, nor how to share it without it being swapped (a shared folder open to anyone with the link). The app holds children's names. Android may also show a Play Protect warning for an app from an unknown developer, and a coach who has not been told to expect it will either give up or learn to tap through such warnings.
- Fix: in "What to tell the coaches" add: turn "install unknown apps" off again for that app after installing; install only a file that Fernando sent to you directly, and ask him if in doubt; do not forward the APK; a Play Protect "unknown developer" notice is expected for this app and Fernando can confirm it. In step 8, share only through a direct message or a folder shared with named people, never an open link. Optionally publish the SHA-256 of each APK in the table (a `Checksum` column) so a coach who wants can compare it.

**SEC-S23-4 · MINOR · Nothing ties the APK to a pushed commit of `main`**

- File: `docs/release.md` lines 49 to 66; `eas.json` line 5.
- `cli.requireCommit` guarantees a clean tree, not that `HEAD` is a commit of `origin/main`: a build from a local commit that was never pushed passes, and the tag in step 6 is placed afterwards on whatever `HEAD` is. The "Commit" column of the table would then name a commit that nobody can review.
- Fix: add before step 3 `git fetch origin && git status -sb`, and require `HEAD` equal to `origin/main` (`git rev-parse HEAD origin/main` print the same hash). In step 6 say to tag the commit shown on the EAS build page, and record that hash in the table.

**SEC-S23-5 · MINOR · The tests do not pin the other `eas.json` keys that could change what is built or how it is signed**

- File: `tests/plugins/eas-profile-checks.ts` lines 92 to 150 (`appVariantProblems`, `productionProblems`).
- They check `env`, `developmentClient`, `buildType`, `autoIncrement` and `cli`. A later edit that adds to the production profile `android.gradleCommand` (for example `:app:assembleDebug`), `prebuildCommand`, `credentialsSource: "local"` (signing from a `credentials.json` in the repository) or `distribution: "internal"` would pass every test. There is also no test that evaluates `app.config.js` with the `env` of the real `production` profile and expects `INTERNET` in `blockedPermissions`, so a rename of `APP_VARIANT` on one side only would go unseen.
- Fix: in `productionProblems`, fail when the resolved profile sets `gradleCommand`, `prebuildCommand` or `credentialsSource` (other than the default) on either platform, and add one test that calls `app.config.js` with `process.env.APP_VARIANT` taken from the resolved production profile and asserts that `android.blockedPermissions` contains `android.permission.INTERNET`. The artifact check ("Pending for the release", below) remains the final guard.

**SEC-S23-6 · MINOR · `npx eas-cli@28.2.0` runs unscanned code with the Expo account's credentials**

- File: `docs/release.md` lines 5 to 6, `docs/decisions/ADR-009-android-apk-distribution.md` (Decision 2).
- The exact version is pinned and verified (see above), but npm resolves the few dependency ranges at each run and nothing audits the tool. It logs in with the Expo account and receives the signing key. `cli.version` is a floor (`>= 28.2.0`), not a pin, which is harmless with `npx` at a fixed version but not what ADR-009 says ("the same range").
- Fix: add to `docs/release.md` how to change the version: only on purpose, choosing a release that is at least a week old, with `npm view eas-cli@X dist.attestations` showing provenance and no `preinstall`/`install`/`postinstall` script, and changing `cli.version` in the same commit. Leave `cli.version` as it is or pin it, and fix the ADR wording ("a floor equal to the version") in the same edit.

**SEC-S23-7 · MINOR · `eas init` and the first build ask questions whose wrong answer breaks a principle**

- File: `docs/release.md` lines 15 to 30.
- `eas init` and `eas build` may offer to configure other EAS services. `expo-updates` or EAS Update would download code from the network (constitution, principle 3; `AGENTS.md`, "No over-the-air updates"). The guide says to answer yes only to the keystore question but not to refuse the rest.
- Fix: add under step 3 "Answer no to anything that adds `expo-updates` or EAS Update, and run `git diff` afterwards: `app.json` must only gain `owner` and `extra.eas.projectId`".

### Pending for the release (not findings of this diff)

These cannot be done until Fernando builds the first APK on his Mac. They stay open in `docs/security.md` ("Before each release") and are recorded here so they are not forgotten.

- [ ] `apkanalyzer manifest permissions` or `aapt2 dump permissions` on the APK: `android.permission.INTERNET` absent, and the four blocked permissions absent. This is also the final check that the `APP_VARIANT` of the profile reached `app.config.js` on the EAS worker.
- [ ] Merged `AndroidManifest.xml` of the APK: no `exp+` scheme, `android:allowBackup="false"`, `dataExtractionRules` and `fullBackupContent` present, `android:debuggable` not true, no `usesCleartextTraffic="true"`, no `tools:node="remove"` left unresolved.
- [ ] `gradle.properties` / the build: no `expo.devlauncher.configureInRelease` or `expo.devmenu.configureInRelease`.
- [ ] MobSF on the APK with no open high findings.
- [ ] `apksigner verify --print-certs`: signed with the EAS keystore; record the SHA-256 (SEC-S23-2).
- [ ] The keystore backup exists, opens with `keytool -list`, and is outside the repository.
- [ ] `apkanalyzer manifest version-name` is 1.0.0 and `version-code` is 1.
- [ ] Install on a real phone: works offline, data survives a close and reopen, a second APK installs as an update over the first.
- [ ] The GitHub Actions run of the PR is green on Expo Doctor, osv-scanner and Semgrep (not confirmed in the verification here).

### Fixes of the Security findings

| Finding   | Fix                                                                                                                                                                                                                                                                                                                                                                                                                                               | Commit    |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| SEC-S23-1 | `.gitignore` ignores `*.keystore`, `*.pfx`, `credentials.json` and `credentials/`; `docs/release.md` says to move downloaded credentials out of the repository, check `git status` and never `git add -A` after `eas credentials`                                                                                                                                                                                                                 | `8b0566a` |
| SEC-S23-2 | `docs/release.md`: passwords and alias kept with the file, `keytool -list -v` check, second copy, two-factor authentication on Expo and GitHub, signing certificate SHA-256 recorded after the first build and compared on every release                                                                                                                                                                                                          | `8b0566a` |
| SEC-S23-3 | `docs/release.md`: coaches turn "install unknown apps" off again, install only a file Fernando sent them directly and do not forward it, Play Protect warning expected; Fernando never shares by public link; SHA-256 column in the published versions table                                                                                                                                                                                      | `8b0566a` |
| SEC-S23-4 | `docs/release.md`: before building, `HEAD` must equal `origin/main`; the tag goes on the commit shown on the EAS build page                                                                                                                                                                                                                                                                                                                       | `8b0566a` |
| SEC-S23-5 | `tests/plugins/eas-profile-checks.ts` (`DEFAULT_ONLY`, `buildOverrideProblems`) and `eas-production-profile-overrides.test.ts`: `gradleCommand`, `prebuildCommand`, `credentialsSource` other than remote and `distribution` other than store fail, at profile, platform and `extends` level; a test evaluates `app.config.js` with the profile's Android env and expects `INTERNET` blocked. Each guard was removed in turn and its tests failed | `c415e04` |
| SEC-S23-6 | `docs/release.md`, "Updating eas-cli": a release at least a week old, provenance, no install scripts, guide and `cli.version` floor changed in one commit. ADR-009 says "the same range in `cli.version`": read it as the floor `>=` of the pinned version; the ADR text is left as accepted                                                                                                                                                      | `8b0566a` |
| SEC-S23-7 | `docs/release.md`: decline EAS Update and `expo-updates` at `eas init` and at the first build; `git diff app.json` must show only `owner` and `extra.eas.projectId`                                                                                                                                                                                                                                                                               | `8b0566a` |

No BLOCKING finding was raised, so phase 8 does not send the change back to phase 6. The Codex review (`scripts/review.sh`) is still to run: the Codex CLI is not available in the cloud session, so Fernando runs it on the Mac.

## Codex review (phase 8, 2026-12-10)

Reviewed commit `3cbbdf5` (`SMALL-23: verification on the Mac recorded`), branch `claude/laughing-mayer-nr1xom` against `origin/main`. Full output in `codex-review.md` of this folder. Codex verdict: **changes requested.**

| ID       | Severity | File                                                         | Line | Status | Finding and proposed fix                                                                                                                                                                                                                                                                                                                                                                        |
| -------- | -------- | ------------------------------------------------------------ | ---- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-S23-01 | BLOCKING | `specs/small-changes/SMALL-23-android-apk-release/review.md` | 93   | Fixed  | The verification table added in "Re-run on the Mac" fails Prettier (`prettier --check` exit code 1, reproduced by Codex), so `scripts/verify.sh` and CI would stop at the format step. The recorded green verification does not cover the final edits of this document. Proposed fix: format this file with Prettier, rerun verification and record the result while preserving the formatting. |

Codex also reported no IMPORTANT and no MINOR findings. Its checks on requirements and scope, constitution and architecture, tests, security and explanations raised nothing else. Codex could not start Jest in its read-only sandbox (cache write blocked); the Jest run is covered by the Mac re-run above.

Verdict of this review: **not approved.** F-S23-01 is BLOCKING and stays open until it is fixed in phase 6 and verification is rerun.

F-S23-01 fixed on 2026-12-10 (phase 6): this file was formatted with Prettier, table padding only. The earlier green run of "Re-run on the Mac" was taken before its table was written; a new full `npm run verify` after the formatting, on `0db1e80` plus that change, exited with code 0, "All checks passed": 441 suites and 5363 tests passed; coverage 98.91% statements, 95.9% branches, 98.84% functions, 99.16% lines; Expo Doctor 20/20; mutation testing skipped (no domain changes); no unapproved advisories (`npm audit`), no issues (`osv-scanner`), no leaks in 434 commits (`gitleaks`), Semgrep passed. The status and this paragraph were written after the run, and `prettier --check .` was run again on the final document.

### Second run (phase 8, 2026-12-10)

Reviewed commit `58c6e84` (`F-S23-01: format the SMALL-23 review`), branch `claude/laughing-mayer-nr1xom` against `origin/main`. Full output in `codex-review.md` of this folder, overwriting the first run's file; the first run's output stays in git history at `0db1e80`. Codex verdict: **no blocking findings** (F-S23-01 confirmed fixed).

| ID       | Severity | File                                                              | Line | Status  | Finding and proposed fix                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------- | -------- | ----------------------------------------------------------------- | ---- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-S23-02 | MINOR    | `tests/plugins/eas-profile-checks.ts` (also the merge at line 34) | 78   | Pending | The checker replaces `env` wholesale, whereas EAS CLI 28.2.0 merges environment keys. For example, adding `android.env: { OTHER: "1" }` keeps the profile's `APP_VARIANT=production` in EAS, but this checker reports it missing. The current production profile is unaffected. Proposed fix: merge environment keys during inheritance and platform resolution, and update the tests to accept inherited values and reject explicit incorrect `APP_VARIANT` overrides. |

Codex: BLOCKING none, IMPORTANT none, MINOR F-S23-02 (above). Its six checks (requirements and scope, constitution and conventions, tests, security, explanations, simplicity) raised nothing else. Jest could not start in Codex's read-only sandbox (cache write blocked); the Jest run is covered by the Mac re-run above.

Verdict of this run: **no blocking finding.** F-S23-02 is MINOR, so it does not block closing; it is recorded as open unless the developer accepts it as pending.

**F-S23-02 accepted as pending** by Fernando on 2026-12-10 (chat: "Sí, déjalo pendiente"). The current production profile is unaffected.
