# ADR-009 · Android APK shared directly, and the version system

- **Status:** Accepted <!-- Proposed | Accepted | Superseded by ADR-NNN -->
- **Date:** 2026-12-10
- **Decided by:** Fernando, 2026-12-10 (chat, «Sí, apruebo el ADR y el formulario, versión 1.0.0»)

## Context

Fernando wants some coaches to start using the app on Android before it is in any store. He will send them the APK file himself, by a messaging app or a shared folder (chat, 2026-12-10: no Obtainium, the APK is shared by hand; EAS in the cloud for the build).

`docs/architecture.md` covers publishing with one row of the stack table: "EAS Build and EAS Submit, free plan · Build and upload to the stores". Sharing an APK outside any store is not covered, and there is no rule for versions: `app.json` has `version: "1.0.0"` and no `android.versionCode`. The stack table is part of the architecture, so the change needs an approved ADR (constitution, `AGENTS.md` rule 11).

Two facts of the project make the signing key and the version number critical:

- Android installs an APK over the installed app, keeping its data, only when the package name (`com.fernando.planificadorperiodos`) is the same, the APK is signed with the **same key** and its `versionCode` is **higher**. Otherwise the coach has to uninstall first.
- Uninstalling deletes everything: the data lives only on the device (constitution, principle 3) and is kept out of the system backups (principle 5, `allowBackup: false` and `plugins/with-backup-exclusion.js`). A lost or changed key means every coach loses their teams and matches to get the next version.

## Decision

1. **Channel.** Until the app is published in a store, Android versions reach the coaches as an APK file that Fernando shares by hand. The app never checks for updates itself: the production build has no Internet permission (`app.config.js`, RF-011). Each new version is sent the same way, and the coach installs it over the old one.
2. **Build.** The APK is built with EAS Build, free plan, from a `production` profile in `eas.json` that:
   - builds an APK (`android.buildType: "apk"`), not an Android App Bundle, which only a store can install;
   - sets `APP_VARIANT=production`, so the build gets the hardening of `app.config.js` (no `INTERNET`, no dev-client residue);
   - builds only from a committed tree (`cli.requireCommit: true`), so every APK matches a commit.

   `eas-cli` runs with `npx eas-cli@<version>`, with the exact version written in `docs/release.md` and the same range in `cli.version`. It is not added to `package.json`: it is a publishing tool, not part of the app, and its large dependency tree would enter `npm audit` and OSV-Scanner.

3. **Signing.** EAS generates the Android keystore on the first build and keeps it. Fernando downloads a backup with `eas credentials` and keeps it, with its passwords, outside the repository (a password manager or an encrypted drive; `.gitignore` already ignores `*.jks`). Every Android build, now and in a future Google Play listing, uses this key.
4. **Versions.**
   - `version` in `app.json` (`MAJOR.MINOR.PATCH`) is what the coach sees in the Android app settings. Fernando bumps it by hand before each release: `PATCH` for fixes, `MINOR` for new features, `MAJOR` for a change the coach has to relearn.
   - `versionCode`, the number Android compares, is kept by EAS on its servers (`cli.appVersionSource: "remote"`) and raised by one on every production build (`autoIncrement: true`). It never goes back and cannot be forgotten. `app.json` does not carry `android.versionCode`, so there are not two numbers that disagree.
   - Each APK shared with coaches gets a git tag `vMAJOR.MINOR.PATCH` on the commit it was built from, and a row in the table of published versions in `docs/release.md`.
5. **Stack table.** The "Publishing" row of `docs/architecture.md` becomes: "EAS Build, free plan: Android APK shared directly (ADR-009); EAS Submit when it is published in the stores · Build the app for coaches and, later, upload it to the stores · Before publishing".
6. **Scope.** Android only. iOS cannot install an app from a file; it will need TestFlight or the App Store and an ADR of its own.

## Discarded alternatives

- **Obtainium with a public releases repository:** it would notify coaches of new versions without any network code in the app, but every coach has to install and set up a second app. Declined by Fernando for now (chat, 2026-12-10).
- **An update check inside the app:** it needs the Internet permission and a network call, against principle 3, and the production build blocks `INTERNET`.
- **Google Play internal or closed testing:** updates would be automatic, but it needs a Google Play developer account and its review. It stays the likely next step.
- **A local build on the Mac:** no Expo account or build queue, but Fernando would have to generate and guard the keystore and its passwords alone, and the architecture already names EAS. Declined (chat, 2026-12-10).
- **An Android App Bundle (`.aab`):** the EAS default for production, but a phone cannot install it directly.
- **`versionCode` kept by hand in `app.json`:** forgetting to raise it makes Android refuse the update, and a mistake cannot be undone once an APK is out.
- **`eas-cli` as a dev dependency:** pins the version in `package-lock.json`, but adds hundreds of packages to the audited tree for a tool the app does not need.

## Consequences

- New files: `eas.json` and `docs/release.md`, the step-by-step guide of a release with the table of published versions. `docs/security.md` ("Before each release") and the comment of `app.config.js`, which says that EAS is not set up yet, change to match.
- Fernando needs a free Expo account, and the first build asks interactively to generate the keystore. Builds of the free plan wait in a queue.
- Coaches must allow their file or messaging app to install unknown apps, once. They must never uninstall the app to update it, or they lose their data.
- If the keystore and its backup were lost, no coach could update without losing their data. The backup is part of the release checklist.
- A future Google Play listing can keep the same key, so the coaches of this phase could move to the store version without uninstalling; that move needs its own ADR.
