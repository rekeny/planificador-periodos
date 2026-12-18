# Plan · 003 Share a team with a QR code

- **Spec:** [spec.md](spec.md) (RF-113–RF-130, E-067–E-095, D82–D110)
- **Level:** Large
- **Status:** Draft <!-- Draft | Approved -->
- **Approved by:** — <!-- name and date -->
- **ADR:** [ADR-010](../../docs/decisions/ADR-010-share-team-qr.md) (Proposed): principles 3, 5 and 7 of the constitution, the stack, the layers, the permissions and the glossary. The spec cannot be approved until ADR-010 is accepted.
- **Branch:** `003-share-team-qr`, one delivery, one PR (see "Deliveries").

Task IDs in this plan are those of spec 003 (T001–T023), per spec as ADR-004 says and as Fernando confirmed on 2026-12-03 (plan of spec 002, decision 2). A task of another spec is always named "of spec 001" or "of spec 002".

## Explanation before running

- **What:** on the team's screen a new button, «Compartir equipo», opens a screen that shows that team as a big QR code: its name, category, default format and every player with name, number and whether they are active, and no match. On the list of teams a new button, «Importar equipo», opens the camera; when it reads a team's code it shows a summary («¿Importar el equipo «Alevín A»?», 11 players) and, if the coach presses «Importar», saves a new team with all its players in one go and opens it. If a team with that name already exists, the single question says so and shows the new name with a number, «Alevín A (2)». Codes that are not a team, that are damaged, or that come from a newer version are refused with a message. Nothing goes through the network, and the team on the other device is never touched.
- **How:** 23 tasks, one commit each, in the order of `tasks.md`:
  1. **Documents first (T001, T002).** ADR-010 is accepted and its new wording goes into the constitution (principles 3, 5 and 7, and the change log), `docs/architecture.md` (stack, layers, a new "Permissions" section, glossary), `docs/security.md` and `AGENTS.md` rule 9. ADR-004's counter moves to RF-130, E-095 and D110, and the spec goes to "In progress".
  2. **The rules, as pure functions in `src/domain/` (T003–T006).** How many bytes a text takes and whether it fits in one QR code, and a check value (T003); turning a team into the text of its code (T004); reading that text back, refusing anything that is not a valid team of this app, and recognising a newer version (T005); and choosing the name when it is already in use, «Alevín A (2)» (T006).
  3. **US1, show the code (T007–T010).** The state layer reads the team as it is now and asks the domain for its code (T007); the two drawing libraries are installed (T008); a component draws the code (T009); the share screen and its button on the team screen (T010).
  4. **US2, import (T011–T017).** The data layer saves a team and all its players in one SQLite transaction (T011); the squad store uses it and puts the new team in the list (T012); a small store runs one import from the reader: one reading per code, the summary or the name question, confirm, cancel (T013); `expo-camera` is installed with the iOS permission text and without the microphone, and the Android permissions are checked on a real build (T014); the camera reader (T015); the import screen and «Importar equipo» on the list (T016); links never open these screens, and closing the app leaves nothing half done (T017).
  5. **US3, the name in use (T018)** and **US4, the codes that cannot be imported (T019):** the name question and the messages on the import screen.
  6. **Checks and close (T020–T023).** Maestro flows of what each device does on its own (T020, T021), the test on real devices with Fernando's iPhone and iPad and a friend's Android phone (T022), and the close (T023).
  - **Files.** New in `src/domain/`: `text-bytes.ts`, `qr-capacity.ts`, `team-code.ts`, `team-code-decode.ts`, `team-code-validation.ts`, `imported-team-name.ts`. New in `src/data/`: `team-import-repository.ts`. New in `src/state/`: `team-share.ts`, `squad-team-import.ts`, `team-import-store.ts`; changed: `squad-store.ts`, `app-stores.ts`. New in `src/ui/`: `qr-matrix.ts`, `team-qr-code.tsx`, `team-code-reader.tsx`, `import-questions.tsx`, `import-message.tsx`. New routes: `src/app/teams/[teamId]/share.tsx` and `src/app/teams/import.tsx`; changed: `src/app/index.tsx`, `src/app/teams/[teamId]/index.tsx`, `src/app/_layout.tsx`, `src/app/+native-intent.ts`. Also `src/i18n/es.json`, `app.json` (the `expo-camera` plugin and, if T014 finds them, blocked permissions), `eslint.config.js`, `package.json` and `package-lock.json`, new flows `e2e/003-*.yaml`. **No change** to `src/data/schema.ts`: no new table, no migration.
- **Why:**
  - **The code is a short text with a version and a check value.** It reads `PLANPER:1:<check>:<team>`, where `<team>` is the team as compact JSON (`["Alevín A","2014",6,[["Juan","7",1],["Luis","00",0]]]`). The prefix tells this app's codes from any other QR code (RF-121); the version lets a newer app read every older code and an older app say «Actualiza la app en este dispositivo» (RF-122); the check value (CRC-32 of the team part) makes a code that was read wrongly, for example with its accents turned into other characters by a camera that guessed the wrong character set, be refused instead of importing wrong names (RF-121, "cannot be read in full"). JSON is built into JavaScript and escapes any character a name can hold. It is plain text, as Fernando accepted (D91). Discarded: a binary or compressed format (it needs another library and saves little on short, different names), and a delimiter-separated format (a name could contain the delimiter).
  - **The rules live in the domain, the libraries in the interface.** Encoding, decoding, validation, the size check and the name in use are pure functions in `src/domain/`, with mutation testing and 90 % coverage (constitution 16, 18). The two drawing libraries and the camera are only rendering and input, so they live in `src/ui/`; ESLint stops `src/app/` and `src/state/` from importing them (ADR-010).
  - **One SQLite transaction for the import.** The team and its players are written inside `db.transaction`, so a failure halfway leaves nothing (RF-126), the same way spec 001 saves a match with its call-up. The data layer reads nothing it does not need, and the state layer reads the list of teams before the write ("read first, write last", RF-085 of spec 001).
  - **The import state lives in a small store, one per reader screen.** It keeps the received team between reading and confirming, so the screen only shows what the store says and calls `codeRead`, `confirm` or `cancel` (the interface computes no rule). It stops reading as soon as a code can be imported (D108), and it lives only as long as the screen, so leaving the reader or closing the app imports nothing (RF-120, RF-130). Discarded: keeping the steps in the screen with `useState` (the rule "one reading per code" would live in the interface) and putting them in the app-wide squad store (they would survive leaving the screen).
  - **Reading with `expo-camera`.** It is the Expo module of SDK 58 that reads QR codes (`CameraView` with `barcodeScannerSettings={{ barcodeTypes: ["qr"] }}` and `onBarcodeScanned`), and its config plugin writes the iOS permission text and lets the app leave out the microphone (`microphonePermission: false`, `recordAudioAndroid: false`). Discarded: `CameraView.launchScanner` (Google's code scanner on Android is downloaded by Play services the first time, which needs the network, and its screen is not the app's), `react-native-vision-camera` (a third-party library that also uses ML Kit) and writing native code.
  - **Drawing with `qrcode-generator` and `react-native-svg`.** There is no Expo module that draws a QR code. `qrcode-generator` has no dependencies and has been maintained since 2009; `react-native-svg` is the SVG library Expo lists for SDK 58. The code is drawn as one `Path`, so even the largest code is one native view. See "New dependencies" for the compared alternatives.
  - **Error correction M.** The largest team the spec asks for (D86) fits at M and not at Q; M repairs about 15 % of a damaged code (glare on a glossy screen), L only 7 %. See "Capacity".
  - **Routes for the two screens.** `teams/[teamId]/share` and `teams/import` are normal stack screens, so the header back button, the iOS swipe-back and the Android Back button close them as RF-115 and RF-120 ask, with no code of ours. `redirectSystemPath` refuses to open them from a link, so the code is shown and the camera is opened only from the coach's buttons (RF-117, D92).
  - **One branch and one PR.** 23 tasks, about the size of spec 002 (21), and the two halves are useless without each other (US1 and US2 are both P1).
