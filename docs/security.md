# Security

The reference is the OWASP MASVS standard for mobile apps. Since the app works offline, the attack surface is small, but not zero. The Security role (`.agents/roles/security.md`) audits every change that touches dependencies, data, navigation or configuration, and does a full audit before each release.

## Controls

| What can go wrong                    | Control                                                                                                                                                                                 | How it is checked                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| A malicious or vulnerable dependency | Few dependencies, versions pinned in `package-lock.json` and a review before adding one                                                                                                 | `npm audit` and OSV-Scanner in `verify.sh`                                    |
| Data leaving the device              | Only inside a team's QR code shown by the coach; no analytics or third-party SDKs except the QR libraries of ADR-010; the Internet permission is blocked in the published Android build | ESLint forbids network calls; MobSF reviews the manifest                      |
| A QR code read by the camera         | Untrusted input, handled only by `decodeTeamCode` in `src/domain/`, refused whole when it is not valid, never logged or stored as read                                                  | Tests and audit                                                               |
| Database injection                   | Only parameterised Drizzle queries                                                                                                                                                      | Semgrep and the Codex review                                                  |
| An external link that opens a screen | No link can trigger a destructive action, and parameters are validated                                                                                                                  | Tests and audit                                                               |
| Secrets in the repository            | There are no keys, but it is scanned anyway                                                                                                                                             | gitleaks in `verify.sh`                                                       |
| Data in logs or system backups       | Android automatic backup disabled; no `console` in `src/`                                                                                                                               | ESLint, audit and MobSF                                                       |
| Data in iCloud or computer backups   | The config plugin marks the database folder (`Documents/SQLite`) `isExcludedFromBackup` at every launch, before React Native starts                                                     | Plugin tests, audit of the generated `AppDelegate.swift`, `xattr` on a device |
| Unnecessary permissions              | Only the essential ones                                                                                                                                                                 | MobSF on the APK and the IPA before publishing                                |
| A compromised CI workflow            | Minimal token permissions and pinned versions of actions and tools                                                                                                                      | Audit of every change in `.github/`                                           |

**Children's data.** The app stores children's names. They leave the device only inside the QR code of a team that the coach chooses to show (ADR-010), never through the network, and they stay out of logs and system backups. The stores are told that the app collects no data.

## Audit of each change

