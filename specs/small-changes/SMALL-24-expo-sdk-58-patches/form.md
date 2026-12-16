# Small change form · SMALL-24 · Expo SDK 58 updates (fourth round)

- **Date:** 2026-12-10
- **Branch:** `fix/expo-sdk-58-patches`
- **Approved by:** Fernando, 2026-12-10 (chat: "Sí, apruebo")

## What

Six packages move to the versions that Expo now expects within SDK 58, with `npx expo install --fix`. The dependency list does not change: no package is added or removed, only versions move.

| Package                | Before   | After    | Kind  | Published (UTC)  |
| ---------------------- | -------- | -------- | ----- | ---------------- |
| `expo`                 | ~58.1.1  | ~58.1.2  | patch | 2026-12-08 23:56 |
| `@expo/ui`             | ~58.1.0  | ~58.1.1  | patch | 2026-12-08 23:56 |
| `expo-router`          | ~58.0.34 | ~58.0.35 | patch | 2026-12-08 23:57 |
| `expo-status-bar`      | ~58.0.5  | ~58.0.6  | patch | 2026-12-08 23:56 |
| `react-native`         | 0.88.1   | 0.88.2   | patch | 2026-12-07 14:55 |
| `react-native-screens` | ~4.30.1  | ~4.31.0  | minor | 2026-12-04 14:53 |

`npx expo install --fix` may also move transitive entries in `package-lock.json`; whatever it moves is listed in `review.md` when it is run.

## Why

Expo published new SDK 58 releases, so Expo Doctor reports 6 outdated packages and `scripts/verify.sh` fails with no change of ours. It showed up on PR 54 (SMALL-23): the 441 suites and 5363 tests passed in its CI, and only the Expo Doctor step failed. `main` has the same versions, so every branch fails there. SMALL-23 waits for this change.

Release notes read on 2026-12-10. What can reach this app:

- **`react-native-screens` 4.31.0** (the native screens under the navigation): it raises the minimum React Native to 0.86, adds options and fixes iOS and Android stack, sheet and tab behaviour, among them how a popped screen leaves on Android and gestures on iOS.
- **`expo-router` 58.0.35:** many routing fixes, several about deep links, redirects and `redirectSystemPath`. The app uses `redirectSystemPath` in `src/app/+native-intent.ts` to stop a link from opening a screen over a locked grid, so this one is checked on purpose.
- **`react-native` 0.88.2:** fixes, among them touch handling, text drawing on Android and two iOS crashes.
- **`@expo/ui` 58.1.1:** the date and time pickers (`src/ui/date-time-field.tsx` and `src/ui/date-time-field-android.tsx`). On Android the time dialog now shows a keyboard button; on iOS a fix for the compact date.
- **`expo` and `expo-status-bar`:** `expo` moves to the new `react-native-screens` and updates its own tooling; `expo-status-bar` only fixes web.

## How

- `package.json` and `package-lock.json`, produced by `npx expo install --fix`. Nothing else is touched.
- Then the whole `npm run verify`.
- Then a development build on the iOS simulator and one on the Android emulator, since `react-native` and `react-native-screens` have native code. On each: open a team and a match, move between screens and go back (button and gesture), open the date and time pickers, and with the grid locked check that back and a deep link do not leave it.
- Security audit: yes, it touches dependencies. It checks the new lockfile entries against the registry checksums, publishers and install scripts, and that the `redirectSystemPath` guard still holds with `expo-router` 58.0.35.
- Codex review, then the PR.

## Why it is small

It changes no specified behaviour and does not touch `src/`. They are updates within SDK 58 and no dependency is added.

The risk to watch is that the versions are 2 to 6 days old, the same residual risk accepted in earlier rounds: they are the versions that Expo's tooling now asks for. `react-native-screens` is the only minor one and the one closest to what the user sees.

## Tests

No new test: the existing suite is the check. `npx expo install --check` and Expo Doctor fail before the change (6 packages out of date) and pass after; the full `npm run verify` passes, including the tests of the date and time fields and of the locked grid.

## To learn

- **Expo SDK version set:** each SDK expects specific versions of its libraries; `npx expo install --check` compares them and `--fix` aligns them.
- **Native code in a dependency:** `react-native` and `react-native-screens` compile into the app, so Jest passing is not enough; the app has to be built again.
- **Patch and minor versions:** a patch (58.0.34 → 58.0.35) fixes things; a minor (4.30 → 4.31) may add features.

## To check it

- Nothing for Fernando to test now: the simulator and emulator checks are done here. The phone test of the 1.0.0 APK (SMALL-23) already covers these versions on a real device.
- `npm run verify` is green, and the GitHub Actions verification of the PR is green.

## Pending

- Nothing.

**Order of merging.** This PR goes first. Then PR 54 (SMALL-23) is updated with `main` and its CI should pass.