- **To learn:**
  - **TypeScript:** discriminated unions for results (`{ kind: "team"; team } | { kind: "notATeam" } | { kind: "newerVersion" }`), so the compiler forces every case to be handled; `unknown` and type guards to check what `JSON.parse` returns before trusting it; the difference between characters, UTF-16 code units (`"Alevín".length`) and UTF-8 bytes (what a QR code counts); bit operations for the CRC-32 (`>>> 0` to keep a number unsigned).
  - **React:** a component that measures its space with `onLayout` to draw the code as large as possible; passing a callback or `undefined` (`onBarcodeScanned={reading ? onRead : undefined}`) to switch the camera's reading on and off; a store per screen created with `useState(() => newTeamImport())`.
  - **Expo (SDK 58):** config plugin options in `app.json` (`["expo-camera", { … }]`), which change `Info.plist` and `AndroidManifest.xml` at prebuild; why a package with native code needs new development builds (`npm run ios`, `npm run android`); permission hooks (`useCameraPermissions`: `granted`, `canAskAgain`, `requestPermission`); `Linking.openSettings()`; `npx expo install` for packages that are not Expo modules.
  - **Expo Router:** two new routes, `router.replace` to land on the new team without the reader behind it, and `redirectSystemPath` for links.
  - **QR codes:** version (size, 21 to 177 modules a side), modules, error correction level (L, M, Q, H), byte mode and the quiet zone.
  - **Tests:** a fast-check property "decode(encode(team)) is the same team"; a fuzz property "decoding any text never throws"; reading back a drawn code in Jest with jsQR; a double of the camera that lets a test "show" a code to the reader.
- **To check it:**
  - `STRYKER_INCREMENTAL=1 npm run verify` green after each task from T003 on (the domain changes, so mutation testing runs), and a full Stryker run in T003 and T023.
  - New development builds after T008 and T014: `npm run ios` and `npm run android`.
  - **On real devices (T022):** share a team from the iPad and import it on the iPhone; then the friend's Android phone, with the new APK, imports a team from the iPhone and the iPhone imports one from it, in airplane mode, in portrait and landscape; the name question («Alevín A (2)»), cancelling, a web-address QR code, the camera permission denied, closing the app from the switcher, the largest team (20 players with 40-character accented names), a team with no players and no category, and the code left on the table for 5 minutes. The list is in T022.
  - **Maestro (T020, T021):** the share screen and the import screen on the iPhone simulator and the Android emulator, on Release builds.
- **Pending:** ten questions for Fernando, each with a proposed answer, in "Pending questions" below. Points 1–3 are the gaps the Clarifier found; point 4 is the text the Clarifier worded; points 5–10 were found while planning. ADR-010 is approved together with them.

## Pending questions

The orchestrator asks Fernando these at approval time. Each one says what the plan does if he accepts the proposal; any other answer is written into the spec (by the Specifier) or into this plan before T001.

1. **Cancelling the summary (RF-123).** RF-128 says that «Cancelar» in the name question goes back to the list of teams, but nothing says where «Cancelar» in the summary goes. **Proposal:** the same, back to the list of teams, with nothing created: one rule for both questions. Alternative: back to the reader, ready to read again. (Plan: `cancel()` gives the step `cancelled` in both cases and the import screen goes back to the list.)
2. **The newer-version message (RF-122).** **Proposal:** the reader stays open with the message «Este código es de una versión más nueva de la app. Actualiza la app en este dispositivo.», as with a code that is not a team (D94); the message stays until another code is read or the coach leaves. Alternative: the reader closes and the message shows on the list of teams. (Plan: step `reading` with message `newerVersion`.)
3. **Cutting a long name (D101).** For a received name of 37 to 40 characters that is in use: (a) if the cut leaves a space at the end («Alevín A Club Deportivo San Fernando » + « (2)»), is that space removed, so there is always exactly one space before the bracket? **Proposal:** yes; the name can then be shorter than 40. (b) Is "the first free number" checked on the final, cut name (so «…Fern (2)» is free even if «…Fernando (2)» exists)? **Proposal:** yes, because the final name is the one that would be repeated. (Plan: `importedTeamName` trims the end of the cut part and tries 2, 3, 4… on the final name.)
4. **`import.cameraUnavailable`.** The text «No se puede usar la cámara en este dispositivo.» (RF-119, D107) was worded by the Clarifier, not by Fernando. **Proposal:** approve it as it is.
5. **Closing the share screen with a button (RF-115).** The spec says the code closes "with a button", the header back button or Android Back, but the "Spanish texts" table has no text for that button. **Proposal:** a new key `share.close`, «Cerrar» [Close], added to the spec's table with Fernando's approval. Alternative: reuse «Aceptar» (`common.accept`, already in `es.json`).
6. **After a failed save (RF-126).** The spec says the message «No se ha podido guardar el cambio. Inténtalo de nuevo.» is shown, not what the reader does then. **Proposal:** the question closes, the message shows on the reader, and the reader reads again, so pointing at the code again is the "try again"; the same if reading the list of teams before the question fails (the import cannot be saved, as RF-085 of spec 001). Alternative: back to the list of teams with the message.
7. **Google ML Kit inside `expo-camera` on Android (ADR-010, decision 3).** On Android, `expo-camera` reads QR codes with Google's ML Kit, a third-party SDK. Google says ML Kit may send usage metrics of its APIs (never what the camera reads) to Google when it has the network. In the APK that coaches install the Internet permission is blocked, so nothing can leave; the development and test builds keep the Internet permission for Metro and could send those metrics. There is no Expo module that reads QR codes on Android without ML Kit. **Proposal:** accept it under ADR-010: allowed because the published build cannot use the network; Security checks the built manifest (T014, T023). Alternative: no Android reader (Android could only share), which breaks RF-129.
8. **The APK for the friend's phone (T022, D110, E-069).** The device test needs the production build on the friend's phone before the PR is merged. **Proposal:** build it with EAS from the branch's last commit with the `production` profile (`cli.requireCommit` asks for a committed tree, not for `main`), record it in `review.md` as a test build, not in "Published versions" of `docs/release.md`, and after the merge publish version 1.1.0 (a new feature, `MINOR`) as `docs/release.md` says. The test build gets a higher `versionCode` from EAS, so 1.1.0 installs over it later. Alternative: merge first and test with the 1.1.0 release.
9. **Values that the app's own forms would change (D96).** A received name or category with spaces at the ends, which the app never saves (it trims them), is not "valid for a team of this app". **Proposal:** refuse the whole code, as D96 says for every value that would need fixing; the rule is "valid means what the app's own forms would save without changing it, within 40 characters". Alternative: accept them trimmed (that would be fixing, against D96).
10. **The screen-reader label of the code (RF-113, D104).** RF-113 writes «Código QR del equipo «<name>»», with the name inside «», while the approved table has `share.codeLabel` «Código QR del equipo {{name}}», without them. **Proposal:** use the table's text, as the other texts with a team name do (`confirm.deleteTeam.title`).

