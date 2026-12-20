# Security audit · SMALL-29 · Route types in `verify.sh`

- **Date:** 2026-12-20
- **Branch:** `fix/typed-routes-in-verify`, compared with `origin/main`
- **Role:** Security (`.agents/roles/security.md`)
- **Scope:** `scripts/verify.sh` (new step "Route types"), `tests/scripts/verify-route-types.test.ts`. No dependency, `app.json`, workflow, `src/` or `tsconfig.json` change (checked with `git diff origin/main --stat`: three files, all new text or one added step).

## Result

No blocking findings. One minor finding (SEC-1, telemetry) and one minor finding (SEC-2, side effects that are not guarded). Both are optional hardening; the change can go on as it is if the developer accepts them.

## What was checked and how

The source of `@expo/cli` 58.1.26 (`node_modules/expo/node_modules/@expo/cli/build/src`) was read from the command line down, and the command was run on a copy of the worktree (outside the repository, with a throwaway `HOME`), once with `EXPO_NO_TELEMETRY=1` and once without.

### What `CI=1 npx expo customize tsconfig.json` can write

Path: `customize/customizeAsync` -> `generate.queryAndGenerateAsync` -> template `tsconfig.json` (special-cased, `configureAsync`) -> `customize/typescript.js`, which runs `TypeScriptProjectPrerequisite.bootstrapAsync()` and then `MetroBundlerDevServer.startTypeScriptServices()` (types generation only; no server is listened on, no Metro bundling).

| Write                                                                                                                                                                        | When                                                                                        | State of this repository                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `.expo/types/router.d.ts`, `.expo/README.md`, `expo-env.d.ts`                                                                                                                | always (with `experiments.typedRoutes`)                                                     | all ignored by git (`.expo/`, `expo-env.d.ts`)                       |
| `tsconfig.json`: sets `extends` if missing (`updateTSConfigAsync`), adds `.expo/types/**/*.ts` and `expo-env.d.ts` to `include` if missing (`forceUpdateTSConfig`)           | only when one of those is missing                                                           | all present: nothing is written                                      |
| `.gitignore`: appends `expo-env.d.ts` (`upsertGitIgnoreContents`)                                                                                                            | only when no line equals `expo-env.d.ts`; it also creates `.gitignore` if it does not exist | line present: nothing is written                                     |
| `package.json`, `package-lock.json`, `node_modules/`: installs `typescript` and `@types/react` (`ensureDependenciesAsync` with `skipPrompt: true`, `isProjectMutable: true`) | only when either package cannot be resolved from the project                                | both are devDependencies, so `npm ci` installs them: nothing happens |
| `~/.expo/state.json` (anonymous id)                                                                                                                                          | when telemetry is on                                                                        | outside the repository; confirmed by running it                      |

Run on a copy of the worktree: exit 0, `git status` and `git diff` empty afterwards, only `.expo/` and `expo-env.d.ts` created. `.env*` files are read into the process of the command only (`loadEnvFiles`); nothing from them is written or sent.

### Network and telemetry

- **Needed for the work:** no. Types are generated from the files in `src/app/`. The only network path in the command is `getMissingPackagesAsync` -> `getCombinedKnownVersionsAsync` -> `api.expo.dev` (versions) and the package manager, and it runs only when `typescript` or `@types/react` is missing (see above). `EXPO_OFFLINE=1` would turn the first part off.
- **Authenticated calls:** `getUserAsync` calls the Expo API only if `EXPO_TOKEN` or a session is stored. The workflow sets neither, and `verify.yml` does not pass secrets to `verify.sh`.
- **Telemetry:** on by default. `bin/cli` calls `recordCommand("customize")` unless `EXPO_NO_TELEMETRY` is true. Confirmed by running it: `~/.expo/state.json` was created with a random UUID. The detached client posts to `https://cdp.expo.dev/v1/batch` the event `expo customize`, the anonymous UUID, a session UUID, OS name and release, Node version, CPU model, speed and count, memory, architecture, and, in CI, the CI service name and whether the run is a pull request. No file names, paths, project data, environment variables or repository information are in the payload (`utils/telemetry/Telemetry.js`, `utils/telemetry/utils/context.js`, `events.js`). `EXPO_NO_TELEMETRY=1` and `EXPO_OFFLINE=1` both stop it (`getTelemetry()` and the check in `bin/cli`).

### Supply chain compared with the other steps

