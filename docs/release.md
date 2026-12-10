# Release guide · Android APK

How to build the Android APK and share it with coaches (ADR-009). The app is not in any store yet, and it never checks for updates by itself: each new version reaches the coaches as a file that Fernando shares by hand.

Every command uses `npx eas-cli@28.2.0`, a fixed version of the EAS command line. It is not a dependency of the project. If you change the version here, change `cli.version` in `eas.json` too.

## Once

1. **Log in** with the existing Expo account:

   ```sh
   npx eas-cli@28.2.0 login
   ```

2. **Link the project:**

   ```sh
   npx eas-cli@28.2.0 init
   ```

   It writes `owner` and `extra.eas.projectId` into `app.json`. That change must be committed and reach `main` through a PR, because `eas.json` has `cli.requireCommit: true` and every APK must match a commit.

3. **First build:**

   ```sh
   npx eas-cli@28.2.0 build --profile production --platform android
   ```

   - It asks to generate the Android keystore. Answer yes.
   - Because `appVersionSource` is `remote` and no remote version exists yet, it may ask to initialise it. Start at versionCode 1.

4. **Back up the keystore.** Run:

   ```sh
   npx eas-cli@28.2.0 credentials
   ```

   Choose Android, then `production`, and download the keystore. Keep it, with its passwords, outside the repository: a password manager or an encrypted drive. Never commit it (`.gitignore` ignores `*.jks`). If the key is lost, no coach can update without uninstalling, and uninstalling deletes all their data.

## Each release

1. Bump `version` in `app.json` through a PR merged to `main`:
   - `PATCH` for fixes;
   - `MINOR` for new features;
   - `MAJOR` for a change the coach has to relearn.

   Do not add `android.versionCode`: EAS keeps it and raises it on every production build.

2. On an up-to-date `main` with a clean working tree, run `npm run verify`.
3. Build:

   ```sh
   npx eas-cli@28.2.0 build --profile production --platform android
   ```

4. Download the APK from the build page.
5. Run the release checks of `docs/security.md` ("Before each release") on the APK, including the permissions check below.
6. Tag the commit that was built and push the tag:

   ```sh
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```

7. Add a row to the table of published versions below.
8. Share the APK with the coaches.

## Checking the APK on the Mac

With the Android SDK of Android Studio (the tools are in `cmdline-tools` and `build-tools`):

```sh
apkanalyzer manifest permissions app.apk
aapt2 dump permissions app.apk
```

`android.permission.INTERNET` must not appear. To read the versions:

```sh
apkanalyzer manifest version-name app.apk
apkanalyzer manifest version-code app.apk
```

## What to tell the coaches

The message to send with the APK should say:

- The first time, allow the app you open the file from (messaging app, files app) to install unknown apps.
- Install each new version over the old one. Android shows "update" and keeps all the data.
- Never uninstall the app to update it: every team and match is lost, because the data lives only on the phone.
- To see the installed version: Android Settings, Apps, Planificador de periodos.

## If something goes wrong

If Android says the app is not compatible or conflicts with the installed one, the APK was signed with another key or has a lower versionCode than the installed one. Do not ask the coach to uninstall. Check that the build used the keystore of the first build and that the versionCode is higher than the last published one.

## Published versions

| Version | versionCode | Date | Commit | What changes |
| ------- | ----------- | ---- | ------ | ------------ |
