# Summary · SMALL-33 · Expo SDK 58 updates (seventh round)

## What was done

Seven packages moved to the patch versions Expo now expects within SDK 58, with `npx expo install --fix`: `@expo/ui` ~58.2.1, `expo` ~58.1.5, `expo-linking` ~58.0.18, `expo-router` ~58.1.2, `expo-splash-screen` ~58.0.16, `expo-sqlite` ~58.0.20 and `jest-expo` ~58.0.18. Only `package.json` and `package-lock.json` changed. For the user nothing changes: the app looks and behaves the same.

## Why

Expo published these releases on 2026-12-22, so Expo Doctor reported 7 outdated packages and `scripts/verify.sh` failed on `main` and on every branch with no change of ours. It blocked spec 003.

## Decisions along the way

- The versions were a few hours old. Fernando approved the form on 2026-12-22 with that risk written in it, instead of waiting a few days with the verification red.
- No advisory exception was added.
- The disk ran down to 1.3 GB after the iOS build, so the `ios/` folder and the Xcode build folder of this change were deleted before the simulator checks; the installed app does not need them.

## To learn

- **Expo SDK version set:** Expo keeps publishing versions inside one SDK, so a project can turn red with no commit of ours. `npx expo install --check` compares the installed packages with the set the SDK expects and `--fix` aligns them.
- **Lockfile:** `package-lock.json` pins every package with an `integrity` hash; the security audit compares those hashes with the registry's.
- **Shipped is not linked:** `expo-sqlite` 58.0.20 brings a new binary (`vec.xcframework`) inside the package, but CocoaPods only puts it in the app when an option asks for it.

## To check it

```bash
npm ci
npm run verify
```

Both must end green (Expo Doctor 20/20). On a simulator, `npm run ios`: open a team and a match, the date and time pickers in «Editar», and back with the grid locked.

## Reviews

- Security: no blocking or important finding, three minor ones (SEC-S33-1 to SEC-S33-3). SEC-S33-3, the runtime checks, is answered in `review.md`.
- Codex: no blocking finding. It asked for the verification output (F-S33-1) and a correct lockfile count (F-S33-2); both are fixed.

## Pending

- Before the first release build with these versions, check that none was deprecated or replaced (SEC-S33-1).
- `expo-sqlite` now ships a prerelease binary that no audit tool watches: do not set `withSQLiteVecExtension` without reviewing it, and check that the release artifact has no `vec.framework` (SEC-S33-2).
- Android was not run for this change (no emulator on this Mac); the device test of spec 003 covers it.
- Spec 003's branch (`claude/wizardly-dirac-hosjm6`, PR 58) has to merge `main` once this is merged. `package.json` and `package-lock.json` may conflict, because that branch adds `expo-camera`, `react-native-svg`, `qrcode-generator` and `jsqr`.
