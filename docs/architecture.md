# Architecture

## Stack

| Piece       | Choice                                                                                                                                          | What for                                                          | Arrives in                           |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------ |
| Platform    | Expo SDK 58 (React Native)                                                                                                                      | A single code base for iOS and Android                            | Phase 0                              |
| Language    | TypeScript in strict mode                                                                                                                       | Catch errors while writing                                        | Phase 0                              |
| Navigation  | Expo Router                                                                                                                                     | Routes from the files in `src/app/`                               | Phase 0                              |
| Texts       | i18next and react-i18next                                                                                                                       | Interface texts in `es.json`, with typed keys                     | Phase 0                              |
| Development | expo-dev-client                                                                                                                                 | Local development builds instead of Expo Go                       | Phase 0                              |
| Database    | expo-sqlite, Drizzle ORM and drizzle-kit                                                                                                        | Store teams, players and matches on the device, with migrations   | 001                                  |
| State       | Zustand                                                                                                                                         | Session of the open match and undo                                | 001                                  |
| Gestures    | react-native-gesture-handler                                                                                                                    | Long press on the cells                                           | 001                                  |
| Test DB     | better-sqlite3 (dev only)                                                                                                                       | Real SQLite and the migrations in Jest (ADR-005)                  | 001                                  |
| Pickers     | @expo/ui                                                                                                                                        | Native date and time pickers of the new-match form (ADR-005)      | 001                                  |
| Splash      | expo-splash-screen                                                                                                                              | Keep the splash screen until the database is ready (ADR-005)      | 001                                  |
| Camera      | expo-camera                                                                                                                                     | Read a team's QR code with the camera (ADR-010)                   | 003                                  |
| QR code     | qrcode-generator and react-native-svg                                                                                                           | Compute a team's QR code and draw it as one vector path (ADR-010) | 003                                  |
| Tests       | Jest (jest-expo), React Native Testing Library, fast-check, Stryker, Maestro and jsQR (dev only, reads back in Jest the QR codes the app draws) | See "Tests"                                                       | Phase 0; Maestro in 001; jsQR in 003 |
| Quality     | ESLint (eslint-config-expo, boundaries, i18next) and Prettier                                                                                   | Style and boundaries between layers                               | Phase 0                              |
| Security    | npm audit, OSV-Scanner, gitleaks and Semgrep; MobSF before publishing                                                                           | See `docs/security.md`                                            | Phase 0                              |
| Publishing  | EAS Build, free plan: Android APK shared directly (ADR-009); EAS Submit when it is published in the stores                                      | Build the app for coaches and, later, upload it to the stores     | Before publishing                    |

The exact versions are those in `package-lock.json`. Expo picks the ones compatible with the SDK when installing with `npx expo install`.

## How it runs

- **Local development builds.** `npm run ios` and `npm run android` build the app with Xcode or Android Studio, install it on the simulator or emulator and start Metro, the server that serves the JavaScript code. Local builds do not use EAS quota.
- **Expo Go is not used.** The app needs its own development build: `app.config.js` and the config plugins in `plugins/` change the native project, and Expo Go, an app already built, cannot load them. `expo-dev-client` gives the same quick reload inside our own build.
- **`ios/` and `android/` are not versioned.** Expo generates them at prebuild from `app.json`, `app.config.js` and the config plugins in `plugins/` (Continuous Native Generation). Any native setting goes there, never by hand in those folders.

## Permissions

- **Android:** `android.permission.CAMERA`, asked the first time the coach uses «Importar equipo» (spec 003). `android.permission.INTERNET` only in development builds; the published build blocks it (`app.config.js`, ADR-009). Blocked in every build, in `app.json` `android.blockedPermissions`: `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `RECORD_AUDIO` (`expo-camera` is also configured with `recordAudioAndroid: false`; the block keeps it out if a library starts declaring it), `ACCESS_NETWORK_STATE` (added by libraries of `expo-camera`; T016 of spec 003), and any other permission that a library adds and the app does not need. The one other entry of the built manifest is `com.fernando.planificadorperiodos.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`, which `androidx.core` declares for the app itself with `signature` level: it is kept, because it only protects the app's own not-exported receivers. The meta-data `com.google.mlkit.vision.DEPENDENCIES` is removed by `plugins/with-no-code-scanner-download.js` (ADR-010, decision 3).
- **iOS:** `NSCameraUsageDescription` only, with the text of ADR-010, decision 6; no `NSMicrophoneUsageDescription` (`microphonePermission: false`).
- Only a Gradle build shows what the libraries' manifests add; no automatic test sees it. It is read in T016 of spec 003 and with `apkanalyzer` before every release (`docs/release.md`).

## Structure

```text
src/
  app/            screens and navigation (Expo Router)
  ui/             components that render
  state/          match session and undo
  data/           schema, migrations and repositories
  domain/         pure rules and types
  i18n/           language setup and es.json
