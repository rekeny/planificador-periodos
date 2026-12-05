# Review · SMALL-22

## Security audit (2026-12-05)

Scope: the new `[[IgnoredVulns]]` entry of `osv-scanner.toml` for GHSA-c6wh-w8c3-cv3g, read against `form.md` (approved by Fernando, 2026-12-05) and `docs/security.md`, "Exceptions". Nothing else changes (`git diff --stat`: `osv-scanner.toml`, 5 lines added; no `package.json`, `package-lock.json` or code change).

**Verdict: acceptable, with one minor finding (wording of the reason). No blocking finding.**

### The advisory

Checked against the GitHub advisory database (`gh api /advisories/GHSA-c6wh-w8c3-cv3g`) and OSV:

- Published 2026-12-04, severity medium, CVSS v4 score 6.3 (`AV:N/AC:H/AT:P/PR:N/UI:N/VC:L`, no integrity or availability impact).
- Summary: "Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces". Package `glob`, vulnerable `<= 14.0.5`, first patched version 14.0.6. So the form's facts (title, date, score, fix) are true.

### Who pulls each glob version (`package-lock.json`, `npm ls glob --all`)

| glob   | Copies in the lockfile                                                                                                                                         | Asked for by                                                                                                                             | Range     | Tree                                       |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------ |
| 13.0.7 | `node_modules/glob`                                                                                                                                            | `@jest/reporters`, `jest-config`, `jest-runtime` (30.5.2)                                                                                | `^13.0.6` | non-dev                                    |
| 10.5.0 | 7 copies: under `@jest/core`, `jest-runner`, `jest-snapshot`, `jest-expo`, and under the `test-exclude` of `@jest/reporters`, `jest-config` and `jest-runtime` | only `test-exclude` 7.0.2 (7 copies of it), reached through `babel-plugin-istanbul` 8.0.0 from `@jest/transform` and `babel-jest` 30.5.2 | `^10.4.1` | non-dev, except the `jest-expo` copy (dev) |
| 7.2.3  | `node_modules/test-exclude/node_modules/glob`                                                                                                                  | `test-exclude` 6.0.0, through `babel-plugin-istanbul` 6.1.1 from `babel-jest` 29.7.0, `@react-native/jest-preset` and `jest-expo`        | `^7.1.4`  | dev                                        |

(The lockfile has 9 glob copies in total: 13.0.7 x1, 10.5.0 x7, 7.2.3 x1.)

Why the non-dev copies are non-dev: `npm ls glob --omit=dev --all` shows the only path is `expo-router@58.0.34 -> @testing-library/react-native@14.1.0 -> jest@30.5.2 -> @jest/core`. `@testing-library/react-native` is an optional peer of `expo-router` (`peerDependenciesMeta`) and also a root `devDependency`; the lockfile therefore marks that whole chain as not dev. This is the same chain recorded for GHSA-qxr8-q827-836c. True as written in the form.

### Is there a fix within the ranges the parents accept?

No. `npm view glob versions`: the last release of each line is 7.2.3, 10.5.0 and 13.0.7, all vulnerable; the first patched version is 14.0.6 (14.0.7 also exists). No parent has a release that accepts glob 14: `jest`, `@jest/reporters`, `jest-config`, `jest-runtime` are at their latest (30.5.2) and ask for `^13.0.6`; `test-exclude` latest is 8.0.0 and also asks for `^13.0.6`; `babel-plugin-istanbul` latest is 8.0.0 (uses test-exclude 7); `jest-expo` latest is 58.0.16. So "a major version we do not control" is true. `npm audit --omit=dev` reports no high or critical advisory (glob is moderate).

### `src/` and other repository code

`grep -rniE "\bglob\b" src` finds nothing. `app.config.js`, `plugins/` and `scripts/` do not import `glob` either. The `npm ls --all` output has no other consumer of glob (nothing from Expo CLI, Metro, Stryker, ESLint or drizzle-kit).

### Release JavaScript bundle

Method of earlier reviews: `npx expo export --platform ios --platform android --dump-sourcemap` to a folder outside the repository (the session scratchpad), then search the source maps and the Hermes bytecode.

- iOS bundle: 1963 sources; Android bundle: 2022 sources.
- Sources matching `node_modules/(glob|test-exclude|minimatch|jest|@jest|jest-*|babel-plugin-istanbul|@testing-library)/`: **0** in both. The only paths containing "glob" are `global*` files of `react-native`, `expo`, `expo-router` and `react-native-reanimated` (`globalThis`, `global-state`), not the package.
- `grep -a` of both `.hbc` files for `node_modules/glob` or `GHSA`: 0 matches.

So the claim "it is not in the Release JavaScript bundle" is true. It is also not native code: glob is a JavaScript package.

### The exception itself

