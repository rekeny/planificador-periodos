# Review · SMALL-24

## Verification (2026-12-10)

Commit verified: `1b99c0e` (`SMALL-24: Expo SDK 58 updates`), branch `fix/expo-sdk-58-patches`, clean working tree. Command: `scripts/verify.sh`, exit code 0. Full log kept outside the repository.

```
▶ Types, Lint, Format: green (Prettier: "All matched files use Prettier code style!")
▶ Focused or skipped tests: green
▶ Tests and coverage
Test Suites: 437 passed, 437 total
Tests:       5239 passed, 5239 total
Statements   : 98.91% ( 2095/2118 )
Branches     : 95.9% ( 1008/1051 )
Functions    : 98.84% ( 686/694 )
Lines        : 99.16% ( 1889/1905 )
▶ Traceability
Traceability OK (4 specs checked).
▶ Database schema and migrations
Everything's fine 🐶🔥
▶ Expo Doctor
20/20 checks passed. No issues detected!
▶ Mutation testing (skipped: no domain changes)
▶ Dependencies
npm audit: no unapproved high or critical advisories.
Filtered 14 vulnerabilities from output
No issues found
▶ Secrets
422 commits scanned. no leaks found
▶ Static analysis
✔ All checks passed
```

Result: **green, no failure.** The 14 filtered vulnerabilities are the ones already accepted in `osv-scanner.toml` (esbuild, glob, minimatch and qs, development tooling), none of them new.

## Expo version check

- Before the change (`main`, reported by the Implementer, same as the CI of PR 54): `npx expo install --check` lists 6 packages out of date; Expo Doctor passes 19 of 20.
- After the change (`1b99c0e`, re-run 2026-12-10): `npx expo install --check` prints `Dependencies are up to date` and exits 0.

## Lockfile moves

Compared `git show main:package-lock.json` with the current `package-lock.json`. `main` has the same lockfile as the parent of `1b99c0e` (`17eed13`), so the comparison is exactly the change of this small change. `git diff --stat 17eed13 1b99c0e`: `package.json` (6 version lines) and `package-lock.json` only.

`package.json` (direct dependencies): `expo` ~58.1.1 → ~58.1.2, `@expo/ui` ~58.1.0 → ~58.1.1, `expo-router` ~58.0.34 → ~58.0.35, `expo-status-bar` ~58.0.5 → ~58.0.6, `react-native` 0.88.1 → 0.88.2, `react-native-screens` ~4.30.1 → ~4.31.0. No dependency added or removed.

Lockfile entries (`packages` map): **54 versions changed, 5 added, 17 removed.**

Versions changed (main → this change):

- Expo: `expo` 58.1.1 → 58.1.2; `expo/node_modules/@expo/cli` 58.1.23 → 58.1.24; `expo/node_modules/@expo/cli/node_modules/@expo/router-server` 58.0.25 → 58.0.26; `expo/node_modules/@expo/ws-tunnel` 2.1.1 → 2.1.2; `expo/node_modules/ws` 8.23.1 → 8.23.2; `expo/node_modules/accepts` 1.3.8 → 1.3.9; `expo/node_modules/negotiator` 0.6.3 → 0.6.5; `expo-router` 58.0.34 → 58.0.35; `expo-status-bar` 58.0.5 → 58.0.6; `@expo/ui` 58.1.0 → 58.1.1; `@expo/log-box` 58.0.15 → 58.0.16; `@expo/metro-config` 58.0.25 → 58.0.26; `@expo/metro-file-map` 58.0.8 → 58.0.9; `@expo/metro-runtime` 58.0.18 → 58.0.19; `expo-file-system` 58.0.16 → 58.0.17; `babel-preset-expo` 58.0.28 → 58.0.29.
- React Native: `react-native` 0.88.1 → 0.88.2; `react-native-screens` 4.30.1 → 4.31.0; `@react-native/asset-utils`, `babel-plugin-codegen`, `babel-preset`, `codegen`, `community-cli-plugin`, `debugger-frontend`, `debugger-shell`, `dev-middleware`, `gradle-plugin`, `metro-babel-transformer`, `metro-config`, `virtualized-lists` 0.88.1 → 0.88.2.
- Metro: `metro`, `metro-babel-transformer`, `metro-cache`, `metro-cache-key`, `metro-core`, `metro-file-map`, `metro-minify-terser`, `metro-resolver`, `metro-source-map`, `metro-symbolicate`, `metro-transform-plugins`, `metro-transform-worker`, `ob1` 0.87.1 → 0.87.3; `metro-babel-transformer/node_modules/flow-estree` and `flow-parser` 0.331.0 → 0.336.0; `metro/node_modules/flow-estree` and `flow-parser` 0.331.0 → 0.336.0.
- Other transitive: `@babel/parser` 7.29.17 → 7.29.18; `@babel/plugin-transform-regenerator` 7.29.8 → 7.29.18; `@babel/traverse` 7.29.17 → 7.29.18; `@babel/types` 7.29.17 → 7.29.18; `fetch-nodeshim` 0.4.11 → 0.4.12; `multitars` 1.0.3 → 1.0.5; `compression/node_modules/negotiator` 0.6.4 → 0.6.5.

Versions added (5), all `@react-native` 0.88.2 copies nested under packages that need them: `@expo/metro-config/node_modules/@react-native/js-polyfills`, `@react-native/metro-config/node_modules/@react-native/js-polyfills`, `expo/node_modules/@react-native/js-polyfills`, `expo-router/node_modules/@react-native/normalize-colors`, `react-native/node_modules/@react-native/normalize-colors`.

Versions removed (17), all nested copies of Metro 0.87.3 and its packages under `metro-config/node_modules/` (`metro`, `metro-babel-transformer`, `metro-cache`, `metro-cache-key`, `metro-core`, `metro-file-map`, `metro-minify-terser`, `metro-resolver`, `metro-source-map`, `metro-symbolicate`, `metro-transform-plugins`, `metro-transform-worker`, `metro-config` 0.87.3 flow-estree and flow-parser 0.336.0, `ob1`), plus `metro/node_modules/metro-config` 0.87.1 and `metro/node_modules/metro-runtime` 0.87.1. The verifier did not trace why npm changed the nesting; the lockfile shows the moves only. `expo install --check` and Expo Doctor pass after them.

Nothing else in the lockfile changed (the diff is only these version lines and the entries above).

## Pending

- The Security audit of the lockfile (new entries checked against registry checksums, publishers and install scripts; `redirectSystemPath` guard with `expo-router` 58.0.35) is phase 8, not part of this verification.
- The Codex review and the device or simulator checks listed in `form.md` are not part of this verification.
- Maestro flows are not run here (phase 9).
