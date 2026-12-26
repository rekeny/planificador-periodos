# Summary · SMALL-34 · Android 10 as the minimum version

## What was done

The Android app now asks for Android 10 (API 29) or later, instead of Android 7.0. iOS does not change, and the version stays 1.1.0. For a coach with Android 10 or later nothing changes. A phone with an older Android cannot install 1.1.0: it keeps the version it has, with its data.

## How

- `expo-build-properties` 58.0.12 added with `npx expo install`; it brings one nested package, `semver` 7.8.6.
- `app.json`: the plugin with `android.minSdkVersion: 29`.
- `docs/release.md`: the APK check reads `apkanalyzer manifest min-sdk`, and the message to coaches says it needs Android 10.
- `tests/plugins/android-min-sdk.test.ts` and its helper: the generated `gradle.properties` has the value once, with and without the production variant, and iOS keeps its settings.

## Why

MobSF, run on the 1.1.0 APK before publishing it, had one high finding, `minSdk=24`, and `docs/security.md` asks for none open. Fernando chose to raise the minimum instead of accepting the risk. Expo's own plugin was preferred to a plugin of ours, which we would have to keep working across SDKs.

## To learn

- `minSdkVersion` is the oldest Android that may install the app. `targetSdkVersion`, the one it is built to behave for, does not change.
- A config plugin edits the project that `prebuild` generates, so `android/` is never edited by hand:

  ```json
  ["expo-build-properties", { "android": { "minSdkVersion": 29 } }]
  ```

## To check it

- `npm run verify`.
- A new APK with EAS (versionCode 4): `apkanalyzer manifest min-sdk` says 29, permissions and signature as in versionCode 3, and MobSF has no high finding.

## Results

- `scripts/verify.sh` green on `f9eec9b`: 549 suites, 7,317 tests.
- Codex: no blocking finding. Security: passes.
- No device test and no Maestro run: no screen or flow changes.

## Pending

- The APK was built and checked (`review.md`, «The released APK»); it has not run on a real Android phone.
- Ask the coaches which Android they have.
- **C-2 (Codex):** the iOS test could also check the values the plugin writes in `Podfile.properties.json`.
- **SEC-S34-1:** a line in `docs/security.md` to keep the plugin's entry to the minimum version only.
- The stack table of `docs/architecture.md` does not name `expo-build-properties`; changing it needs an ADR (rule 11).