Two notes that need no answer: the summary of a team with no players says «Se creará un equipo nuevo con sus 0 jugadores.», as «Borrar equipo» already says «sus 0 jugadores» for an empty team (RF-015 of spec 001); and spec 001 is not edited, because spec 003 says so ("Changes to spec 001"), unlike spec 002, whose T002 added notes there.

## Constitution check

Against the constitution as ADR-010 changes it. Without ADR-010 accepted, principles 3 and 5 are breached and the plan cannot be approved.

| Principle                              | Met?              | How                                                                                                                                                                                                                                                                                                                                                                             |
| -------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Inform, never block                 | Yes               | A received team with repeated numbers is imported as it is and shows the usual warning (RF-125). The only refusals are what the spec decides: a code that is not a valid team (D96, the code is not a team the app can store) and a team that does not fit in one QR code (D87).                                                                                                |
| 2. Nothing changes by itself           | Yes               | Showing a code writes nothing. An import writes only after «Importar» or «Crear» (RF-123, RF-127); both questions close only with their buttons; nothing replaces or merges an existing team (RF-124). The reader stops after one code, so the code still in front of the camera cannot create a second team (D108).                                                            |
| 3. Offline, data only in a team's QR   | Yes, with ADR-010 | No network call anywhere (ESLint rule unchanged). The team leaves only inside the code drawn on the share screen, opened only from «Compartir equipo»; links cannot open it (T017). The QR libraries are those of ADR-010, imported only as it says (source tests). The published Android build still blocks `INTERNET`; Google ML Kit inside `expo-camera` is pending point 7. |
| 4. Every tap is saved at once          | Yes               | A confirmed import is one SQLite transaction, written before the screen moves on; a failure creates nothing and shows the message (RF-126). Closing the app mid-import leaves nothing half done (RF-130): nothing is written before the confirmation.                                                                                                                           |
| 5. Children's data                     | Yes, with ADR-010 | Names leave only inside the code the coach shows (ADR-010); no `console` in `src/`; the text read by the camera is never logged, stored or shown as such; no new place stores data, so the backup exclusion of RF-088 still covers everything; no image from the camera is kept (no `takePictureAsync` or `recordAsync`, source test).                                          |
| 6. Simple                              | Yes               | One code per team, no matches, no sync, no new table or migration; one transaction function; three runtime packages, the minimum to read and draw a QR code. The check value is the one defence against a real failure (a camera guessing the character set), not "just in case".                                                                                               |
| 7. In Spanish                          | Yes, with ADR-010 | The 17 keys of the spec's table go to `es.json` (plus `share.close` if point 5 is accepted). The iOS permission text is the one exception of ADR-010, in `app.json`, pinned by a test.                                                                                                                                                                                          |
| 8. The repository is the source        | Yes               | Spec, plan, tasks, ADR-010, the doc changes, the capacity figures, the Android permissions found in T014 and every review go to `main` in the PR.                                                                                                                                                                                                                               |
| 9. A single rules file                 | Yes               | `AGENTS.md` rule 9 gets the exception sentence of ADR-010; no rule outside it.                                                                                                                                                                                                                                                                                                  |
| 10. Machines check and people decide   | Yes               | Capacity, round trips, refusals, names, the transaction, the permissions in the config and the imports allowed are tests. What only devices can show (reading between two real devices, the production APK, glare, auto-lock) is T022. Fernando decides the ten pending points and approves.                                                                                    |
| 11. Whoever writes does not review     | Yes               | Codex reviews with `scripts/review.sh`; Security audits (new permission, new dependencies, data leaving, untrusted input, new routes).                                                                                                                                                                                                                                          |
| 12. Nothing is invented                | Yes               | Every behaviour is in the spec (D82–D110); the gaps found are pending points 1–3, 5, 6, 9 and 10, asked before approval. The code format, the check value and level M are technical choices, explained here.                                                                                                                                                                    |
| 13. Process proportional to the change | Yes               | Large, full flow, one delivery, ADR-010 for the principles.                                                                                                                                                                                                                                                                                                                     |
| 14. Small, checkable steps             | Yes               | 23 tasks of at most three hours, one commit each, `verify.sh` green after each; the libraries are installed in their own tasks (T008, T014) before the code that uses them.                                                                                                                                                                                                     |
| 15. Nothing is coded without approval  | Yes               | The plan and ADR-010 are drafts; no code before Fernando approves the spec, the plan and ADR-010.                                                                                                                                                                                                                                                                               |
| 16. Rules only in `src/domain/`        | Yes               | Code format, version, validation, check value, size check and name in use are domain functions. The interface draws a string it is given and passes on a string it reads; the state asks the domain.                                                                                                                                                                            |
| 17. A single code style                | Yes               | Existing layers and limits; the new names enter the glossary through ADR-010 in T001, before any code; ESLint gets the package rule of ADR-010.                                                                                                                                                                                                                                 |
| 18. Tests look for bugs                | Yes               | Seven kinds of scenario per task (phase 5); round-trip and fuzz properties; a frozen version 1 code that every later version must read; the code drawn and read back with another library; failures of the read and of the write; mutation ≥ 80 % and coverage ≥ 90 % of `src/domain/`.                                                                                         |
| 19. Explain before and after           | Yes               | This section, and `summary.md` in T023.                                                                                                                                                                                                                                                                                                                                         |

## Deliveries

One delivery, on branch `003-share-team-qr`, from `main`. The spec, this plan, `tasks.md`, ADR-010, the phase 4 `review.md` and the code go to `main` in one PR, "003: share a team with a QR code", once T023 is done. There is no documentation-only PR: ADR-004 asks for it only when a spec is split into deliveries. Splitting was considered (D1: domain, data and state; D2: screens) and discarded: neither half gives the coach anything, and each would need its own device test.

Before T001, the commit "003: approval recorded" writes Fernando's approval, dated and with his words, in "Approved by" of `spec.md` and of this plan, sets this plan to "Approved", and records his answers to "Pending questions" (here, and in the spec through the Specifier when they change behaviour or texts). T001 accepts ADR-010, and the spec goes to "In progress" in T002 and to "Closed" in T023.

## Design

### Data

No change to `src/data/schema.ts` and no migration: a team is `teams` (name, category, default format) and its players are `players` (name, number, `is_active`), as in spec 001.

New file `src/data/team-import-repository.ts`:

