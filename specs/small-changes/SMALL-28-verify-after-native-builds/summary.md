# Summary · SMALL-28 · `verify.sh` after native builds and the dev server

- **Date:** 2026-12-20
- **Branch:** `fix/verify-after-native-builds`
- **Approved by:** Fernando, 2026-12-20

## What was done

`scripts/verify.sh` now passes with the generated `ios/`, `android/` and `.expo/types/` present. Before, a machine that had built the app and run the dev server could fail in two places that CI never sees. The app does not change.

## How

- `stryker.config.json`: `"ignorePatterns": ["/ios", "/android"]`, so mutation testing does not copy the native folders into its sandbox.
- `tests/app/not-found.test.tsx`: the unknown address is now the constant `UNKNOWN_ADDRESS`, used both to open the app and, as `UNKNOWN_ADDRESS as Href`, in `router.push`. The same address and the same assertions.
- `tests/scripts/stryker-config.test.ts` (new): checks that both folders stay in `ignorePatterns`. It failed before the change.

## Why

- **Stryker:** it copies the project file by file, following symlinks. `ios/Pods` links into `node_modules`, and a link whose target is missing stopped the run with `ENOENT`. The tests and the mutants never read those folders. The leading `/` keeps the rule to the two folders at the root.
- **Types:** once the dev server writes the route types, `router.push` only accepts real routes, and the test pushes a missing one on purpose. The assertion covers that one value; every link of the app is still checked. Leaving the generated file out of `tsconfig.json` would have dropped that check.

## Verification

- `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`: green, 5368 tests, mutation score 94.98, with 220 dangling symlinks in the native folders (details in `review.md`).
- `npx tsc --noEmit`: clean with and without `.expo/types/router.d.ts`.
- `ios/` and `android/` were copies of the ones in the main checkout, not a new native build: the disk had between 4 and 7 GB free.

## To learn

- **Stryker sandbox:** mutation testing runs on a copy of the project, and `ignorePatterns` says what stays out: `"ignorePatterns": ["/ios", "/android"]`.
- **Typed routes of Expo Router:** with `experiments.typedRoutes`, the generated `.expo/types/router.d.ts` narrows `Href` from any string to the routes that exist.
- **Type assertion:** `router.push(UNKNOWN_ADDRESS as Href)` tells TypeScript the type of one value and changes nothing at run time.

## To check it

On a machine with `ios/` and `android/` built, and after `npm start`:

```bash
FORCE_MUTATION=1 npm run verify
```

Nothing to test on a device.

## Pending

- CI never generates the route types, so a link to a route that does not exist is only caught on a machine that has run the dev server.
- A branch gets the fix when it merges `main` in.
