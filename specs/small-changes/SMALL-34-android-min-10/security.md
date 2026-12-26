# Security audit · SMALL-34 · Android 10 as the minimum version

- **Date:** 2026-12-26
- **Audited:** `git diff main...HEAD`, branch `fix/android-min-10`, commit `f9eec9b`
- **Reference:** `.agents/roles/security.md`, `docs/security.md`, OWASP MASVS

## Verdict

**Passes. No blocking and no important finding.** One minor finding (SEC-S34-1). The built APK is still to be checked (see "Not checked here").

## Findings

### SEC-S34-1 · minor · Nothing keeps the plugin's options limited to the minimum version

`app.json` gives `expo-build-properties` only `android.minSdkVersion: 29`, which is correct. The same entry can also turn on `android.usesCleartextTraffic`, add Maven repositories (`android.extraMavenRepos`), add ProGuard rules or change the network inspector. The new test checks that no target or compile SDK and no iOS deployment target are set, but not these, and the "Audit of each change" list of `docs/security.md` does not name the entry.

Suggestion: add a line to that list, such as "`app.json` gives `expo-build-properties` only `android.minSdkVersion`". It does not hold back this change.

## New and changed packages

`package.json` gains `expo-build-properties: ~58.0.12`. A structural comparison of `package-lock.json` with `main` shows only:

- added: `node_modules/expo-build-properties` 58.0.12;
- added: `node_modules/expo-build-properties/node_modules/semver` 7.8.6;
- changed: the `dependencies` of the root entry.

Nothing was removed and no other entry moved (1657 entries before, 1659 after). The other two dependencies of the plugin, `@expo/schema-utils` 58.0.3 and `resolve-from` 5.0.0, were already in the lockfile and did not change.

|                 | `expo-build-properties` 58.0.12                                                      | `semver` 7.8.6                                                   |
| --------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| Publisher       | GitHub Actions, npm trusted publishing                                               | GitHub Actions, npm trusted publishing                           |
| Provenance      | SLSA v1: `expo/expo`, `publish-packages.yml`, branch `sdk-58`, commit `004bfc41cfd8` | SLSA v1: `npm/node-semver`, `release.yml`, commit `b37b033b585a` |
| Install scripts | none (no `preinstall`, `install`, `postinstall`, `binding.gyp` or `bin`)             | none (one `bin`, the `semver` command)                           |
| Licence         | MIT                                                                                  | ISC                                                              |
| Maintenance     | Expo's own package; `latest` on npm, published 2026-10-31                            | npm's own package; `latest` on npm, published 2026-11-02         |
| Advisories      | none                                                                                 | none                                                             |

- The integrity values of the lockfile match the registry and the downloaded tarballs, and the installed folders are identical to those tarballs.
- `npm audit signatures`: 1535 packages with verified registry signatures, 455 with verified attestations. The attestation statements were also read to get the repository, workflow and commit above.
- `osv-scanner`: no issues, after the exceptions already in `osv-scanner.toml`. This change adds no exception.
- `npm audit`: 36 moderate and 6 high, the same totals as `main`; none names the new packages or their dependencies. `npm audit --omit=dev --json | node scripts/check-npm-audit.mjs`: no unapproved high or critical advisory.
- `gitleaks` on the two commits: no leaks.
- **Reason:** recorded in `form.md` ("How"), with the alternative that was not chosen. It is justified.
- **What it adds to the app:** nothing. It has no `android/`, `ios/` or `expo-module.config.json`, so it adds no native code and no permission, and `src/` does not import it. It runs only at prebuild. Its code has no network call, no child process and no `eval`; it reads and writes files of the generated native projects, and reads one environment variable (`EXPO_USE_ANDROID_PRECOMPILED_HEADERS`, to opt in to precompiled headers).

## What the plugin changes

Checked with `expo prebuild --no-install` of both platforms on disposable copies of the commit, with and without the plugin entry, with `APP_VARIANT=production` and without it. No native build.

| Generated file                                                                                    | Difference made by the plugin                                                                                                         |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `android/gradle.properties`                                                                       | one line: `android.minSdkVersion=29`                                                                                                  |
| `AndroidManifest.xml`, `proguard-rules.pro`, `settings.gradle`, styles and the rest of `android/` | none                                                                                                                                  |
| `ios/Podfile.properties.json`                                                                     | three keys: `ios.forceStaticLinking: "[]"`, `apple.privacyManifestAggregationEnabled: "true"`, `EXPO_USE_PRECOMPILED_MODULES: "true"` |
| `Info.plist`, `AppDelegate.swift`, `Podfile` and the rest of `ios/`                               | none (`project.pbxproj` differs only in the random identifiers of each prebuild)                                                      |

The results are the same for the production and the development variant.

### The three iOS keys

Each writes the value that applies when the key is absent, so the iOS build does not change:

- `ios.forceStaticLinking`: `expo-modules-autolinking` reads it as `... || "[]"`.
- `apple.privacyManifestAggregationEnabled`: the `Podfile` only compares it with `"false"`.
- `EXPO_USE_PRECOMPILED_MODULES`: the `Podfile` only forces it off for `"false"`, and otherwise defaults to `1`.

"iOS does not change" in `form.md` holds for behaviour; this generated file does gain the three keys.

### `EX_DEV_CLIENT_NETWORK_INSPECTOR`

It does not affect the production build or its network access.

- The plugin does write it, but the Expo template already sets it to `"true"` in `gradle.properties` and in `Podfile.properties.json`. The value is the same with and without the plugin.
- Android: `expo-dev-launcher`'s Gradle plugin instruments `OkHttpClient` only in debuggable variants. The `production` profile of `eas.json` builds a release APK.
- iOS: the interceptor is compiled under `#if DEBUG && EX_DEV_CLIENT_NETWORK_INSPECTOR`.
- It gives no permission. The production prebuild still removes `android.permission.INTERNET` (`tools:node="remove"`), with the plugin or without it.

## Checklist of `docs/security.md`, "Audit of each change"

- Dependency justified, maintained, compatible licence: yes.
- Permissions: none new; the generated manifest is identical to the one without the plugin. The only permission the production manifest keeps is `CAMERA`, and every blocked permission is still removed.
- Network and logs: no new network call, no log.
- Backups: `android:allowBackup="false"`, `dataExtractionRules` and `fullBackupContent` are still in the manifest; `app.json` keeps the backup, camera and no-scanner-download plugins.
- `app.config.js`, `eas.json`, workflows and scripts: not touched.
- Database, routes, QR code and state: not touched.

Raising the minimum is itself a hardening: the app no longer installs on Android 9 or earlier. As `form.md` says, those phones stay on 1.0.0.

## Not checked here

Only a built APK shows these, and `form.md` ("To check it") already asks for them before publishing:

- `apkanalyzer manifest min-sdk` is 29;
- the merged manifest has the same permissions as versionCode 3, with no `INTERNET`;
- the signing certificate is the same;
- MobSF has no high finding (MobSF was not run in this audit).

`scripts/verify.sh`, and with it Semgrep, was not run in this audit.