```ts
/** RF-124, RF-126: what an imported team stores; the state layer passes it already decided. */
export interface ImportedTeamValues {
  readonly name: string;
  readonly category: string | null;
  readonly defaultFormat: Format;
  readonly players: readonly SharedPlayer[];
}
/** Saves the team and all its players in one transaction and returns the team row; all or nothing. */
export function importTeam(
  db: AppDatabase,
  values: ImportedTeamValues,
): TeamRecord;
```

- Inside `db.transaction((tx) => …)`: one insert of the team with `.returning().get()`, then, when there are players, one insert of every player with that `teamId`, its `name`, `number` and `isActive` (a deactivated player stays deactivated, RF-114). An empty list writes no player (E-094).
- Any throw inside the transaction rolls everything back (RF-126); the caller sees the throw. Only parameterised Drizzle queries (`docs/security.md`).
- `SharedPlayer` and `Format` are types from `src/domain/`, which the data layer may import.

### Domain: types and functions

Six new files. Every function is pure, returns a result for expected cases and never throws (`docs/architecture.md`, "Conventions").

**`src/domain/text-bytes.ts`** (T003): the size of a text as a QR code counts it, and a check value.

```ts
/** The UTF-8 bytes of `text`; a lone surrogate becomes U+FFFD (3 bytes), as TextEncoder does. */
export function utf8Bytes(text: string): readonly number[];
/** How many UTF-8 bytes `text` takes: «Alevín» is 6 characters and 7 bytes. */
export function utf8Length(text: string): number;
/** CRC-32 (the one of ZIP and PNG) of `bytes`, as an unsigned 32-bit number. */
export function crc32(bytes: readonly number[]): number;
```

**`src/domain/qr-capacity.ts`** (T003, RF-116):

```ts
/** Bytes that one QR code holds in byte mode at version 40, error correction M (ISO/IEC 18004). */
export const QR_CODE_CAPACITY_BYTES = 2331;
/** RF-116: whether the text of a code fits in one QR code. */
export function fitsInOneQrCode(text: string): boolean;
```

**`src/domain/team-code.ts`** (T004, RF-114, RF-116, RF-117):

```ts
export const TEAM_CODE_PREFIX = "PLANPER:";
export const TEAM_CODE_VERSION = 1;
export interface SharedPlayer {
  readonly name: string;
  readonly number: string;
  readonly isActive: boolean;
}
export interface SharedTeam {
  readonly name: string;
  readonly category: string | null;
  readonly defaultFormat: Format;
  readonly players: readonly SharedPlayer[];
}
export type TeamCodeEncoding =
  | { readonly kind: "code"; readonly text: string }
  | { readonly kind: "tooLarge" };
/** RF-114: the text of the team's code; `tooLarge` when it does not fit in one QR code (RF-116). */
export function encodeTeamCode(team: SharedTeam): TeamCodeEncoding;
```

- **The text, version 1:** `PLANPER:1:<check>:<team>`.
  - `<team>` is `JSON.stringify([name, category ?? "", defaultFormat, players.map((p) => [p.name, p.number, p.isActive ? 1 : 0])])`: an array, not an object, so no key names take space. The players go in the order given (the database order); the receiving device sorts them as RF-016.
  - `<check>` is `crc32(utf8Bytes(<team>))` as 8 lower-case hexadecimal digits.
  - Exactly what RF-114 lists travels: name, category, default format and each player's name, number and active state. No ID, no match, no date.
  - The text never starts with the app's URL scheme (`planificadorperiodos:`), so the system camera never offers to open the app (D92).
- `encodeTeamCode` returns `tooLarge` when `fitsInOneQrCode(text)` is false (RF-116, E-093).

**`src/domain/team-code-validation.ts`** (T005, RF-121, D96, D109):

```ts
/** Longest name or category (RF-013 of spec 001); equal to NAME_MAX_LENGTH of src/ui/input-limits.ts. */
export const TEXT_MAX_LENGTH = 40;
/** The team inside a parsed version 1 code, or null when any value is not valid. Never fixes a value. */
export function toSharedTeam(value: unknown): SharedTeam | null;
```

- Valid means "what the app's own forms would save without changing it" (pending point 9): exactly four elements; a name that `validateTeamInput` accepts unchanged (not blank, no spaces at the ends) and of at most 40 UTF-16 code units, the unit of the forms' `maxLength`; a category that is `""` (none, D109) or accepted unchanged and at most 40; a format 4, 6 or 8 (`isFormat`); an array of players, possibly empty (D84), each exactly three elements: a name as the team's, a number that `validatePlayerInput` accepts («07» is refused), and `1` or `0`.
- It reuses `validateTeamInput` and `validatePlayerInput` of `squad-validation.ts`, so a received team obeys the same rules as one typed by hand.

**`src/domain/team-code-decode.ts`** (T005, RF-121, RF-122):

```ts
export type TeamCodeReading =
  | { readonly kind: "team"; readonly team: SharedTeam }
  | { readonly kind: "notATeam" }
  | { readonly kind: "newerVersion" };
/** What a text read by the camera is. Never throws, whatever the text. */
export function decodeTeamCode(text: string): TeamCodeReading;
```

In order: a text longer than any QR code can hold (more than 2,953 bytes, version 40 at L) is `notATeam`; no `PLANPER:` prefix is `notATeam` (a web address, E-084); a version that is not a whole number from 1 written without leading zeros is `notATeam`; a version above `TEAM_CODE_VERSION` is `newerVersion`, without reading the rest (RF-122, E-086); for version 1, a check value that is not 8 hexadecimal digits or does not match the team part is `notATeam` (a damaged or misread code); `JSON.parse` inside `try`, so invalid JSON is `notATeam`; `toSharedTeam` null is `notATeam` (E-085). A later version of the app keeps the version 1 reader (RF-122): a frozen version 1 code in `tests/support/team-code-v1-fixtures.ts` must decode to the same team forever.

**`src/domain/imported-team-name.ts`** (T006, RF-127, D99–D101):

```ts
/** D99: equal ignoring upper and lower case and spaces at the ends; accents count. */
export function isSameTeamName(a: string, b: string): boolean;
export type ImportName =
  | { readonly kind: "free"; readonly name: string }
  | { readonly kind: "inUse"; readonly newName: string };
/** RF-127: the name the imported team gets, given the names of the teams already on the device. */
export function importedTeamName(
  received: string,
  existing: readonly string[],
): ImportName;
```

- `isSameTeamName`: `a.trim().toLowerCase() === b.trim().toLowerCase()`. «Alevín A» and «alevín a» are the same; «Alevin A» is not (E-080). The category is not looked at.
- Not in use: `{ kind: "free", name: received }`, even if it ends in « (n)» (D100, E-075).
- In use: the base is the received name without a final « (n)», where n is a whole number written without leading zeros (D100, E-079). For n = 2, 3, 4…, the candidate is the base cut to `40 − length(" (n)")` code units, without splitting a surrogate pair and with its end trimmed (pending point 3a), followed by « (n)»; the first candidate that is the same as no existing name (pending point 3b) is `newName` (E-076–E-078, E-081). The loop ends: there are finitely many existing names.

