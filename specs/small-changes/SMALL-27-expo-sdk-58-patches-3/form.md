# Small change form · SMALL-27 · Expo SDK 58 updates (sixth round)

- **Date:** 2026-12-18
- **Branch:** `fix/expo-sdk-58-patches-3`
- **Approved by:** — <!-- name and date -->

## What

Five packages move to the versions that Expo now expects within SDK 58, with `npx expo install --fix`. The dependency list does not change: no package is added or removed, only versions move.

| Package                 | Before   | After    | Kind  | Published (UTC)  |
| ----------------------- | -------- | -------- | ----- | ---------------- |
| `@expo/ui`              | ~58.1.2  | ~58.2.0  | minor | 2026-12-16 19:37 |
| `expo`                  | ~58.1.3  | ~58.1.4  | patch | 2026-12-16 19:39 |
| `expo-router`           | ~58.1.0  | ~58.1.1  | patch | 2026-12-16 19:40 |
| `react-native-worklets` | 0.13.0   | 0.13.3   | patch | 2026-12-15 17:44 |
| `jest-expo`             | ~58.0.16 | ~58.0.17 | patch | 2026-12-16 19:34 |

`npx expo install --fix` may also move transitive entries in `package-lock.json`; whatever it moves is listed in `review.md` when it is run.

## Why

Expo published new SDK 58 releases on 2026-12-15 and 2026-12-16, so Expo Doctor reports 5 outdated packages and `scripts/verify.sh` fails with no change of ours. It fails the GitHub Actions `verify` check of PR 58 (spec 003, `8b3e17e`), where only the Expo Doctor step is red, and it blocks T001 of spec 003 (rule 13: no task is done without a green `verify.sh`). Every branch fails there until the versions move.

The release notes of each package (`CHANGELOG.md` on the `sdk-58` branch of `expo/expo`) are read when the change is run, and what can reach this app is written in `review.md`, as in SMALL-26.

## How

- `package.json` and `package-lock.json`, produced by `npx expo install --fix`. Nothing else is touched.
- Then the whole `npm run verify`.
- A development build on the iOS simulator, since `expo-router`, `@expo/ui` and `react-native-worklets` have native or navigation code: open a team and a match, move between screens and go back, open the date and time pickers, and with the grid locked check that back and a deep link do not leave it.
- Security audit: yes, it touches dependencies (new lockfile entries against the registry checksums, publishers and install scripts).
- Codex review, then the PR. When it is merged, spec 003's branch merges `main` in (never a rebase) and goes green.

## Why it is small

It changes no specified behaviour and does not touch `src/`. They are updates within SDK 58 and no dependency is added. The residual risk is the same one accepted in SMALL-24 and SMALL-26: the versions are one to three days old, but they are the ones Expo's tooling now asks for. `@expo/ui` is the only minor one.

## Tests

No new test: the existing suite is the check. `npx expo install --check` and Expo Doctor fail before the change (5 packages out of date) and pass after; the full `npm run verify` passes.

## To learn

- **Expo SDK version set:** Expo keeps publishing versions within one SDK, so a green project can turn red with no commit of ours. `npx expo install --check` compares, `--fix` aligns.

## To check it

- `npm run verify` is green and the GitHub Actions verification of the PR is green. On a device, nothing beyond the development-build checks above; the device test of spec 003 covers these versions on real hardware.

## Pending

- Fernando's approval of this form.
