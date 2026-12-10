# Small change form · SMALL-23 · First Android APK for coaches and the version system

- **Date:** 2026-12-10
- **Branch:** `claude/laughing-mayer-nr1xom` (the branch this cloud session is allowed to push; `AGENTS.md` would name it `fix/android-apk-release`)
- **Approved by:** Fernando, 2026-12-10 (chat: «Sí, apruebo el ADR y el formulario, versión 1.0.0»). He already has an Expo account.

## What

The project gets an EAS `production` profile that builds a signed Android APK with the production hardening, a version system (`version` by hand, `versionCode` by EAS) and a step-by-step release guide. Fernando can then build the APK and share it with coaches by hand, and later send new versions that install over the old one without losing data. The app itself does not change.

## Why

Fernando wants some coaches to start using the app on Android before it is in any store (chat, 2026-12-10). Today there is no `eas.json`, no `versionCode` and no written way to build or number a release. `docs/security.md` ("Before each release") already asks for `eas.json` with `APP_VARIANT=production` and for checks on the built APK. The decisions behind this form are in ADR-009, which has to be accepted first.

## How

1. **ADR-009** (`docs/decisions/ADR-009-android-apk-distribution.md`): accepted before anything else, with the "Publishing" row of `docs/architecture.md` changed as it says.
2. **`eas.json`** (new):

   ```json
   {
     "cli": {
       "version": ">= <eas-cli version of docs/release.md>",
       "appVersionSource": "remote",
       "requireCommit": true
     },
     "build": {
       "production": {
         "env": { "APP_VARIANT": "production" },
         "autoIncrement": true,
         "android": { "buildType": "apk" }
       }
     }
   }
   ```

   The keys were checked against the types of `@expo/eas-json` 28.2.0 (`cli.appVersionSource`, `cli.requireCommit`, `build.<profile>.env`, `autoIncrement`, `android.buildType`), because docs.expo.dev cannot be reached from this session. The exact `eas-cli` version is fixed at implementation with `npm view eas-cli version`.

3. **`docs/release.md`** (new), in English, with:
   - once: `npx eas-cli@<version> login` with the Expo account, link the project (`eas init`, which writes the project id into `app.json`), first build, and the keystore backup with `eas credentials`;
   - each release: bump `version` in `app.json`, merge to `main`, run `verify`, build with `--profile production --platform android`, the release checks of `docs/security.md`, tag `vX.Y.Z`, add a row to the table, share the APK;
   - what to tell the coaches: allow installing unknown apps once, install over the old version, never uninstall;
   - the table of published versions: version, `versionCode`, date, commit and what changes.
4. **`docs/security.md`**, "Before each release": the Internet item points to the `production` profile, which now exists, and says how to check the APK (`aapt dump permissions` or `apkanalyzer manifest permissions`). New item: the keystore backup exists and is outside the repository. The iOS items stay for the future iOS release.
5. **`app.config.js`**: only its header comment, which says that EAS is not set up yet and that there is no `eas.json`.
6. **`README.md`**: the status line says that the Android APK is shared with some coaches, and links `docs/release.md`.
7. **Test** `tests/plugins/eas-production-profile.test.ts` (see "Tests").
8. **`specs/small-changes/SMALL-23-android-apk-release/`**: this form, `review.md` (verification, Security audit and the release checks on the first APK), `codex-review.md` and `summary.md`.

No dependency is added: `eas-cli` runs with `npx` at a fixed version (ADR-009). No file in `src/` changes.

## Why it is small

It changes no specified behaviour, does not touch `src/domain/` or any screen, and the app the coach runs is the same production build that `app.config.js` already defines (RF-011). It is configuration and documentation, so the Security role audits it, together with the full "Before each release" audit of `docs/security.md`. The architecture change goes through ADR-009. The reviewer may reclassify the level.

## Tests

`tests/plugins/eas-production-profile.test.ts` reads the real `eas.json` and `app.json`. Before the change it fails because `eas.json` does not exist; after it, it passes:

- `RF-011 SMALL-23: every build profile that is not for development sets APP_VARIANT to exactly "production"`. This closes SEC-D2-7: the block of `INTERNET` is opt-in, and a profile without the variable would ship the permission silently. A profile counts as development only if it sets `developmentClient: true`.
- `SMALL-23: the production profile builds an APK, raises the versionCode itself and requires a committed tree`.
- `SMALL-23: the version comes from EAS and app.json has no android.versionCode`, so there are never two numbers that disagree.
- `SMALL-23: app.json version is MAJOR.MINOR.PATCH`.

The test fails for the right reason first: missing file, then each broken `eas.json` built at run time, as `blocked-permissions-config.test.ts` does.

## To learn

- **APK and AAB:** an APK installs directly on a phone. An AAB (Android App Bundle) is what Google Play wants, and it builds an APK for each device itself.
- **`version` and `versionCode`:** the first is the text the person sees (1.0.0). The second is an integer that only Android compares, and it must grow with every APK.
- **App signing:** Android only installs an update when it is signed with the same key as the installed app. That is how it knows the update comes from the same author.
- **Build profiles in `eas.json`:** named sets of settings (`production`, later maybe `preview`). `env` sets environment variables while EAS evaluates `app.config.js`, which is how `APP_VARIANT` reaches the config.
- **`npx package@version`:** runs a command-line tool at a fixed version without adding it to the project.

## To check it

- `npm run verify` green, and the GitHub Actions verification of the PR.
- On the Mac, the first build following `docs/release.md`. Then, on the APK:
  - its permissions do not include `android.permission.INTERNET`, and the blocked ones are absent;
  - MobSF on the APK, with no open high findings;
  - its manifest has no `exp+` scheme, and `versionName` is 1.0.0 with a `versionCode`.
- Install it on a real Android phone. Create a team and a match, close and reopen the app, and check that everything is there and that the app works offline.
- Update test: build a second APK (for example 1.0.1), install it over the first one and check that Android says "update" and that the data is still there.

## Pending

- **ADR-009:** accepted by Fernando on 2026-12-10.
- **Expo account:** Fernando already has one; he logs in and runs the builds on his Mac. This session cannot log in to Expo or run the interactive keystore step.
- **First version shared:** 1.0.0, as `app.json` says now (Fernando, 2026-12-10).
- **Maestro:** this change touches no flow in `e2e/`, so no Maestro run is planned. The flows could still run on the EAS APK as an extra check, if Fernando wants.
