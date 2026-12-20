# Summary · SMALL-29 · Check links against the real routes in `verify.sh`

## What was done

`scripts/verify.sh` has a new step, "Route types", before "Types". It deletes `.expo/types/router.d.ts`, runs `CI=1 EXPO_NO_TELEMETRY=1 npx expo customize tsconfig.json`, which writes the file without starting the dev server, and fails if the file is not there afterwards. GitHub Actions runs `verify.sh`, so it now checks every link and `router.push` in `src/` and `tests/` against the routes that really exist. The app does not change. A new test, `tests/scripts/verify-route-types.test.ts`, covers the step.

## Why

`app.json` enables `experiments.typedRoutes` and `tsconfig.json` includes `.expo/types/**/*.ts`, but only the dev server wrote that file. On CI it did not exist, TypeScript skipped the missing entry without a warning and a link to a route that does not exist passed. The typed routes page of the Expo docs names `npx expo customize tsconfig.json` as the way to generate the types on a CI server.

## Decisions along the way

- **The command exits with 0 even when it fails** (it only prints the error), so the step removes the old file first and checks that a new one exists. Without this, a stale file or a silent failure would pass.
- **Telemetry off** (SEC-1 of the security audit): `expo customize` sends anonymous usage data to Expo by default, and the Semgrep step already turns its metrics off. This was not in the approved form; it was added after the audit and the form was updated.
- **Tested with a fake `npx`**, cutting the two steps out of `verify.sh` as `check-focused-tests-verify.test.ts` does, so the test does not need the real Expo CLI. It clears `CI` and `EXPO_NO_TELEMETRY` from the environment it inherits (F-3 of the Codex review).
- **SMALL-28 first:** with the types generated, `tests/app/not-found.test.tsx` failed `tsc`; PR 60 fixed it and was merged before this branch was rebased.
- Discarded: a step only in `verify.yml`, committing `router.d.ts`, starting and stopping the dev server, and calling the internal generator of `@expo/router-server`.

## To learn

- **Declaration files (`.d.ts`):** they only describe types. The generated one narrows `Href` from any string to the routes in `src/app/`.
- **`tsconfig.json` `include`:** an entry that matches no file is ignored without a message, which is why CI stayed green.
- **Exit codes in shell scripts:** `set -e` stops only on a non-zero exit, so a command that fails with 0 needs its own check, as the `[ ! -f ... ]` here.

## To check it

```bash
rm -rf .expo expo-env.d.ts
npm run verify
```

It must end green and show the step "Route types". To see it catch a mistake, add `router.push("/no-such-route")` to any file in `src/`, run `npx expo customize tsconfig.json` and then `npx tsc --noEmit`, and delete the line. Nothing to test on a device: the app does not change.

## Pending

- `npm run typecheck` alone does not generate the route types; only `verify.sh` does. Run `npx expo customize tsconfig.json` first, or start the dev server.
- Expo's own docs describe the command as a way to configure `tsconfig.json`; that it also writes `.expo/types/router.d.ts` was checked in the source of `@expo/cli` 58.1.26 and by running it, so a later SDK could change it. The step fails loudly if that happens.
- On a damaged project the command may also rewrite `tsconfig.json` or `.gitignore`, or install packages (SEC-2); read `git status` if its output says so.
