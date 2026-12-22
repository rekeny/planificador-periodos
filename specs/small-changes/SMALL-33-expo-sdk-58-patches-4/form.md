# Small change form · SMALL-33 · Expo SDK 58 updates (seventh round)

- **Date:** 2026-12-22
- **Branch:** `fix/expo-sdk-58-patches-4`
- **Approved by:** — <!-- name and date -->

## What

Seven packages move to the patch versions that Expo now expects within SDK 58, with `npx expo install --fix`. No package is added or removed, only versions move.

| Package              | Before   | After    | Published (UTC)  |
| -------------------- | -------- | -------- | ---------------- |
| `@expo/ui`           | ~58.2.0  | ~58.2.1  | 2026-12-22 20:02 |
| `expo`               | ~58.1.4  | ~58.1.5  | 2026-12-22 20:03 |
| `expo-linking`       | ~58.0.17 | ~58.0.18 | 2026-12-22 19:58 |
| `expo-router`        | ~58.1.1  | ~58.1.2  | 2026-12-22 20:02 |
| `expo-splash-screen` | ~58.0.15 | ~58.0.16 | 2026-12-22 20:01 |
| `expo-sqlite`        | ~58.0.19 | ~58.0.20 | 2026-12-22 20:02 |
| `jest-expo`          | ~58.0.17 | ~58.0.18 | 2026-12-22 20:00 |

`npx expo install --fix` may also move transitive entries in `package-lock.json`; whatever it moves is listed in `review.md` when it is run.

## Why

Expo published these releases on 2026-12-22, so Expo Doctor reports 7 outdated packages and `scripts/verify.sh` fails with no change of ours, on `main` and on every branch. It blocks spec 003 (PR 58).

The release notes of each package (`CHANGELOG.md` on the `sdk-58` branch of `expo/expo`) are read when the change is run, and what can reach this app is written in `review.md`.

## How

- `package.json` and `package-lock.json`, produced by `npx expo install --fix`. Nothing else is touched.
- Then the whole `npm run verify`.
- A development build on the iOS simulator, since `expo-router`, `expo-linking`, `expo-sqlite`, `expo-splash-screen` and `@expo/ui` have native or navigation code: the splash screen at launch; stored teams and matches still load; move between screens and go back; open the date and time pickers; with the grid locked, check that back and a deep link do not leave it, and send the same link with the grid unlocked.
- Security audit: yes, it touches dependencies (new lockfile entries against the registry checksums, publishers and install scripts).
- Codex review, then the PR. When it is merged, spec 003's branch merges `main` in (never a rebase).

Alternatives discarded: waiting a few days before updating (verification stays red and spec 003 stays blocked), and excluding the packages from Expo Doctor's check (it hides a real mismatch with the SDK).

## Why it is small

It changes no specified behaviour and does not touch `src/`. They are updates within SDK 58 and no dependency is added.

**Residual risk:** the versions are only a few hours old. SMALL-24, SMALL-26 and SMALL-27 accepted versions that were one to four days old. A bad release would not have had time to be noticed or withdrawn. The security audit compares what is installed with the registry, but it does not replace that time.

## Tests

No new test: the existing suite is the check. `npx expo install --check` and Expo Doctor fail before the change (7 packages out of date) and pass after; the full `npm run verify` passes.

## To learn

- **Expo SDK version set:** Expo keeps publishing versions within one SDK, so a green project can turn red with no commit of ours. `npx expo install --check` compares, `--fix` aligns.
- **Lockfile:** `package-lock.json` pins the exact version and checksum of every package, so what is installed only changes when that file changes.

## To check it

- `npm run verify` is green and the GitHub Actions verification of the PR is green. On a device, nothing beyond the development-build checks above; the device test of spec 003 covers these versions on real hardware.

## Pending

- None, apart from the approval of this form.
