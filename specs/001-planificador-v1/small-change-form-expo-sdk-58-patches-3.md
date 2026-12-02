# Small change form · Expo SDK 58 updates (third round)

- **Date:** 2026-12-02
- **Branch:** `fix/expo-sdk-58-patches-3`
- **Approved by:** Fernando, 2026-12-02 (chat)

## What

Three Expo packages move to the versions that Expo now expects within SDK 58, with `npx expo install --fix`. The dependency list does not change: no package is added or removed, only versions move.

| Package       | Before   | After    | Kind  |
| ------------- | -------- | -------- | ----- |
| `expo`        | ~58.1.0  | ~58.1.1  | patch |
| `expo-router` | ~58.0.33 | ~58.0.34 | patch |
| `@expo/ui`    | ~58.0.30 | ~58.1.0  | minor |

`npx expo install --fix` may also move transitive entries in `package-lock.json`; whatever it moves is listed in `review.md` when it is run.

## Why

Expo published new SDK 58 releases today (2026-12-02, between 15:45 and 15:49 UTC), so `npx expo-doctor` reports 3 outdated packages and `scripts/verify.sh` fails with no change of ours. It showed up on PR 45 (SMALL-17): the 380 suites and 4546 tests passed in its CI, and only the Expo Doctor step failed. `main` was green at 06:30 UTC the same day, before the releases. The same thing happened in the first and second rounds (`small-change-form-expo-sdk58-patches.md` and `small-change-form-expo-sdk-58-patches.md`).

`@expo/ui` is the one that deserves attention: it is a minor release and the app uses it in `src/ui/date-time-field.tsx` and `src/ui/date-time-field-android.tsx` (the time and date pickers). Its changelog for 58.1.0 (read on 2026-12-02) lists only Android items: a `contrastLevel` option on the Compose `Host`, a `BottomSheet` fix, custom-font weights in `Text` and `TextInput`, `LazyColumn` and `LazyRow` fixes, and a `visible-password` keyboard fix. None names the date or time pickers. `expo` and `expo-router` are patch releases within the lines already installed.

## How

- `package.json` and `package-lock.json`, produced by `npx expo install --fix`. Nothing else is touched.
- Then the whole `npm run verify` (in a clean worktree, as `.claude/worktrees` breaks the lint step locally), and the Android date and time pickers get a look on the emulator if one is available, since that is the area of `@expo/ui` that the app uses. If it is not available, the form's result says so.
- Security audit: yes, it touches dependencies. It checks the new lockfile entries against the registry checksums and for install scripts.

## Why it is small

It changes no behaviour of the app and does not touch `src/`. They are updates within SDK 58 and no dependency is added. The risk to watch is that all three versions are only hours old at the time of writing (the same residual risk accepted in SMALL-15 for `ws` and `terser`): they are Expo's own packages and the ones its tooling now asks for.

## Tests

No new test: the existing suite is the check. `npx expo install --check` and `npx expo-doctor` fail before the change (3 packages out of date) and pass after; the full `npm run verify` passes, including the Jest tests of `date-time-field`.

**Order of merging.** This PR goes first. Then PR 45 (SMALL-17) is updated with `main` and its CI should pass.
