# Summary · SMALL-23 First Android APK for coaches and the version system

- **Date:** 2026-12-10
- **Branch:** `claude/laughing-mayer-nr1xom`
- **Form:** [form.md](form.md), approved by Fernando on 2026-12-10, with ADR-009 accepted the same day

## What was done and what changes for the user

The app the coach uses does not change. What changes is that it can now be built as an Android APK file and shared with coaches by hand, and that every new version installs over the previous one without losing data. `eas.json` defines the `production` build, the version numbers follow fixed rules, and `docs/release.md` explains step by step how to build, check and share each version.

## How: files touched and new pieces

- `docs/decisions/ADR-009-android-apk-distribution.md` (new, accepted): the APK is shared by hand, built with EAS, signed with one key kept by EAS and backed up by Fernando, `version` by hand and `versionCode` by EAS.
- `eas.json` (new): the `production` profile builds an APK, sets `APP_VARIANT=production` and raises the `versionCode` itself (`autoIncrement`); `cli.appVersionSource: "remote"` keeps that number on EAS, and `cli.requireCommit` builds only a committed tree.
- `docs/release.md` (new): once (login, `eas init`, first build, keystore backup, two-factor authentication, signing certificate), each release, checking the APK, what to tell the coaches, what to do if Android refuses the update, updating `eas-cli`, and the table of published versions.
- `docs/architecture.md`: the "Publishing" row of the stack table, as ADR-009 says.
- `docs/security.md`, "Before each release": the Internet item points to the profile and to the APK check; new item for the keystore backup.
- `.gitignore`: keystore and EAS credentials files (SEC-S23-1).
- `app.config.js`: only its header comment. `README.md`: the status line.
- Tests in `tests/plugins/`: `eas-profile-checks.ts` (pure checkers), `eas-profile-fixtures.ts` and four test files. They read the real `eas.json` and `app.json`, and also check broken configurations built at run time.

## Why: decisions along the way

- **APK, not AAB.** The EAS default for production is an Android App Bundle, which only a store can install.
- **`versionCode` kept by EAS.** If it were in `app.json`, forgetting to raise it would make Android refuse the update, and a mistake cannot be undone once an APK is out. That is why a test fails if `app.json` gets `android.versionCode`.
- **The test of `APP_VARIANT`.** The block of the Internet permission in `app.config.js` is opt-in (SEC-D2-7): a profile without the variable would ship the permission without anyone noticing. Every profile that is not a development one must set it to exactly `production`, also through `extends` and per-platform `env`.
- **`eas-cli` with `npx` at a fixed version.** It is a publishing tool, not part of the app, and adding it to `package.json` would put hundreds of packages into `npm audit` and OSV-Scanner. The cost is that nothing scans it, so `docs/release.md` has a procedure to change its version.
- **The test designer was stricter than the form** in a few points, all met by the planned `eas.json`: `autoIncrement` exactly `true`, `buildType` exactly `apk`, no `developmentClient` in production, `requireCommit` exactly `true`, and a version that matches `MAJOR.MINOR.PATCH` with no leading zeros.
- **Security found 3 important and 4 minor points, none blocking**, all fixed (see `review.md`). The most valuable: the files that `eas credentials` downloads land inside the repository, and the first backup instructions were not enough to restore the key.
- **What could not run in the cloud session:** Expo Doctor (2 of 20 checks), Semgrep and OSV-Scanner need hosts that its network blocks. The GitHub Actions run of the PR runs them. The Codex review needs the Codex CLI with Fernando's login. All of them ran later on the Mac (2026-12-10): verification green; Codex found one blocking formatting point (F-S23-01, fixed) and, on the second run, one minor (F-S23-02).

## To learn, with the real code

- **APK and AAB.** `"android": { "buildType": "apk" }` in `eas.json` asks Gradle for an APK, which a phone installs directly. An AAB holds the pieces of every device, and Google Play builds the APK for each phone.
- **`version` and `versionCode`.** `app.json` has `"version": "1.0.0"`, the text the coach sees. The `versionCode` is an integer that only Android compares; with `"appVersionSource": "remote"` and `"autoIncrement": true` EAS keeps it and adds one at every build.
- **Signing.** Android installs an update only if it carries the same certificate as the installed app. That is why `docs/release.md` asks to record the certificate's SHA-256 (`apksigner verify --print-certs`) and compare it on every release.
- **Build profiles and `env`.** `"env": { "APP_VARIANT": "production" }` is set while EAS evaluates `app.config.js`, which reads `process.env.APP_VARIANT` and then adds `android.permission.INTERNET` to the blocked permissions.
- **Pure checkers and tests.** `productionProblems(eas)` takes the parsed `eas.json` and returns a list of problems; the tests call it with the real file (empty list) and with broken copies (one problem each). The same function serves both, so the test of the real file cannot pass by accident.

## To check it

- `npm run verify` on the Mac, and the GitHub Actions verification of the PR, green.
- Follow `docs/release.md`, "Once": login, `eas init` (its `app.json` change goes through a PR), the first build, the keystore backup and the certificate's SHA-256.
- On the APK, the checks of `review.md`, "Pending for the release": no `INTERNET` and no blocked permission, the manifest, MobSF, version name 1.0.0 and version code 1.
- On a real Android phone: install, create a team and a match, close and reopen, airplane mode. Then build a 1.0.1, install it over and check that Android says "update" and that the data is still there.

## Pending

- F-S23-02 (MINOR, accepted as pending on 2026-12-10): the `eas.json` checker of the tests replaces `env` as a whole while EAS merges its keys, so it can report a false failure.
- `eas init` writes `owner` and `extra.eas.projectId` into `app.json`; that change has to reach `main` before the first production build.
- The release checks on the first APK and the device test.
- The first row of the published versions table, with the version, `versionCode`, commit and SHA-256, once the APK is shared.
