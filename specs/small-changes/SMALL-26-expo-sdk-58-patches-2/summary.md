# Summary · SMALL-26 Expo SDK 58 updates (fifth round)

- **Date:** 2026-12-13
- **Branch:** `fix/expo-sdk-58-patches-2`
- **Form:** [form.md](form.md), approved by Fernando on 2026-12-13

## What was done and what changes for the user

Five packages moved to the versions that Expo asks for within SDK 58. The coach should see no change. Expo Doctor passes again, so `scripts/verify.sh` is green on `main` once this is merged, and the first APK of SMALL-23 can be built from it, as `docs/release.md` asks.

## How: files touched and new pieces

- `package.json`: `expo` ~58.1.3, `@expo/ui` ~58.1.2, `expo-router` ~58.1.0, `expo-dev-client` ~58.0.23, `expo-sqlite` ~58.0.19.
- `package-lock.json`: 31 versions changed, none added or removed, all listed in [review.md](review.md). Two of them were not in the form: `multitars` 1.0.6 and `postcss` 8.5.35, development tooling pulled by the new Expo CLI and Metro.
- No change in `src/`, tests, configuration or scripts, and no dependency added or removed.

## Why: decisions along the way

- **`npx expo install --fix`, not hand-picked versions:** it is the set Expo Doctor checks, and the command `AGENTS.md` asks for.
- **A change of its own before the APK:** `main` turned red at `f011b60` with no commit of ours, right after SMALL-23 was merged, and `docs/release.md` asks for a green verification before building.
- **The deep link was also checked with the grid unlocked:** Security asked for it (SEC-S26-3), since no automated test loads the guard through Expo Router. The link pointed at the team route because the test database held a single match; the guard drops every link that arrives while the app runs, whatever its target.
- **Android was compiled, not run:** this Mac has no Android emulator, as the form says. The runtime checks run on the phone with the first APK.
- **Audit and review:** Security found three minor points (SEC-S26-1, `@expo/metro` without provenance, as its previous version; SEC-S26-2, versions one to four days old; SEC-S26-3, done on iOS). Codex found nothing.
- **Local environment, not this change:** `pod install` needed `LANG=en_US.UTF-8`, and the dev server's `.expo/types` was moved out of the repository before the type check.

## To learn, with the real code

- **Expo SDK version set:** `npx expo install --check` compares `package.json` with what the SDK expects; `--fix` writes it. Expo published new versions on 2026-12-12, two days after SMALL-24, so the same project went from green to red.
- **Minor version:** `expo-router` 58.0.35 → 58.1.0 adds features for `Protected` route guards, which the app does not use, and deprecates `removeRoutes`, which it does not use either. The parts the app uses, `router.replace` after «Guardar» and `redirectSystemPath` in `src/app/+native-intent.ts`, behave the same.
- **Development and production builds:** `expo-dev-client` and `expo-dev-launcher` only reach the development build; the production branch of `app.config.js` keeps the plugin without its generated scheme.

## To check it

```bash
npm run verify
```

On the Android phone, with the first APK of SMALL-23: open a team and a match, go back with the button and the gesture, open the date and time pickers, lock the grid and check that back does not leave it, and open `planificadorperiodos://matches/<id>` locked and unlocked.

## Risks and pending

- The Android runtime checks above, with the SMALL-23 APK (as F-S24-01).
- The versions were one to four days old when installed (SEC-S26-2); `@expo/metro` 58.1.1 has no provenance (SEC-S26-1).
- After running the dev server, `npm run verify` fails locally at types until `.expo/types` is moved out; CI is not affected.
