# Small change form · SMALL-32 · Two high advisories in `plist` and `parse5`

- **Date:** 2026-12-21
- **Branch:** `fix/advisories-plist-parse5`
- **Approved by:** Fernando, 2026-12-22 (chat: «Approve exceptions (a)»)

## What

Record two dated exceptions in `osv-scanner.toml`, for GHSA-rwwr-mcmf-whxp (`plist`) and GHSA-wp8c-jm64-5g84 (`parse5`), and add a test that fails if the facts that justify them stop being true. No dependency changes and the app does not change.

## Why

`scripts/verify.sh` fails at "Dependencies" on `main`'s lockfile, so no branch can get a green verification (spec 003, T013, is waiting for it). Both advisories are high severity.

| Advisory                              | Installed   | Fixed in | Comes from                                                                                               | Reported by                       |
| ------------------------------------- | ----------- | -------- | -------------------------------------------------------------------------------------------------------- | --------------------------------- |
| GHSA-rwwr-mcmf-whxp, `plist` < 5.0.1  | 3.1.1       | 5.0.1    | `expo-splash-screen` > `@expo/config-plugins` > `xcode` 4.0.0 > `simple-plist` 1.3.1 (asks for `^3.0.5`) | `npm audit` check and OSV-Scanner |
| GHSA-wp8c-jm64-5g84, `parse5` < 8.1.1 | 7.3.0 (dev) | 8.1.1    | `jest-expo` > `jest-environment-jsdom` > `jsdom` 26.1.0 (asks for `^7`), and `@types/jsdom` 21.1.7       | OSV-Scanner                       |

**No in-SDK update removes them.** `npx expo install --fix` answers "Dependencies are up to date" and both versions stay. The latest `xcode` (4.0.0) and `simple-plist` (1.3.1) are the installed ones, and so are the latest `@expo/config-plugins`, `jest-expo` and `jest-environment-jsdom`.

### What code reaches each package

Measured on a scratch copy of `main` (`bf64cfb`), with `plist` and `parse5` instrumented to log every load and call.

| Run                                        | `plist`                                               | `parse5`   |
| ------------------------------------------ | ----------------------------------------------------- | ---------- |
| `expo prebuild`, both platforms            | loaded once (by `xcode` > `simple-plist`), 0 calls    | not loaded |
| Jest, 447 suites and 5429 tests            | not loaded                                            | not loaded |
| Release JavaScript bundle, iOS and Android | not in it (0 of 2003 and 2067 sources from the chain) | not in it  |

- **`plist` 3.1.1 does not contain the vulnerable code.** The advisory is about the binary parser, `parseBinary`, and 3.1.1 has none: the word does not appear in its `lib/` or `dist/`. The range "< 5.0.1" of the advisory is wider than the bug. A binary `.plist` is read by `simple-plist` with another package, `bplist-parser`.
- `plist` is in the non-development tree (`expo-splash-screen` is a dependency), but only its build-time config plugin asks for it.
- **`parse5` is never executed here.** `jsdom` only serves the web preset of `jest-expo`, and the project uses the native preset. Its input would be test HTML of this repository.

### The two options

|                               | (a) Dated exceptions                                        | (b) npm `overrides`                                                                                     |
| ----------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Vulnerable versions installed | yes                                                         | no (`plist` 5.2.2, `parse5` 8.1.1, `entities` 9.0.0)                                                    |
| Dependency changes            | none                                                        | three majors forced that the parents do not declare: `plist` 3 to 5, `parse5` 7 to 8, `entities` 6 to 9 |
| Maintenance                   | review before the expiry                                    | the override stays until somebody removes it; nothing reminds us                                        |
| Risk                          | an exception hides the advisory by ID, whatever the version | `plist` 5 and `parse5` 8 are ES modules loaded with `require()`, which needs Node 22.12 or later        |

(b) was tried on a scratch copy and works as far as it was tried: both scanners are clean, `tsc` passes, the 447 suites and 5429 tests pass, `simple-plist` and `jsdom` still work, the engine warnings are the same as today, and the prebuild output of both platforms differs only in the random IDs of the Xcode project. Not tried: a native build, and the Node version of the EAS build image.

**Recommended: (a).** The `plist` advisory describes code that is not installed and the `parse5` one code that never runs, so (b) would force three majors on the parents for no gain in safety. The test below covers the risk of (a). Discarded: overriding only `parse5`, which has the cost of (b) for the package that runs the least.

## How

- `osv-scanner.toml`: two entries with `effectiveUntil = 2027-03-21T00:00:00Z` (90 days), each with its reason and the approval:
  - GHSA-rwwr-mcmf-whxp: "plist 3.1.1, indirect from expo-splash-screen via @expo/config-plugins, xcode 4.0.0 and simple-plist 1.3.1, which asks for ^3.0.5; the fix needs plist 5, a major version we do not control. The vulnerable function, parseBinary, does not exist in 3.1.1. It runs only at prebuild, on this repository's files, and it is not in the app's bundle."
  - GHSA-wp8c-jm64-5g84: "parse5 7.3.0, development only, indirect from jest-expo via jest-environment-jsdom and jsdom 26.1.0, which asks for ^7; the fix needs parse5 8, a major version we do not control. jsdom only serves the web preset, which the project does not use: the tests never load it."
- The header comment of that file: add this approval date and replace "All are medium severity", which stops being true.
- `tests/scripts/advisory-exceptions.test.ts` (new): reads `package-lock.json` and checks that every installed `plist` is a 3.x (no binary parser) and that every installed `parse5` is a development dependency.
- `verification` and audit records in this folder.

Spec 003's branch also adds entries at the end of `osv-scanner.toml` (`css-what`), so merging `main` into it will give a small conflict there: keep both blocks and both header sentences.

## Why it is small

It changes no specified behaviour, does not touch `src/domain/` or the app's code, and records dependency exceptions under the rules of `docs/security.md` ("Exceptions"). It touches dependencies and configuration, so the Security role audits it.

## Tests

- Before: `scripts/verify.sh` fails at "Dependencies" on both advisories.
- After: "Dependencies" is green, and `scripts/check-npm-audit.mjs` accepts both entries. Already tried on a scratch copy of the file.
- The new test passes both before and after: it does not show this change, it guards its premises. It fails if an update brings a `plist` that may have the binary parser, or puts `parse5` in the app's tree.

## To learn

- **Transitive dependency:** a package we do not install ourselves, pulled in by another one.
- **Semver major version:** a new first number may break what the parent expects, so npm does not install it for them.
- **`overrides`:** a block of `package.json` that forces a version on a transitive dependency, against what its parent declares.
- **Build time and runtime:** a config plugin runs on the computer while it generates `ios/` and `android/`; only what Metro bundles runs on the phone.

## To check it

- Nothing to test on a device: the app does not change.
- `npm run verify` is green, and so is the GitHub Actions verification of the PR.

## Pending

- Nothing: option (a) was approved on 2026-12-22.
- Not part of this change: OSV-Scanner now says that the exception for GHSA-c6wh-w8c3-cv3g (`glob`) is unused, because the advisory's range is now only `glob` 14.0.0 to 14.0.5. It can be removed later.
