# Small change form · SMALL-26 · Expo SDK 58 updates (fifth round)

- **Date:** 2026-12-13
- **Branch:** `fix/expo-sdk-58-patches-2`
- **Approved by:** Fernando, 2026-12-13 (chat: "Sí, apruebo")

## What

Five packages move to the versions that Expo now expects within SDK 58, with `npx expo install --fix`. The dependency list does not change: no package is added or removed, only versions move.

| Package           | Before   | After    | Kind  | Published (UTC)  |
| ----------------- | -------- | -------- | ----- | ---------------- |
| `expo`            | ~58.1.2  | ~58.1.3  | patch | 2026-12-12 00:46 |
| `@expo/ui`        | ~58.1.1  | ~58.1.2  | patch | 2026-12-12 00:45 |
| `expo-router`     | ~58.0.35 | ~58.1.0  | minor | 2026-12-12 00:46 |
| `expo-dev-client` | ~58.0.22 | ~58.0.23 | patch | 2026-12-12 00:44 |
| `expo-sqlite`     | ~58.0.18 | ~58.0.19 | patch | 2026-12-12 00:46 |

`npx expo install --fix` may also move transitive entries in `package-lock.json`; whatever it moves is listed in `review.md` when it is run.

## Why

Expo published new SDK 58 releases on 2026-12-12, so Expo Doctor reports 5 outdated packages and `scripts/verify.sh` fails with no change of ours. It showed up on `main` at `f011b60`, right after PR 54 (SMALL-23) was merged: the 442 suites and 5367 tests pass, and so do traceability, `npm audit`, OSV-Scanner, gitleaks and Semgrep; only the Expo Doctor step fails. Every branch fails there, and `docs/release.md` ("Each release", step 2) asks for a green `npm run verify` on `main` before building. The first APK of SMALL-23 waits for this change.

Release notes read on 2026-12-13 (`CHANGELOG.md` of each package on the `sdk-58` branch of `expo/expo`). What can reach this app:

- **`expo-router` 58.1.0** (minor): the new features are about `Protected` route guards, which the app does not use. Among the fixes: unsafe URL schemes such as `javascript:` are blocked in navigation; parameters are applied when `replace` or `dismissTo` opens a prefetched screen; a stack screen keeps its parameters when another destination with the same screen is prefetched. The app opens the grid with `router.replace` after «Guardar» and uses `redirectSystemPath` in `src/app/+native-intent.ts` to keep a locked grid on screen, so navigation, back and the deep link are checked on purpose. `removeRoutes` is deprecated; the app does not use it.
- **`expo` 58.1.3:** Metro 0.88.2 and the development server; the updated `@expo/cli`, `expo-modules-core`, `expo-file-system` and `babel-preset-expo` come with it.
- **`@expo/ui` 58.1.2:** a `fitContents` prop for `Host` and an Android `openURL` modifier for widgets and notifications. The app uses neither; its date and time pickers (`src/ui/date-time-field.tsx`, `src/ui/date-time-field-android.tsx`) are checked anyway.
- **`expo-sqlite` 58.0.19:** closing a database with many unfinalized statements was slow. The app closes the database only when opening it fails (`src/data/database.ts`).
- **`expo-dev-client` 58.0.23:** only `expo-dev-launcher` 58.1.1, for development builds. The production build keeps the plugin without the generated scheme (`app.config.js`).

## How

- `package.json` and `package-lock.json`, produced by `npx expo install --fix`. Nothing else is touched.
- Then the whole `npm run verify`.
- Then a development build on the iOS simulator, since `expo-router`, `expo-sqlite` and `@expo/ui` have native or navigation code. On it: open a team and a match, move between screens and go back (button and gesture), open the date and time pickers, and with the grid locked check that back and a deep link do not leave it. Android is compiled here (this Mac has no Android emulator) and runs for real on the phone with the first APK of SMALL-23, built from `main` after this change, which carries these versions.
- Security audit: yes, it touches dependencies. It checks the new lockfile entries against the registry checksums, publishers and install scripts, and that the `redirectSystemPath` guard still holds with `expo-router` 58.1.0.
- Codex review, then the PR.

## Why it is small

It changes no specified behaviour and does not touch `src/`. They are updates within SDK 58 and no dependency is added.

The risk to watch is that the versions are one or two days old, the same residual risk accepted in earlier rounds (SMALL-24): they are the versions that Expo's tooling now asks for. `expo-router` is the only minor one and the one closest to what the user sees.

## Tests

No new test: the existing suite is the check. `npx expo install --check` and Expo Doctor fail before the change (5 packages out of date) and pass after; the full `npm run verify` passes, including the tests of the navigation, the date and time fields, the locked grid and the database.

## To learn

- **Expo SDK version set:** Expo keeps publishing versions within one SDK, so a green project can turn red with no commit of ours. `npx expo install --check` compares, `--fix` aligns.
- **Minor and patch versions:** `expo-router` 58.0.35 → 58.1.0 is a minor: it may add features (here, for `Protected` guards) and deprecate others, but it should not break what works.
- **Development and production builds:** `expo-dev-client` only reaches the development build; the APK for coaches does not run its launcher.

## To check it

- Nothing for Fernando to test now beyond what SMALL-23 already plans: the device test of the 1.0.0 APK on the Android phone (back with button and gesture, pickers, locked grid, the deep link) covers these versions on a real device.
- `npm run verify` is green, and the GitHub Actions verification of the PR is green.

## Pending

- Nothing.

**Order of merging.** This PR goes first. Then the first APK of SMALL-23 is built from the updated `main`.