**Capacity (D86, RF-116).** Byte-mode capacity of one QR code at version 40: L 2,953 bytes, M 2,331, Q 1,663, H 1,273 (ISO/IEC 18004). The code's bytes, counted with the format above (19 bytes of `PLANPER:1:<check>:`, JSON quotes, commas and brackets included; Spanish letters with accents, ñ, ü, ¿ and ¡ take 2 bytes in UTF-8, other letters 1):

| Team                                                                                                           | Bytes  | At M (2,331)         | Estimated version at M   |
| -------------------------------------------------------------------------------------------------------------- | ------ | -------------------- | ------------------------ |
| D86, absolute worst: 20 players, team name, category and every player name 40 characters, all of them accented | 2,030  | Fits, 301 to spare   | 39–40 (173–177 modules)  |
| D86 with ordinary Spanish names: the same lengths with about 5 accented letters per name                       | ≈1,275 | Fits                 | ≈29–30 (133–137 modules) |
| A usual team: 14 players, names of about 18 characters with one accent, «Alevín A», «2014»                     | ≈480   | Fits                 | ≈17 (85 modules)         |
| E-093 fixture: 24 players like the absolute worst                                                              | 2,398  | Does not fit: RF-116 | —                        |

- The absolute worst: team part `1 + 82 + 1 + 82 + 1 + 1 + 1 + 1 + P + 1 + 1` = 172 + P bytes, each player `[` + 82 (40 two-byte letters and quotes) + `,` + 4 (`"12"`) + `,` + 1 + `]` = 91 bytes, so P = 20 × 91 + 19 commas = 1,839; 172 + 1,839 + 19 = 2,030. With 23 such players it is 2,306 (fits), with 24 it is 2,398 (does not).
- **Level M, and why:** the absolute worst of D86 fits at M (2,030 ≤ 2,331) and not at Q (1,663), so M is the highest level that meets D86. M repairs about 15 % of the code (glare or a reflection on a glossy screen); L repairs 7 % and would only make the largest code about four versions smaller. M is also the default of most generators. The versions in the table are estimates: T009 measures the real version of the three fixtures with the installed library and records it in the commit body and `review.md`.
- **The size check uses 2,331 bytes**, the version 40 M capacity, so the domain and the library agree by construction: T009 tests that the library draws 2,331 bytes and refuses 2,332.
- **What may not fit:** names with characters of 3 or 4 bytes (€, emoji, other alphabets) make a code larger than the D86 worst case; such a team gets the RF-116 message, as the spec says for any team that does not fit.

### State

**The share screen (T007, `src/state/team-share.ts`).** The squad store gains:

```ts
export type TeamShareView =
  | { readonly kind: "code"; readonly name: string; readonly text: string }
  | { readonly kind: "tooLarge"; readonly name: string }
  | { readonly kind: "notFound" };
shareTeam(teamId: number): TeamShareView; // read only, never called to render
```

It reads the team and its players from the database at that moment (`getTeam`, `listPlayers`), so the code always shows the team as it is now (RF-113, E-072), turns them into a `SharedTeam` and calls `encodeTeamCode`. An unknown team or a failing read is `notFound`, as `openTeam` does today. It writes nothing.

**The squad store's import (T012, `src/state/squad-team-import.ts`).** The squad store gains:

```ts
export type ImportResult =
  | { readonly kind: "saved"; readonly teamId: number }
  | { readonly kind: "saveFailed" };
importTeam(team: SharedTeam, name: string): ImportResult;
```

It reads the sorted list of teams first, then calls `importTeam` of the data layer, then puts the new team into `teams` in its place by name (RF-073 of spec 001, RF-126), as `saveTeam` does. A read or a write that throws is `saveFailed` and changes nothing in memory or on disk. `squad-store.ts` (188 lines) only adds the two lines that wire `shareTeam` and `importTeam`.

**The import session (T013, `src/state/team-import-store.ts`).** One store per reader screen, made by `newTeamImport()` in `app-stores.ts` (as `newMatchDetailsDraft`):

```ts
export type ImportMessage = "notATeam" | "newerVersion" | "saveFailed";
export type ImportStep =
  | { readonly kind: "reading"; readonly message: ImportMessage | null }
  | {
      readonly kind: "summary";
      readonly name: string;
      readonly playerCount: number;
    }
  | {
      readonly kind: "nameInUse";
      readonly name: string;
      readonly newName: string;
    }
  | { readonly kind: "saved"; readonly teamId: number }
  | { readonly kind: "cancelled" };
export interface TeamImportState {
  readonly step: ImportStep;
  codeRead(text: string): void; //  RF-118, RF-121, RF-122: only while `reading` (D108)
  confirm(): void; //               RF-123, RF-127: only in `summary` or `nameInUse`; writes once
  cancel(): void; //                RF-123, RF-128: only in `summary` or `nameInUse`
}
export function createTeamImport(
  db: AppDatabase,
  squad: SquadStore,
): TeamImportStore;
```

- `codeRead(text)` does nothing unless the step is `reading`, so a code read again while a question is open, or after saving, never creates a second team (D108). It calls `decodeTeamCode`:
  - `notATeam` or `newerVersion`: the step stays `reading` with that message (RF-121, RF-122, pending point 2);
  - `team`: it reads the names of the teams on the device (`listTeams`) and calls `importedTeamName`; `free` gives `summary` with the received name and the number of players, deactivated ones included (RF-123, E-089); `inUse` gives `nameInUse` with the received name and the new one (RF-127, E-076). A read that throws gives `reading` with `saveFailed` (pending point 6).
- `confirm()` calls the squad store's `importTeam` with the received team and the name of the step (the received one, or the numbered one); `saved` gives `saved` with the new team's ID (RF-126); `saveFailed` gives `reading` with `saveFailed` (pending point 6). The received team is kept inside the store, never in the step, so the screen cannot pass another team or name.
- `cancel()` gives `cancelled` (pending point 1); nothing is written (RF-123, RF-128).
- The store is not saved anywhere: a new process has none (RF-130).

### Interface and navigation

**Routes and titles.** `src/app/_layout.tsx` gains two rows in `optionsTable`, as normal stack screens (not modals, so they keep the header back button and the iOS swipe-back): `"teams/[teamId]/share": { title: t("team.share") }` and `"teams/import": { title: t("teams.import") }`, the same pattern as «Nuevo equipo», whose title is its action's text. `teams/import` is a static segment, so Expo Router prefers it over `teams/[teamId]`.

**Links (T017, `src/app/+native-intent.ts`).** `redirectSystemPath` still returns `null` for any link while the app runs; for the link that starts the app it returns `/` instead of the path when the path is the share screen of any team or the import screen. So neither the code (a team leaving the device) nor the camera can be opened by a link (RF-117, D92).

**List of teams (T016, `src/app/index.tsx`).** Below the list, «Nuevo equipo» and «Importar equipo» side by side in one row (D88, "next to «Nuevo equipo»"), the second with the outline style of «Nuevo jugador»; «Todos los partidos» stays below. The same row shows when there is no team yet (E-067: the iPhone has no team).

**Team screen (T010, `src/app/teams/[teamId]/index.tsx`).** «Compartir equipo» as a full-width outline button on its own line, under «Nuevo partido» and «Nuevo jugador». A third button in the same row would not fit «Compartir equipo» on a 375-point phone (about 135 points of text in about 110). Discarded: an icon in the header next to the pencil (an icon alone does not say "share as a QR code").

