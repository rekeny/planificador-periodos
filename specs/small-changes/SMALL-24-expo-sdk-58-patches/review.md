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

## Security (phase 8, 2026-12-10)

Audited commit `1b99c0e` against `main`. **Verdict: no blocking or important finding; two minor ones.**

### Lockfile against the npm registry

- The 67 added or changed entries (61 distinct `name@version`) have the `integrity` and `resolved` values that the registry publishes. All resolve to `registry.npmjs.org`.
- `npm audit signatures`: 1515 installed packages with verified registry signatures, 451 with verified attestations.
- Provenance: the digest of each attested new or changed version matches the lockfile, and the source repositories are the expected ones (`expo/expo` branch `sdk-58`, `react/react-native`, `react/metro`, `babel/babel`, `software-mansion/react-native-screens`, `expo/multitars`, `kitten/fetch-nodeshim`). No version lost provenance or trusted publishing that the previous one had.
- Without provenance, as their previous versions: `@expo/ws-tunnel`, `ws`, `accepts`, `negotiator`, `flow-parser`, `flow-estree` and the old packages whose entry only gained the `dev` and `peer` flags.
- `accepts` 1.3.9 and `negotiator` 0.6.5 have a newer publisher than `accepts` 1.3.8 and `negotiator` 0.6.3 (`blakeembrey`, who also published `negotiator` 0.6.4). The diffs are small and match the package: no new `require`, network or process use.
- Licences unchanged (MIT; BSD-3-Clause for `@react-native/debugger-frontend`).
- Install scripts: none in any added or changed entry. The list of entries with `hasInstallScript` in the whole lockfile is the same before and after (`esbuild` ×3, `@parcel/watcher`, `fsevents`).

### The 5 added and 17 removed entries

- **Removed:** `main` had Metro split in two. The root `metro` family was 0.87.1 while the root `metro-config` and `metro-runtime` were 0.87.3, so each needed nested copies of the other (15 entries under `metro-config/node_modules/`, 2 under `metro/node_modules/`). The root family is now 0.87.3 and the 17 copies are deduplicated.
- **Added:** `react-native` 0.88.2, `expo-router`, `@expo/metro-config`, `@expo/cli` and `@react-native/metro-config` ask for exactly 0.88.2 of `js-polyfills` or `normalize-colors`. The root copies stay at 0.88.1 because `@expo/prebuild-config`, `expo-system-ui` and `@react-native/jest-preset` (development) still ask for 0.88.1, so the 0.88.2 copies are nested.
- `micromatch`, `braces`, `fill-range`, `to-regex-range`, `is-number` and `picomatch` only gain the `dev` and `peer` flags: `metro-file-map` 0.87.3 no longer depends on `micromatch`.

### The guard in `src/app/+native-intent.ts`

It still holds with the installed `expo-router` 58.0.35 (its `build/` is identical to the registry tarball).