- Entry in the format of the existing ones: `id`, a single full-datetime `effectiveUntil = 2027-03-05T00:00:00Z`, one-line `reason`, approval by Fernando with date.
- Expiry: 2026-12-05 to 2027-03-05 is exactly 90 days, the maximum.
- `npm audit --omit=dev --json | node scripts/check-npm-audit.mjs` (as `scripts/verify.sh` runs it): exit 0, "no unapproved high or critical advisories". This covers the check of every `[[IgnoredVulns]]` entry.
- `osv-scanner scan source --lockfile=package-lock.json` with the entry: "Filtered 14 vulnerabilities from output", "No issues found", exit 0. (Without the entry the form reports 3 packages failing.)
- Risk: the bypass lets an absolute `ignore` pattern fail to exclude files when the root or `cwd` contains `{` or `}`. Exploiting it needs the tool to run with such a root and to rely on `ignore` for a security decision. Jest and `test-exclude` use glob on this repository's paths on the developer's machine and in CI (`/Users/...`, `/home/runner/work/...`, no braces), and none of it reaches the app or its user. The impact is confidentiality low at most, and only in the tooling. Acceptable under "Exceptions", as for GHSA-3g3m-2fjr-6pw4 and GHSA-qxr8-q827-836c.
- Approval by the developer: recorded in `form.md` (chat, 2026-12-05).

### Findings

| ID        | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Severity | Status |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------ |
| SEC-S22-1 | The `reason` says glob is indirect "from Jest, jest-expo and test-exclude, which ask for ^13, ^10 or ^7". The ranges are right, but `jest-expo` does not ask for glob (it only carries a dev copy of `test-exclude`), and glob 10.5.0 and 7.2.3 are asked for only by `test-exclude` (7.0.2 and 6.0.0), not by Jest. The form's table lists install locations (`@jest/core`, `jest-runner`, `jest-snapshot`, `jest-expo`) in the "Where it comes from" column, and its "Risk" paragraph names "Expo CLI" and "build tools" as glob users, but no Expo CLI or Metro package depends on glob in this lockfile. The expiry decision does not depend on it, but the reason is what stays in the repository. Suggested reason below. | Minor    | Fixed  |

### Suggested reason (replaces the one in `osv-scanner.toml` and in the form, still one line)

```
glob 13.0.7, 10.5.0 and 7.2.3, indirect from Jest (@jest/reporters, jest-config and jest-runtime ask for ^13.0.6) and from test-exclude 7.0.2 and 6.0.0 (they ask for ^10.4.1 and ^7.1.4 and come through babel-plugin-istanbul from Jest and jest-expo); the fix needs glob 14, a major version we do not control: the latest Jest and test-exclude still ask for ^13. It reaches the non-dev tree only through the optional peer chain of expo-router; src/ does not import it and it was not found in the Release JavaScript bundle. Medium: an absolute ignore pattern is bypassed when the root path has braces, and the tools only get paths from this repository, not from the app's user. Approved by Fernando on 2026-12-05.
```

If Fernando prefers to keep the approved text as it is, the entry is still valid and safe; the finding is only about accuracy. In `form.md`, the "Where it comes from" cell of glob 10.5.0 would read "`test-exclude` 7.0.2 (7 copies, under `@jest/core`, `jest-runner`, `jest-snapshot`, `jest-expo` and the `test-exclude` copies of `@jest/reporters`, `jest-config`, `jest-runtime`)", and the Risk paragraph would say "Jest and its coverage tooling (`test-exclude`)" instead of "Jest, coverage, Expo CLI".

### Checklist of "Audit of each change" (what applies)

- [x] No new dependency, no `package.json` or `package-lock.json` change.
- [x] No permission, data, navigation, `app.json`, `app.config.js` or workflow change.
- [x] Exception has reason, expiry (90 days at most) and the developer's approval.
- [x] `npm audit`, OSV-Scanner pass. gitleaks and Semgrep not re-run by Security: nothing but a TOML entry and Markdown changes.
- [x] Pending in the form is right: on 2027-03-05 check whether Jest and Expo accept glob 14.

**SEC-S22-1 outcome (2026-12-05).** Fixed: the suggested `reason` replaces the old one in `osv-scanner.toml` and in the form, and the form's origin table and Risk paragraph are corrected; approved by Fernando in the chat («Sí, apruebo»).

## Verification

2026-12-05, `scripts/verify.sh` in the worktree of `fix/dependency-advisories-3` after `npm ci`, exit code 0:

```
▶ Types / Lint / Format / Focused or skipped tests: green
▶ Tests and coverage
Test Suites: 437 passed, 437 total
Tests:       5236 passed, 5236 total
▶ Traceability
Traceability OK (4 specs checked).
▶ Database schema and migrations
Everything's fine 🐶🔥
▶ Expo Doctor
20/20 checks passed. No issues detected!
▶ Mutation testing
Final mutation score of 94.98 is greater than or equal to break threshold 80
▶ Dependencies
npm audit: no unapproved high or critical advisories.
No issues found
▶ Secrets
no leaks found
▶ Static analysis
✔ All checks passed
```

The run used the first wording of the `reason`; after the SEC-S22-1 fix, `npm audit --omit=dev --json | node scripts/check-npm-audit.mjs` (exit 0) and `osv-scanner scan source --lockfile=package-lock.json` ("No issues found") were run again with the final text.

## Codex review (2026-12-05)

Run: `scripts/review.sh specs/small-changes/SMALL-22-dependency-advisories-3` at commit `057e42f`, against `main`. Full output in `codex-review.md`.

Codex findings: **none**. BLOCKING: none. IMPORTANT: none. MINOR: none.

Codex checked the requirements and scope, the constitution and architecture, the tests (none deleted, skipped or weakened), security, the explanations and simplicity. It also ran the Prettier check on this folder and in-memory checks of the exception (active approval, removal, expiry and the 90-day limit). It did not rerun the full verification, which is recorded above.

Open point for the closing review: `summary.md` does not exist yet, so Codex could not check its explanations against the diff. That check is pending until the summary is written.