- `npx expo` resolves the `expo` binary installed by `npm ci` from `package-lock.json` (`expo` is a dependency, `@expo/cli` comes with it). No new package, no new version, no new registry access: the step adds no supply-chain exposure over `npx tsc`, `npx eslint`, `npx jest` and the other local steps.
- It is less exposed than `npx expo-doctor@1.21.6` (downloaded from the registry on each run) and than the tools the workflow downloads (pinned and checksummed).
- Both telemetry and network use of the other steps are already limited: Semgrep runs with `--metrics=off`. Expo Doctor and `npm audit`/`osv-scanner` need the network by design.
- Pre-existing, not caused by this change: if `node_modules/` were missing locally, any `npx <bin>` of `verify.sh` would try to fetch a package of that name from the registry (for `tsc` that is a different package than TypeScript). In CI `npm ci` always runs first.

### Shell code

- `rm -f .expo/types/router.d.ts`: fixed relative path, no variable, no glob; the script has already done `cd "$(dirname "$0")/.."`, so it always acts inside the repository.
- `set -euo pipefail` is in force. `CI=1 npx expo customize ...` is a plain command: a non-zero exit stops the script. A zero exit without a file is caught by `[ ! -f ... ]` inside an `if`, which does not trip `set -e` by itself and ends with an explicit `exit 1` and a message on stderr. The old file is removed first, so a file from an earlier run cannot pass the check.
- Nothing is interpolated from outside (no user input, no environment value in a command line), so there is no injection or quoting risk. `CI=1` applies only to that command.
- The new test runs a copy of the step in a temporary folder with a fake `npx` first in `PATH`; it never runs the real `verify.sh` or the real Expo CLI, writes only inside `mkdtemp` folders and removes them (`afterEach(removeFolders)`). No finding.

## Findings

### SEC-1 · Minor · Fixed · The step sends anonymous usage data to Expo

`expo customize` records a telemetry event by default, from the developer's Mac and from every GitHub Actions run (see "Network and telemetry"). It contains no project or player data, but `docs/security.md` asks for "no network calls", the project's own scripts turn telemetry off where the tool allows it (`semgrep --metrics=off`), and constitution principle 3 is about data leaving the device. In CI it is sent from the GitHub runner, not from a coach's device, so no player data is involved either way.

Recommendation (not applied, because the role does not fix code): set `EXPO_NO_TELEMETRY=1` on that command in `verify.sh`, for example `CI=1 EXPO_NO_TELEMETRY=1 npx expo customize tsconfig.json`. The test of the step would need its expected call text updated (it checks the value of `CI`; it would have to ignore or check the new variable). Tell the developer that Expo Doctor (`npx expo-doctor@1.21.6`) is a separate tool and was not audited here.

### SEC-2 · Minor · Accepted with a note · Side effects on tracked files and packages are not guarded

On the current tree the command changes no tracked file. It is a tool built to repair a project, though, so on a damaged one it can edit `tsconfig.json` or `.gitignore`, or run a package manager (`npm install --save-dev typescript @types/react`) and change `package.json` and `package-lock.json`, without failing the step. In CI such a change would be thrown away with the runner, and `npm ci` has already installed both packages, so the risk is low. On the developer's Mac the change would be silent in the output of `verify.sh` and show only in `git status`.

Recommendation (optional, no code change needed to accept): note in `form.md` ("Pending") or in the comment of the step that it rewrites `tsconfig.json` or `.gitignore` only if their `expo-env.d.ts` and `.expo/types` lines go missing, and that a "has been updated" or "Installing" line in its output means `git status` has to be read. `EXPO_NO_TYPESCRIPT_SETUP=1` is not suggested: its effect on the generation of the route types was not tested.

## Checks of `docs/security.md` for this change

- Dependencies: none added or changed (`package.json` and `package-lock.json` not in the diff). `npm audit` and `osv-scanner` are the same as on `main`, since the lockfile is unchanged.
- Data, navigation, `app.json`, `app.config.js`, workflows: not touched.
- Secrets: the diff holds no key or token.

## Status after the fixes

- **SEC-1:** fixed in commit `SEC-1`: the step runs `CI=1 EXPO_NO_TELEMETRY=1 npx expo customize tsconfig.json`, and the test checks both variables.
- **SEC-2:** accepted; the comment of the step says to read `git status` if the output reports a change.

## Conclusion

Accept. No blocking or important finding. SEC-1 and SEC-2 are minor and may be accepted or fixed at the developer's choice; SEC-1 is a one-word change to the command and its test.
