# Maestro flows

Maestro drives the real app from outside, for what Jest cannot prove: native pickers, `maxLength`, closing and reopening the app, and what VoiceOver and TalkBack read as one element. Maestro does not run in CI. The orchestrator runs the flows in phase 9: at the close of a spec or a delivery, and of a small change that touches a flow here (`AGENTS.md`, "Workflow"). The output goes to `review.md`, section "Maestro (phase 9)".

Each flow carries the RF and E IDs it covers in its `name`, because `scripts/check-traceability.mjs` reads every non-comment text of the `*.yaml` files here.

## How to run them

1. Install Maestro 2.7.0 or later. It is **not** an npm package: use the official installer from maestro.dev. Spec 001 used 2.12.1.
2. Build a Release app, not the dev client, so no developer menu is in the way, and keep one simulator or emulator open:

   ```bash
   npx expo run:ios --configuration Release --no-bundler
   npx expo run:android --variant release
   ```

   This build is for testing only. It is not the production artifact: it keeps `android.permission.INTERNET` and the dev-client residue, so the release checks of `docs/security.md` are done on the EAS production build.

3. Run each flow, one after another:

   ```bash
   maestro test e2e/us1-teams-and-players.yaml
   ```

   With more than one device open, name it: `maestro --device <device> test e2e/<flow>.yaml`.

## The flows

| Flow                          | What it covers                                                                                       | Screen                        |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------- |
| `us1-teams-and-players.yaml`  | US1: two teams and their players, field limits and the duplicate-number warning                      | Phone                         |
| `us1-form-interruption.yaml`  | US1: a half-filled form is lost when the app closes or on Back                                       | Phone                         |
| `us2-match-and-call-up.yaml`  | US2: a match with the native pickers, and its call-up                                                | Phone                         |
| `us3-planning.yaml`           | US3: starters, the sixth tap, Undo, overtimes                                                        | Phone                         |
| `us3-interruption.yaml`       | US3: marks and overtimes survive the app being closed; links                                         | Phone                         |
| `us4-warnings.yaml`           | US4: rule warnings, legend and header marks                                                          | Tablet (an iPad in landscape) |
| `us5-subs.yaml`               | US5: the sixth X question, the replaced X, the reminder and the long-press menu                      | Phone                         |
| `us5-undo-after-call-up.yaml` | US5: Undo after a player leaves the call-up                                                          | Phone                         |
| `us6-matches.yaml`            | US6: matches listed, reopened, edited, changed of format and deleted                                 | Phone                         |
| `us7-squad.yaml`              | US7: players edited, deactivated and reactivated, and a team deleted                                 | Phone                         |
| `002-red-row.yaml`            | Spec 002: the row in red, its legend line and its P5 cell, gone when fixed                           | Phone                         |
| `002-clear-grid.yaml`         | Spec 002: «Limpiar cuadrícula» asks first, empties the marks, Undo, saved                            | Phone                         |
| `002-lock.yaml`               | Spec 002: the lock: blocked presses and the hint, leaving blocked, the holds                         | Phone                         |
| `003-share.yaml`              | Spec 003: a team shared by its QR code, closed, shared again, and the app closed with the code shown | Phone                         |
| `003-share-largest.yaml`      | Spec 003, iOS only: the largest team fits in one code; with four more players it is too large        | Phone                         |
| `003-import.yaml`             | Spec 003: the import screen: camera denied, the reader, leaving it, closing the app with it open     | Phone                         |
| `004-upgrade-seed.yaml`       | Spec 004, the seed, on a build of `main`: two teams, players, «00», two Juan 7, a match with marks   | Phone                         |
| `004-upgrade-check.yaml`      | Spec 004, the check, on the branch's build installed over it: all as before, then edits              | Phone                         |

`subflows/` holds steps the flows share, such as closing the keyboard. They are not run on their own.

## The upgrade test of spec 004: one build over the other

`004-upgrade-seed.yaml` and `004-upgrade-check.yaml` prove that updating the app keeps every team, player and match. They only make sense together and in this order, on one simulator or emulator, with two Release builds:

