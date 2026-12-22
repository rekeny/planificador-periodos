# Review · SMALL-33

## Verification

- **Date:** 2026-12-22 (run started 23:02 CET)
- **Commit:** `554afde` (branch `fix/expo-sdk-58-patches-4`), worktree clean before the run
- **Command:** `npm run verify` (runs `scripts/verify.sh`), output saved outside the repository
- **Exit status:** 0, `All checks passed`

| Step                                                              | Result                                                                                  |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Route types, types, lint, format                                  | passed                                                                                  |
| Focused or skipped tests; tracked files under `.claude/worktrees` | passed                                                                                  |
| Tests and coverage                                                | `Test Suites: 448 passed, 448 total`; `Tests: 5431 passed, 5431 total`                  |
| Traceability                                                      | `Traceability OK (4 specs checked).`                                                    |
| Database schema and migrations                                    | passed                                                                                  |
| Expo Doctor                                                       | `20/20 checks passed. No issues detected!`                                              |
| Mutation testing                                                  | skipped by the script: no change under `src/domain/`                                    |
| Dependencies                                                      | `npm audit: no unapproved high or critical advisories.`; osv-scanner: `No issues found` |
| Secrets                                                           | gitleaks: `521 commits scanned.`, `no leaks found`                                      |
| Static analysis                                                   | passed                                                                                  |

No new advisory exception. The same command was also green on `85515b1`, the commit with the package changes; the commits after it only touch the records in this folder.

## What moved

The seven packages of the form, and in `package-lock.json` these transitive entries: `@expo/config` 58.0.14, `@expo/config-plugins` 58.0.15, `@expo/inline-modules` 0.2.12, `@expo/local-build-cache-provider` 58.0.14, `@expo/metro-config` 58.0.29, `@expo/plist` 0.10.3, `@expo/prebuild-config` 58.0.22, `babel-preset-expo` 58.0.32, `expo-modules-autolinking` 58.1.1, `expo-modules-core` 58.2.4 and `expo/node_modules/@expo/cli` 58.1.27. One entry is added, a second copy of `@react-native/normalize-colors` 0.88.2 under `@expo/prebuild-config`. None is removed.

## Release notes

Read from the `CHANGELOG.md` of each package (installed tarball, or the `sdk-58` branch of `expo/expo`). What can reach this app:

- `expo-router` 58.1.2: header components and `<Stack.Screen options>` now apply in routes hidden by `activityEnabled`, two fixes for release builds (a route name that starts with `baseUrl`, a sitemap crash without an origin), and `renderRouter` now accepts a `+native-intent` override in tests.
- `@expo/ui` 58.2.1: the iOS `DatePicker` bug needs `minuteInterval`, which the app does not set, but its fix (a guard until the first selection is applied) runs in every iOS date picker, the app's included. The two Android fixes are the image loader and scrolling under an `RNHostView` in a bottom sheet.
- `expo-sqlite` 58.0.20: ships `vec.xcframework` (sqlite-vec) on iOS. `ExpoSQLite.podspec` links it only when `expo.sqlite.withSQLiteVecExtension` is `true`, and the app does not set it.
- `expo-modules-core` 58.2.4: two Android fixes (a deadlock and a released shared object).
- `expo-linking` 58.0.18: web only. `expo-splash-screen` 58.0.16: only dependency updates.
- Development and build tooling: `@expo/metro-config` 58.0.29 (`inlineRequires`, loader exports), `babel-preset-expo` 58.0.32 (memory use, loader exports), `expo-modules-autolinking` 58.1.1 (CocoaPods cache), `@expo/cli` 58.1.27, `@expo/plist` 0.10.3, `jest-expo` 58.0.18 (tests mock the `expo-modules-core` that `expo` resolves).

## Security (phase 8, 2026-12-22)

Audited `git diff origin/main...HEAD` at `85515b1` against `79c04bd`: `package.json`, `package-lock.json` and `form.md`. **Verdict: no blocking or important finding; three minor ones.** Nothing in `src/`, `app.json`, `app.config.js`, `plugins/`, `scripts/`, `.github/` or `osv-scanner.toml` changed, and no advisory exception was added.

### Lockfile against the npm registry

