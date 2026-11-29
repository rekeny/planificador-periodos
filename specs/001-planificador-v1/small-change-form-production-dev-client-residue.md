# Small change form · The production build drops the dev-client URL scheme and the local-network allowance

- **Date:** 2026-11-29
- **Branch:** `fix/production-dev-client-residue`
- **Approved by:** Fernando, 2026-11-29 (chat)

## What

When `APP_VARIANT` is exactly `production`, `app.config.js` also (1) configures the `expo-dev-client` plugin with `addGeneratedScheme: false`, so the `exp+planificador-periodos` URL scheme is not added to `Info.plist` or to the Android manifest, and (2) replaces `ios.infoPlist.NSAppTransportSecurity` with `{ NSAllowsArbitraryLoads: false }`, so `NSAllowsLocalNetworking` is not in the iOS production build. Every other variant keeps both, because the dev client and Metro need them.

## Why

F-SMALL-8, found on 2026-11-29 and recorded in `review.md`: the Release `Info.plist` built from `main` still holds the `exp+planificador-periodos` scheme (it comes from the `expo-dev-client` config plugin, `withGeneratedIosScheme` and `withGeneratedAndroidScheme`) and `NSAllowsLocalNetworking = true` (it is not in any package of `node_modules`; it comes from the template that `expo prebuild` copies). `docs/security.md`, "Before each release", asks for the dev-client residue to be gone from the production build. The scheme lets any other app on the phone open the dev launcher of this app; the local-network allowance only matters for Metro, which a production build never uses.

Discarded: moving `expo-dev-client` to `devDependencies` (EAS installs development dependencies too and autolinking would still include it) and excluding it from autolinking (more invasive, and the dev launcher is a no-op in Release builds anyway).

## How

- `app.config.js`: inside the existing `APP_VARIANT === "production"` branch, add the `["expo-dev-client", { addGeneratedScheme: false }]` plugin entry (without duplicating it if the config already lists the plugin) and the `NSAppTransportSecurity` override. The comment at the top says it. Same opt-in as the INTERNET block (SEC-D2-7): a build made without `APP_VARIANT=production` keeps the residue, and `docs/security.md` already asks for the `eas.json` production profile that sets it.
- `tests/plugins/`: tests of the config for the production and the non-production values, next to the INTERNET ones (`blocked-permissions-config.test.ts`).
- `docs/security.md`: the checklist line for the dev-client residue says it is done in the config and that the check on the built `Info.plist` and manifest remains for the release.
- Nothing in `src/`, `es.json`, dependencies or `package-lock.json`.

## Why it is small

It changes no specified behaviour and does not touch `src/domain/`: it only changes the build configuration of the production variant. Because it is configuration, the Security role audits it.

## Tests

- **Before:** with `APP_VARIANT=production` the evaluated config has no `expo-dev-client` plugin entry and no `ios.infoPlist`, so the tests that expect `addGeneratedScheme: false` and the ATS override fail. With any other value they expect the config to be unchanged (they pass before and after).
- **Real check, not only Jest:** `APP_VARIANT=production npx expo prebuild --platform ios --clean` and `--platform android --clean`, then read the generated `Info.plist` (no `exp+` scheme, no `NSAllowsLocalNetworking`) and `AndroidManifest.xml` (no `exp+` scheme). If the override does not remove `NSAllowsLocalNetworking` (for example because the template key is merged and not replaced), the change is stopped and the problem is reported; it is not hidden in the test. The generated native folders are deleted afterwards. A full Release build on a device is not done (disk), and it is written as not done.
