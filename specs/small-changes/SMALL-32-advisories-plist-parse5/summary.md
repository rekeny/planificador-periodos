# Summary · SMALL-32 · Two high advisories in `plist` and `parse5`

- **Date:** 2026-12-22
- **Branch:** `fix/advisories-plist-parse5`
- **Approved by:** Fernando, 2026-12-22 (option (a), dated exceptions)

## What was done

`npm run verify` was failing on `main` at "Dependencies" because of two high advisories, and is green again. Each one has a dated exception, and a new test fails if the facts behind them stop being true. No dependency changes and the app does not change.

| Advisory            | Package              | Why the exception                                                                                            | Expires    |
| ------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------ | ---------- |
| GHSA-rwwr-mcmf-whxp | `plist` 3.1.1        | The vulnerable function, `parseBinary`, does not exist in this version. It is only loaded at prebuild        | 2027-03-21 |
| GHSA-wp8c-jm64-5g84 | `parse5` 7.3.0 (dev) | Development only. `jsdom` serves the web preset of `jest-expo`, which the project does not use: never loaded | 2027-03-21 |

Neither package is in the app's JavaScript bundle. How this was measured is in `form.md`.

## How

- `osv-scanner.toml`: two `[[IgnoredVulns]]` entries, and a header comment that no longer says that every exception is of medium severity.
- `tests/scripts/advisory-exceptions.test.ts` (new): two tests that read `package-lock.json`. Every installed `plist` must be a 3.x, and every installed `parse5` a development dependency. Each one also fails if it finds no copy of its package, which goes a little further than the form: then the exception is stale and is removed with its test.

## Why

- **No in-SDK update removes them:** `npx expo install --fix` finds nothing to update, and the latest `xcode` and `simple-plist` still ask for the old `plist`.
- **Exceptions and not `overrides`:** forcing `plist` 5 and `parse5` 8 also worked in a scratch copy, but it forces three major versions that the parents do not declare, to remove code that is not installed or never runs.
- **The guard test:** an exception hides an advisory by its ID, whatever version is installed.

## Verification

- Before: OSV-Scanner reports both advisories on `main`'s lockfile with the original `osv-scanner.toml`.
- After: `npm run verify` green, 448 suites and 5431 tests (details in `review.md`).
- The guard test passes before and after. It was shown to fail on altered copies of the lockfile.
- Codex review: F-1 (the verification report was not formatted, so the format check failed) and F-2 (this summary was missing), both fixed. No finding in the exceptions or the test.
- Security audit: passes, with nothing blocking or important. Two minor findings stay open: each reason in `osv-scanner.toml` names only one path to its package (SEC-SMALL32-1), and the guard test would not notice `parse5` starting to run or app code importing either chain (SEC-SMALL32-2).

## To learn

- **Transitive dependency:** a package we do not install ourselves. Here `expo-splash-screen` asks for `@expo/config-plugins`, which leads to `plist`.
- **`[[IgnoredVulns]]`:** `effectiveUntil` makes the exception expire, so the check fails again and the decision has to be made once more.
- **Build time and runtime:** a config plugin runs on the computer while it generates `ios/` and `android/`; only what Metro bundles runs on the phone.
- **A test about a file:** the new test does not run app code, it reads `package-lock.json` and states what must hold:

  ```ts
  const others = copies.filter(([, { version }]) => !version?.startsWith("3."));
  expect(others).toEqual([]);
  ```

## To check it

```bash
npm run verify
```

And the GitHub Actions verification of the PR. Nothing to test on a device.

## Pending

- Review both exceptions before 2027-03-21.
- Spec 003's branch also adds entries to `osv-scanner.toml`: when it merges `main`, keep both blocks, and rewrite the header so both sentences stay true.
- OSV-Scanner reports the old exception for GHSA-c6wh-w8c3-cv3g (`glob`) as unused. Not part of this change.