1. The seed runs on a build of `main`, the app of specs 001 to 003. It clears the state, fills the app and stops it.
2. The branch's build is installed over the first one **without uninstalling**, so the data stays on the device. Uninstalling would erase what the test is about.
3. The check runs on the branch's build, with the app closed: its first start is the one that migrates. It asserts what the seed made, starts the app a second time, and only then changes data (it renames one Juan, creates a player and deactivates another). It cannot be repeated on the same data: run the seed again first.

Build `main` and the branch one after the other and keep a copy of each, because `expo run:ios` and `expo run:android` launch the app they build, and that first start would migrate the data before the check. Note the commit of each build (`git rev-parse HEAD`) and the build type for `review.md`.

**iOS** (the iPhone 17 simulator, booted):

```bash
mkdir -p ~/planificador-builds
git switch main && npm ci
npx expo run:ios --configuration Release --no-bundler --device "iPhone 17"
rm -rf ~/planificador-builds/main.app
cp -R "$(find ~/Library/Developer/Xcode/DerivedData -maxdepth 6 -type d -ipath '*planificador*/Build/Products/Release-iphonesimulator/*.app' | head -1)" ~/planificador-builds/main.app
git switch <branch> && npm ci
npx expo run:ios --configuration Release --no-bundler --device "iPhone 17"
rm -rf ~/planificador-builds/branch.app
cp -R "$(find ~/Library/Developer/Xcode/DerivedData -maxdepth 6 -type d -ipath '*planificador*/Build/Products/Release-iphonesimulator/*.app' | head -1)" ~/planificador-builds/branch.app

# Negative control: on a clean install of the branch's build the check must fail at its first assertion.
xcrun simctl uninstall booted com.fernando.planificadorperiodos
xcrun simctl install booted ~/planificador-builds/branch.app
maestro test e2e/004-upgrade-check.yaml

# The real run: the seed on `main`, then the branch's build over it, with no uninstall.
xcrun simctl uninstall booted com.fernando.planificadorperiodos
xcrun simctl install booted ~/planificador-builds/main.app
maestro test e2e/004-upgrade-seed.yaml
xcrun simctl install booted ~/planificador-builds/branch.app
maestro test e2e/004-upgrade-check.yaml
```

**Android** (the phone emulator, started):

```bash
mkdir -p ~/planificador-builds
git switch main && npm ci
npx expo run:android --variant release
cp android/app/build/outputs/apk/release/app-release.apk ~/planificador-builds/main.apk
git switch <branch> && npm ci
npx expo run:android --variant release
cp android/app/build/outputs/apk/release/app-release.apk ~/planificador-builds/branch.apk

# Negative control: on a clean install of the branch's build the check must fail at its first assertion.
adb uninstall com.fernando.planificadorperiodos
adb install ~/planificador-builds/branch.apk
maestro test e2e/004-upgrade-check.yaml

# The real run: the seed on `main`, then the branch's build over it, with no uninstall.
adb uninstall com.fernando.planificadorperiodos
adb install ~/planificador-builds/main.apk
maestro test e2e/004-upgrade-seed.yaml
adb install -r ~/planificador-builds/branch.apk
maestro test e2e/004-upgrade-check.yaml
```

Do not delete `android/` between the two Android builds, so both APKs carry the same debug signature. If `adb install -r` says `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, do not uninstall: that erases the data. Report it.

## Tips from the runs of spec 001

- **Disk:** a Release build of iOS needs about 10 GB of free disk. `pod install` needs a UTF-8 `LANG`.
- **Slow emulator:** start it with `MAESTRO_DRIVER_STARTUP_TIMEOUT=240000`, wait about a minute after boot and dismiss the "System UI isn't responding" dialog with «Wait» first. The first tap after a cold start can be lost.
- **Driver that does not start on Android:** stop the leftovers with `adb shell am force-stop dev.mobile.maestro`.
- **One element, many texts:** a `View` or `Pressable` that is accessible merges its children's text, so Maestro sees «9, Juan» as one element. Assert with a pattern such as `9|.*9, Juan.*`.
- **Keyboard:** «Enter» must close the keyboard before the next field. On Android, Gboard's suggestion strip counts as visible text.
- **Why an assertion failed:** Maestro saves the screen tree of each step in `~/.maestro/tests/<run>/`.
- **Long texts:** Maestro gives each command 120 s, so type long texts in pieces.

The full history of these runs is in `specs/001-planificador-v1/summary.md` and `review.md`.
