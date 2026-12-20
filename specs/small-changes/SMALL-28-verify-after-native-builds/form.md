# Small change form · SMALL-28 · `verify.sh` after native builds and the dev server

- **Date:** 2026-12-20
- **Branch:** `fix/verify-after-native-builds`
- **Approved by:** Fernando, 2026-12-20 (chat: «Sí, apruebo»)

## What

`scripts/verify.sh` passes on a machine that has built the app and run the dev server, as it already does on a clean checkout such as CI. Two local-only failures are fixed: mutation testing no longer copies the generated `ios/` and `android/` folders, and one test no longer depends on whether Expo Router has generated the route types.

## Why

Both were reproduced on `main` (`e6782e2`) before writing this form:

1. **Mutation testing.** Stryker copies the project into `.stryker-tmp/` file by file, and `ios/` and `android/` are not in the folders it skips. A symlink of `ios/Pods` whose target is missing stops the run with `ENOENT: no such file or directory, copyfile '.../ios/Pods/Headers/Private/RNSVG/RCTConvert+RNSVG.h'`. The links point into `node_modules`, so they dangle whenever `node_modules` no longer matches the last `pod install`: another branch, or a fresh `npm ci`. The two folders also add 2.8 GB to the copy.
2. **Types.** The dev server writes `.expo/types/router.d.ts` (`experiments.typedRoutes` in `app.json`), and `tsconfig.json` includes it. From then on `router.push` only accepts routes that exist, so `tsc` fails in `tests/app/not-found.test.tsx` (line 92, TS2345), which pushes an address that does not exist on purpose. CI never has that file, so it stays green.

Lint, Prettier and Expo Doctor 1.21.6 pass with both folders and the route types present.

## How

- `stryker.config.json`: add `"ignorePatterns": ["/ios", "/android"]`. The leading `/` limits it to the two generated folders at the root.
- `tests/app/not-found.test.tsx`: keep the unknown address in a constant and pass it as `router.push(address as Href)`. The test opens the same address and keeps every assertion.
- `tests/scripts/stryker-config.test.ts`: new test, see "Tests".

Discarded:

- **Leaving `.expo/types/` out of `tsconfig.json`:** it would stop checking every link in `src/` against the real routes, a weaker type check.
- **`// @ts-expect-error` on the line:** without the generated types there is no error, so `tsc` would fail in CI for an unused directive.
- **Deleting `.expo/types/` inside `verify.sh`:** same weakening, and it removes a file the dev server uses.

## Why it is small

It changes no specified behaviour and does not touch `src/`. No dependency changes. It touches one configuration file and test code.

## Tests

- **New:** `tests/scripts/stryker-config.test.ts` reads `stryker.config.json` and expects `/ios` and `/android` in `ignorePatterns`. It fails before the change and passes after. It carries no RF or E ID, like the other tooling tests.
- **Types:** the check is `npx tsc --noEmit` with `.expo/types/router.d.ts` present (1 error before, none after) and also without it, as in CI.
- **Full run:** `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` with `ios/`, `android/` and `.expo/types/` present. `FORCE_MUTATION=1` is needed because this branch does not change `src/domain/`, so `verify.sh` would otherwise skip mutation testing.
- The native folders used to reproduce and verify are copies of the ones in the main checkout, not a new native build: the disk has about 7 GB free.

## To learn

- **Stryker sandbox:** mutation testing runs on a copy of the project, so whatever is in the folder is copied unless `ignorePatterns` leaves it out.
- **Typed routes of Expo Router:** a generated declaration file narrows `Href` from any string to the routes that exist.
- **Type assertion (`as`):** tells TypeScript the type of one value. It is used here for the one address that is meant not to be a route.

## To check it

- `npm run verify` is green on your Mac after `npm run ios` or `npm start`, without moving `ios/` and `android/`, and the GitHub Actions verification of the PR is green. Nothing to test on a device: the app does not change.

## Pending

- CI never generates the route types, so a link to a route that does not exist is only caught on a machine that has run the dev server. Changing that is not part of this change.
