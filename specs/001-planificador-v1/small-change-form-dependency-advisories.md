# Small change form · The dependency check passes again after the advisories of 2026-12-01

- **ID:** SMALL-14
- **Date:** 2026-12-01
- **Branch:** `fix/dependency-advisories`, from `main` (`7575068`)
- **Approved by:** Fernando, 2026-12-01 (chat), including the `glob` exception

## What

1. `cross-spawn` goes from 7.0.6 to 7.1.2, only in `package-lock.json`.
2. `GHSA-qxr8-q827-836c` (`glob` 13.0.7) is recorded as an exception in `osv-scanner.toml`, until 2027-02-28. Approving this form approves that exception.

## Why

Both advisories were published on 2026-12-01. The Dependencies step of `scripts/verify.sh` now fails with the dependency files of `main`, so no branch can get a green verification.

**`cross-spawn`: `GHSA-ghv9-86vm-4v8m`, critical.** Command injection on Windows when a batch file is spawned. It comes through Expo, React Native developer tools, ESLint, Jest and others, which all ask for a 7.x version. According to the project's [changelog](https://github.com/moxystudio/node-cross-spawn/blob/master/CHANGELOG.md), 7.1.0 fixes it, 7.1.1 closes a gap left in that fix and 7.1.2 fixes a regression of it. Apart from one file that is now closed after a failed read, the three versions change behaviour only on Windows.

**`glob`: `GHSA-qxr8-q827-836c`, medium.** The `ignore` patterns miss a limit, so a crafted pattern can use much CPU. The fix is in 14.0.6; no 13.x release has it.

- `jest-config`, `jest-runtime` and `@jest/reporters` ask for `^13.0.6`.
- `osv-scanner` calls it a development dependency, but the lockfile does not: `expo-router` has an optional peer, `@testing-library/react-native`, whose optional peer is `jest`. So `npm ls --omit=dev` lists it.
- Nothing in `src/` imports it. A search of the JavaScript bundle of the Release build of 2026-12-01 for `braceExpandMax` finds nothing (nor `cross-spawn` or `windowsVerbatimArguments`).
- The patterns that Jest passes to it come from this repository and its tools, not from the user of the app.

## How

- `package-lock.json`: `npm update cross-spawn --package-lock-only`. Tried on a copy on 2026-12-01: only the version, URL and checksum of that one entry change (3 lines), and `package.json` stays the same.
- `osv-scanner.toml`: one `[[IgnoredVulns]]` entry with the reason above, `effectiveUntil = 2027-02-28T00:00:00Z` (89 days; the limit is 90) and the approval; the date of the approval joins the header comment.
- No new dependency, and no change in `src/`, `app.json` or the spec.

On that copy, `check-npm-audit` passed and `osv-scanner` reported only the `glob` advisory.

Discarded:

- **`cross-spawn` 8:** a major version with another module format, which the packages that use it do not ask for.
- **An exception for `cross-spawn`:** the fix is within the range they ask for.
- **Forcing `glob` 14 with `overrides`:** it gives Jest a major version it does not ask for, to close a medium risk in a tool that reads our own patterns.

**Risk:** the 7.1.x versions are from 2026-11-28 and 29, so they have had little use. The Security role reviews the change.

## Why it is small

It changes no specified behaviour and does not touch `src/domain/` or the app code.

## Tests

- **Red first:** the Dependencies step fails today. No Jest test is added: the audit itself is the check.
- **After:** `npm run verify` green, including Expo Doctor, the tests and `check-npm-audit`; `npm ls cross-spawn` shows only 7.1.2; the CI of the PR is green.
- **Not covered:** no new device build, because `package.json` does not change and neither package was found in the app bundle. Nothing is tried on Windows.