**Share screen (T010, `src/app/teams/[teamId]/share.tsx`).**

- On focus it calls `shareTeam(id)` (never while rendering) and keeps the result in `useState`; each visit reads again (E-072).
- `code`: `TeamQrCode` as large as the space allows (measured with `onLayout`; in portrait the hint and the close button go under the code, in landscape beside it), black modules on white with a quiet zone of 4 modules, `accessibilityRole="image"` and the label `share.codeLabel` with the name (D104); under it `share.hint`; and the close button (pending point 5), which calls `router.back()`. The header back button and Android Back close it too (RF-115).
- `tooLarge`: no code, only `share.tooLarge` (RF-116, E-093); `notFound`: `NotFound`, as the team screen.
- No timer, no keep-awake, no brightness change, no screenshot blocking (RF-115, E-095): a source test checks that `expo-keep-awake`, `expo-brightness` and `expo-screen-capture` are not imported.

**Drawing the code (T009, `src/ui/qr-matrix.ts`, `src/ui/team-qr-code.tsx`).**

```ts
export type QrModules = readonly (readonly boolean[])[];
/** The modules of `text` at level M and the smallest version that holds it, text as UTF-8; null when it does not fit. */
export function qrModules(text: string): QrModules | null;
/** One SVG path that draws every dark module, row by row in horizontal runs, shifted by the quiet zone. */
export function qrPath(modules: QrModules, quietZone: number): string;
export function TeamQrCode(props: {
  readonly text: string;
  readonly size: number;
  readonly label: string;
  readonly onTooLarge: () => void;
}): ReactElement | null;
```

- `qrModules` uses `qrcode-generator` (`typeNumber` 0, auto; level `"M"`; byte mode) and makes it encode the text as UTF-8. The Implementer reads how version 2.0.4 turns text into bytes (in 1.x its default kept only the low byte of each character, and `stringToBytesFuncs["UTF-8"]` had to be chosen) and writes it in the commit body.
- `TeamQrCode` draws `<Svg viewBox="0 0 n n">` with a white `Rect` and one black `Path` with `shapeRendering="crispEdges"`, so even version 40 is one native view. If the library refuses (it should not, the state checked the size), it draws nothing and calls `onTooLarge`, and the screen shows `share.tooLarge`.

**Camera reader (T015, `src/ui/team-code-reader.tsx`).**

```ts
export function TeamCodeReader(props: {
  readonly reading: boolean;
  readonly onCodeRead: (text: string) => void;
}): ReactElement;
```

- `useCameraPermissions()`. Status `undetermined` (never asked): `requestPermission()` once, from an effect, the first time the reader opens (RF-119). Denied: `import.cameraDenied` and a button `import.openSettings` that calls `Linking.openSettings()` (E-087); nothing is imported and nothing else changes. Granted: `CameraView` filling the reader, `facing="back"`, `barcodeScannerSettings={{ barcodeTypes: ["qr"] }}`, `onBarcodeScanned={reading ? (result) => onCodeRead(result.data) : undefined}`, `onMountError` showing `import.cameraUnavailable` (D107: no camera, a camera that does not start, or one in use). The hint `import.hint` shows over the preview and is the view's accessibility label (D104).
- Returning from the device settings: on iOS, changing the permission ends the app, so it opens on the list of teams; on Android the reader asks for the status again when the app becomes active (`AppState`).
- No `takePictureAsync`, `recordAsync`, `scanFromURLAsync`, `launchScanner` or `scanDocumentAsync`; only `CameraView` and `useCameraPermissions` are imported (source test, ADR-010).

**Import screen (T016, T018, T019, `src/app/teams/import.tsx`).** It owns one store from `newTeamImport()` (created once with `useState`), draws `TeamCodeReader` with `reading` true only while the step is `reading`, and:

- `summary`: a `ChoiceDialog` in confirm mode with `confirm.importTeam.title` (name), `confirm.importTeam.message` (count, `_one` and `_other`), `confirm.importTeam.confirm` and «Cancelar» (RF-123, E-089); it closes only with its buttons (`src/ui/import-questions.tsx`).
- `nameInUse` (T018): the same dialog with `confirm.nameInUse.title` (received name), `confirm.nameInUse.message` (new name) and `confirm.nameInUse.confirm` «Crear» (RF-127, E-076); no field to type a name (RF-128).
- `saved`: `router.replace(\`/teams/${teamId}\`)`, so the coach lands on the new team's screen with no other message and Back goes to the list (D103, RF-126).
- `cancelled`: back to the list of teams (RF-128, pending point 1).
- `reading` with a message (T019, `src/ui/import-message.tsx`): `import.notATeam`, `import.newerVersion` or `error.saveFailed` over the preview, while the reader keeps reading (D94, pending points 2 and 6).
- Leaving with the header back button, the iOS swipe-back or Android Back unmounts the camera and the store: nothing is imported (RF-120, E-088).

**Texts (`src/i18n/es.json`).** Exactly the keys of the spec's "Spanish texts" table: `team.share` (T010), `share.hint`, `share.codeLabel`, `share.tooLarge` (T010), `teams.import` (T016), `import.hint`, `import.cameraDenied`, `import.openSettings`, `import.cameraUnavailable` (T015), `confirm.importTeam.title`, `confirm.importTeam.message_one`, `confirm.importTeam.message_other`, `confirm.importTeam.confirm` (T016), `confirm.nameInUse.title`, `confirm.nameInUse.message`, `confirm.nameInUse.confirm` (T018), `import.notATeam`, `import.newerVersion` (T019); and `share.close` if pending point 5 is accepted. The iOS permission text goes to `app.json` (T014, ADR-010).

### Native configuration

`app.json`, `plugins` (T014):

```json
[
  "expo-camera",
  {
    "cameraPermission": "La cámara solo se usa para leer el código de un equipo compartido desde otro dispositivo.",
    "microphonePermission": false,
    "recordAudioAndroid": false
  }
]
```

- `cameraPermission` writes `NSCameraUsageDescription`; `microphonePermission: false` writes no `NSMicrophoneUsageDescription`; `recordAudioAndroid: false` leaves `RECORD_AUDIO` out of the Android manifest (plugin source of SDK 58, read on 2026-12-18). `barcodeScannerEnabled` keeps its default, `true`: without it there is no reading.
- `android.permission.CAMERA` comes from `expo-camera`'s own Android manifest. The manifest of the built app may also get permissions from ML Kit, Google's data transport or Play services (for example `ACCESS_NETWORK_STATE`). T014 builds the Release APK, lists its permissions with `apkanalyzer manifest permissions` (and the production prebuild), records them in `review.md`, and blocks in `app.json` `android.blockedPermissions` every one the app does not need, with a test like those of T088 of spec 001. `app.config.js` does not change: it still adds `INTERNET` to the blocked list only for `APP_VARIANT=production`.
- `react-native-svg` and `qrcode-generator` need no config plugin. Both new native modules need new development builds: `npm run ios` and `npm run android` after T008 and after T014. `ios/` and `android/` are never edited.

