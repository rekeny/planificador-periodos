# Review · SMALL-26

## Verification (2026-12-13)

Commit verified: `4002fc5` (`SMALL-26: Expo SDK 58 updates (fifth round)`), branch `fix/expo-sdk-58-patches-2`, clean working tree, `node_modules` installed with `npm ci` from the lockfile. Command: `npm run verify` (`scripts/verify.sh`), exit code 0. Full log kept outside the repository. No generated dev-server file had to be moved: Types passed on this tree.

```
▶ Types, Lint, Format: green (Prettier: "All matched files use Prettier code style!")
▶ Focused or skipped tests: green
▶ Tests and coverage
Test Suites: 442 passed, 442 total
Tests:       5367 passed, 5367 total
Statements   : 98.91% ( 2096/2119 )
Branches     : 95.9% ( 1008/1051 )
Functions    : 98.84% ( 686/694 )
Lines        : 99.16% ( 1890/1906 )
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
no leaks found
▶ Static analysis
✔ All checks passed
```

Result: **green, no failure.** The 14 filtered vulnerabilities are the ones already accepted in `osv-scanner.toml` (esbuild, glob, minimatch and qs, development tooling), none of them new.

## Expo version check

- Before the change (`main` at `f011b60`): `npx expo install --check` lists 5 packages out of date (`@expo/ui`, `expo`, `expo-dev-client`, `expo-router`, `expo-sqlite`). This is the state reported by the Implementer and the failing run of `main`; it was not re-run here, because that would need a checkout of `main`.
- After the change (`4002fc5`, run 2026-12-13): `npx expo install --check` prints `Dependencies are up to date` and exits 0.

## Lockfile moves

Compared the `packages` map of `git show f011b60:package-lock.json` with the current `package-lock.json`. `git diff --stat f011b60 HEAD`: `package.json` (5 version lines) and `package-lock.json` only, plus the `form.md` added by the earlier commit.

`package.json` (direct dependencies): `expo` ~58.1.2 → ~58.1.3, `@expo/ui` ~58.1.1 → ~58.1.2, `expo-router` ~58.0.35 → ~58.1.0, `expo-dev-client` ~58.0.22 → ~58.0.23, `expo-sqlite` ~58.0.18 → ~58.0.19. No dependency added or removed.

Lockfile entries (`packages` map): **31 versions changed, 0 added, 0 removed.** This matches the count reported by the Implementer.

Versions changed (main → this change):

- Direct: `expo` 58.1.2 → 58.1.3; `expo-router` 58.0.35 → 58.1.0; `@expo/ui` 58.1.1 → 58.1.2; `expo-dev-client` 58.0.22 → 58.0.23; `expo-sqlite` 58.0.18 → 58.0.19.
- Expo transitive: `expo-dev-launcher` 58.1.0 → 58.1.1; `expo-file-system` 58.0.17 → 58.0.18; `expo-modules-core` 58.2.1 → 58.2.2; `babel-preset-expo` 58.0.29 → 58.0.30; `@expo/metro-config` 58.0.26 → 58.0.27; `@expo/metro-file-map` 58.0.9 → 58.0.10; `@expo/metro` 58.1.0 → 58.1.1; `expo/node_modules/@expo/cli` 58.1.24 → 58.1.25; `expo/node_modules/@expo/cli/node_modules/@expo/router-server` 58.0.26 → 58.0.27.
- Metro 0.88.1 → 0.88.2, nested under `@expo/metro/node_modules/`: `metro`, `metro-babel-transformer`, `metro-cache`, `metro-cache-key`, `metro-config`, `metro-core`, `metro-file-map`, `metro-minify-terser`, `metro-resolver`, `metro-runtime`, `metro-source-map`, `metro-symbolicate`, `metro-transform-plugins`, `metro-transform-worker`, `ob1`.
- Not listed in the form: `multitars` 1.0.5 → 1.0.6 and `postcss` 8.5.34 → 8.5.35 (both transitive).

Checks on the whole lockfile:

- `resolved` hosts: all 1638 entries with `resolved` point to `registry.npmjs.org`, both on `main` and now.
- `hasInstallScript`: no entry gains it. The list is the same before and after: `esbuild` (three copies), `@parcel/watcher`, `fsevents`.

Surprises: none that block. The whole Metro family under `@expo/metro` moved together with `expo-router` 58.1.0, which is the one minor version of this change; the form's "may move transitive entries" covers it. Phase 8 (Security) still has to check the new entries against the registry, as usual.

## Pending

- Phase 8: the Reviewer (Codex) and Security review are not part of this verification.
- The runtime checks listed in `form.md` (iOS development build, Android on the phone with the SMALL-23 APK) are not part of this verification.
- Maestro flows are not run here (phase 9).

## Security (phase 8, 2026-12-13)

Audited commits `7f9a142`, `4002fc5` and `66c84fb` (`git diff f011b60...HEAD`: `package.json`, `package-lock.json`, `form.md`, `review.md`). **Verdict: no blocking or important finding; three minor ones.** Nothing in `src/`, `app.json`, `app.config.js`, `plugins/`, `scripts/`, `.github/` or `osv-scanner.toml` changed.

### Lockfile against the npm registry

- The 31 changed entries (the 5 direct packages, 9 Expo packages, 15 Metro 0.88.2 packages nested under `@expo/metro/node_modules/`, plus `multitars` and `postcss`; none added or removed) have the `integrity` that `npm view <pkg>@<version> dist.integrity` returns, all 31. All `resolved` values on the added lines point to `registry.npmjs.org`.
- `npm audit signatures`: 1515 installed packages with verified registry signatures, 451 with verified attestations. The installed versions are the lockfile ones (`expo` 58.1.3, `expo-router` 58.1.0, `expo-sqlite` 58.0.19, `expo-dev-client` 58.0.23, `expo-dev-launcher` 58.1.1, `@expo/ui` 58.1.2).
- Publisher and provenance: 30 of the 31 versions were published by `GitHub Actions` through npm trusted publishing (OIDC) and have SLSA provenance. Source repositories: `expo/expo`, `expo/multitars`, `postcss/postcss`, `react/metro`. The exception is `@expo/metro` 58.1.1, see SEC-S26-1.
- Publish dates (UTC): the Expo packages on 2026-12-12 00:42 to 00:48; Metro 0.88.2 on 2026-12-09 17:00 to 17:05; `@expo/metro` 58.1.1 on 2026-12-10; `multitars` 1.0.6 on 2026-12-10; `postcss` 8.5.35 on 2026-12-11. See SEC-S26-2.
- Install scripts: none of the 31 versions declares `install`, `postinstall`, `prepare` or `prepublish` (`npm view <pkg>@<version> scripts`), and no lockfile entry gains `hasInstallScript`. The entries that have it in the whole lockfile are the same before and after (`esbuild` ×3, `@parcel/watcher`, `fsevents`).
- Licences unchanged (MIT for all 31). Dependency edges: the only ones that changed besides the version bumps themselves are `postcss` 8.5.35 asking `source-map-js` ^1.3.0 (the installed 1.3.0 already satisfies it, so no entry moved), `@expo/cli` 58.1.25 asking `@expo/ws-tunnel` ^2.1.2 (the installed 2.1.2 already satisfies it) and the peer ranges `expo-router` → `@expo/ui` ^58.1.2 and `babel-preset-expo` → `expo-widgets` ^58.0.33.
- Not listed in the form, as the Verification section already notes: `multitars` 1.0.5 → 1.0.6 and `postcss` 8.5.34 → 8.5.35. Both come only through development tooling (`@expo/cli`, Metro and Expo's CSS handling), neither is in the app's JavaScript or native code. Diffs of the tarballs:
  - `multitars` 1.0.6 only adds size limits to `untar()` (PAX header at most 256 KiB, paths and link targets at most 96 KiB), a hardening; no new `require`, address or process use.
  - `postcss` 8.5.35 is a hardening release: it escapes HTML in the `css` of a result, treats `\r` and `\f` as spaces, makes the `data:application/json` source map prefixes case-insensitive and fixes the `!important` parser; no new `require` or network use.
- Tarball diffs of the native or runtime packages against their previous versions, read from the registry:
  - `expo-file-system` 58.0.18: a fix for file names accepted incorrectly when downloading, copying or moving into a directory ([#55068](https://github.com/expo/expo/pull/55068)). The app does not import it; it is a dependency of Expo.
  - `expo-modules-core` 58.2.2: moves the web UUID file (`src/uuid/index.web.ts` to `uuid.web.ts`) and rebuilds the prebuilt native libraries; no new permission or manifest entry.
  - `@expo/ui` 58.1.2: `Host` `fitContents` and the Android widgets modifier, as the form says.
  - `expo` 58.1.3: `build/async-require/hmr.js` (development server only), `bundledNativeModules.json` and the template.
  - `@expo/metro` 58.1.1: Metro 0.88.2 and its `d.ts` and `flow` files.

### The guard in `src/app/+native-intent.ts`

It still holds with the installed `expo-router` 58.1.0. The installed folder is identical to the registry tarball of 58.1.0 (`diff -r`, only the `node_modules` of its own dependencies differ).

- `build/link/linking.js` and `build/getLinkingConfig.js` are byte-identical to 58.0.35. For a link received by the running app, `linking.js` still calls `nativeLinking.redirectSystemPath({ path, initial: false })` and passes the result to the navigator only `if (href)`, so `null` is dropped. `getLinkingConfig.js` still calls it with `initial: true` for the link that starts the app, and loads `+native-intent` through `context.keys()`. `_ctx` is unchanged too.
- The router's `redirects` option is still not configured (`app.json`, `app.config.js`), so the external redirect path of 58.0.35 (#54867) never runs, as in SMALL-24.
- The only changed code that touches links: `getRoutesRedirects.js` (a change to how a repeated dynamic segment is joined, in `redirects` only, which the app does not use) and `global-state/router.js`, where the router now calls `assertSafeExternalHref` before `openURL` for an external `href`. It blocks `javascript:` (and `data:` on web) and logs a warning with `console.warn`; it applies to programmatic external navigation, not to links received by the system, which still go through `redirectSystemPath`. The app has no `openURL`, `Linking` or external `href` in `src/`, so this control does not change its behaviour; it is an extra layer.
- Stack changes in `resolveNavigationDestination.js` (preload, rejected navigation, `preloadTarget`) concern `Protected` routes and prefetch, which the app does not use. They were checked by the full suite (442 suites, 5367 tests, including `tests/app/links-while-running.test.tsx` and `tests/app/match-screen.lock.leave.test.tsx`), recorded above.
- `expo-router` has no changed native source: `android/build.gradle`, its `package.json` and the local Maven folder (which holds the AAR of the version) change in version only.

### Dev client, production build and `expo-updates`

- `expo-dev-client` 58.0.23 differs from 58.0.22 only in the `expo-dev-launcher` range (`~58.1.1`) and version numbers; its `plugin/` is identical. `expo-dev-launcher` 58.1.1 changes the plugin nowhere (`plugin/` identical), `android/build.gradle` only in version and, in source, only the account GraphQL query of the launcher (`meActor` instead of `meUserActor`, [#55377](https://github.com/expo/expo/pull/55377)) in `src/debug` on Android and `ios/SwiftUI/GraphQL` on iOS. It adds no permission and no manifest entry.
- `APP_VARIANT=production npx expo config --json` (read-only) still gives `["expo-dev-client", { "addGeneratedScheme": false }]`, `NSAppTransportSecurity: { NSAllowsArbitraryLoads: false }` and `android.permission.INTERNET` in `blockedPermissions` next to the four already blocked, and `allowBackup: false`. `app.config.js` is unchanged. The generated `android/app/src/main/AndroidManifest.xml` of the working tree has `allowBackup="false"` and the two backup rule attributes; `ios/*/AppDelegate.swift` has the `with-backup-exclusion-ios` tag (opening and closing line, so `2` matches).
- `expo-updates` is not installed (`npm ls expo-updates`: empty). `expo-updates-interface` 58.0.1 is in the lockfile once before and after, as a dependency of `expo-dev-client`, so the interface pod is not new.
- **Not checked here, as in SMALL-24:** the built `Info.plist` and the merged manifest of a Release build, which `docs/security.md` asks for after every Expo upgrade and before each release. They stay on the release checklist.

### `expo-sqlite` 58.0.19

The tarball differs from 58.0.18 in the native close routine only: `SQLiteModule.swift` and `SQLiteModule.kt` empty the statement list before finalizing, to avoid quadratic work. The `defaultDatabaseDirectory` code (`Documents/SQLite` on iOS, cache folder variant included), the config plugin (`plugin/`) and `src/SQLiteDatabase.ts` are identical, so the file stays in the folder that `plugins/with-backup-exclusion.js` excludes from backups. No new `directory` argument, no permission and no backup setting changes. The web `dev-plugin-dist` bundle is rebuilt; it is the dev inspector, not in the app.

### Other checks

`npm audit` (through `scripts/check-npm-audit.mjs`): no unapproved high or critical advisory (the `npm audit` listing shows the already accepted development ones). `osv-scanner --lockfile=package-lock.json --config=osv-scanner.toml`: no issues, 14 filtered (the existing exceptions, none new). `gitleaks detect`: no leaks. No new permission, no network call, no `console` in `src/` (nothing in `src/` changed).

### Findings

- **SEC-S26-1 (minor): `@expo/metro` 58.1.1 has no provenance.** `package-lock.json`, entry `node_modules/@expo/metro`. It was published by hand on 2026-12-10 by the maintainer `philpl`, the same publisher as 58.1.0, which also had no attestation, so nothing was lost. The maintainer list of the package gained `gabrieldonadel`, who is already a maintainer of `expo` and `expo-router`. It only reaches development tooling (Metro configuration for the bundle), and its 15 Metro dependencies have provenance. Residual risk, the same kind as SEC-S24-1; fix: none now. When Expo moves it to trusted publishing, check the next bump has an attestation.
- **SEC-S26-2 (minor): the versions are one to four days old.** `expo`, `expo-router`, `@expo/ui`, `expo-dev-client`, `expo-sqlite` and the Expo packages are one day old (published 2026-12-12); Metro 0.88.2 is 4 days old, `multitars` 1.0.6 and `@expo/metro` 58.1.1 are 3 days old and `postcss` 8.5.35 is 2 days old. All come from trusted publishing with the expected repositories (except SEC-S26-1) and the form already accepts this residual risk (SMALL-24). Fix: none; if the developer wants a delay, build the first APK a few days after merging, and check first that none was deprecated.
- **SEC-S26-3 (minor): the unlocked-grid deep link is not in the runtime checks of the form.** `form.md` plans the locked case only ("with the grid locked check that back and a deep link do not leave it"). The static reading above is positive, but no automated test loads the guard through `expo-router/_ctx` (SEC-S24-2, still open). Fix: on the iOS development build, also send `planificadorperiodos://matches/<another id>` with the grid unlocked and check that the screen does not change, and record both results in the device checks; the same check on the phone with the SMALL-23 APK.

No change asked to code, lockfile or configuration.

## Device checks (2026-12-13, orchestrator)

Code of `4002fc5` (no source or dependency change since). Resolved versions, as installed by CocoaPods for the build: `expo-router` 58.1.0, `expo-sqlite` 58.0.19, `@expo/ui` 58.1.2, `expo-dev-client` 58.0.23, `expo-dev-launcher` 58.1.1, `expo-modules-core` 58.2.2. Native folders regenerated with `npx expo prebuild --clean` without `APP_VARIANT`. `pod install` failed first with a Ruby encoding error of CocoaPods (`Unicode Normalization not appropriate for ASCII-8BIT`) and passed when run again with `LANG=en_US.UTF-8`; a local environment issue, not of this change.

### iOS: iPhone 17 simulator, iOS 26.5, development build

The app database already held one team («Alevín A», one player) and no match. The test created match 1.

| Check                                                                                  | Outcome |
| -------------------------------------------------------------------------------------- | ------- |
| Build (`expo run:ios`) and launch                                                      | Pass    |
| Teams → team screen                                                                    | Pass    |
| Open «Nuevo partido» (form sheet), scroll it                                           | Pass    |
| Date picker opens in Spanish («Diciembre de 2026», «LUN»), choosing 20 sets 20/12/2026 | Pass    |
| «Añadir hora», time picker opens, dragging the hour wheel sets 13:00                   | Pass    |
| «Guardar» with one player: the call-up warning shows and does not block                | Pass    |
| After «Guardar» the grid replaces the form: its back button names the team (`replace`) | Pass    |
| Grid locked: header back button does not leave, the hint shows                         | Pass    |
| Grid locked: swipe from the left edge does not leave                                   | Pass    |
| Grid locked: `planificadorperiodos://teams/1` does not change the screen               | Pass    |
| Unlock by holding «Desbloquear» (2.5 s)                                                | Pass    |
| Grid unlocked: `planificadorperiodos://teams/1` does not change the screen (SEC-S26-3) | Pass    |
| Grid unlocked: swipe back returns to the team, which lists the match 20/12/2026 13:00  | Pass    |
| Header back button from the team returns to «Equipos»                                  | Pass    |

The link target is the team route, not another match, because the database held only one match; the guard in `src/app/+native-intent.ts` drops every link that arrives while the app runs, whatever its target. A tap on a number of the time wheel does not select it (a drag does): that is how the iOS wheel works.

### Android: compile only

- `npx expo prebuild --platform android --clean`, then `./gradlew assembleDebug`: **BUILD SUCCESSFUL** (6 min 29 s, all architectures).
- Merged debug manifest: `allowBackup="false"`, `usesCleartextTraffic="true"` (debug). Permissions requested: `INTERNET`, `SYSTEM_ALERT_WINDOW`, `ACCESS_NETWORK_STATE`, `CHANGE_WIFI_MULTICAST_STATE`, `ACCESS_LOCAL_NETWORK` and the app's own `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`: the same set as the debug build of SMALL-24. What ships is checked on the release APK of SMALL-23.
- **Not run: the runtime checks on Android** (navigation, pickers, locked back and deep link). This Mac has no Android emulator, as the form says; they run on the phone with the first APK of SMALL-23, built from `main` after this change.

## Codex review (phase 8, 2026-12-13)

Reviewed commit `a25c4bc` (`SMALL-26: device checks recorded`), branch `fix/expo-sdk-58-patches-2` against `main` (`git diff main...HEAD`). Full output in `codex-review.md` of this folder. Codex verdict: **no blocking findings** (BLOCKING none, IMPORTANT none, MINOR none in the SMALL-26 delta).

| ID  | Severity | File | Line | Status | Finding and proposed fix |
| --- | -------- | ---- | ---- | ------ | ------------------------ |

No findings were raised. Codex checked requirements and scope (the five approved updates are present; the 31 changed lockfile versions match the report; no packages added or removed), constitution and architecture, test integrity, security (registry hosts unchanged, no new install scripts), explanations and reports, and simplicity. It also passed TypeScript, lint, formatting, focused or skipped-test detection, traceability, diff whitespace and Expo's offline dependency check (which Codex notes is less reliable offline).

Codex could not run Jest in its read-only sandbox (cache write blocked), so it did not confirm the full test run, the registry audit or the native runtime results. Those are covered by the verification and security sections above. `summary.md` is not written yet; its accuracy will be checked at closure. The Android runtime checks remain pending under the approved plan.

Verdict of this review: **no blocking finding**. No finding is open.
