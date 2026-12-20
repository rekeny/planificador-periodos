# Small change form · SMALL-29 · Check links against the real routes in `verify.sh`

- **Date:** 2026-12-20
- **Branch:** `fix/typed-routes-in-verify`
- **Approved by:** Fernando, 2026-12-20 (chat: «Sí, apruebo»)

## What

`scripts/verify.sh`, and therefore GitHub Actions, generates the types of the app's routes before checking types. A link in `src/` to a route that does not exist then fails the verification on every machine.

## Why

`app.json` enables `experiments.typedRoutes` and `tsconfig.json` includes `.expo/types/**/*.ts`, but only the dev server had been writing `.expo/types/router.d.ts`. CI never has that file, so `router.push` accepts any string there. Reproduced on a clean checkout of `main` (`e6782e2`): a temporary file with `router.push("/no-such-route")` passes `tsc` without the route types and fails with TS2345 with them.

The typed routes page of the Expo docs (<https://docs.expo.dev/router/reference/typed-routes/>) says that to generate the types on a CI server, without starting the dev server, run `npx expo customize tsconfig.json`. Tried with Expo SDK 58 (`@expo/cli` 58.1.26) on a clean checkout: it takes under two seconds, writes `.expo/types/router.d.ts` and `expo-env.d.ts` (both ignored by git), leaves no process running and changes no tracked file.

## How

- `scripts/verify.sh`: new step "Route types" before "Types":

  ```bash
  rm -f .expo/types/router.d.ts
  CI=1 EXPO_NO_TELEMETRY=1 npx expo customize tsconfig.json
  if [ ! -f .expo/types/router.d.ts ]; then
    echo "Route types were not generated: .expo/types/router.d.ts is missing." >&2
    exit 1
  fi
  ```

  The command exits with 0 even when it cannot generate the types (it only prints the error), so the step removes the old file first and checks that a new one is there. `CI=1` keeps it from asking questions and `EXPO_NO_TELEMETRY=1` stops it from sending usage data to Expo (SEC-1 of the audit; the Semgrep step already turns its metrics off).

- `tests/scripts/verify-route-types.test.ts`: new test, see "Tests".

`.github/workflows/verify.yml` does not change: it already runs `verify.sh`. No dependency changes.

Discarded:

- **A step only in `verify.yml`:** CI and `npm run verify` on the Mac would check different things.
- **Committing `router.d.ts`:** it goes stale as soon as a route is added.
- **Starting the dev server and stopping it:** slower, uses a port and can leave a process behind.
- **Calling the generator of `@expo/router-server` from our own script:** it is an internal module that can change in any update.

## Why it is small

It changes no specified behaviour and does not touch `src/`. It touches the verification script, which is configuration, so it gets the Security audit as well as the Codex review.

## Tests

- **New:** `tests/scripts/verify-route-types.test.ts` cuts the steps "Route types" and "Types" out of `verify.sh`, as `check-focused-tests-verify.test.ts` does, and runs them with a fake `npx`. It expects the command to run before `tsc`, and the step to fail, without running `tsc`, when no file is written, also when an old one was there. It fails before the change and passes after. It carries no RF or E ID, like the other tooling tests.
- **By hand, not committed:** on a clean checkout, `npm run verify` with a wrong link in `src/` fails in "Types".
- **Full run:** `npm run verify` on a clean checkout.

## To learn

- **Declaration files (`.d.ts`):** they only describe types. Here a generated one narrows `Href` from any string to the routes that exist in `src/app/`.
- **`tsconfig.json` `include`:** TypeScript silently skips an entry that matches no file, which is why CI stayed green without the types.
- **Exit codes in shell scripts:** `set -e` only stops on a non-zero exit, so a command that fails with 0 needs its own check.

## To check it

- The GitHub Actions verification of the PR is green and its log shows the step "Route types". Nothing to test on a device: the app does not change.

## Pending

- **PR 60 (SMALL-28) has to be merged first.** Once the route types exist, `tsc` fails on `main` in `tests/app/not-found.test.tsx` until that fix is there. PR 60 is open, green and mergeable.
- `npm run typecheck` alone does not generate the types; only `verify.sh` does.
