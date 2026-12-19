# Summary · SMALL-27 · Expo SDK 58 updates (sixth round)

## What was done

Five packages moved to the versions Expo now expects within SDK 58, with `npx expo install --fix`: `@expo/ui` ~58.2.0, `expo` ~58.1.4, `expo-router` ~58.1.1, `react-native-worklets` 0.13.3 and `jest-expo` ~58.0.17. Only `package.json` and `package-lock.json` changed. For the user nothing changes: the app looks and behaves the same.

## Why

Expo published new SDK 58 releases on 2026-12-15 and 2026-12-16, so Expo Doctor reported 5 outdated packages and `scripts/verify.sh` failed on every branch with no change of ours, including the verification of PR 58 (spec 003). The failure blocked task T001 of spec 003.

## Decisions along the way

- It is a separate small change, not part of T001: a dependency update has its own form, review and security audit (AGENTS.md), and T001 only touches documents. Fernando approved the form on 2026-12-19.
- The lockfile moved 26 entries, added 4 and removed 6 beyond the five packages (Expo's Babel preset now parses Flow with `flow-parser` instead of `hermes-parser`); `review.md` lists them and the registry checks.

## To learn

- **Expo SDK version set:** Expo keeps publishing patch and minor versions inside one SDK, so a project can turn red with no commit of ours. `npx expo install --check` compares the installed packages with the set the SDK expects and `--fix` aligns them.
- **Lockfile:** `package-lock.json` pins every package, with an `integrity` hash; the security audit compares those hashes with the registry's.

## To check it

```bash
npm ci
npm run verify
```

Both must end green (Expo Doctor 20/20). On a simulator, `npm run ios` and then `npm start`: open a team and a match, the date and time pickers in «Editar», and back with the grid locked.

## Pending

- Security found four minor points (SEC-S27-1 to SEC-S27-4). The one that needs action later is SEC-S27-2: `@expo/ui` 58.2.0 adds the Android Gradle dependency `androidx.activity:activity-compose:1.10.1`, which `npm audit` cannot see; it goes into the pre-release dependency audit (T016 and T028 of spec 003 look at the real Android build).
- Android was not run for this change (no emulator on this Mac); the device test of spec 003 covers it.
