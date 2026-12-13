# Review · SMALL-26

## Verification (2026-12-13)

Commit verified: `4002fc5` (`SMALL-26: Expo SDK 58 updates (fifth round)`), branch `fix/expo-sdk-58-patches-2`, clean working tree, `node_modules` installed with `npm ci` from the lockfile. Command: `npm run verify` (`scripts/verify.sh`), exit code 0. Full log kept outside the repository. No generated dev-server file had to be moved: Types passed on this tree.

```
▶ Types, Lint, Format: green (Prettier: "All matched files use Prettier code style!")
▶ Focused or skipped tests: green
▶ Tests and coverage
Test Suites: 442 passed, 442 total
Tests:       5367 passed, 5367 total
Statements   : 98.91% ( 2096/2119 )
Branches     : 95.9% ( 1008/1051 )
Functions    : 98.84% ( 686/694 )
Lines        : 99.16% ( 1890/1906 )
▶ Traceability
Traceability OK (4 specs checked).
▶ Database schema and migrations
Everything's fine 🐶🔥
▶ Expo Doctor
20/20 checks passed. No issues detected!
▶ Mutation testing (skipped: no domain changes)
▶ Dependencies
npm audit: no unapproved high or critical advisories.
Filtered 14 vulnerabilities from output
No issues found
▶ Secrets
no leaks found
▶ Static analysis
✔ All checks passed
```

Result: **green, no failure.** The 14 filtered vulnerabilities are the ones already accepted in `osv-scanner.toml` (esbuild, glob, minimatch and qs, development tooling), none of them new.

## Expo version check

- Before the change (`main` at `f011b60`): `npx expo install --check` lists 5 packages out of date (`@expo/ui`, `expo`, `expo-dev-client`, `expo-router`, `expo-sqlite`). This is the state reported by the Implementer and the failing run of `main`; it was not re-run here, because that would need a checkout of `main`.
- After the change (`4002fc5`, run 2026-12-13): `npx expo install --check` prints `Dependencies are up to date` and exits 0.

## Lockfile moves

Compared the `packages` map of `git show f011b60:package-lock.json` with the current `package-lock.json`. `git diff --stat f011b60 HEAD`: `package.json` (5 version lines) and `package-lock.json` only, plus the `form.md` added by the earlier commit.

`package.json` (direct dependencies): `expo` ~58.1.2 → ~58.1.3, `@expo/ui` ~58.1.1 → ~58.1.2, `expo-router` ~58.0.35 → ~58.1.0, `expo-dev-client` ~58.0.22 → ~58.0.23, `expo-sqlite` ~58.0.18 → ~58.0.19. No dependency added or removed.

Lockfile entries (`packages` map): **31 versions changed, 0 added, 0 removed.** This matches the count reported by the Implementer.

Versions changed (main → this change):

- Direct: `expo` 58.1.2 → 58.1.3; `expo-router` 58.0.35 → 58.1.0; `@expo/ui` 58.1.1 → 58.1.2; `expo-dev-client` 58.0.22 → 58.0.23; `expo-sqlite` 58.0.18 → 58.0.19.
- Expo transitive: `expo-dev-launcher` 58.1.0 → 58.1.1; `expo-file-system` 58.0.17 → 58.0.18; `expo-modules-core` 58.2.1 → 58.2.2; `babel-preset-expo` 58.0.29 → 58.0.30; `@expo/metro-config` 58.0.26 → 58.0.27; `@expo/metro-file-map` 58.0.9 → 58.0.10; `@expo/metro` 58.1.0 → 58.1.1; `expo/node_modules/@expo/cli` 58.1.24 → 58.1.25; `expo/node_modules/@expo/cli/node_modules/@expo/router-server` 58.0.26 → 58.0.27.
- Metro 0.88.1 → 0.88.2, nested under `@expo/metro/node_modules/`: `metro`, `metro-babel-transformer`, `metro-cache`, `metro-cache-key`, `metro-config`, `metro-core`, `metro-file-map`, `metro-minify-terser`, `metro-resolver`, `metro-runtime`, `metro-source-map`, `metro-symbolicate`, `metro-transform-plugins`, `metro-transform-worker`, `ob1`.
- Not listed in the form: `multitars` 1.0.5 → 1.0.6 and `postcss` 8.5.34 → 8.5.35 (both transitive).

Checks on the whole lockfile:

- `resolved` hosts: all 1638 entries with `resolved` point to `registry.npmjs.org`, both on `main` and now.
- `hasInstallScript`: no entry gains it. The list is the same before and after: `esbuild` (three copies), `@parcel/watcher`, `fsevents`.

Surprises: none that block. The whole Metro family under `@expo/metro` moved together with `expo-router` 58.1.0, which is the one minor version of this change; the form's "may move transitive entries" covers it. Phase 8 (Security) still has to check the new entries against the registry, as usual.

## Pending

- Phase 8: the Reviewer (Codex) and Security review are not part of this verification.
- The runtime checks listed in `form.md` (iOS development build, Android on the phone with the SMALL-23 APK) are not part of this verification.
- Maestro flows are not run here (phase 9).