- `build/link/linking.js` is unchanged: for a link received by the running app it calls `redirectSystemPath` with `initial: false` and passes the result to the navigator only `if (href)`, so `null` is dropped. `useLinking.native.js` is unchanged too.
- `build/getLinkingConfig.js` changed only the starting link: it still calls the guard with `initial: true`.
- 58.0.35 changelog, [#54867](https://github.com/expo/expo/pull/54867): the router now skips `redirectSystemPath` when a redirect of the `expo-router` config plugin leads to an external address. The app configures no `redirects` (`app.json`, `app.config.js`), so this path, and the new `openInitialExternalRedirect`, never run. If redirects are ever added, the guard must be reviewed.
- #54358 moved `expo-router/_ctx`, which is what loads `+native-intent.ts` in the app. Transpiling the new `_ctx/_ctx.ios.js` and `_ctx.android.js` with the project's Babel preset gives a `sync` context over `src/app` that includes `+native-intent`.
- `tests/app/links-while-running.test.tsx` and `tests/app/match-screen.lock.leave.test.tsx` re-run with the installed router: 25 tests pass.

### Permissions, manifest, `Info.plist` and native code

- The prebuild template inside `expo` differs only in version numbers.
- The library manifests of `react-native-screens` (empty) and of the AARs of `expo-router`, `@expo/ui`, `expo-file-system` and `expo-status-bar` declare the same permissions and components as before. `react-native-screens` 4.31.0 adds no Gradle dependency, no podspec change and no privacy manifest; its new `Package.swift` and `spm/` are for Swift Package Manager.
- `react-native` 0.88.2 changes no manifest or `Info.plist`. The pod `React-RuntimeApple` now depends on the local pod `Yoga`.
- Read from the folders that the orchestrator prebuilt today: `AndroidManifest.xml` keeps `allowBackup="false"`, the two backup XML files (9 and 18 exclusions) and the four `tools:node="remove"` permissions; the only other permission is `INTERNET`, expected without `APP_VARIANT=production`. `Info.plist` holds the schemes and the dev-client keys already known. `AppDelegate.swift` has the backup exclusion block once, before `let delegate = ReactNativeDelegate()`.
- **Not checked here:** the merged Android manifest and the built `Info.plist`, because the builds had not finished. The release checklist of `docs/security.md` asks for them again after every Expo upgrade, before publishing.

### Other checks

`npm audit` (through `scripts/check-npm-audit.mjs`): no unapproved high or critical advisory. `osv-scanner`: no issues beyond the 14 already excepted. `gitleaks`: no leaks. No change in `src/`, `app.json`, `app.config.js`, `plugins/`, `scripts/` or `.github/`.

### Findings

- **SEC-S24-1 (minor): some transitive versions are hours or one day old.** `npx expo install --fix` also resolved `@expo/ws-tunnel` 2.1.2 (published 2026-12-10 12:00 UTC, by hand, without provenance), `ws` 8.23.2 (2026-12-09, without provenance), `multitars` 1.0.5 and `fetch-nodeshim` 0.4.12 (2026-12-09, both with provenance). The form only lists the age of the six direct packages (2026-12-04 to 12-08). All four come only through `@expo/cli` (development tooling, not in the app's JavaScript or native code), their publishers are those of the previous versions and their diffs show no new `require`, address or process use. Residual risk, the same kind accepted in earlier rounds; no change asked.
- **SEC-S24-2 (minor): no automated test covers how the app loads the guard.** The Jest tests use their own route context, not `expo-router/_ctx`, which this version rewrote. The static check above is positive. To close it, on each development build send `planificadorperiodos://matches/<another id>` to the running app, with the grid locked and unlocked, and check that the screen does not change (the form already plans the locked case).

## Codex review (phase 8, 2026-12-10)

Source: `scripts/review.sh specs/small-changes/SMALL-24-expo-sdk-58-patches`, saved in `codex-review.md` of this folder. Reviewed commit `77c8375`. Codex's own verdict: **no BLOCKING finding; one IMPORTANT; no MINOR.**

Codex compared against local `main`, which is 72 commits behind `origin/main`, so its diff included earlier merged work. Against `origin/main` the change is `package.json`, `package-lock.json`, `form.md` and `review.md`.

### Findings

- **F-S24-01 (IMPORTANT, status: open).** `form.md:60` says there is nothing left to test and that the SMALL-23 APK covers these versions. The committed reports contain no results for the planned iOS/Android navigation, picker, back-navigation and deep-link checks, and `review.md` "Pending" excludes them. SMALL-23's branch still declares the previous versions, so its device test needs artifact evidence. The local iOS build compiles, which does not establish those runtime outcomes. Concrete fix (Codex): record the tested commit, platform/build, resolved versions and outcome of each planned check; identify the SMALL-23 APK and its versions, or repeat its device check; keep unfinished checks pending; add `summary.md` when closing.

### Other Codex notes (not numbered findings)

- Requirements, scope, constitution, layers, glossary, test integrity, simplicity: no findings. SMALL-24 adds no RF or E IDs and changes no tests.
- Security (static): no additional findings; registry URLs and integrity hashes; no new install scripts; app configuration, queries, logging and permissions unchanged. The router guard is retained. Codex cites upstream PR expo/expo#54867 (external redirects at startup).
- `summary.md` is absent, so its explanation could not be assessed.
- Codex's sandbox was read-only: Jest stopped before running tests (cache writes), formatting passed. `tsc --noEmit` failed at `tests/app/not-found.test.tsx:92` because generated route types reject the deliberately unknown pathname. Codex did not establish this as a SMALL-24 regression; the test is unchanged. Open question for the orchestrator: the verification recorded above is green, so the tsc failure may be an artifact of the read-only sandbox or of the generated types, and needs confirmation with `scripts/verify.sh` outside the sandbox.

### Verdict

Codex: no BLOCKING finding. F-S24-01 is IMPORTANT and open: it must be fixed or accepted by the developer as pending before the change closes. Not approved by this review; the developer decides on the pending device checks.

## Device checks (2026-12-10, orchestrator)

Code of `1b99c0e` (no source or dependency change since). Resolved versions: `expo` 58.1.2, `@expo/ui` 58.1.1, `expo-router` 58.0.35, `expo-status-bar` 58.0.6, `react-native` 0.88.2, `react-native-screens` 4.31.0. Native folders regenerated with `npx expo prebuild --clean`. Test data seeded into the app's SQLite database.

### iOS: iPhone 18 Pro simulator, iOS 27.2, development build

| Check                                                                    | Outcome |
| ------------------------------------------------------------------------ | ------- |
| Build (0 errors, 2 warnings) and launch                                  | Pass    |
| Open «Nuevo equipo»                                                      | Pass    |
| Teams → all matches → match screen                                       | Pass    |
| Back from a match by swipe gesture, grid unlocked                        | Pass    |
| Back from all matches by header button                                   | Pass    |
| Open the match form and dismiss it by swiping down                       | Pass    |
| Date picker and time picker open                                         | Pass    |
| Grid locked: swipe back and header button do not leave, the hint shows   | Pass    |
| Grid locked: `planificadorperiodos://matches/2` stays on match 1         | Pass    |
| Unlock by holding «Desbloquear» (about 3 s; one hold of 2 s did not)     | Pass    |
| Grid unlocked: the same link does not change the screen (SEC-S24-2, iOS) | Pass    |

The built `Info.plist` holds the app schemes, the development client scheme, `_expo._tcp`, its local network text and `NSAllowsArbitraryLoads` false: the keys of a development build.

### Android: compile only

- `./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a --max-workers=4`: **BUILD SUCCESSFUL**.
- Merged debug manifest: `allowBackup="false"`, `usesCleartextTraffic="true"` (debug). Permissions requested: `INTERNET` and `SYSTEM_ALERT_WINDOW` (generated main manifest), `ACCESS_NETWORK_STATE` and `CHANGE_WIFI_MULTICAST_STATE` (`expo-dev-launcher`), `ACCESS_LOCAL_NETWORK` (`react-android` 0.88.2 debug). The last one was not compared with 0.88.1; the release APK check of SMALL-23 covers what ships.
- **Not run: every runtime check of the form on Android** (navigation, pickers, locked back and deep link). This Mac has no Android emulator. This is a deviation from `form.md`; the checks stay pending for the phone test of the SMALL-23 APK.

### Observation outside this change

The iOS date picker shows English text («12 Dec 2026», «December 2026», «MON») on a simulator set to Spanish, although `src/ui/date-time-field.tsx` passes `locale="es-ES"`. The date button read the same in a build with the `DatePickerView.swift` of `@expo/ui` 58.1.0, so that line of the update does not cause it. The built app has `CFBundleDevelopmentRegion` `en` and no `CFBundleLocalizations`; whether that is the cause is not verified.

## Status of F-S24-01

Results recorded above; `summary.md` added. The iOS checks pass. The Android runtime checks are **still pending**, against the line "Nothing for Fernando to test now" of `form.md`. They run on the SMALL-23 APK, which is built from `main` after this change is merged, so it carries these versions; its commit and versions are recorded in the SMALL-23 reports. The developer accepts the pending checks, or not, when deciding the merge.

## Verification after the device checks (2026-12-10)

First run: **failed at Types**, `tests/app/not-found.test.tsx(92,19): error TS2345` (an unknown pathname against the typed routes), the failure Codex saw. The cause is local: running the dev server generates `.expo/types/router.d.ts` and `expo-env.d.ts` (both ignored by git, `typedRoutes` is on in `app.json`), and CI does not have them. With the two generated files set aside, `npm run verify` is **green**: 437 suites, 5239 tests, Expo Doctor 20/20, no dependency issue, no leak, static analysis passed, mutation testing skipped (no domain change). The test is unchanged by this work; whether it fails in the same way with the previous versions was not checked.
