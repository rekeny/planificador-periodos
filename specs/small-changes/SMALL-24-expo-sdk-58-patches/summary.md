# Summary · SMALL-24 Expo SDK 58 updates (fourth round)

- **Date:** 2026-12-10
- **Branch:** `fix/expo-sdk-58-patches`
- **Form:** [form.md](form.md), approved by Fernando on 2026-12-10

## What was done and what changes for the user

Six packages moved to the versions that Expo asks for within SDK 58. The coach should see no change. Expo Doctor passes again, so `scripts/verify.sh` is green and the other open work (SMALL-23) can pass its checks.

## How: files touched and new pieces

- `package.json`: `expo` 58.1.2, `@expo/ui` 58.1.1, `expo-router` 58.0.35, `expo-status-bar` 58.0.6, `react-native` 0.88.2, `react-native-screens` 4.31.0.
- `package-lock.json`: 54 versions changed, 5 entries added, 17 removed, all listed in [review.md](review.md).
- No change in `src/`, tests, configuration or scripts, and no dependency added or removed.

## Why: decisions along the way

- **`npx expo install --fix` and not hand-picked versions:** it is the set Expo Doctor checks, and it is the command AGENTS.md asks for.
- **A separate change from SMALL-23:** `main` failed in the same way, and a dependency change gets its own audit and review.
- **The app was built, not only tested:** `react-native` and `react-native-screens` have native code that Jest does not run.
- **No Android emulator:** this Mac has none, so Android was compiled but not run. Installing one was not part of the approved change.
- **Audit and review:** the Security role found two minor points (SEC-S24-1, very recent development tooling; SEC-S24-2, no automated test of how the app loads the link guard, checked by hand on iOS). Codex found one important point, F-S24-01: the device results were not recorded.

## To learn, with the real code

- **Expo SDK version set:** `npx expo install --check` compares `package.json` with the versions of the SDK; `--fix` writes them. Expo publishes new ones within the same SDK, so a green project can turn red with no commit.
- **Native code in a dependency:** `react-native-screens` draws the screens that `expo-router` navigates between. A new version only reaches the app after building it again.
- **`redirectSystemPath` in `src/app/+native-intent.ts`:** it returns `null` for a link that arrives while the app is running, and the router drops it. This is what keeps a locked grid on screen, and why the new router was checked there.

## To check it

```bash
npm run verify
```

Pending on the Android phone, with the SMALL-23 APK: open a team and a match, go back with the button and the gesture, open the date and time pickers, lock the grid and check that back does not leave it, and open `planificadorperiodos://matches/<another id>` locked and unlocked.

## Risks and pending

- The Android runtime checks above (F-S24-01).
- The versions were days old at most when installed; some development tooling was hours old (SEC-S24-1).
- After running the dev server, `npm run verify` fails locally at types until `.expo/types` and `expo-env.d.ts` are removed; CI is not affected (see [review.md](review.md)).
- Separate from this change: the iOS date picker shows English month and day names on a Spanish device (see [review.md](review.md)).
