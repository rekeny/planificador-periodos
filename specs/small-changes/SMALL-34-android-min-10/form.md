# Small change form · Android 10 as the minimum version

- **Date:** 2026-12-26
- **Branch:** `fix/android-min-10`
- **Approved by:** Fernando, 2026-12-26 (chat, «Sí, apruebo»)

## What

The Android app asks for Android 10 (API 29) or later, instead of Android 7.0 (API 24). iOS does not change. The version stays 1.1.0, which is not published yet.

## Why

MobSF, run on the 1.1.0 APK (versionCode 3) before publishing, has one high finding: the app installs on Android versions that get no security updates (`minSdk=24`). `docs/security.md` asks for no open high findings. Fernando decided to raise the minimum (chat, «Subimos a 10.0 como minimo»).

## How

- `npx expo install expo-build-properties`: a new dependency, Expo's own config plugin for native build settings (SDK 58 docs, "BuildProperties", `android.minSdkVersion`).
- `app.json`: the plugin with `{ "android": { "minSdkVersion": 29 } }`. `package.json` and `package-lock.json`: the new package.
- `docs/release.md`: the APK check also reads `apkanalyzer manifest min-sdk` (29), and the message to coaches says it needs Android 10.
- Not chosen: our own config plugin that writes `android.minSdkVersion` in `gradle.properties`. It adds no dependency, but we would have to keep it working across SDKs.

## Why it is small

No spec names a supported Android version, no screen or rule changes, and `src/domain/` is not touched. Codex reviews it, and Security too, because it adds a dependency and changes the configuration.

## Tests

A new test in `tests/plugins/`: the Android project made from `app.json` has `android.minSdkVersion=29` in `gradle.properties`. It fails today, because the property is not set. The built APK is checked with `apkanalyzer manifest min-sdk`.

## To learn

- `minSdkVersion`: the oldest Android that may install the app. `targetSdkVersion` is another setting and does not change.
- A config plugin changes the native project that `prebuild` generates, so `android/` is never edited by hand.

## To check it

A new APK with EAS (versionCode 4): `apkanalyzer` shows `min-sdk` 29, the same signature and permissions as versionCode 3, and MobSF has no high finding. Ask the coaches which Android they have, the friend of the device test included.

## Pending

- A phone with Android 9 or earlier cannot install 1.1.0: it stays on 1.0.0 and keeps its data.
- MobSF's image was deleted after the first run, so running it again downloads about 0.75 GB.