### What the sources say (read on 2026-12-18)

`https://docs.expo.dev` could not be reached from the planning session, so these facts come from the `sdk-58` branch of the Expo repository and the npm registry. The Implementer reads the SDK 58 docs (`https://docs.expo.dev/versions/v58.0.0/sdk/camera/`) before T014 and T015 and writes any difference in the commit body (rule 8 of `tasks.md`).

- `packages/expo/bundledNativeModules.json`: `expo-camera` `~58.0.15`, `react-native-svg` `15.16.0`.
- `packages/expo-camera/plugin/src/withCamera.ts`: options `cameraPermission?: string | false` (iOS), `microphonePermission?: string | false` (iOS), `recordAudioAndroid?: boolean` (default `true`; adds `RECORD_AUDIO`), `barcodeScannerEnabled?: boolean` (default `true`); `android.permission.CAMERA` always.
- `packages/expo-camera/android/build.gradle`: CameraX 1.6.0; with the barcode scanner enabled, `com.google.mlkit:barcode-scanning:17.3.0` (bundled model), `com.google.android.gms:play-services-code-scanner:16.1.0` and `androidx.camera:camera-mlkit-vision`.
- `packages/expo-camera/android/src/main/AndroidManifest.xml`: `android.permission.CAMERA` and the meta-data `com.google.mlkit.vision.DEPENDENCIES` = `barcode_ui` (Google's code scanner module, which Play services may download; the app never uses it). No `uses-feature`, so devices without a camera can install the app (D107).
- `packages/expo-camera/ios/ExpoCamera.podspec`: depends only on `ExpoModulesCore` (reading uses AVFoundation).
- `packages/expo-camera/src/`: `CameraView` props `barcodeScannerSettings` (`{ barcodeTypes: BarcodeType[] }`), `onBarcodeScanned` (result with `data`), `onMountError` ("camera preview could not start"), `facing`, `active` (iOS); `onBarcodeScanned` absent means no events, and repeated identical events within 500 ms are dropped; `useCameraPermissions`; `CameraView.isAvailableAsync` is web-only, so D107 is detected with `onMountError`.
- npm: `expo-camera` 58.0.15 depends on `barcode-detector` ^3.0.0 → `zxing-wasm` 3.1.9 (web only); `react-native-svg` 15.16.0 on `css-tree` ^1.1.3 and `css-select` ^5.1.0; `qrcode-generator` 2.0.4 has no dependencies (MIT, CommonJS, ESM and types, August 2025); `jsqr` 1.4.0 has no dependencies (Apache-2.0, April 2021).

## New dependencies

All installed with `npx expo install <package>` (for `jsqr`, `npx expo install jsqr -- --save-dev`), in T008 and T014. The exact versions are those `package-lock.json` gets. **Security reviews every one in phase 8** (T023), and the Implementer records `npm audit` and OSV-Scanner after each install.

| Package                   | Version Expo proposes                             | Reason                                                                                                                | Alternative without dependency                                                                                                                                                                                                                                      | Maintenance and licence                                                                                  | Security review                                                                                                                                                                                                                                                  |
| ------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `expo-camera`             | `~58.0.15` (SDK 58 list)                          | Read a team's QR code with the camera (RF-118, RF-119); the iOS permission text and no microphone through its plugin  | None: React Native has no camera. Discarded: `react-native-vision-camera` (third party, ML Kit too), `launchScanner` (Play services download), own native code                                                                                                      | Expo, released with each SDK; MIT                                                                        | New permission `CAMERA`; ML Kit, Play services code scanner and their manifest entries on Android (pending point 7); `barcode-detector` and `zxing-wasm`, web only, never in the native bundle (check the Release bundle); no `RECORD_AUDIO`, no microphone text |
| `react-native-svg`        | `15.16.0` (SDK 58 list)                           | Draw the code as one vector path, sharp at any size (RF-113, RF-115)                                                  | Views per run of dark modules: thousands of views for a version 40 code, slow on low-end Android; an image built in JavaScript as a data URI: blurry when scaled, unsure on Android                                                                                 | Software Mansion, in Expo's list; MIT; brings `css-tree`, `css-select` and about ten small packages      | Contains `SvgUri` and `SvgCssUri`, which download from a URL: never imported (source test, ADR-010); native code, new builds                                                                                                                                     |
| `qrcode-generator`        | Not an Expo package: the latest from npm, `2.0.4` | Compute the modules of a QR code (versions, masks, Reed–Solomon) from the text (RF-113, RF-116)                       | Write a QR encoder: about a thousand lines of hard-to-test code. Discarded: `qrcode` 1.5.4 (brings `yargs`, `pngjs`), `react-native-qrcode-svg` 6.3.59 (brings `qrcode` and the archived `text-encoding`), `uqr` 0.1.3 (young), `qr` 0.7.2 (ESM only, Jest changes) | Kazuhiko Arase, since 2009, 2.0.4 of August 2025; MIT; no dependencies; pure JavaScript, no network code | Check that it has no install scripts and no network code; UTF-8 handling (T009)                                                                                                                                                                                  |
| `jsqr` (development only) | Not an Expo package: the latest from npm, `1.4.0` | Read back in Jest the codes `qrModules` draws: an independent decoder proves that the accents survive (RF-114, E-092) | Trust the encoder alone; or `qr`'s decoder (ESM only)                                                                                                                                                                                                               | Last release April 2021; Apache-2.0; no dependencies; never in the app                                   | Development only: outside `npm audit --omit=dev`, inside OSV-Scanner; imported only from tests (source test)                                                                                                                                                     |

## Security

The Security role audits in phase 8 (T023): a new permission, new dependencies, data leaving the device, untrusted input from the camera and two new routes. T001 adds these items to `docs/security.md`, "Audit of each change", so they are checked on this change and every later one:

- [ ] `app.json` configures `expo-camera` with `cameraPermission` (the text of ADR-010), `microphonePermission: false` and `recordAudioAndroid: false`; the prebuilt `Info.plist` has `NSCameraUsageDescription` with that text and no `NSMicrophoneUsageDescription`; the Android manifest has `CAMERA` and no `RECORD_AUDIO`.
- [ ] The Android manifest of the production APK has no permission beyond those of `docs/architecture.md`, "Permissions" (every one that ML Kit, Google's data transport or Play services adds and the app does not need is blocked), and still no `INTERNET`.
- [ ] `expo-camera`, `react-native-svg` and `qrcode-generator` are imported only from `src/ui/`; from `expo-camera` only `CameraView` and `useCameraPermissions`, from `react-native-svg` only `Svg`, `Path` and `Rect`; no `takePictureAsync`, `recordAsync`, `scanFromURLAsync`, `launchScanner` or `scanDocumentAsync` anywhere in `src/`.
- [ ] A text read by the camera reaches only `decodeTeamCode`; it is never logged, stored, shown or put in a route; a code that is not valid is refused whole, never fixed.
- [ ] A team leaves the device only on the share screen, opened only by «Compartir equipo»; `redirectSystemPath` never opens the share screen or the import screen from a link.
- [ ] An import writes only from «Importar» or «Crear», once, in one transaction.

Before each release, also: `zxing-wasm` and `barcode-detector` are not in the Release JavaScript bundle; the `barcode_ui` meta-data of ML Kit is looked at (it asks Play services for Google's code scanner, which the app never uses); and the store declarations account for ML Kit on Android (ADR-010, "Consequences").

## Risks

| Risk                                                                                                                                          | Likelihood | Mitigation                                                                                                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The largest code (version 39–40, 0.35 mm per module on an iPhone screen) is hard to read from a phone, worse with low brightness or glare.    | Medium     | Drawn as large as the screen allows, crisp, quiet zone of 4; usual teams are about version 17. T022 reads the D86 worst case iPhone → iPad and iPhone → Android. If it fails: a finding for Fernando (options: level L, or a shorter format).         |
| A camera decodes the bytes with the wrong character set and the accents change.                                                               | Low        | UTF-8 in the code; the check value refuses a misread code (`notATeam`) instead of importing wrong names; T022 uses accented names in both directions.                                                                                                 |
| ML Kit adds permissions (`ACCESS_NETWORK_STATE`…) or could send metrics from development and test builds.                                     | Medium     | T014 lists the permissions of the built APK and blocks what is not needed; the published APK has no `INTERNET`; pending point 7 for Fernando; Security in T023.                                                                                       |
| The Android tablet is never tested on a real device (Fernando has none; the friend has a phone).                                              | Certain    | Accepted risk, recorded in `summary.md`: the screen tests run at tablet sizes (1024 × 768, 768 × 1024), Maestro can run on a tablet emulator, and Android phone and tablet share the same code; only a real tablet's camera and screen are unchecked. |
| The camera of a simulator or emulator cannot read a code from another device, so no automatic test reads a real code end to end.              | Certain    | Jest proves the round trip (encode, draw, read back with jsQR, decode, import) with a camera double; Maestro covers each device alone; T022 covers real reading (D106, D110).                                                                         |
| The iOS simulator has no camera, so the reader shows `import.cameraUnavailable` or a black preview in Maestro.                                | High       | `003-import` asserts per platform (`runFlow` with a platform condition); the Test designer records what each one shows. `onMountError` might not fire on every device (a camera in use): checked by hand in T022.                                     |
| `react-native-svg` or `expo-camera` does not render in Jest without a mock.                                                                   | Medium     | The camera is replaced by a double in `tests/support/` (it must be, to show it a code); if `react-native-svg` needs one, a minimal mock that keeps `d`, `viewBox` and the accessibility props, recorded in "Deviations".                              |
| `qrcode-generator` 2.0.4 does not encode UTF-8 by default.                                                                                    | Medium     | T009 reads its source, makes it UTF-8, and the jsQR round trip with «Ñúñez» fails if not.                                                                                                                                                             |
| Maestro cannot type accented letters on Android, so the largest team can be built only on iOS.                                                | High       | `003-share-largest` runs on iOS only; on Android the largest team arrives by reading it from the iPhone in T022.                                                                                                                                      |
| Names with the same letters in different Unicode forms (an accent as one character or as two) are not the same name and take different bytes. | Low        | Not normalised (the spec does not ask for it, and both keyboards write one character); recorded here and in `summary.md`.                                                                                                                             |
| Expo Doctor's package check warns about packages it does not know (`qrcode-generator`, `jsqr`).                                               | Low        | T008 runs `npx expo-doctor` and, if needed, excludes the two pure JavaScript packages from that check in `package.json`, recorded in "Deviations".                                                                                                    |
| Apple may ask for `NSMicrophoneUsageDescription` at App Store upload, because `expo-camera` contains video code.                              | Low now    | The app is not published on iOS yet (ADR-009 is Android only); recorded in ADR-010 for the release audit.                                                                                                                                             |
| The APK grows by CameraX and ML Kit's bundled model (a few megabytes).                                                                        | Certain    | Accepted; measured in T014 and written in `review.md`.                                                                                                                                                                                                |
| Mutation testing slows every local run from T003 on.                                                                                          | Certain    | `STRYKER_INCREMENTAL=1`; full runs in T003, T006 and T023 and in tasks that change `tests/support/`.                                                                                                                                                  |

## Test strategy

- **Domain (T003–T006):** `it.each` tables for every example the domain decides (E-075–E-081, E-083–E-086, E-092–E-094), with the byte counts of "Capacity" as fixtures; fast-check properties with a generator of valid teams in `tests/support/` (names from a pool with accents, ñ, quotes, backslashes and 40-character edges; 0–24 players): decode(encode(team)) is the same team whenever it fits; decoding any string never throws and is never a team unless it starts with the prefix and passes the check; changing any one character of the team part of a valid code is refused; `importedTeamName` never returns a name longer than 40 or one already in use. `crc32` with the standard check value («123456789» → `cbf43926`). A frozen version 1 code (RF-122). Coverage ≥ 90 % and Stryker ≥ 80 %.
- **Data (T011):** the real in-memory database: a team with players, deactivated ones and none; a player insert that fails leaves no team and no player.
- **State (T007, T012, T013):** real stores on the in-memory database, a second store on the same database to prove what was saved, spies that make the reads and the write throw; two databases for E-071 (a change on one does not reach the other).
- **Interface (T009, T010, T015, T016, T018, T019):** React Native Testing Library through `renderRouter` with real stores, at 375 × 667, 667 × 375, 1024 × 768 and 768 × 1024 (E-068, RF-129: configuration only, Jest has no layout); a camera double in `tests/support/camera-double.ts` that records the props of `CameraView`, lets a test call `onBarcodeScanned` with any text and `onMountError`, and sets the permission status; the back handler double of spec 002 for Android Back. The full round trip: the share screen's text from team A in database 1 → `qrModules` → jsQR → the reader of database 2 → the team imported as E-067.
- **Configuration (T014):** tests in `tests/plugins/`: the camera plugin's options in `app.json`, the permissions after applying the plugins, and the production config still blocking `INTERNET` (E-069).
- **Source tests:** the imports allowed from the three packages, no camera capture call, no keep-awake, brightness or screen capture package, `jsqr` only from tests.
- **Maestro (T020, T021):** `e2e/003-share.yaml`, `e2e/003-share-largest.yaml` (iOS only) and `e2e/003-import.yaml`, on Release builds of the iPhone 17 simulator and the Android phone emulator, each with a static Jest test in `tests/e2e/`.
- **By hand (T022):** what only real devices can show: reading between iOS and Android in both directions, the production APK without Internet in airplane mode, the largest code, glare and auto-lock.

## ADR

[ADR-010](../../docs/decisions/ADR-010-share-team-qr.md), proposed: the new wording of principles 3, 5 and 7 and the change-log row, the fit of the QR libraries in principle 3 (with Google ML Kit on Android, pending point 7), the risk accepted in D90 and D91, the bounded exception for the iOS permission text, and the changes to `docs/architecture.md` (stack, layers, permissions, conventions, glossary), `docs/security.md` and `AGENTS.md` rule 9. It is accepted, and applied, in T001, before any code. ADR-004 is not changed beyond its counter (T002); task IDs stay per spec.

## Deviations

| Date | What changes from the plan | Reason | Approved by |
| ---- | -------------------------- | ------ | ----------- |