- [ ] Each new or updated dependency is justified in `plan.md`, is maintained and has a compatible licence.
- [ ] No new iOS or Android permission without a reason.
- [ ] No network calls and no player data in logs.
- [ ] Database queries only through Drizzle with parameters.
- [ ] Route parameters validated; no link triggers destructive actions.
- [ ] `app.json` still has `android.allowBackup: false` and lists `./plugins/with-backup-exclusion.js` once.
- [ ] `app.json` still blocks `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `RECORD_AUDIO` and `ACCESS_NETWORK_STATE` in `android.blockedPermissions`, and `app.config.js` stays plain: it reads only `process.env.APP_VARIANT`, does no network, file or `eval` work, and adds `android.permission.INTERNET` only when the value is exactly `production`.
- [ ] Android: the prebuilt manifest has `android:dataExtractionRules` and `android:fullBackupContent`, and both XML files exclude the nine domains (cloud backup, device transfer and full backup).
- [ ] iOS: the prebuilt `AppDelegate.swift` has the tagged block `with-backup-exclusion-ios` once, inside the launch function and before `let delegate = ReactNativeDelegate()`. It builds the folder from `.documentDirectory` + `"SQLite"` (the `defaultDatabaseDirectory` of the installed `expo-sqlite`), creates it if missing, sets `isExcludedFromBackup` and deletes nothing. Any new place that stores data on the device (another folder, `directory` argument of `openDatabaseSync`, a file, `AsyncStorage`) is also excluded or justified.
- [ ] iOS: a failed attribute write must not stay silent without a trace: the block reports it with a fixed message that holds no path and no data (see `review.md`, SEC-T026-1). Before each release, check with `xattr` on a device that `com.apple.metadata:com_apple_backup_excludeItem` is on the SQLite folder.
- [ ] `expo-sqlite` opens with `useNewConnection: true` so the dev inspector never registers the database.
- [ ] State layer: no `devtools`, `persist` or `zustand/middleware` (they would push or store children's names outside the database).
- [ ] `better-sqlite3` is imported only from `tests/` (never from `src/`), and `drizzle-orm` only through its `better-sqlite3` subpaths there.
- [ ] No route writes on open: every write is called from a button, a form submit or a cell tap, and routes carry only numeric ids parsed with `parseTeamId`, `parsePlayerId` or `parseMatchId`.
- [ ] Every deletion (match, team, marks of a format change, deactivating a player) is called only from the confirm button of a `ChoiceDialog`, never from a route or an effect, and a second press in the same instant must not act twice (`ConfirmDialog` guards its confirm button) and the screen is left only when the result is `saved`, removing every route of what was deleted whatever the stack (SEC-D3-1, F-D3-03).
- [ ] While a question is open nothing else acts, and a question is never a write.
- [ ] `app.json` configures `expo-camera` with `cameraPermission` (the text of ADR-010), `microphonePermission: false` and `recordAudioAndroid: false`; the prebuilt `Info.plist` has `NSCameraUsageDescription` with that text and no `NSMicrophoneUsageDescription`; the Android manifest has `CAMERA` and no `RECORD_AUDIO`, and `android.permission.RECORD_AUDIO` is in `android.blockedPermissions`.
- [ ] `app.json` lists `./plugins/with-no-code-scanner-download.js` once, and the merged Android manifest has no `com.google.mlkit.vision.DEPENDENCIES` meta-data.
- [ ] The Android manifest of the production APK has no permission beyond those of `docs/architecture.md`, "Permissions" (every one that ML Kit, Google's data transport or Play services adds and the app does not need is blocked), and still no `INTERNET`. Only a Gradle build shows the libraries' entries: no automatic test sees them.
- [ ] `expo-camera`, `react-native-svg` and `qrcode-generator` are imported only from `src/ui/`; from `expo-camera` only `CameraView` and `useCameraPermissions`, from `react-native-svg` only `Svg`, `Path` and `Rect`; no `takePictureAsync`, `recordAsync`, `scanFromURLAsync`, `launchScanner` or `scanDocumentAsync` anywhere in `src/`.
- [ ] A text read by the camera reaches only `decodeTeamCode`; it is never logged, stored, shown or put in a route; a code that is not valid is refused whole, never fixed.
- [ ] A team leaves the device only on the share screen, opened only by «Compartir equipo»; `redirectSystemPath` never opens the share screen or the import screen from a link.
- [ ] An import writes only from «Importar» or «Crear», once, in one transaction; after a failure the reader does not read again by itself.
- [ ] A migration never deletes data: foreign keys are off only while the migrations run, a data migration holds only `INSERT` and `UPDATE` statements, no committed migration is edited (the frozen list), a migration that rebuilds a table is tested on a database shaped like the real one, and deleting a team leaves no player who is in no team.
- [ ] Workflows with minimal permissions and pinned versions.
- [ ] `npm audit` (fails only at high severity or above), OSV-Scanner, gitleaks and Semgrep green.

## Before each release

- [ ] Block the Internet permission in the Android production build and check that the app works without it. Done in the code (T088, SEC-D2-1): `app.config.js` blocks `android.permission.INTERNET` when `APP_VARIANT` is exactly `production`. The block is opt-in (SEC-D2-7), so the `production` profile of `eas.json` sets `APP_VARIANT=production`, guarded by `tests/plugins/eas-production-profile*.test.ts` (SMALL-23). For each release: build the APK with that profile, run `apkanalyzer manifest permissions` or `aapt2 dump permissions` on it as in `docs/release.md`, require that `android.permission.INTERNET` is absent, and check that the app works without it.
- [ ] The Android keystore backup exists, with its passwords, outside the repository (`docs/release.md`, ADR-009). Without it no coach could update without losing their data.
- [ ] MobSF on the APK and the IPA, with no open high findings.
- [ ] Review the generated `AndroidManifest.xml` and `Info.plist`:
  - Blocked permissions: only the essential permissions. `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `RECORD_AUDIO` and `ACCESS_NETWORK_STATE` are already blocked in `app.json` `android.blockedPermissions` (T088; spec 003, T014 and T016); check that they are marked `tools:node="remove"` in the release manifest.
  - Dev-client residue (SMALL-10, F-SMALL-8): done in the config for `APP_VARIANT=production` (opt-in, so it needs the `eas.json` production profile): `app.config.js` configures `expo-dev-client` with `addGeneratedScheme: false` and replaces `ios.infoPlist.NSAppTransportSecurity` with `{ NSAllowsArbitraryLoads: false }`. Checked with `expo prebuild` only (no native build, no Release run) on 2026-11-29: the iOS and Android prebuild with the variable show no `exp+` scheme and no `NSAllowsLocalNetworking`; without the variable they show them.
  - Artifact check, still to do for the release: read the `Info.plist` of the built .app/IPA (not the prebuild output: `NSBonjourServices` and `NSLocalNetworkUsageDescription` are in the prebuilt source `Info.plist` and are removed only by a build phase of the Release build) and the manifest of the EAS production build. Require no `exp+` scheme, no `NSAllowsLocalNetworking`, no Bonjour keys, and that `gradle.properties` does not set `expo.devlauncher.configureInRelease` or `expo.devmenu.configureInRelease`. Re-run it after every Expo upgrade. When `eas.json` exists, every store profile must set `APP_VARIANT=production`.
- [ ] Set `ios.config.usesNonExemptEncryption: false` (`ITSAppUsesNonExemptEncryption`) before the first iOS upload.
- [ ] Declare in the App Store and Google Play that the app collects no data, accounting for Google ML Kit inside `expo-camera` on Android (ADR-010).
- [ ] `apkanalyzer manifest print` on the APK shows `CAMERA`, no `INTERNET`, no `RECORD_AUDIO`, no `ACCESS_NETWORK_STATE` and no `com.google.mlkit.vision.DEPENDENCIES` meta-data, and `zxing-wasm` and `barcode-detector` are not in the Release JavaScript bundle.
- [ ] Review the GDPR privacy obligations, because there is children's data on the device.
- [ ] Full dependency audit, including development ones.

## Exceptions

If a vulnerability cannot be fixed, it is recorded in `osv-scanner.toml` with:

- the reason;
- an expiry date, 90 days at most;
- the developer's approval.

Without those three, there is no exception.

The same list also covers `npm audit` (high and critical advisories) through `scripts/check-npm-audit.mjs`.

`scripts/check-npm-audit.mjs` also checks every `[[IgnoredVulns]]` entry of `osv-scanner.toml`, even one `npm audit` does not need, because `osv-scanner` in `scripts/verify.sh` honours any `effectiveUntil`. Each entry needs a single `effectiveUntil` that is a full datetime with a zone and at most 90 days away; an entry that has already expired is inert and passes. The 90 days are counted from the day the check runs, not from the approval, so any change to an exception must be reviewed in a PR: the script cannot see when it was approved. A multi-line string (`"""` or `'''`) or a repeated key in an entry fails the check.