tests/
  app/            tests of the screens in src/app
  scripts/        tests of the scripts in scripts/
  plugins/        tests of the config plugins in plugins/
  setup/          Jest setup files, such as the fast-check settings
  support/        test helpers, such as the in-memory database and fast-check generators
e2e/              Maestro flows
plugins/          config plugins that write native settings at prebuild
specs/            one folder per spec
  small-changes/  one folder per small change (AGENTS.md, "Change levels")
docs/             constitution, architecture, security and decisions
.agents/          agent roles and templates
.claude/agents/   Claude Code subagents, which point to .agents/roles
scripts/          verify.sh, review.sh, check-traceability.mjs and other tooling scripts
```

The folders outside `src/` are created by the task that first needs them (spec 001, ADR-004). Files under `tests/` are test code for ESLint, like `*.test.ts` files, and they do not count in coverage.

## Layers

| Folder        | Contains                            | May import                                                 | May not import                                        |
| ------------- | ----------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------- |
| `src/app/`    | Screens and navigation              | `src/ui`, `src/state`, `src/i18n`, types from `src/domain` | `src/data`, the database                              |
| `src/ui/`     | Components that render              | `src/state`, `src/i18n`, types from `src/domain`           | `src/data`, functions from `src/domain`, the database |
| `src/state/`  | Match session and undo              | `src/domain`, `src/data`                                   | `src/app`, `src/ui`, `react-native`                   |
| `src/data/`   | Schema, migrations and repositories | Drizzle, expo-sqlite, types from `src/domain`              | `src/app`, `src/ui`, `src/state`                      |
| `src/domain/` | Pure rules and types                | Nothing external                                           | Any package and any other layer                       |
| `src/i18n/`   | Texts and language                  | i18next, react-i18next                                     | Any other layer                                       |

- If a layer imports something it should not, ESLint fails (`boundaries` rule).
- Tests may import what they test.
- `expo-camera`, `react-native-svg` and `qrcode-generator` are imported only from `src/ui/`, never from `src/app/` or `src/state/` (ESLint). From `expo-camera` the app imports only `CameraView` and `useCameraPermissions`, and from `react-native-svg` only `Svg`, `Path` and `Rect` (source tests; ADR-010).

**Data flow.**

1. The user taps and the `ui` component calls a `state` action.
2. `state` asks a pure `domain` function for the new state and the warnings.
3. `state` saves the result with a `data` repository and publishes it.
4. `ui` renders it.

The interface never computes rules.

## Conventions

- **Strict TypeScript:** no `any`, explicit types on everything exported and `noUncheckedIndexedAccess`.
- **Pure domain:** functions without side effects or state, which receive data and return new data. For expected cases they do not throw: they return the result.
- **One responsibility** per file and per function. ESLint limits:
  - 250 lines per file, in `src/`, `tests/`, `scripts/` and `plugins/`;
  - in `src/` only: complexity 10 at most, 60 lines per function (not applied to tests), 4 parameters and 3 levels of nesting.
- **Function components with hooks,** with typed props and no business logic inside.
- **Data only through repositories.** Never SQL built by concatenating text.
- **Nothing "just in case":** generalise when a second real case appears.
- **Comments** for the why, not the what.
- **Formatting** with Prettier and its default style. `.prettierignore` only leaves out the migrations that drizzle-kit generates in `src/data/migrations/`.
- **Names:**
  - files in kebab-case, such as `rule-window.ts`;
  - components and types in PascalCase;
  - functions and variables in camelCase;
  - imports with the `@/` alias, which stands for `src/`.
- **Named exports.** The default export is only used in the routes of `src/app/`, because Expo Router requires it.
- **No `console` in `src/`,** because logs could contain player data.
- **No network calls:** `fetch`, `XMLHttpRequest`, `WebSocket` and `EventSource` are forbidden.
- **No comments that disable rules:** no `eslint-disable`, `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck`.
- **Interface texts** only in `src/i18n/es.json`, except the iOS camera permission text in `app.json` (ADR-010). ESLint forbids loose text in JSX.

## Glossary

The app is in Spanish, so the first column shows the words the user sees.

| In the app (Spanish)                        | Meaning                                                                                                                                                                               | In the code                                                                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Equipo                                      | Team                                                                                                                                                                                  | `Team`                                                                                                                                              |
| Jugador, dorsal, activo                     | Player, shirt number, active                                                                                                                                                          | `Player`, `number`, `isActive`                                                                                                                      |
| Partido, convocatoria                       | Match, call-up (players picked for a match)                                                                                                                                           | `Match`, `CallUp`                                                                                                                                   |
| Variante (4, 6 u 8 periodos)                | Format (4, 6 or 8 periods)                                                                                                                                                            | `Format`                                                                                                                                            |
| Periodo, prórroga                           | Period, overtime                                                                                                                                                                      | `Period`, `Overtime`                                                                                                                                |
| Tramo con regla                             | Window of periods with a rule                                                                                                                                                         | `RuleWindow`                                                                                                                                        |
| Marca: titular (X) o cambio (X con círculo) | Mark: starter (X) or substitute (circled X)                                                                                                                                           | `Mark`: `starter` or `sub`                                                                                                                          |
| Jugado, descansado                          | Played, rested                                                                                                                                                                        | `played`, `rested`                                                                                                                                  |
| Aviso                                       | Warning                                                                                                                                                                               | `Warning`                                                                                                                                           |
| —                                           | The data of a format: periods, rule window, call-up range                                                                                                                             | `FormatRules`, `FORMAT_RULES`                                                                                                                       |
| Periodo libre                               | A period after the rule window, or an overtime                                                                                                                                        | `isRuleWindowColumn(...) === false`                                                                                                                 |
| Cuadrícula                                  | Players in rows, periods and overtimes in columns                                                                                                                                     | `MatchGrid`                                                                                                                                         |
| —                                           | A period or overtime column of the grid, and its key                                                                                                                                  | `Column`, `ColumnKey`                                                                                                                               |
| Casilla, casillas vacías                    | One player in one column; a cell with no mark                                                                                                                                         | `Cell`, `CellKey`, `CellState` `"empty"`                                                                                                            |
| —                                           | A player's line in a match's call-up, with name and number kept                                                                                                                       | `CallUpEntry`, `CallUpEntryId`                                                                                                                      |
| Casilla en rojo claro                       | Cell that should not be marked                                                                                                                                                        | `lightRedCells`                                                                                                                                     |
| Jugador en rojo                             | Player breaking a minimum of the rule window                                                                                                                                          | `playersInRed`                                                                                                                                      |
| Contador                                    | Played and rested over the whole match                                                                                                                                                | `PlayerCounter`                                                                                                                                     |
| Categoría                                   | Free-text category of a team                                                                                                                                                          | `category`                                                                                                                                          |
| Variante por defecto                        | Format of a team's new matches                                                                                                                                                        | `defaultFormat`                                                                                                                                     |
| Local, visitante                            | Names of the two sides                                                                                                                                                                | `homeName`, `awayName`                                                                                                                              |
| Resultado final                             | Optional points of each side                                                                                                                                                          | `homeScore`, `awayScore`                                                                                                                            |
| Notas                                       | Free text of a match                                                                                                                                                                  | `notes`                                                                                                                                             |
| Desactivado                                 | Player not offered in new call-ups                                                                                                                                                    | `isActive: false`                                                                                                                                   |
| Periodo incompleto                          | Rule-window period with fewer than 5 X                                                                                                                                                | `PeriodWarning` `"incomplete"`                                                                                                                      |
| Periodo incoherente                         | Period with a sub and fewer than 5 X                                                                                                                                                  | `PeriodWarning` `"inconsistent"`                                                                                                                    |
| Regla imposible de cumplir                  | No filling of the rule window meets everyone's minimums                                                                                                                               | `isRuleImpossible`, `ruleImpossible`                                                                                                                |
| Rango de convocatoria                       | Allowed number of players in the call-up                                                                                                                                              | `callUpMin`, `callUpMax`, `CallUpRangeWarning`                                                                                                      |
| Dorsal repetido                             | Two active players of a team with the same number                                                                                                                                     | `duplicateNumbers`                                                                                                                                  |
| Descansos posibles                          | A player's empty cells in the rule window                                                                                                                                             | `possibleRests`                                                                                                                                     |
| —                                           | Every warning of a grid at once                                                                                                                                                       | `Warnings`                                                                                                                                          |
| Leyenda                                     | List under the general warning explaining the visible marks                                                                                                                           | `LegendItem`, `legendItems`                                                                                                                         |
| Titular en lugar de otro                    | Starter replacing someone else's X                                                                                                                                                    | `replaceStarter`                                                                                                                                    |
| Deshacer                                    | Revert the last mark change                                                                                                                                                           | `undoLast`, `UndoEntry`, `CellChange`                                                                                                               |
| Limpiar la cuadrícula                       | Delete every mark of a match at once; the call-up, the format, the overtime columns and the details stay                                                                              | `clearMarks`, `hasAnyMark`, `clearGrid`, `canClearGrid`                                                                                             |
| Pantalla bloqueada; Bloquear, Desbloquear   | The match screen locked by the coach so that nothing on it changes anything; held «Desbloquear» unlocks it; never saved                                                               | `locked`, `lock`, `unlock`, `isLocked`, `UnlockControl`                                                                                             |
| —                                           | The short message on how to unlock, shown by a tap on something blocked                                                                                                               | `LockHint`, `useLockHint`                                                                                                                           |
| Fila en rojo                                | How a «Jugador en rojo» is drawn: the whole row shaded red, from the player column to the last overtime. Not a new warning                                                            | `isInRed` (unchanged), `RED_ROW`                                                                                                                    |
| —                                           | What state publishes for a screen to draw                                                                                                                                             | `MatchView`, `RowView`, `ColumnView`, `CellView`, `MatchListItem`                                                                                   |
| —                                           | The question, choice of the replaced X, reminder or long-press menu waiting for the coach's answer                                                                                    | `PendingQuestion`, `pending`                                                                                                                        |
| —                                           | The starters a starter in place of another may replace, as the view shows them                                                                                                        | `replaceableStarters`                                                                                                                               |
| —                                           | The match fields and their setters that the new-match draft and the details draft share, and the read-only store of them that the match form takes                                    | `MatchFieldsState`, `MatchFieldsStore`                                                                                                              |
| —                                           | The editable copy of a saved match's details, one per details screen, saved with «Guardar»                                                                                            | `MatchDetailsDraft`, `createMatchDetailsDraft`                                                                                                      |
| Partidos, Todos los partidos                | The order of the match lists: date and time, latest first, no time last                                                                                                               | `compareMatches`                                                                                                                                    |
| Compartir equipo                            | Show a saved team as a QR code on the screen so another device can read it; it changes nothing                                                                                        | `shareTeam`, `TeamShareView`, route `teams/[teamId]/share`                                                                                          |
| Importar equipo                             | Read a team's QR code with the camera and, after the coach confirms, create a new team from it; it never replaces or merges                                                           | `importTeam`, `ImportResult`, `ImportedTeamValues`, `createTeamImport`, `newTeamImport`, `TeamImportStore`, `TeamImportState`, route `teams/import` |
| —                                           | The steps of one import on the reader screen, and the message shown over the reader                                                                                                   | `ImportStep`, `ImportMessage`, `codeRead`                                                                                                           |
| —                                           | Saves a received team and all its players in one transaction (data layer)                                                                                                             | `createTeamWithPlayers`                                                                                                                             |
| —                                           | An import that failed to read the list of teams or to save; the list of teams shows `db.openFailed` or `error.saveFailed` until the coach leaves it                                   | `importFailure`, `ImportFailure`, `markImportFailure`, `clearImportFailure`                                                                         |
| Código (código QR del equipo)               | The text inside a team's QR code: a prefix, its version, a check value and the team with its players                                                                                  | `encodeTeamCode`, `TeamCodeEncoding`, `decodeTeamCode`, `TeamCodeReading`, `TEAM_CODE_PREFIX`, `TEAM_CODE_VERSION`                                  |
| —                                           | The team and players a code carries: name, category and default format; name, number and active state; and the check that a received team is valid as the app's forms would save it   | `SharedTeam`, `SharedPlayer`, `toSharedTeam`, `TEXT_MAX_LENGTH`                                                                                     |
| —                                           | Whether a code fits in one QR code, and the size of a text in bytes                                                                                                                   | `QR_CODE_CAPACITY_BYTES`, `fitsInOneQrCode`, `utf8Length`, `utf8Bytes`, `crc32`                                                                     |
| Nombre en uso; «Alevín A (2)»               | A received name already used on the device (equal ignoring case and spaces at the ends; accents count), and the new name with the first free number in brackets, cut to 40 characters | `isSameTeamName`, `importedTeamName`, `ImportName`                                                                                                  |
| —                                           | The drawing of a QR code from its modules                                                                                                                                             | `TeamQrCode`, `QrModules`, `qrModules`, `qrPath`                                                                                                    |
| —                                           | The camera view that reads a team's code                                                                                                                                              | `TeamCodeReader`                                                                                                                                    |

A new concept is added here before it is used in the code.

## Tests

- **Where:** next to the file they test, such as `rule-window.test.ts`. Tests of the screens in `src/app/` go in `tests/app/`, because Expo Router would treat any file in `src/app/` as a route.
- **Name:** starts with the IDs it covers, such as `it('RF-018 E-001: highlights P4 and P5 when the player has 3 X in the window', …)`. That is how traceability works.
- **Thresholds:** 90 % coverage in `src/domain/` and at least 80 % of mutants killed by Stryker.

| Level                  | Tool                         | What for                                                                   |
| ---------------------- | ---------------------------- | -------------------------------------------------------------------------- |
| Rules                  | Jest, with `it.each` tables  | Every requirement (RF) and every example (E)                               |
| Rules with random data | fast-check                   | Properties that always hold, such as never having more than 5 X per period |
| Components and screens | React Native Testing Library | What the user sees and touches                                             |
| Full flows             | Maestro, in `e2e/`           | Real journeys on the simulator                                             |

| Scenario          | What it covers                                         | Example                                                |
| ----------------- | ------------------------------------------------------ | ------------------------------------------------------ |
| Happy path        | What the user is expected to do                        | Mark 5 starters in a period                            |
| Boundaries        | Right on the edge of a rule                            | The third X in the 6-period window: the reds appear    |
| Outside the rules | What the regulations forbid and the app does not block | Fourth X: the player shows in red                      |
| Odd data          | Empty, repeated or extreme                             | Two players with shirt number 7, or an empty name      |
| Sequences         | Several actions in a row                               | Mark, change the format and undo three times           |
| Interruptions     | The app closes halfway                                 | Close with the match half done and open again          |
| Mistakes          | Typical user errors                                    | Remove the X of the player going off in a substitution |

## Traceability

Each requirement is followed from the spec to the commit with the same identifier. `scripts/check-traceability.mjs` fails if a requirement or an example has no test.

| Where               | How it appears                                                                    |
| ------------------- | --------------------------------------------------------------------------------- |
| `spec.md`           | `- **RF-018** · Cell that should not be marked shows light red`                   |
| `spec.md`, examples | `\| E-001 \| Juan with X in P1, P2 and P3 \| P4 and P5 in light red \| RF-018 \|` |
| `tasks.md`          | `- [ ] **T012** · Evaluate red cells (RF-018, E-001, E-002)`                      |
| Test                | `it('RF-018 E-001: highlights P4 and P5 …')`                                      |
| Commit              | `T012 RF-018: highlight periods in light red`                                     |
| `review.md`         | Findings and verification output of T012                                          |

The script checks the IDs of the tasks ticked as done and, when the spec status is "Closed", all of its IDs.

## Visual design

For now there are only basic components and two minimal colour files: the warning colours (`src/ui/theme/warning-colors.ts`) and the neutral colours of the grid and of the lock (`src/ui/theme/grid-colors.ts`, spec 002). Making the app nicer and easier to use will be a spec of its own later on.
