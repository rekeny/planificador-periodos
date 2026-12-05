# Small change form · SMALL-22 · Exception for the glob advisory GHSA-c6wh-w8c3-cv3g

- **Date:** 2026-12-05
- **Branch:** `fix/dependency-advisories-3`
- **Approved by:** Fernando, 2026-12-05 (chat: "Sí, apruebo"); the corrected reason and origin table of SEC-S22-1 approved by Fernando, 2026-12-05 (chat: "Sí, apruebo").

## What

`osv-scanner.toml` gets one new `[[IgnoredVulns]]` entry for GHSA-c6wh-w8c3-cv3g, with its reason, an expiry of 90 days (2027-03-05) and Fernando's approval, so `scripts/verify.sh` and the GitHub Actions verification are green again. The app does not change.

## Why

GHSA-c6wh-w8c3-cv3g was published on 2026-12-04 (CVSS 6.3, Medium): glob's `ignore` option can be bypassed when the root path contains braces. `osv-scanner` in `scripts/verify.sh` now fails on `main` and on every branch:

| Package | Version | Fixed in | Where it comes from                                                                                                                                                                                                                      |
| ------- | ------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| glob    | 13.0.7  | 14.0.6   | `@jest/reporters`, `jest-config` and `jest-runtime` ask for `^13.0.6` (one top-level copy); already excepted for GHSA-3g3m-2fjr-6pw4 and GHSA-qxr8-q827-836c                                                                             |
| glob    | 10.5.0  | 14.0.6   | `test-exclude` 7.0.2 asks for `^10.4.1`, through `babel-plugin-istanbul` 8.0.0; seven copies, under `@jest/core`, `jest-runner`, `jest-snapshot`, `jest-expo` and the `test-exclude` of `@jest/reporters`, `jest-config`, `jest-runtime` |
| glob    | 7.2.3   | 14.0.6   | `test-exclude` 6.0.0 asks for `^7.1.4`, through `babel-plugin-istanbul` 6.1.1 (`babel-jest`, `@react-native/jest-preset`); dev                                                                                                           |

The only fix is glob 14, a major version that none of these packages asks for, so it cannot be fixed by updating within the same Expo SDK. This is the same situation as the glob exceptions Fernando approved on 2026-11-10 and 2026-12-01. It was found by T022 of spec 002 (branch `002-light-red-without-border`), whose commit waits for this change.

Risk: glob is used by Jest and its coverage tooling (`test-exclude`) on the developer's machine and in CI, with paths and patterns from this repository. `src/` does not import it, and the app's user never gives it a path. The copies marked non-dev reach the non-dev tree only through the optional peer chain of expo-router, as recorded for GHSA-qxr8-q827-836c; the Security role confirms it is not in the Release JavaScript bundle.

## How

- `osv-scanner.toml`: one new entry, in the format of the existing ones:

  ```toml
  [[IgnoredVulns]]
  id = "GHSA-c6wh-w8c3-cv3g"
  effectiveUntil = 2027-03-05T00:00:00Z
  reason = "glob 13.0.7, 10.5.0 and 7.2.3, indirect from Jest (@jest/reporters, jest-config and jest-runtime ask for ^13.0.6) and from test-exclude 7.0.2 and 6.0.0 (they ask for ^10.4.1 and ^7.1.4 and come through babel-plugin-istanbul from Jest and jest-expo); the fix needs glob 14, a major version we do not control: the latest Jest and test-exclude still ask for ^13. It reaches the non-dev tree only through the optional peer chain of expo-router; src/ does not import it and it was not found in the Release JavaScript bundle. Medium: an absolute ignore pattern is bypassed when the root path has braces, and the tools only get paths from this repository, not from the app's user. Approved by Fernando on 2026-12-05."
  ```

- `specs/small-changes/SMALL-22-dependency-advisories-3/`: this form, `review.md` (verification and Security audit), `codex-review.md` and `summary.md`.
- No `package.json` or `package-lock.json` change, no code change.

## Why it is small

It changes no specified behaviour, does not touch `src/domain/` or any code, and only records a dependency exception under the rules of `docs/security.md` ("Exceptions"). It touches dependencies and configuration, so the Security role audits it.

## Tests

- Before: `scripts/verify.sh` fails at the Dependencies step: `osv-scanner` reports 3 packages affected by GHSA-c6wh-w8c3-cv3g.
- After: the Dependencies step is green, and `scripts/check-npm-audit.mjs` accepts the new entry (single full datetime `effectiveUntil`, at most 90 days away, reason present).
- No test is added or changed: the check that fails is the verification itself.

## To learn

- **Transitive dependency:** a package we do not install ourselves, pulled in by another one (here Jest asks for glob). We cannot update it on our own without breaking what asks for it.
- **Semver major version:** glob 14 may break the API that Jest expects from glob 10 or 13, so npm will not install it for them.
- **`osv-scanner.toml` exceptions:** an exception silences one advisory until its `effectiveUntil` date; after that the check fails again and the decision has to be made once more.

## To check it

- Nothing to test on a device: the app does not change.
- `npm run verify` is green, and the GitHub Actions verification of the PR is green.

## Pending

- Nothing. When the exception expires (2027-03-05), check whether Jest and Expo already accept glob 14.
