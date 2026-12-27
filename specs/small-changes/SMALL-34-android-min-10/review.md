# Review · SMALL-34

## Verification

- **Date:** 2026-12-26
- **Commit:** `f9eec9b` (branch `fix/android-min-10`), the commit reviewed by Codex
- **Command:** `scripts/verify.sh` (`npm run verify`), run by the implementer on this code. Not re-run in this review.
- **Exit status:** 0, green
- **Counts:** `Test Suites: 549 passed, 549 total`; `Tests: 7317 passed, 7317 total`
- **Expo Doctor:** 20/20 checks passed
- **Dependencies:** clean
- **Secrets:** clean
- **Static analysis:** clean
- **Mutation testing:** skipped, no change under `src/domain/`

## Codex review

- **Command:** `scripts/review.sh specs/small-changes/SMALL-34-android-min-10`
- **Output:** `codex-review.md` in this folder
- **Verdict from Codex:** one IMPORTANT and one MINOR finding, no BLOCKING finding

| ID  | Severity  | Finding                                                                                                                                                                                                                                                                                                                                                 | Status                                                                                                                                                                                                                                                                                                                 |
| --- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C-1 | IMPORTANT | Required verification and reports are missing: `review.md` and `summary.md` do not exist, and there is no attached `scripts/verify.sh` output or Security audit.                                                                                                                                                                                        | Partly resolved in this file: the verification output and the review are recorded here. `summary.md` is not written yet (it comes after the reviews, so it is not counted as a finding). The Security audit is in `security.md`, being written in parallel. The severity is open for the orchestrator (see questions). |
| C-2 | MINOR     | The iOS preservation test does not cover Podfile changes. `tests/plugins/android-min-sdk.test.ts` checks two absent keys and a partial template match, and `tests/plugins/android-min-sdk-project.ts` excludes `Podfile.properties.json` from the comparison. An unintended `ios.privacyManifestAggregationEnabled: false` would pass these assertions. | Open. Suggestion only; not changed in this review.                                                                                                                                                                                                                                                                     |

Codex's own validation notes, as reported in `codex-review.md`: TypeScript, targeted ESLint and formatting, focused or skipped test scanning, traceability and diff whitespace checks passed. Direct execution of the Android property mods produced API 29 for development and production, without overriding target or compile SDK. Jest could not start in Codex's read-only sandbox (cache write denied), and the full verification, vulnerability scanners, native builds and APK checks were not re-run by Codex.

## Orchestrator's notes

- **C-1** is closed: the verification is above, the Security audit is in `security.md` and `summary.md` is written.
- **C-2** is left as pending: a stronger test, with no defect behind it. The Security audit compared the iOS project with and without the plugin and found the same behaviour.

## Security

Audit of commit `f9eec9b`, full report in `security.md`: **passes**, no blocking and no important finding.

| ID        | Severity | Finding                                                                                                                                                              | Status  |
| --------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| SEC-S34-1 | Minor    | Nothing keeps the `expo-build-properties` entry of `app.json` limited to `android.minSdkVersion`; suggested as a line of `docs/security.md`, «Audit of each change». | Pending |

## The released APK, 2026-12-26

EAS build `718bee6e-6198-4e5b-ab65-8c459337df30`, commit `2d16493`, tagged `v1.1.0`. SHA-256 `d2e318831bf3be1ccc095b0974fcae5747728a534a320a517dea918ed140f005`.

- `apkanalyzer`: version 1.1.0, versionCode 4, `min-sdk` 29, `target-sdk` 36. Permissions `CAMERA` and the app's own receiver permission; no `INTERNET`, `RECORD_AUDIO`, `ACCESS_NETWORK_STATE` or code-scanner meta-data. The manifest differs from the versionCode 3 build only in `versionCode` and `minSdkVersion`.
- `apksigner`: the same certificate as the 1.0.0 APK.
- JavaScript bundle: no `zxing-wasm`, `barcode-detector` or `expo-updates`.
- MobSF, run on the Mac without network: no high finding; 14 warnings, the same as on versionCode 3; no trackers.
- Android emulator, API 37: `us1-teams-and-players`, `003-share` and `003-import` pass (290 commands), with no crash.
- Not checked: a real Android phone, and a camera reading a code.
