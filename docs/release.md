# Release guide · Android APK

How to build the Android APK and share it with coaches (ADR-009). The app is not in any store yet, and it never checks for updates by itself: each new version reaches the coaches as a file that Fernando shares by hand.

Every command uses `npx eas-cli@28.2.0`, a fixed version of the EAS command line. It is not a dependency of the project. To change the version, follow "Updating eas-cli" below.

## Once

1. **Log in** with the existing Expo account:

   ```sh
   npx eas-cli@28.2.0 login
   ```

2. **Link the project:**

   ```sh
   npx eas-cli@28.2.0 init
   ```

   It writes `owner` and `extra.eas.projectId` into `app.json`. If it offers to set up EAS Update or `expo-updates`, decline: the app never downloads code from the network (constitution, principle 3; ADR-009). Run `git diff app.json`: it must show only `owner` and `extra.eas.projectId`. That change must be committed and reach `main` through a PR, because `eas.json` has `cli.requireCommit: true` and every APK must match a commit.

3. **First build:**

   ```sh
   npx eas-cli@28.2.0 build --profile production --platform android
   ```

   - It asks to generate the Android keystore. Answer yes.
   - Decline anything that adds EAS Update or `expo-updates`, and run `git diff` afterwards: `app.json` must not change beyond the two keys above.
   - Because `appVersionSource` is `remote` and no remote version exists yet, it may ask to initialise it. Start at versionCode 1.

4. **Back up the keystore.** Run:

   ```sh
   npx eas-cli@28.2.0 credentials
   ```

   Choose Android, then `production`, and download the keystore.

   1. The file lands in the current folder, which is the repository. Move it, and any `credentials.json` or `credentials/` folder the command wrote, out of the repository right away. Then run `git status`: it must be clean. Never run `git add -A` after `eas credentials`. `.gitignore` covers these files as a safety net, not as a plan.
   2. The file alone is useless. Record together with it the keystore password, the key alias and the key password, in a password manager or an encrypted drive.
   3. Check the backup: `keytool -list -v -keystore <file>` must open it with the password and show the alias.
   4. Keep a second copy in a different place (for example the password manager and an encrypted drive).
   5. Never commit it. If the key is lost, no coach can update without uninstalling, and uninstalling deletes all their data.

5. **Protect the accounts.** The Expo account holds the key and starts every build, and the GitHub account controls `main`. Turn on two-factor authentication on both.

6. **Record the signing certificate.** After the first APK is built, run `apksigner verify --print-certs app.apk` and write the SHA-256 of the certificate in the "Signing certificate" line of "Published versions". A certificate fingerprint is public, not a secret.

## Each release

1. Bump `version` in `app.json` through a PR merged to `main`:
   - `PATCH` for fixes;
   - `MINOR` for new features;
   - `MAJOR` for a change the coach has to relearn.

   Do not add `android.versionCode`: EAS keeps it and raises it on every production build.

2. On `main` with a clean working tree, check that it matches the remote:

   ```sh
   git fetch origin && git status
   git rev-parse HEAD
   git rev-parse origin/main
   ```

   `git status` must say `main` is up to date with `origin/main`, and the two hashes must be equal. Then run `npm run verify`.

3. Build:

   ```sh
   npx eas-cli@28.2.0 build --profile production --platform android
   ```

4. Download the APK from the build page.
5. Run the release checks of `docs/security.md` ("Before each release") on the APK, including the permissions check below. Run `apksigner verify --print-certs app.apk` and compare the SHA-256 with the "Signing certificate" line: it must be the same on every release.
6. Tag the commit shown on the EAS build page and push the tag:

   ```sh
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```

7. Compute the checksum: `shasum -a 256 app.apk`.
8. Add a row to the table of published versions below, with the commit and the SHA-256.
9. Share the APK with the coaches by direct message, or in a folder shared with named people. Never use a public link.

## Checking the APK on the Mac

With the Android SDK of Android Studio (the tools are in `cmdline-tools` and `build-tools`):

```sh
apkanalyzer manifest permissions app.apk
aapt2 dump permissions app.apk
```

`android.permission.INTERNET` must not appear. `android.permission.CAMERA` must appear (spec 003), and no other permission beyond `docs/architecture.md`, "Permissions"; `apkanalyzer manifest print app.apk` must show no `com.google.mlkit.vision.DEPENDENCIES` meta-data (ADR-010). To read the versions:

```sh
apkanalyzer manifest version-name app.apk
apkanalyzer manifest version-code app.apk
```

To check the oldest Android that can install it:

```sh
apkanalyzer manifest min-sdk app.apk
```

It must be 29, which is Android 10.

## What to tell the coaches

The message to send with the APK should say:

- The app needs Android 10 or later. A phone with an older Android keeps the version it already has, with its data.
- The first time, allow the app you open the file from (messaging app, files app) to install unknown apps. After installing, turn "install unknown apps" off again for that app.
- Install only a file that Fernando sent to you directly, never a forwarded one or one from a link found elsewhere. If in doubt, ask him. Do not forward the file to anybody.
- Play Protect may warn about an unknown developer. This is expected for this app only; Fernando can confirm it.
- Install each new version over the old one. Android shows "update" and keeps all the data.
- Never uninstall the app to update it: every team and match is lost, because the data lives only on the phone.
- To see the installed version: Android Settings, Apps, Planificador de periodos.

## If something goes wrong

If Android says the app is not compatible or conflicts with the installed one, the APK was signed with another key or has a lower versionCode than the installed one. Do not ask the coach to uninstall. Check that the build used the keystore of the first build and that the versionCode is higher than the last published one.

## Updating eas-cli

Change the version only on purpose, never to "get the latest":

1. Choose a release at least a week old.
2. Check that Expo published it with provenance: `npm view eas-cli@<v> dist.attestations`.
3. Check that it has no install scripts: `npm view eas-cli@<v> scripts` must show no `preinstall`, `install` or `postinstall`.
4. In one commit, change every `npx eas-cli@<v>` in this guide and the `cli.version` of `eas.json`. `cli.version` is the floor (`>=`) of the pinned version, so it must not be higher than it.

## Published versions

Signing certificate (SHA-256): `37feae8043c80cdfedf18d4fa483344eda118b26a68997de3465dbaa3752c0ff`

| Version | versionCode | Date       | Commit    | SHA-256 of the APK                                                 | What changes                                                   |
| ------- | ----------- | ---------- | --------- | ------------------------------------------------------------------ | -------------------------------------------------------------- |
| 1.1.0   | 4           | 2026-12-26 | `2d16493` | `d2e318831bf3be1ccc095b0974fcae5747728a534a320a517dea918ed140f005` | A team can be shared with a QR code; needs Android 10 or later |