- `package.json`: the seven direct versions of the form. No dependency added or removed.
- `packages` map of the two lockfiles: **18 entries changed version, 1 added, 0 removed** (19 name and version pairs to audit). The list matches "What moved". The added entry is `@react-native/normalize-colors` 0.88.2 nested under `@expo/prebuild-config`.
- **Integrity and URL:** for all 19, the lockfile `integrity` equals the registry `dist.integrity` and `resolved` is the registry tarball of that name and version. I downloaded the old and new tarball of each: every SHA-512 matches, with no link or path-escaping member. The files installed in `node_modules` are identical to the new tarballs. Whole lockfile: no `resolved` outside `https://registry.npmjs.org/` and no entry without `integrity`.
- **Publisher and provenance:** all 19 were published by `GitHub Actions` through trusted publishing, as their previous versions were, and all 19 have SLSA provenance. In each, the signed subject digest equals the lockfile integrity. The 18 Expo packages come from one run (51149469884) of `expo/expo` `.github/workflows/publish-packages.yml`, branch `sdk-58`, commit `608e31f05bc1` ("Version packages (sdk-58) (#55705)", signature verified by GitHub). `normalize-colors` comes from `react/react-native`, `publish-npm.yml`, branch `0.88-stable`. `npm audit signatures`: 1514 packages with verified registry signatures, 449 with verified attestations.
- **Maintainers:** no publisher changed and no maintainer was removed. Some packages now also list `gabrieldonadel`, already a maintainer of `expo`, `expo-router` and `@expo/ui` (same observation as SMALL-27).
- **Install scripts:** none of the 19 declares `preinstall`, `install` or `postinstall`. The entries with `hasInstallScript` are the same five as on `main`.
- **Licences and deprecation:** all MIT, unchanged. None deprecated.
- **Dependency edges:** no new package name. `@expo/metro-config` drops `@jridgewell/gen-mapping`. The other changes are version ranges within the family.
- **Audits, rerun here:** `npm audit --omit=dev` through `scripts/check-npm-audit.mjs` (as in `verify.sh`): no unapproved high or critical advisory. The full listing, with development dependencies, also passes the script; its only high advisories are those of `parse5` and `plist`, excepted in SMALL-32. `osv-scanner scan source --lockfile=package-lock.json`: no issues found, 13 filtered by the existing exceptions (the unused ignore `GHSA-c6wh-w8c3-cv3g` shows with `main`'s lockfile too). `gitleaks git`: no leaks.

### Tarball diffs of what reaches the app

- **`expo-router` 58.1.2:** header options through a new `useActivityLayoutEffect` (used by `<Stack.Screen options>`, which `src/app/teams/[teamId]/index.tsx` uses), a stricter `baseUrl` strip (the app sets none), `window.location?.origin` in the sitemap, the `+native-intent` regex moved to a constant, and the test helper `context-stubs.js`. The Android AAR classes are identical. No new network, process or `eval` use.
- **`@expo/ui` 58.2.1:** Android: the image loader is now created on first use with React Native's OkHttp client, and `RNHostView` reports nested scrolling only with a scrolling child. No permission or manifest entry. iOS: `DatePickerView.swift` adds a `selectionApplied` guard. To be exact about the release note above: the bug needs `minuteInterval`, but the guard applies to every iOS date picker, including the app's (`@expo/ui/community/datetime-picker`); it only drops callbacks made before the first selection is applied.
- **`expo-modules-core` 58.2.4:** the two Android fixes of the changelog (C++ and Kotlin) and rebuilt prebuilt binaries. In the iOS binary and the Android `arm64` release libraries no new string that is a URL or a network or process call; on iOS the only string difference is the version.
- **`expo-sqlite` 58.0.20:** see below. No change in the vendored SQLite or SQLCipher sources. The rebuilt `libexpo-sqlite.so` of the four ABIs have the same size and the same strings. Database folder and open options unchanged.
- **`expo-linking` 58.0.18:** only `createURL.web`; Android classes identical. **`expo-splash-screen` 58.0.16:** versions only; Android classes identical. **`expo` 58.1.5:** versions only (also in `template.tgz`).
- **Tooling, not in the app binary:** `@expo/config-plugins` and `@expo/prebuild-config` change only `package.json`, so the generated native settings do not change through them. `@expo/plist` 0.10.3 fixes the encoding of typed arrays. `expo-modules-autolinking` 58.1.1 keeps a CocoaPods marker file. `@expo/cli` 58.1.27 changes development-server loader invalidation. `jest-expo` 58.0.18 changes which copy of `expo-modules-core` the tests mock. `@expo/metro-config` and `babel-preset-expo` change how the app's JavaScript is transformed (inline requires, live bindings); no new network or process use, and the behaviour is covered by the verification and the development build.

### `ios/vec.xcframework` (sqlite-vec)

- **Origin:** [sqlite-vec](https://github.com/asg017/sqlite-vec) `v0.1.7-alpha.2`, the iOS loadable release, wrapped as a framework by `packages/expo-sqlite/scripts/build-vec-xcframework.sh` of `expo/expo` (PR #54604), which pins the SHA-256 of the three archives. Checked: the seven files equal the ones in git at `608e31f05bc1`; the three upstream archives match the pinned hashes; and the code and data sections and the imported symbols of each slice equal those of the upstream `vec0.dylib`. It links only `libSystem`, imports no network or process function, and is ad-hoc signed. Its `Info.plist` says `0.1.7`, without the alpha suffix.
- **Not new on Android:** `android/vec/*/vec.so`, the same version, was already in 58.0.19, is unchanged and is not in the published AAR.
- **Can it be linked here?** Not with the current settings. `ExpoSQLite.podspec` adds it to `vendored_frameworks` only when `expo.sqlite.withSQLiteVecExtension` is `'true'`; `app.json` lists `expo-sqlite` with no options and the generated `Podfile.properties.json` has no such key. In this worktree the generated `ExpoSQLite` podspec has `vendored_frameworks: []`, and the development build made on the iPhone 17 simulator during the audit has no `vec.framework` in `Frameworks/`, and its binaries neither link it nor have its symbols. A Release or device build was not inspected.
- **What its presence changes:** about 470 KB more in `node_modules`, nothing in the app. `SQLiteModule.swift` now asks at run time for `Bundle(identifier: "sqlite-vec")` instead of using a compile flag; it gets `nil`, so `bundledExtensions` stays empty. The app never loads an extension. Advisories: OSV lists one for `sqlite-vec` (GHSA-vrcx-gx3g-j3h8, heap overflow), fixed in 0.1.3, so it does not affect this version.

### The guard in `src/app/+native-intent.ts`

It still holds with `expo-router` 58.1.2, and the file is unchanged.

- `build/link/linking.js` is byte-identical to 58.1.1: for a link received by the running app it calls `redirectSystemPath({ path, initial: false })` and passes the result to the listener only `if (href)`, so the guard's `null` is dropped.
- `build/getLinkingConfig.js` differs only in using `NATIVE_INTENT_FILE_REGEX`, the same expression as the old literal. `getRoutesCore.js` still keeps the file out of the routes, now with two expressions equal to the old combined one.
- The router `redirects` option is still not configured.
- The new `+native-intent` handling in `renderRouter` only affects the `{ appDir, overrides }` form. The app's tests pass a directory path, so they load the real file as before; they are part of the green verification above.

### Configuration

`app.json`, `app.config.js`, `plugins/` and `eas.json` are not touched, so `android.allowBackup: false`, the backup-exclusion plugin, the blocked permissions, the production-only `INTERNET` block and the dev-client settings behave as audited before. **Not checked here:** the built `Info.plist` and merged manifest of a Release build, which stay on the release checklist of `docs/security.md`.

### Findings

- **SEC-S33-1 (minor): the versions were about two hours old when audited.** The 18 Expo versions were published on 2026-12-22 between 19:58 and 20:06 UTC (`normalize-colors` 0.88.2 is from 2026-12-07). Registry, provenance and diffs show nothing wrong, but that does not replace the time in which a bad release is noticed. The developer accepted this risk when approving the form. Fix: none now; before the first release build that carries these versions, check that none was deprecated or replaced.
- **SEC-S33-2 (minor): `expo-sqlite` now ships a prebuilt third-party binary of a prerelease.** `ios/vec.xcframework` is `sqlite-vec` 0.1.7-alpha.2, a native binary that is not a lockfile entry, so `npm audit` and `osv-scanner` do not watch its version. It is not linked into the app. Fix: none now; do not set `withSQLiteVecExtension` without reviewing that version and its advisories first, and on the release artifact check that there is no `vec.framework`.
- **SEC-S33-3 (minor): the runtime checks of the form were not yet recorded at the time of this audit.** The static reading of the guard is positive. Fix: on the development build, record that `planificadorperiodos://` links to the running app change nothing with the grid locked and unlocked, and that a date and a time picked in the pickers are taken (the `DatePickerView.swift` change).

## Checks on the iOS simulator (2026-12-22)

Development build of commit `85515b1` on the iPhone 17 simulator, built with `LANG=en_US.UTF-8 npx expo run:ios` (0 errors) over the app already installed there, and served by Metro. Checked with the accessibility tree and screenshots:

- The splash screen shows at launch and hides. The team, player and match stored by the previous build still load (`expo-sqlite` 58.0.20).
- Navigation with `expo-router` 58.1.2: list of teams, team, match grid, «Editar» sheet, «Todos los partidos», and back, with their header titles.
- «Editar» (`@expo/ui` 58.2.1): a day picked in the date picker (04/12/2026) and an hour picked in the time picker (14:00) were taken by the form. Both times the sheet was closed with a swipe down and the stored match still reads 2026-12-20 13:00.
- Grid locked: the screen-edge back gesture leaves it on screen with the hint «Pantalla bloqueada. Mantén pulsado “Desbloquear” para desbloquearla.», and `planificadorperiodos://matches` does not change the screen.
- Grid unlocked: the same link does not change the screen either (SEC-S33-3, answered).
- The installed app has no `vec.framework` in `Frameworks/`.
- Not checked: Android (this Mac has no emulator); it runs on the device test of spec 003.

## Codex review

Source: `codex-review.md` in this folder (commit `342b32a`, 2026-12-22 22:59). Findings copied as Codex states them.

- **Blocking:** none.
- **IMPORTANT (F-S33-1):** the required verification output is not attached. Review.md:5 summarises a successful run without the captured output, which AGENTS.md requires before the task is done. Codex's fix: attach the verification log with the command, commit and exit status. Status: fixed, "Verification" now gives the command, commit, exit status and the output of each step.
- **MINOR (F-S33-2):** the dependency inventory overcounts changed versions. Review.md:29 says 19 existing entries changed version plus one addition; against the baseline `79c04bd` there are 18 version changes, one addition and zero removals (19 is the total of audited package/version pairs). Codex's fix: correct the count. Status: fixed, the count in "Lockfile against the npm registry" now reads 18 changed and 1 added.

Codex also reports no findings on requirements and scope, constitution and architecture, test preservation, security or simplicity, and notes that Jest could not start in its read-only sandbox.
