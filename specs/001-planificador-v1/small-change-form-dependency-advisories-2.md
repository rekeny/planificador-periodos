# Small change form · The dependency check passes again after the advisories published after SMALL-14

- **ID:** SMALL-15
- **Date:** 2026-12-01
- **Branch:** `fix/dependency-advisories-2`, from `main` (`1b6fe9c`)
- **Approved by:** Fernando, 2026-12-01 (chat), including the `minimatch` exception

## What

1. `ws` goes from 7.5.13 to 7.5.14, from 8.22.2 to 8.23.1 and (the Expo CLI copy) from 8.23.0 to 8.23.1, `terser` from 5.51.2 to 5.51.4, only in `package-lock.json`.
2. `GHSA-c859-jr93-m5j4` (`minimatch` 10.2.6 and 9.0.9) is recorded as an exception in `osv-scanner.toml`, until 2027-02-28. Approving this form approves that exception.

## Why

The CI of `main` at `1b6fe9c` failed only in the Dependencies step: three advisories were published after SMALL-14 (tests, coverage and mutation passed). They are not caused by PRs 40, 41 or 42. Until this is fixed no branch gets a green verification.

**`ws`: `GHSA-37g9-w4hg-h9qr`, high (7.5).** Memory exhaustion (DoS) through unbounded automatic pong responses. Two copies are affected, and both fixes are inside the range their dependents ask for:

- `ws` 7.5.13 (`^7`, `^7.5.10`): used by React Native, Metro, `@react-native/dev-middleware` and `react-devtools-core`, all development servers. The fix is 7.5.14.
- `ws` 8.22.2 (`^8.18.0`): only `jsdom`, which is used by Jest (development only). The fix is 8.23.0; the copy that Expo CLI uses is already 8.23.0, and `npm update` moves it to 8.23.1 with the others.
- It is a server-side problem (a peer that pings a `ws` server). The app on the phone does not run a `ws` server; the Metro server only runs on the developer's machine.

**`terser`: `GHSA-6jpm-p5cq-9q44`, medium (5.3).** An input source map's `sourcesContent` can leak the input source code. It comes through `metro-minify-terser` (`^5.15.0`) when the bundle is built; fixed in 5.51.3.

**`minimatch`: `GHSA-c859-jr93-m5j4`, medium (5.4).** `minimatch.escape()` does not always escape a leading `!` or `#`, and an escaped backslash does not survive brace expansion, so text meant to match literally can act as a pattern. The fix is 11.0.8, a major version, and no dependent accepts it:

- `minimatch` 10.2.6 (`^10.2.2`, `~10.2.4`): `glob` 13, `test-exclude`, `@typescript-eslint/typescript-estree`, `@expo/fingerprint` and Stryker.
- `minimatch` 9.0.9 (`^9.0.4`): `glob` 10, used by Jest and `jest-expo`.
- Nothing in `src/` imports it, and none of those tools call `escape()` with text from the user of the app. It is the same situation as the existing exception `GHSA-g3hv-75wg-m249`, which does not cover this advisory.

## How

- `package-lock.json`: `npm update ws terser --package-lock-only`. Tried on a copy on 2026-12-01: only the version, URL and checksum of those entries change, and `package.json` stays the same. On that copy `check-npm-audit` passes and `osv-scanner` reports only the `minimatch` advisory (two entries).
- `osv-scanner.toml`: one `[[IgnoredVulns]]` entry for `GHSA-c859-jr93-m5j4` with the reason above, `effectiveUntil = 2027-02-28T00:00:00Z` (89 days; the limit is 90) and the approval; the date joins the header comment.
- No new dependency, and no change in `src/`, `app.json` or the spec.

Discarded:

- **Forcing `minimatch` 11 with `overrides`:** it gives `glob`, Jest and ESLint tooling a major version they do not ask for, to close a medium risk in tools that read our own patterns.
- **Exceptions for `ws` and `terser`:** the fixes are within the range their dependents ask for.

**Risk:** `ws` 8.23.1 and `terser` 5.51.4 are very recent releases, so they have had little use. The Security role reviews the change.

## Why it is small

It changes no specified behaviour and does not touch `src/domain/` or the app code.

## Tests

- **Red first:** the Dependencies step fails today. No Jest test is added: the audit itself is the check.
- **After:** `npm run verify` green, including Expo Doctor, the tests and `check-npm-audit`; `npm ls ws terser` shows only the fixed versions; the CI of the PR is green.
- **Not covered:** no new device build, because `package.json` does not change. The Metro bundle step with `terser` 5.51.4 is not tried on a device.
