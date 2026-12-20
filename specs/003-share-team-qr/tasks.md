# Tasks · 003 Share a team with a QR code

Legend: `[ ]` pending · `[x]` done. Each task is one commit, `T0NN RF-NNN: description`.

<!-- The RF and E IDs go on the same line as the checkbox: scripts/check-traceability.mjs reads them. -->

One delivery on branch `003-share-team-qr` (`plan.md`, "Deliveries"). Task IDs are per spec, as ADR-004 says (confirmed by Fernando on 2026-12-03): T001–T028 here are tasks of spec 003, and a task of another spec is always written "of spec 001" or "of spec 002". The order of the IDs is the order of work. `review.md` cites two older numberings: the first analysis used T001–T023, which `plan.md`, "Answers and findings", maps; the re-check used a second T001–T028 in which T020 was the early device check, T021 the links and interruptions, T022 the name question and T023 the messages, which are now T022, T023, T020 and T021 (Fernando's answer R3, 2026-12-18). Every task is at most three hours of work. Tasks are done in the order they appear here: documents, the domain rules, US1 (P1), US2 (P1), US3 (P2), US4 (P2), the early device check and the rest of US2, then the checks and the close. The domain rules of every story come first because the state of US2 already needs those of US3 and US4 (RF-123: one single question when the name is in use). The name question and the messages come before the early device check so that it sees the whole iOS import side (R3, P-17).

Before T001, the orchestrator makes the commit "003: approval recorded", which writes Fernando's approval of the spec, the plan and ADR-010, given in one answer, in "Approved by" of `spec.md` and `plan.md`, sets the spec's status to "Approved" and the plan's to "Approved", and sets ADR-010 to "Accepted" with the date and his words in "Decided by" (P-19). His answers to the plan's 14 questions and to the three open points of the re-check (R1–R3) are already recorded (`plan.md`, "Answers and findings", and the spec). It is not a task.

## Rules for every task

1. **Mutation testing.** T003 is the first change in `src/domain/`; from then on `verify.sh` runs Stryker on every local run, because the branch differs from `main` there: use `STRYKER_INCREMENTAL=1 npm run verify`. A full local run (`STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`) is required in T003, T006 and T028, and in any task that changes `tests/support/`, `tests/setup/`, `jest*.config.js` or `stryker.config.json` (Stryker does not see them; SEC-02 of spec 001). Run Stryker with no `ios/` or `android/` folder in the working copy (after a prebuild or a Gradle build, move them out first). A survivor outside the 27 classified in spec 001 is a finding.
2. **Read first, write last.** Every write path reads what it needs before the write (the list of teams before `createTeamWithPlayers`); each one has a test where the write throws and one where the read before it throws (RF-085 of spec 001).
3. **No store update while rendering.** `shareTeam`, `codeRead` and `clearImportFailure` are called from effects and handlers, never while rendering; the import store is created once per screen with `useState(() => newTeamImport())`.
4. **Layout in the assembled screen.** The share screen and the import screen are tested through `renderRouter` at 375 × 667 and 667 × 375 (phone) and 1024 × 768 and 768 × 1024 (tablet) (RF-129, E-068). Jest has no layout engine: these tests check the configuration; the geometry is checked on devices in T022 and T027.
5. **Size limits.** 250 lines per file and, in `src/`, 60 lines per function, complexity 10, 4 parameters and 3 levels of nesting. `src/state/squad-store.ts` (188 lines) only gets the wiring of `shareTeam`, `importTeam`, `importFailure`, `markImportFailure` and `clearImportFailure`; their logic goes in `team-share.ts` and `squad-team-import.ts`. `src/app/teams/[teamId]/index.tsx` (151 lines) gets one button; if it passes the limit, `TeamActions` moves to `src/ui/team-actions.tsx`.
6. **Texts.** Only the keys of the spec's "Spanish texts" table, `share.close` included (answer 8 of `plan.md`), named in each task's "Done when", and the existing `error.saveFailed`, `db.openFailed` (R1) and `common.cancel`. A text that is not there stops the task (`[DOUBT]`) and goes to the spec first, with Fernando's approval. The iOS permission text is only in `app.json` (ADR-010).
7. **Glossary gate.** No code uses a name of ADR-010's glossary rows (`encodeTeamCode`, `decodeTeamCode`, `SharedTeam`, `importedTeamName`, `shareTeam`, `importTeam`, `createTeamWithPlayers`, `importFailure`, `TeamQrCode`, `TeamCodeReader`…) before the T001 commit, which adds them to `docs/architecture.md`. If Fernando renames one, it is renamed in `plan.md`, here and in ADR-010 first.
8. **Expo first.** Before code that touches an Expo or React Native API (`expo-camera`, `useCameraPermissions`, `Linking.openSettings`, `AppState`, `useFocusEffect`, `react-native-svg`, `router.replace`, `redirectSystemPath`, `withAndroidManifest`), the Implementer reads the SDK 58 docs (`https://docs.expo.dev/versions/v58.0.0/`, and `https://docs.expo.dev/llms.txt`) or the installed package's source, and writes in the commit body what they say. The Planner could not reach `docs.expo.dev` and read the `sdk-58` source instead (`plan.md`, "What the sources say").
9. **Packages and native builds.** Packages only with `npx expo install` (rule 10 of `AGENTS.md`: each is in `plan.md`, "New dependencies"). After T008 and T014, new development builds with `npm run ios` and `npm run android`; after T015, `npm run android`. `ios/` and `android/` are never edited and never committed.
10. **Maestro.** As rule 9 of spec 002's `tasks.md`: Release builds (`e2e/README.md`), the iPhone 17 simulator and the Android phone emulator, the commit and the build type in `review.md`; each flow has a static Jest test in `tests/e2e/` and the IDs only in its `name`; file names start with `003-`; wait for the list of teams after `launchApp`; long texts in pieces of at most 170 characters; a problem of the app found by a run gets an ID (`F-003-NN`) in `review.md` and is fixed on this branch before the task is ticked.
11. **Device checks are their own tasks (T022, T027).** Maestro tasks are ticked when their flows pass; what needs a person and real devices is in T022 and T027. A line that fails is a finding `F-003-NN` that Fernando decides before the next task starts.
12. **The camera in tests.** Jest never uses the real `expo-camera`: `tests/support/camera-double.ts` (T017) replaces `CameraView` and `useCameraPermissions`, records the props, and lets a test "show" a text to the reader, make the camera fail or change the permission. Screen tests use it through `jest.mock`.
13. **No timers for messages.** Every message of this spec (on the list of teams and over the reader) stays until the coach does something (R2, D127, D128); where a task says a message stays, a test advances fake timers 10 minutes and the message is still there.

## Scenarios

Written by the Test designer in phase 5 (2026-12-18), in each task's "Scenarios", with the seven kinds of `docs/architecture.md`, "Tests", one numbered scenario per line, `**S1** · level · IDs: situation and expected result`, as in spec 002, and the number of scenarios in the heading. Every acceptance criterion of US1–US4 has at least one scenario, and so has every RF-113–RF-130 and E-067–E-099. Test names carry the IDs of their line.

- **Levels:** `unit` and `property` (Jest tables and fast-check), `data` and `state` (repository or store on the real in-memory database), `plugin` (the config plugins applied to a temporary project), `component` and `screen` (React Native Testing Library; `screen` is the assembled route through `renderRouter`), `source` and `static` (a read of the sources or of a flow file), `maestro`, `device` (by hand: T022, T027) and `check` (a command or a read, no test code).
- **Red first.** A task that adds a file starts red with "module not found" in its new test; the Test designer writes it against the signatures of `plan.md` and records that this is the red. A task that changes an existing file (`squad-store.ts`, `save-error-banner.tsx`, `+native-intent.ts`, the `blocked-permissions` tests, `app.json`) starts red on an assertion. Expected values (check values, byte counts, QR capacities) come from outside the code under test (zlib, `Buffer.byteLength`, the standard), never from the function being tested.
- **What jsdom cannot show.** Jest has no layout engine and no camera: layout scenarios check the configuration (`onLayout` sizes, the arrangement style) and reading is checked through the camera double of rule 12; the geometry and the real camera are `device` scenarios.
- **Platform.** Jest runs as iOS; Android Back uses the back handler double, and the reader's `AppState` scenarios also run with `Platform.OS` set to `android`.
- **Timers.** Every «still there» scenario uses Jest fake timers advanced 10 minutes (rule 13); no scenario waits in real time.

## Documents

- [x] **T001** · ADR-010 applied: principles 3, 5 and 7 and the change log, the architecture (stack, layers, permissions, conventions, glossary), `docs/security.md`, `docs/release.md` and `AGENTS.md` rule 9
  - Layer and files: docs · `docs/constitution.md` (principles 3, 5 and 7 word for word as ADR-010, decisions 1, 2 and 6; the change-log row of decision 9 with the date of acceptance), `docs/architecture.md` (the two stack rows and the "Tests" row; "config plugins" in "How it runs"; the sentence under "Layers"; the new section "Permissions"; the "Interface texts" convention; the glossary rows of decision 7), `docs/security.md` ("Children's data", the "Data leaving the device" control, the new control for a read code, the audit items of `plan.md`, "Security", the existing blocked-permissions item with `RECORD_AUDIO`, and the release checks), `docs/release.md` ("Checking the APK on the Mac": `CAMERA` expected, and no code-scanner meta-data), `AGENTS.md` (rule 9, decision 6). ADR-010 itself is not changed: the approval commit already set it to "Accepted". The ESLint package rule of ADR-010 arrives with the packages, in T008 and T014.
  - Done when: every text is word for word as the accepted ADR-010; the constitution change log has the row; the glossary has the rows of decision 7 before any code uses them (rule 7); `docs/security.md` keeps "the stores are told that the app collects no data" and has the new items; `docs/release.md` has the new line; `AGENTS.md` rule 9 names the exception; no other rule, principle or section changes; `verify.sh` is green (no code changed).
  - Scenarios (9): documentation task, no test code. What `verify.sh` and a search check instead (kinds that do not apply are marked):
    - Happy path:
      - **S1** · check · none: principles 3, 5 and 7 of `docs/constitution.md` read word for word as the quoted blocks of ADR-010 decisions 1, 2 and 6 (a diff of the three blocks against the ADR text is empty); principles 1, 2, 4, 6 and 8–19 are byte-identical to `main` (`git diff` touches only the lines of principles 3, 5 and 7 and the change log).
      - **S2** · check · none: the constitution change log has the new row «ADR-010», dated 2026-12-18 (the day of acceptance, not the day of the commit), with the text of decision 9; the three earlier rows are unchanged.
      - **S3** · check · none: `docs/architecture.md` has the Camera and QR code rows after «Splash», the «Tests» row with jsQR and «Phase 0; Maestro in 001; jsQR in 003», «config plugins» in «How it runs», the sentence under «Layers», the new section «Permissions» between «How it runs» and «Structure» (CAMERA, INTERNET only in development, the blocked list with `RECORD_AUDIO`, iOS `NSCameraUsageDescription` only), the last «Conventions» bullet with the iOS exception, and the 11 glossary rows of ADR-010 decision 7.
      - **S4** · check · none: `docs/security.md` has «Children's data» and the two controls as decision 8 words them, the seven audit items of `plan.md` «Security», the blocked-permissions item naming `RECORD_AUDIO`, the release items (`apkanalyzer`, `zxing-wasm` and `barcode-detector` not in the bundle, the store declarations accounting for ML Kit) and still the sentence «the stores are told that the app collects no data»; `docs/release.md` has the CAMERA line; `AGENTS.md` rule 9 reads as decision 6 and is the only rule that changes.
    - Boundaries:
      - **S5** · check · none (glossary gate): every name that rule 7 of `tasks.md` and ADR-010 decision 7 list (`encodeTeamCode`, `decodeTeamCode`, `SharedTeam`, `SharedPlayer`, `importedTeamName`, `shareTeam`, `importTeam`, `createTeamWithPlayers`, `importFailure`, `TeamQrCode`, `TeamCodeReader`, `ImportMessage`, `TeamImportState`, `ImportResult`, `ImportedTeamValues`, `TeamCodeEncoding`, `TEXT_MAX_LENGTH`, `toSharedTeam`, `newTeamImport`, `QrModules` and the rest) appears in the glossary exactly once; a search for a listed name that is missing finds none.
    - Outside the rules: not applicable.
    - Odd data:
      - **S6** · check · none: `npm run format` leaves the changed Markdown files as they are (the wide glossary and stack tables included), and every link and anchor the new text adds (ADR-010, `docs/security.md`) points to a file or heading that exists.
      - **S7** · check · none: `git diff --stat` shows `docs/decisions/ADR-010-share-team-qr.md` untouched (the approval commit already set it to «Accepted»), and shows only the five files of the task.
    - Sequences:
      - **S8** · check · none (rule 7): before this commit a search of `src/`, `tests/`, `scripts/` and `plugins/` for the glossary names finds nothing; after it, nothing in code uses them yet (the first user is T003).
    - Interruptions: not applicable.
    - Mistakes:
      - **S9** · check · none: no other rule, principle or section changes: the first paragraph of `AGENTS.md` («never blocks the coach, except for the limit of 5 X per period»), principle 1 and the «Visual design» section read as before; `node scripts/check-traceability.mjs` passes and `verify.sh` is green (no code changed).
  - Pending: the «How it is checked» cell of the new «A QR code read by the camera» control in `docs/security.md` («Tests and audit») and its place right after «Data leaving the device» are the Implementer's wording, since ADR-010 decision 8 gives neither; Fernando can change them when he reads the diff. The blocked-permissions item of «Before each release» in `docs/security.md` is not changed by this task: `RECORD_AUDIO` is in the audit item that names the blocked list.

- [x] **T002** · ADR-004's counter and the spec "In progress"
  - Layer and files: docs · `docs/decisions/ADR-004-global-ids-and-deliveries.md` (decision 1, the counter only: "after spec 003 the highest are RF-130, E-099 and D128, so the next spec starts at RF-131 and E-100", or the real last IDs of `spec.md` at that moment if they changed again, dated and with Fernando's approval; the task-ID bullet does not change), `specs/003-share-team-qr/spec.md` (status from "Approved" to "In progress").
  - Done when: ADR-004 shows the new counter, dated, and it matches the highest RF, E and D of `spec.md`; the spec says "In progress"; `node scripts/check-traceability.mjs` passes (no ticked task of spec 003 lists an ID yet; specs 001 and 002 are still checked in full); `verify.sh` is green.
  - Scenarios (6): documentation task, no test code. The checks are the traceability script, a search and a diff:
    - Happy path:
      - **S1** · check · none: ADR-004 decision 1 shows the new counter, dated, with the highest IDs of `spec.md` at that moment (RF-130, E-099, D128) and «the next spec starts at RF-131 and E-100»; its task-ID bullet is unchanged.
      - **S2** · check · none: `spec.md` reads «In progress» (it was «Approved») and nothing else in the spec changes (`git diff` shows the status line only).
    - Boundaries:
      - **S3** · check · none: the counter matches the highest RF, E and D of `spec.md` found by search (`RF-1[0-9]{2}`, `E-0[0-9]{2}`, `D[0-9]+` in the definitions), not the numbers of this task: if the spec changed again after the approval, the counter follows it, with Fernando's approval.
    - Outside the rules: not applicable.
    - Odd data:
      - **S4** · check · none: no ID is defined twice (RF-113–RF-130 only in spec 003) and the counter lines of spec 001 and 002 in ADR-004 are not edited.
    - Sequences:
      - **S5** · check · none: `node scripts/check-traceability.mjs` passes: no ticked task of spec 003 lists an ID yet (T001 and T002 list none), and specs 001 and 002 (Closed) are still checked in full.
    - Interruptions: not applicable.
    - Mistakes:
      - **S6** · check · none: the spec status is not set to «Closed» (that is T028) and the date of the counter row is the day of the commit; `verify.sh` is green.
  - Pending:

## The rules of the code and of the name (domain)

- [x] **T003** · Domain: the bytes of a text, the capacity of one QR code and the CRC-32 check value (RF-116, E-092, E-093)
  - Layer and files: domain · `src/domain/text-bytes.ts` (new: `utf8Bytes`, `utf8Length`, `crc32`), `src/domain/qr-capacity.ts` (new: `QR_CODE_CAPACITY_BYTES`, `fitsInOneQrCode`), tests `src/domain/text-bytes.test.ts`, `src/domain/text-bytes.properties.test.ts` and `src/domain/qr-capacity.test.ts` (new). Before writing `utf8Bytes`, the Implementer checks whether `TextEncoder` is a typed global in Hermes and in the Jest environment (`plan.md`, "Domain", P-11), uses it if so, and writes the answer in the commit body. First change in `src/domain/`: the full local Stryker run of rule 1, with its time in the commit body.
  - Done when: `utf8Length` counts 1 byte for ASCII, 2 for á, é, í, ó, ú, ü, ñ, ¿ and ¡ and their capitals, 3 for €, 4 for an emoji, and 3 for a lone surrogate (U+FFFD), and equals `utf8Bytes(text).length`; `crc32` gives `0xcbf43926` for «123456789» and 0 for no bytes; `fitsInOneQrCode` is true at 2,331 bytes and false at 2,332, counting bytes, not characters (a text of 1,166 two-byte letters is 2,332 bytes and does not fit); coverage of both files 100 %, no surviving mutant in them.
  - Scenarios (14): `src/domain/text-bytes.test.ts`, `text-bytes.properties.test.ts` and `qr-capacity.test.ts`. All unit or property, plus one check. Red first: a new file starts with «module not found» in its test; the expected values below (CRC vectors, byte counts) come from outside the code under test (zlib, `Buffer.byteLength`, the standard).
    - Happy path:
      - **S1** · unit · RF-116: `utf8Length("Alevín")` is 7 (6 characters), `utf8Length("Ana")` is 3, `utf8Bytes("Alevín")` is `[65, 108, 101, 118, 195, 173, 110]`.
      - **S2** · unit · RF-116 E-092: `it.each` over á é í ó ú ü ñ ¿ ¡ and their capitals Á É Í Ó Ú Ü Ñ: 2 bytes each; «€» 3; «😀» 4 (its `.length` is 2); and `utf8Length(text)` equals `utf8Bytes(text).length` for all of them.
      - **S3** · unit · RF-116: `crc32` of the bytes of «123456789» is `0xcbf43926`; of no bytes is 0; of `[0x00]` is `0xd202ef8d`; of «a» is `0xe8b7be43`; of «The quick brown fox jumps over the lazy dog» is `0x414fa339` (vectors from zlib).
      - **S4** · unit · RF-116 E-093: `QR_CODE_CAPACITY_BYTES` is 2,331; `fitsInOneQrCode` is true for 2,331 ASCII characters and false for 2,332.
    - Boundaries:
      - **S5** · unit · RF-116: byte-length edges with `it.each`: U+0000 and U+007F are 1 byte, U+0080 and U+07FF 2, U+0800 and U+FFFF 3, U+10000 and U+10FFFF 4.
      - **S6** · unit · RF-116 E-092 E-093: bytes, not characters: 1,165 «á» plus one ASCII letter (2,331 bytes, 1,166 characters) fits; 1,166 «á» (2,332 bytes, 1,166 characters) does not; 777 «€» fits and 778 do not; 582 emoji plus 3 ASCII letters fits and 583 emoji do not.
      - **S7** · unit · RF-116: `crc32` is always an unsigned number: a value with the top bit set (`0xcbf43926`) is positive and `<= 0xffffffff`; none is negative.
    - Outside the rules: not applicable (pure functions that inform).
    - Odd data:
      - **S8** · unit · RF-116: lone surrogates, compared with `TextEncoder` in the test: `"\ud83d"` alone and `"\ude00"` alone are 3 bytes (`ef bf bd`); a high surrogate followed by «A» is 3 + 1; a reversed pair `"\ude00\ud83d"` is 6; a proper pair is 4.
      - **S9** · unit · RF-116: the empty text is 0 bytes, `[]`, and fits; «n» plus the combining tilde U+0303 is 3 bytes while «ñ» is 2 (no normalisation); a text of 100,000 characters returns false without error.
    - Sequences:
      - **S10** · property · RF-116: for any string, including lone surrogates (`fc.string({ unit: "binary" })`), `utf8Length(s)` equals `utf8Bytes(s).length` and equals `new TextEncoder().encode(s).length`; every byte is an integer 0–255.
      - **S11** · property · RF-116: `crc32` of any bytes is an integer in 0..4,294,967,295, is the same on a second call, and changes when any one bit of any byte is flipped (CRC-32 detects every single-bit error).
      - **S12** · property · RF-116 E-093: `fitsInOneQrCode(s)` is true exactly when `utf8Length(s) <= 2331`.
    - Interruptions: not applicable.
    - Mistakes:
      - **S13** · unit · RF-116: the functions do not mutate: a frozen array goes into `crc32`; changing the array that `utf8Bytes` returns does not change the next call's result.
      - **S14** · check · none: the Implementer's commit body says whether `TextEncoder` is a typed global in Hermes and in Jest and which `utf8Bytes` was written; `text-bytes.ts` and `qr-capacity.ts` import nothing; coverage of both files is 100 %; the full local Stryker run (`STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`) leaves no surviving mutant in them, with its time recorded.
  - Pending: `fitsInOneQrCode` in `qr-capacity.ts` imports `utf8Length` from `@/domain/text-bytes` (a domain file, nothing external); S14 says "import nothing", read as nothing outside the domain.

- [x] **T004** · Domain: a team as the text of its code (RF-114, RF-116, RF-117, E-067, E-070, E-073, E-092, E-093, E-094)
  - Layer and files: domain · `src/domain/team-code.ts` (new: `TEAM_CODE_PREFIX`, `TEAM_CODE_VERSION`, `SharedPlayer`, `SharedTeam`, `TeamCodeEncoding`, `encodeTeamCode`), tests `src/domain/team-code.test.ts`, `src/domain/team-code.odd-data.test.ts` and `src/domain/team-code.sequences.test.ts` (new) and the fixtures of the capacity table in `tests/support/team-code-fixtures.ts` (new; a `tests/support/` change: full local Stryker run).
  - Done when: the text is `PLANPER:1:<8 hex>:<JSON>` as `plan.md` says, with the JSON exactly `[name, category or "", format, [[name, number, 1 or 0], …]]` in the given player order; a deactivated player is `0` (E-067, E-073); an empty category is `""` (E-094); a team with no players has `[]` (E-094); nothing else travels (no ID, no match: E-070); the text never starts with `planificadorperiodos:` (D92); the D86 absolute worst case is exactly 2,030 bytes and is a `code` (E-092); 24 such players are 2,398 bytes and `tooLarge` (E-093); 23 are 2,306 and a `code`; the ordinary D86 team and the usual team are measured, not assumed (P-20): the fixture fixes its shirt numbers, the test pins the byte count it measures, and the commit body records it next to the plan's estimate (about 1,240 bytes with one-digit numbers, 1,260 with two-digit ones; about 463 for the usual team), correcting "Capacity" of `plan.md` if it falls outside; both are a `code`; `encodeTeamCode` never mutates its argument.
  - Scenarios (18): `src/domain/team-code.test.ts` (unit and property), with the fixtures of `tests/support/team-code-fixtures.ts`. Expected texts and check values are written by hand from zlib's CRC-32 and `Buffer.byteLength`, never from `crc32` or `utf8Length`.
    - Happy path:
      - **S1** · unit · RF-114 E-067: «Alevín A», category «2014», format 6, Juan «7» active and Luis «00» deactivated encode to exactly `PLANPER:1:<8 hex>:["Alevín A","2014",6,[["Juan","7",1],["Luis","00",0]]]`, with the check value a literal in the test.
      - **S2** · unit · RF-114 E-067 E-073: Juan active `1`, Ana 7 deactivated `0` and Luis 00 deactivated `0`; the players keep the order given (12, 3, 7 stays 12, 3, 7), the receiving device sorts them.
      - **S3** · unit · RF-114 E-094: «Benjamín C» with no players and a null category is `["Benjamín C","",6,[]]` and a `code`; formats 4 and 8 are written as 4 and 8.
      - **S4** · unit · RF-114 E-070: nothing else travels: a team object that carries extra fields at run time (an `id`, `matches`, `createdAt`, a player `id`; the type does not allow them, so a cast) gives the same text as one without; the JSON of the team part has exactly 4 elements and each player exactly 3.
    - Boundaries:
      - **S5** · unit · RF-116 E-092: the D86 absolute worst team (20 players, team name, category and every player name 40 accented letters, two-digit numbers) is a `code` of exactly 2,030 bytes, counted with `Buffer.byteLength`.
      - **S6** · unit · RF-116 E-093: 23 such players are a `code` of 2,306 bytes and 24 are `tooLarge` (2,398 bytes).
      - **S7** · unit · RF-116: the exact edge: a fixture builder that grows the category with ASCII letters gives a text of exactly 2,331 bytes, a `code`, and one of 2,332 bytes, `tooLarge`.
    - Outside the rules:
      - **S8** · unit · RF-114 RF-125 E-074: two active players with number 7 are both encoded as they are (the sender does not fix numbers; the receiving team shows the warning).
    - Odd data:
      - **S9** · unit · RF-114: names with `"`, `\`, `/`, a tab, a line feed, `:`, `,`, `[`, `]`, the words `PLANPER:1:`, an emoji, «€» and accents are JSON-escaped; the part after the third colon parses with `JSON.parse` back to the same values, and the colons inside names do not break that.
      - **S10** · unit · RF-114: a name holding a lone surrogate is written with a `\ud83d`-style escape (6 ASCII bytes), so the whole text is well-formed UTF-8 (`TextDecoder` with `fatal: true` accepts it) and its length counts those 6 bytes.
      - **S11** · unit · RF-116 E-093: names of 3-byte characters (40 «€» per name, 120 bytes) make a 20-player team `tooLarge`; names of 20 emoji (40 UTF-16 units, 80 bytes, as many bytes as the D86 worst case) make the same team a `code` of 2,030 bytes, not `tooLarge` (plan, «What may not fit»).
      - **S12** · unit · RF-114: the check value always has 8 lower-case hex digits: a fixture whose CRC-32 is below `0x10000000` (the Test designer searches one when writing the test) gives a value with leading zeros, which catches a missing pad.
      - **S13** · unit · D92: the text never starts with `planificadorperiodos:` and always with `PLANPER:1:`, also for a team named «planificadorperiodos://teams/import».
    - Sequences:
      - **S14** · unit · RF-114 E-072: the same team encoded twice gives the same text (no clock, no random); after adding Bea, 12, the text and its check value change; the same players in another order give another text.
      - **S15** · property · RF-114 RF-116: for any generated team (0–24 players, the pool of accented, quoted and 40-character names): the kind is `code` exactly when the text is 2,331 bytes or fewer; a `code` starts with `PLANPER:1:`, has no line break, and its check value equals the CRC-32 of the part after the third colon computed in the test with zlib's algorithm.
    - Interruptions: not applicable.
    - Mistakes:
      - **S16** · unit · RF-114: the argument is deep-frozen before the call and the call neither throws nor changes it (`encodeTeamCode` never mutates its argument).
      - **S17** · unit · RF-116: measured fixtures (P-20): the ordinary D86 team and the usual team (14 players) are each a `code`; the test pins the bytes measured with `Buffer.byteLength` on the text built by hand in the fixture (the plan estimates 1,240–1,260 and about 463); the commit body records them next to the estimate.
      - **S18** · check · none: `tests/support/` changed, so the full local Stryker run is done; coverage of `team-code.ts` is 100 % and no mutant survives.
  - Pending: the tests are split in three files because ESLint `max-lines` is 250 (the Scenarios line still names `team-code.test.ts`); `team-code.properties.test.ts` stays free for T005.

- [x] **T005** · Domain: reading a code: a team, not a team, a newer version; data that are not valid refused whole (RF-114, RF-117, RF-121, RF-122, E-084, E-085, E-086, E-094)
  - Layer and files: domain · `src/domain/team-code-decode.ts` (new: `TeamCodeReading`, `decodeTeamCode`), `src/domain/team-code-validation.ts` (new: `TEXT_MAX_LENGTH`, `toSharedTeam`), tests `src/domain/team-code-decode.test.ts`, `src/domain/team-code-validation.test.ts` and `src/domain/team-code.properties.test.ts` (new), the generator of valid teams in `tests/support/team-code-arbitraries.ts` (new) and the frozen version 1 codes in `tests/support/team-code-v1-fixtures.ts` (new) (`tests/support/` changes: full local Stryker run).
  - Done when: a web address, an empty text, a text of 2,954 bytes, any text without the prefix, and the prefix with a version «0», «01», «1.0», «x» or nothing are `notATeam` (E-084); a version 2 or 99 is `newerVersion` whatever follows (E-086); a wrong or missing check value, a partly cut code and invalid JSON are `notATeam` (E-084); a player numbered «07», a team name of 41 characters, a blank name, a team name, player name or category with a space at an end (answer 5) or with a lone surrogate (F-003-04), a format of 5, a player with a fourth element, an active value other than 0 and 1, and a non-array are each `notATeam`, with nothing fixed or cut (E-085); a team with no players and an empty category is a `team` with `players: []` and `category: null` (E-094); `TEXT_MAX_LENGTH` equals `NAME_MAX_LENGTH` of `src/ui/input-limits.ts`; the properties of `plan.md`, "Test strategy", hold (decode(encode(t)) is t; any string never throws; one changed character of the team part is refused); the frozen version 1 codes decode to their teams; and the six details Q1–Q6 of 2026-12-18: an upper-case check value, a `null` category and, at an end of a name or category, a tab, a line feed or a non-breaking space are refused; `PLANPER:2` with no colon is `newerVersion`.
  - Scenarios (25): `src/domain/team-code-decode.test.ts`, `team-code-validation.test.ts` and `team-code.properties.test.ts`, with the generator `tests/support/team-code-arbitraries.ts` and the frozen codes `tests/support/team-code-v1-fixtures.ts`. Text values are written by hand; check values come from zlib.
    - Happy path:
      - **S1** · unit · RF-114 RF-121 E-067: the code of the plan's «Alevín A» example decodes to `team` with name, category «2014», format 6, Juan «7» active and Luis «00» deactivated, in the order of the code.
      - **S2** · unit · RF-114 E-094: `["Benjamín C","",6,[]]` with its right check value is a `team` with `players: []` and `category: null`.
      - **S3** · unit · RF-121 E-084: a web address, `""`, `"hola"` and `"PLANPER"` without the colon are `notATeam`.
      - **S4** · unit · RF-122 E-086: `PLANPER:2:` followed by anything (a good check value and team; a wrong check value; invalid JSON; nothing) and `PLANPER:99:x` are `newerVersion`.
    - Boundaries:
      - **S5** · unit · RF-121 E-084: size: a hand-built code with valid data of exactly 2,953 bytes is a `team`; 2,954 bytes is `notATeam`; `PLANPER:2:` plus filler of 2,954 bytes in all is `notATeam` (length is checked first) and one of 2,953 bytes is `newerVersion`; 1,500 «á» (3,000 bytes, 1,500 characters) is `notATeam`: bytes, not characters.
      - **S6** · unit · RF-121 RF-122 E-084 E-086: version `it.each`: «0», «01», «1.0», «x», «», « 1», «1 », «+1», «-1», «1e0», «0x1» and the Arabic-Indic «١» are `notATeam`; «2», «3», «10», «99», «100» and a 20-digit number are `newerVersion`; `PLANPER:2` with no colon after the version is `newerVersion` (Q3).
      - **S7** · unit · RF-121 E-085: value edges with `it.each`: a team name, a category and a player name of 40 UTF-16 units are valid and of 41 are `notATeam` (an emoji at units 40–41 is 41 units: refused); numbers «0», «9», «10», «99» and «00» are valid; «07», «000», «100», «7 », « 7», «-1», «1.5», «» and «٧» are `notATeam`; formats 4, 6 and 8 are valid; 5, 7, 0, 10, 6.5, `"6"`, `null` and `true` are `notATeam`; the active value 0 and 1 are valid and 2, -1, `true`, `false`, `"1"` and `null` are `notATeam`.
    - Outside the rules:
      - **S8** · unit · RF-125 E-074: two active players numbered 7, two players with the same name and a team with 200 players are a `team`: repeated numbers are a warning of the receiving team, not a reason to refuse the code.
    - Odd data:
      - **S9** · unit · RF-121 E-085: shapes, each `notATeam` whole: a top level that is an object, a string, a number, `null` or `true`; a team array of 3 or 5 elements; a name that is a number, `null` or an array; a players value that is an object, `null` or a string; a player of 2 or 4 elements, an object, `null`; a number given as the integer 7; a player name that is a number. Nothing is fixed or cut.
      - **S10** · unit · RF-121 E-085 (D117, answer 5): spaces at the ends are refused: team name `" Alevín A"` and `"Alevín A "`, category `"2014 "` and `" 2014"`, player name `"Ana "` and `" Ana"`, a category of only spaces `"   "` (not `""`), a blank team name `""` and `"   "`, a blank player name; a double space inside a name, `"Alevín  A"`, is valid. a tab, a line feed or a non-breaking space (U+00A0) at the start or the end of a team name, a category or a player name is refused like a plain space, as `trim()` would remove it (Q4).
      - **S11** · unit · RF-121 E-084: damaged codes: a check value of 7 or 9 digits, «zzzzzzzz», missing (`PLANPER:1::[...]`) or the whole field missing (`PLANPER:1:[...]`); one character of the JSON changed; the prefix in lower case (`planper:1:`) or after a space; a space or a line feed after the JSON; two codes joined; the team part read as Latin-1 («AlevÃ­n A», the accents of the real fault T022 looks for) with the original check value: each `notATeam`.
      - **S12** · unit · RF-121 E-084: every strict prefix of a valid code (all lengths 0 to length − 1) is `notATeam`, never a `team`, never an exception (a «partly cut code»).
      - **S13** · unit · RF-121 E-085: JSON that is hostile but has a right check value: `{"__proto__":{"x":1}}` is `notATeam` and `Object.prototype` has no `x` afterwards; 1,400 nested `[` (inside 2,953 bytes) is `notATeam` with no stack error; `1e999` as the format is `notATeam`; a name holding the escape `\ud83d` alone (a lone surrogate, which SQLite would store as U+FFFD, so the forms could not save it unchanged) is `notATeam`, and a name holding the pair `\ud83d\ude00` is a `team` with that emoji.
    - Sequences:
      - **S14** · property · RF-114 RF-121: for any generated valid team that encodes to a `code`, `decodeTeamCode(text)` is a `team` deeply equal to it (a null category is the `""` of the code and comes back null).
      - **S15** · property · RF-121: for any string, and for strings that start with `PLANPER:` or `PLANPER:1:` plus 8 hex digits, `decodeTeamCode` never throws and returns a `team` only when the text starts with `PLANPER:1:` and the check value matches the team part.
      - **S16** · property · RF-121 E-085: changing one character of the team part of a valid code to another of the same UTF-8 length (a burst of at most 16 bits, which CRC-32 always detects), or one hex digit of the check value, is always `notATeam`.
      - **S17** · unit · RF-121: two decodes of the same text give equal teams that are different objects; changing the first (cast) does not change the second.
    - Interruptions: not applicable.
    - Mistakes:
      - **S18** · unit · RF-122 E-086: the version is read before the rest: `PLANPER:2:` plus a wrong check value and invalid JSON is `newerVersion`, while the same garbage under `PLANPER:1:` is `notATeam`; a version 1 code with a fifth element in the team array (a «future field») is `notATeam`: a new field would be a new version.
      - **S19** · unit · RF-122: the frozen version 1 codes of `team-code-v1-fixtures.ts` (a small team with Juan and Luis; a team with every accent, ñ, ü, ¿, ¡ and the capitals; a team with no players and no category) decode to the teams written by hand beside them, and the fixtures are never regenerated from `encodeTeamCode`.
      - **S20** · unit · RF-121: `TEXT_MAX_LENGTH` equals `NAME_MAX_LENGTH` of `src/ui/input-limits.ts` and is 40; `toSharedTeam` returns `null` for `undefined`, `null` and a function, returns a category `null` for `""`, trims nothing and does not mutate a frozen argument.
      - **S21** · check · none: `tests/support/` changed, so the full local Stryker run is done; coverage of the three new files is 100 % and no mutant survives.
    - The six details accepted by Fernando on 2026-12-18 (`plan.md`, «Six details of the format (phase 5)», Q1–Q6; strict option for each, in line with D96):
      - **S22** · unit · RF-121 E-084 (Q1): the check value is lower case only: a code whose check value is the right one written in upper case (`ABCDEF12` style, with a fixture whose check has letters) is `notATeam`, and the same code with the lower-case value is a `team`; a mixed case value is `notATeam`.
      - **S23** · unit · RF-121 E-085 (Q5): a `null` category (`["Alevín A",null,6,[]]`) is `notATeam`, as is a category that is a number or an array; the empty string is the only way to say no category (E-094).
      - **S24** · check · none (Q2): the rule that only « (2)» and above count as an added number is a rule of `imported-team-name.ts`, so its test is T006 S19; here it is only checked that `decodeTeamCode` returns names ending in « (0)» or « (1)» unchanged (a `team` with that name, nothing stripped).
      - **S25** · check · none (Q6): the interface uses only `Svg`, `Path` and `Rect` of `react-native-svg`; that rule is checked in T008 S4 and used in T009, not here.
  - Pending: decisions the tests encode that the spec does not state: a version token such as «02», «001», «1a» or «٢» (only ASCII digits, no leading zero) is `notATeam`; `PLANPER:99` and a 20-digit number with no colon are `newerVersion` (any valid token above 1 is read before the colon is looked for); `PLANPER:1` with no colon is `notATeam`. RF-117 is not added to the name of a T005 test: no T005 test is about it (the code never leaves the device) and it already names RF-117 in T004 `team-code.odd-data.test.ts`. `decodeTeamCode` accepts up to 2,953 bytes through its own constant, since `QR_CODE_CAPACITY_BYTES` (2,331) is the encoder's limit.

- [x] **T006** · Domain: the name already in use and the number in brackets (RF-127, E-075, E-076, E-077, E-078, E-079, E-080, E-081, E-083, E-097, E-098)
  - Layer and files: domain · `src/domain/imported-team-name.ts` (new: `isSameTeamName`, `ImportName`, `importedTeamName`), tests `src/domain/imported-team-name.test.ts`, `imported-team-name.boundaries.test.ts`, `imported-team-name.odd-data.test.ts`, `imported-team-name.brackets.test.ts` and `imported-team-name.properties.test.ts` (new; split because of the 250-line limit), and `tests/support/imported-team-name-fixtures.ts` and `imported-team-name-arbitraries.ts` (new, no test calls). Full local Stryker run (rule 1).
  - Done when: E-075 «Alevín A» with only «Cadete B» → `free` «Alevín A»; E-076 → `inUse` «Alevín A (2)»; E-077 → «Alevín A (3)»; E-078 → «Alevín A (2)»; E-079 «Alevín A (2)» received with «Alevín A» and «Alevín A (2)» → «Alevín A (3)»; a received «Alevín A (2)» not in use → `free` «Alevín A (2)» (D100); E-080 «alevín a» in use → «Alevín A (2)», «Alevin A» not in use; E-081 a 40-character name → its first 36 characters and « (2)», 40 in all; E-097 a cut that ends in a space loses that space, so there is exactly one space before the bracket: the first 35 characters and « (2)», 39 in all (D113); E-098 the first free number is checked on the final, cut name: with the 36-character cut and « (2)» already taken, the new name is the cut and « (3)» (D114), and «…Fern (2)» is free even if «…Fernando (2)» exists; E-083 the same name twice → «Cadete B» then «Cadete B (2)»; a cut never splits a surrogate pair; the properties hold: the result is never longer than 40 code units, never the same as an existing name when `inUse`, and always the received name when `free`.
  - Scenarios (19): `src/domain/imported-team-name.test.ts`, `.boundaries.test.ts`, `.odd-data.test.ts`, `.brackets.test.ts` and `.properties.test.ts`. All unit or property.
    - Happy path:
      - **S1** · unit · RF-127 E-075: «Alevín A» with only «Cadete B» on the device is `free` «Alevín A»; with no teams, `free` too.
      - **S2** · unit · RF-127 E-076: with «Alevín A» on the device it is `inUse` and `newName` «Alevín A (2)».
      - **S3** · unit · RF-127 E-077 E-078: with «Alevín A» and «Alevín A (2)» the new name is «Alevín A (3)»; with «Alevín A» and «Alevín A (3)» but no (2) it is «Alevín A (2)» (the first free number).
      - **S4** · unit · RF-127 E-079: received «Alevín A (2)» with «Alevín A» and «Alevín A (2)» is `inUse` «Alevín A (3)», not «Alevín A (2) (2)»; with neither on the device it is `free` «Alevín A (2)» as received (D100); with only «Alevín A (2)» it is `inUse` «Alevín A (3)»; with only «Alevín A» it is `free` «Alevín A (2)».
      - **S5** · unit · RF-127 E-083: the same name three times in a row (each time with the earlier results in `existing`): «Cadete B» is `free`, then «Cadete B (2)», then «Cadete B (3)».
    - Boundaries:
      - **S6** · unit · RF-127 E-081: a 40-character name in use gives its first 36 characters and « (2)», 40 in all; a 36-character name in use gives the whole name and « (2)» (40, no cut); a 37-character name is cut to 36.
      - **S7** · unit · RF-127 E-097: a 40-character name whose character 36 is a space gives the first 35 characters and « (2)», 39 in all, with exactly one space before the bracket.
      - **S8** · unit · RF-127 E-098: with the 36-character cut and « (2)» already on the device the new name is the cut and « (3)»; a candidate «…Fern (2)» is free even though «…Fernando (2)» exists (the number is checked on the final, cut name).
      - **S9** · unit · RF-127 E-081: two-digit numbers take more room: with the 40-character name and its «(2)» to «(9)» all in use, the new name is the first 35 characters and « (10)» (40 in all); with «(2)» to «(99)» in use it is the first 34 and « (100)».
    - Outside the rules: not applicable.
    - Odd data:
      - **S10** · unit · RF-127 E-080: «alevín a» and «ALEVÍN A» in use make «Alevín A» `inUse` «Alevín A (2)»; «Alevin A» only is `free`; «Ñandú» and «ñandú» are the same, «É» and «E» are not; surrounding spaces count as the same name (`"  Alevín A  "` in use); an inner double space (`"Alevín  A"`) makes a different name.
      - **S11** · unit · RF-127: only a final « (n)» with n a whole number written without leading zeros is taken off: «Alevín A (02)», «Alevín A(2)», «Alevín A (x)», «Alevín A ()» and «Alevín A (2) » keep their whole name as the base; «Alevín A (2) (3)» has the base «Alevín A (2)»; a one-letter name gives «A (2)».
      - **S12** · unit · RF-127: a name of 20 emoji (40 units) in use is cut to 18 emoji at 36 units; with the cut at 35 units (the number 10 or more) the cut lands inside a pair and the half is dropped, so the result has no lone surrogate and is at most 40 units.
      - **S13** · unit · RF-127: the list `existing` may be unsorted and hold duplicates; the function neither reorders nor mutates it (a frozen array).
    - Sequences:
      - **S14** · property · RF-127: for any received name and list from the pool of Spanish names with 1–40 characters: the result is never longer than 40 units; when `inUse` the new name is the same as no existing name (`isSameTeamName`), ends in one space and a bracketed number from 2 and has no lone surrogate; when `free` the name is the received one and no existing name is the same; every smaller number than the chosen one gives a name already in use.
      - **S15** · property · RF-127 E-083: feeding each result back into `existing` and importing the same received name again 12 times gives 12 different names, all unique among themselves and with the numbers going 2, 3, 4…
      - **S16** · property · RF-127: `isSameTeamName` is reflexive, symmetric and unchanged by upper case and spaces at the ends, for names of the Spanish pool (the pool leaves out «ß» and the like, whose upper case is not a one-to-one mapping).
    - Interruptions: not applicable.
    - Mistakes:
      - **S17** · unit · RF-127 E-080: the candidate is compared the same way as the received name, ignoring case and spaces at the ends: with «Alevín A» and «ALEVÍN A (2)» on the device, the new name for «Alevín A» is «Alevín A (3)», not a name equal to the existing «ALEVÍN A (2)».
      - **S18** · check · none: full local Stryker run (rule 1), no surviving mutant in `imported-team-name.ts`, coverage 100 %, time recorded in the commit body.
      - **S19** · unit · RF-127 (Q2, accepted 2026-12-18): only « (2)» and above count as an added number: a received name «Alevín A (0)» or «Alevín A (1)» is an ordinary name and is not stripped to find the base name: with «Alevín A (1)» received and «Alevín A (1)» on the device it is `inUse` and `newName` «Alevín A (1) (2)»; with nothing in use it is `free` as received.
  - Pending: decisions the tests encode that the spec does not state: (1) the spaces at the end of the base are always removed, cut or not, so «Alevín A (2) » (a name the forms never save) in use gives «Alevín A (2) (2)», and two spaces left at the end of a cut are both removed (plan: «the spaces at its end removed»); (2) «n» is written with ASCII digits only: «(٢)», «(+2)», «(-2)» and «(2.5)» are not an added number; the bracket must follow exactly one space, so «(2)» alone and «Alevín A(2)» have no base to strip; (3) E-098's «…Fernando (2)» is a 44-character name that the forms never save: the test gives it to the function to show that the cut name, «…Fern (2)», is what is compared; (4) `isSameTeamName` uses `trim()` as in the plan (every kind of white space at the ends), the tests only use spaces; (5) a free name is returned as received, with no trimming (not tested: the forms save names without spaces at the ends); (6) the properties compare `importedTeamName` with a second, simple version of the rule written in `tests/support/imported-team-name-arbitraries.ts` (`candidateName`), and with fixed values in the unit tests; their «not vacuous» checks are ratios, valid with 100 or 1,000 runs. S18 (Stryker) is the Implementer's. Implementer (2026-12-19): the code is `isSameTeamName`, `ImportName` and `importedTeamName` as in the plan. The base is taken off with a regex for a final « (n)» (n from 2, ASCII digits, no leading zero) and the spaces at the end are removed with `trimEnd()` (every white space, decision 4); the cut drops a high surrogate left at the end of the slice, which is enough because a name received from `decodeTeamCode` has no lone surrogate. The first version (an anchored capture group and a two-sided surrogate test) left 5 surviving mutants, all equivalent (`^` before a greedy `[\s\S]*`, and the pair test seen from two sides); they were removed by simplifying the source, not the tests. S18: full local Stryker run (`STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, `ios/` and `android/` moved out) 12 min 28 s: `imported-team-name.ts` 100 % (22 killed, 8 timeout, 0 survived), global score 95.99 %, 27 survivors, the same classified ones; 459 suites, 5,936 tests, exit 0.

**Domain checkpoint:** a team turns into the text of one QR code and back into the same team; anything that is not a valid team of this app is refused whole; a newer version is recognised; a team that does not fit is `tooLarge`; a name in use gets the first free number, within 40 characters.

## US1 · Show a team as a QR code (P1)

- [x] **T007** · State: the code of a team for the share screen, read at the moment it is shown (RF-113, RF-114, RF-116, E-067, E-072, E-093, E-094)
  - Layer and files: state · `src/state/team-share.ts` (new: `TeamShareView`, the read), `src/state/squad-store.ts` (`shareTeam` in the type and the store), tests `src/state/squad-store.share.test.ts`, `squad-store.share.boundaries.test.ts`, `squad-store.share.sequences.test.ts` and `squad-store.share.failures.test.ts` (new; split because of the 250-line limit), and `tests/support/team-share-fixtures.ts` (new, no test calls).
  - Done when: `shareTeam(id)` reads the team and every player (deactivated ones included) from the database and returns `code` with the team's name and `encodeTeamCode`'s text (E-067); a player added afterwards is in the next call's text (E-072); a team that does not fit returns `tooLarge` (E-093); a team with no players and no category returns `code` (E-094); an unknown team or a read that throws returns `notFound`; nothing is written and the store's state does not change (a spy on every repository write shows no call; RF-113).
  - Scenarios (14): `src/state/squad-store.share.test.ts`, `.boundaries.test.ts`, `.sequences.test.ts` and `.failures.test.ts`, all `state` (the real store on the real in-memory database; the domain is not mocked, the text is read back with `decodeTeamCode`).
    - Happy path:
      - **S1** · state · RF-113 RF-114 E-067: «Alevín A», «2014», format 6, 10 active players and Luis «00» deactivated: `shareTeam(id)` is `code` with the name «Alevín A», and its text decodes to the same team with 11 players, Luis inactive, in the database order.
      - **S2** · state · RF-113 E-072: after the first call, Bea «12» is added; the next call's text decodes with Bea, and the text returned before did not have her.
      - **S3** · state · RF-114 E-094: a team with no players and no category is a `code` that decodes to `players: []` and `category: null`.
      - **S4** · state · RF-114 E-070: a team with 3 saved matches (names of the sides, notes) gives a text that holds none of those strings and decodes to the same team as one with no matches.
    - Boundaries:
      - **S5** · state · RF-116 E-092 E-093: 20 players of the D86 absolute worst, a `code` of 2,030 bytes; 24 such players, `tooLarge` with the team's name; a team tuned to exactly 2,331 bytes is a `code` and one of 2,332 is `tooLarge`.
    - Outside the rules:
      - **S6** · state · RF-125 E-074: two active players numbered 7 are shared as they are.
    - Odd data:
      - **S7** · state · RF-114: a team and players with `"`, `\`, accents and an emoji in their names, saved in the database, come back letter for letter after decoding.
      - **S8** · state · RF-113: an unknown ID (999), 0, -1, 1.5 and `NaN`, and the ID of a team deleted after the store loaded, are `notFound`, never an exception.
    - Sequences:
      - **S9** · state · RF-113 E-072: rename the team, change its default format, deactivate Ana, reactivate her and delete Luis: each time the next `shareTeam` shows the change (name, format 8, Ana `0` then `1`, Luis gone) and none of them needs a new store.
      - **S10** · state · RF-113: two calls with no change in between give the same text.
    - Interruptions:
      - **S11** · state · RF-113 RF-130: a new store on the same database (the app opened again) gives the same text; `shareTeam` saved nothing that a new process could read.
    - Mistakes:
      - **S12** · state · RF-113: showing a code writes nothing: a spy on every repository write function shows no call, a dump of every table is the same before and after, and the store's state (`teams`, the open team, `importFailure`) is deeply equal before and after.
      - **S13** · state · RF-113 (rule 2 of `tasks.md`): `getTeam` throws, then `listPlayers` throws: each is `notFound`, nothing is logged, the state does not change, and the next call (read working again) is a `code`.
      - **S14** · check · none: `team-share.ts` imports no `react-native` and no `src/ui`; `squad-store.ts` stays under 250 lines and only gets the wiring of `shareTeam`.
  - Pending: decisions the tests encode that the spec does not state: (1) the text and the order of the players are those of the database (`listPlayers`, by ID), not the store's sorted list, as S1 says: the tests add the players in an order that is not the numbers' order; (2) S9's «delete Luis» is a SQL `DELETE` in the test, because the app has no way to delete a player (spec 001 only deactivates); it checks that the code is read from the database each time; (3) a team whose category is saved as an empty text is shared as no category (a test), and a `tooLarge` view carries exactly `kind` and `name`, no text; (4) every id that is not a saved team (999, 0, -1, 1.5, `NaN`, `Infinity`, 2^60, and a deleted team) is `notFound` and never throws; (5) a failing read is shown as `notFound` with nothing logged (the console is spied) and no state change, as the plan says for `openTeam`; (6) S12's «every repository write function» is read from the files `src/data/*-repository.ts`: every exported function not starting with `list`, `get`, `load` or `count` is spied, so `createTeamWithPlayers` of T011 is watched when it exists (a control test shows that the spy and the dump see a real write); the store's state is compared as a whole (`toBe` and a copy), so `importFailure` of T012 is included once it exists, and no test names it now; (7) the fast-check property saves a valid team through the repositories and compares the view with the reference text of `tests/support/team-code-arbitraries.ts` (JSON and zlib, not `encodeTeamCode`) and 2,331 bytes; it runs 1,000 or 100 times alike; (8) S14 (imports and line count) is the Implementer's check; no static test was added because neither `tasks.md` nor `plan.md` ask for one. **Implementer:** S14 checked by hand: `src/state/team-share.ts` imports no `react-native` and nothing from `src/ui` (only `@/data/*` and `@/domain/*`), and `squad-store.ts` went from 187 to 192 lines, only the type, two imports and the one-line wiring. Decisions: `readTeamShare(db, teamId)` is the read and `shareTeam: (id) => readTeamShare(db, id)` the wiring; it reads the team and `listPlayers` (database order, deactivated included) at the call, maps a category saved as an empty text to `null`, and treats an unsaved id, a format outside 4, 6, 8 and any throwing read as `notFound` with nothing logged. Verify: `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` green, exit 0, 795 s (mutation score 95.99; the first run failed on the dangling `ios/Pods` symlink, so `ios/` and `android/` were moved aside for the second run and put back).

- [x] **T008** · Config: `qrcode-generator` and `react-native-svg` installed, `jsqr` for tests, imports limited to `src/ui/`, new development builds (RF-113, RF-117)
  - Layer and files: config · `package.json`, `package-lock.json` (`npx expo install qrcode-generator react-native-svg` and `npx expo install jsqr -- --save-dev`), `eslint.config.js` (the package rule of ADR-010: `qrcode-generator` and `react-native-svg` disallowed from `app` and `state`, as `expo-sqlite` is from `app` and `ui`), tests `tests/scripts/qr-packages.source.test.ts` (new: which files import the three packages, and what they import) and `tests/scripts/qr-packages.eslint.test.ts` (new: the ESLint rule on virtual files, S8), the rule the first one checks in `tests/support/qr-packages-rule.ts` (new), `review.md` (the versions installed, `npm audit` and OSV-Scanner output, and `npm view <package> scripts` showing no install scripts for `qrcode-generator` and `jsqr`).
  - Done when: the versions are those of `plan.md`, "New dependencies", or the ones Expo picks, recorded; `npx expo-doctor@1.21.6` passes (if its package check warns about the two pure JavaScript packages, they are excluded from that check in `package.json` and the change goes to "Deviations"); the source test fails if any file outside `src/ui/` imports `qrcode-generator` or `react-native-svg`, if anything but `Svg`, `Path` and `Rect` is imported from `react-native-svg`, or if `jsqr` is imported outside `tests/` and test files; `npm run ios` and `npm run android` build and open the app as before; `verify.sh` is green.
  - Scenarios (10): configuration task. The tests are `tests/scripts/qr-packages.source.test.ts` (`static`, fed with the real repository and with small fixture sources) and ESLint run on virtual files; the rest are checks and one device build.
    - Happy path:
      - **S1** · check · RF-113 RF-117: `package.json` lists `qrcode-generator` and `react-native-svg` in `dependencies` and `jsqr` only in `devDependencies`, at the versions of `plan.md` «New dependencies» or those Expo picks (recorded in `review.md`); `npm view qrcode-generator scripts` and `npm view jsqr scripts` show no `preinstall`, `install` or `postinstall`; `npm audit` and OSV-Scanner output is in `review.md`.
      - **S2** · static · RF-113 RF-117: on the real repository, `qrcode-generator` and `react-native-svg` are imported only from files under `src/ui/`, `react-native-svg` gives only `Svg`, `Path` and `Rect`, and `jsqr` is imported only from `tests/` and test files.
      - **S3** · check · none: `npx expo-doctor@1.21.6` passes (if its package check warns about the two pure JavaScript packages, they are excluded in `package.json` and the change is in «Deviations»); `verify.sh` is green.
    - Boundaries:
      - **S4** · static · RF-117: with fixture sources, a file in `src/ui/` that imports `{ Svg, Path, Rect }` passes; `{ Svg, Circle }` fails and names `Circle`; `{ SvgUri }`, `{ SvgCssUri }` and `{ SvgFromUri }` fail even inside `src/ui/`.
      - **S5** · static · RF-117: `qrcode-generator` imported from `src/app/`, `src/state/`, `src/domain/` or `src/data/` fails with that file's name; a type-only import of `react-native-svg` from `src/app/` fails too.
    - Outside the rules: not applicable.
    - Odd data:
      - **S6** · static · RF-117: odd import forms are caught: `import * as S from "react-native-svg"`, `import "react-native-svg"`, `export { Svg } from "react-native-svg"`, `require("qrcode-generator")`, `await import("jsqr")` in `src/`, and the subpath `react-native-svg/css`.
      - **S7** · static · RF-117: `jsqr` is allowed in `tests/support/qr-reading.ts` and in any `*.test.ts` or `*.test.tsx`, also under `src/`, and fails in `src/ui/qr-matrix.ts`.
    - Sequences:
      - **S8** · check · RF-117: ESLint run on virtual files (`lintText`): `src/state/x.ts` importing `qrcode-generator` and `src/app/x.tsx` importing `react-native-svg` each give the package-rule error that cites ADR-010; `src/ui/x.tsx` importing both gives none; the existing `expo-sqlite` rule still reports from `src/app/` and `src/ui/`.
    - Interruptions: not applicable.
    - Mistakes:
      - **S9** · check · none: the packages came from `npx expo install` (the lock has Expo's picks, `jsqr` is not in `npm audit --omit=dev`), and `ios/` and `android/` are not in `git status`.
      - **S10** · device · RF-113: `npm run ios` and `npm run android` build with the new native module (`react-native-svg`) and the app opens on the list of teams as before (a build and a look, no test code).
  - Pending: F-003-06 (`review.md`): OSV-Scanner failed on three medium advisories of `css-what` 6.2.2, which `react-native-svg` brings and the app does not use. Fernando approved an exception in `osv-scanner.toml` on 2026-12-20, until 2027-03-18; it expires then and must be re-checked before the release (no pre-release list of this spec has a place for expiring exceptions). Decisions the tests encode: (1) the source test also forbids `qrcode-generator` and `react-native-svg` in `tests/`, `scripts/` and `plugins/`, not only in `src/`; (2) test files under `src/ui/` follow the rules of `src/ui/`; (3) type-only imports count outside `src/ui/` and for `jsqr`. **Implementer**, cases no test pins: inside `src/ui/` type-only imports of the root of `react-native-svg` are allowed (`import type { SvgProps }`), a default import is not (only the three names), and any subpath fails; `jest.requireActual` and `require.resolve` are not counted as imports. `eslint.config.js` also adds `qrcode-generator` to `import/ignore`: its types say `export = qrcode`, which `import/no-named-as-default` reported as a warning on the default import in `src/ui/`. `npx expo-doctor@1.21.6` passes 20 of 20, so no package is excluded from its check and `plan.md` has no new deviation. `ios/` (Podfile.lock of 2026-12-13, older than the installed Expo packages: `pod install` failed) and `android/` were regenerated with `npx expo prebuild --clean` before the builds.

- [ ] **T009** · UI: the QR drawing: level M, UTF-8, one path, quiet zone, and read back in Jest (RF-113, RF-114, RF-116, E-067, E-092, E-093)
  - Layer and files: UI · `src/ui/qr-matrix.ts` (new: `QrModules`, `qrModules`, `qrPath`), `src/ui/team-qr-code.tsx` (new: `TeamQrCode`), tests `src/ui/qr-matrix.test.ts`, `src/ui/qr-matrix.round-trip.test.ts` and `src/ui/team-qr-code.test.tsx` (new), the module-to-image helper for jsQR in `tests/support/qr-reading.ts` (new; full local Stryker run). Before writing, the Implementer reads how `qrcode-generator` 2.0.4 turns text into bytes (rule 8) and writes it in the commit body.
  - Done when: the codes of the capacity fixtures (the usual team, D86 with ordinary names, the D86 absolute worst) are drawn and jsQR reads back exactly the same text, accents included (E-067, E-092); the real version and module count of each is measured and written in the commit body and `review.md`, and the capacity table of `plan.md` is corrected if they differ (the ordinary D86 team is expected at version 29, or 30: P-20); a text of 2,331 bytes is drawn and one of 2,332 is refused (`null`), so the library agrees with `QR_CODE_CAPACITY_BYTES` (E-093); `qrPath` draws exactly the dark modules (a test rebuilds the matrix from the path); `TeamQrCode` draws one `Svg` with a white `Rect` and one `Path` of `qrPath(modules, 4)`, `shapeRendering="crispEdges"`, `accessibilityRole="image"` and the label it is given; when `qrModules` is null it draws nothing and calls `onTooLarge` once.
  - Scenarios (17): `src/ui/qr-matrix.test.ts`, `qr-matrix.round-trip.test.ts` and `team-qr-code.test.tsx`, with `tests/support/qr-reading.ts` (modules to an image, read with jsQR; also reads the format bits). Expected bytes come from `Buffer`, never from `qrModules`.
    - Happy path:
      - **S1** · unit · RF-113: `qrModules("Alevín A")` is a square of side 17 + 4 × version (at least 21) and its three corner squares are the standard 7 × 7 finder pattern (dark ring, light ring, 3 × 3 dark core).
      - **S2** · unit · RF-114 E-067: the usual team (14 players, fixture of T004) drawn and read back by jsQR: the bytes (`binaryData`) equal `Buffer.from(text, "utf8")` and the string equals the text.
      - **S3** · unit · RF-116 E-092: the ordinary D86 team and the D86 absolute worst (2,030 bytes) read back exactly; the version and side of each is measured and written in the commit body and `review.md`, and the capacity table of `plan.md` is corrected if it differs (expected 38 and 169 for the worst, 29 or 30 for the ordinary one).
      - **S4** · unit · RF-114 E-067: a team with every Spanish accent, ñ, ü, ¿, ¡ and the capitals, and one with «€» and an emoji, read back letter for letter (a library that keeps only the low byte of each character reads «Ñúñez» wrong; this is the test that finds it).
      - **S5** · component · RF-113: `TeamQrCode` draws one `Svg` whose `viewBox` is `0 0 (n + 8) (n + 8)` with a white `Rect` over all of it and one black `Path` whose `d` is `qrPath(modules, 4)`, `shapeRendering="crispEdges"`, `accessibilityRole="image"`, the label given, and `size` as its width and height.
    - Boundaries:
      - **S6** · unit · RF-116 E-093: a text of 2,331 bytes is drawn and one of 2,332 is `null`, with ASCII and with two-byte letters; and, for generated texts of 2,300 to 2,360 bytes, `qrModules(text) !== null` exactly when `fitsInOneQrCode(text)`, so the library agrees with `QR_CODE_CAPACITY_BYTES`.
      - **S7** · unit · RF-116: level M and not Q: a text of 1,664 bytes (over level Q's 1,663 at version 40) is drawn and read back; the format bits of a drawn code give the level indicator of M, and 14 bytes draw 21 × 21 (version 1) while 15 bytes draw 25 × 25 (version 2) (the capacities 14 and 1,663 are from the ISO/IEC 18004 table, which `plan.md` says was not verified: the Test designer checks them against the standard or an independent encoder when writing the test, and records any difference).
      - **S8** · unit · RF-113: the quiet zone: every dark module of `qrPath(modules, 4)` is shifted by 4, so nothing is drawn before 4 or after n + 4; `qrPath(modules, 0)` starts at 0.
    - Outside the rules: not applicable.
    - Odd data:
      - **S9** · unit · RF-114: texts with a backslash, `"`, a line feed, `PLANPER:1:`, an emoji and «€» are read back exactly; two codes with the same text give equal matrices.
      - **S10** · unit · RF-113: degenerate matrices for `qrPath`: a 1 × 1 dark module, an all-light matrix (an empty path, no `NaN`) and an all-dark 5 × 5 are rebuilt exactly from their path.
      - **S11** · property · RF-113: for random square matrices up to 40 × 40 and a quiet zone of 0 to 8, rebuilding the matrix from the path gives exactly the dark modules and nothing else.
      - **S12** · component · RF-116 E-093: a text of 2,332 bytes draws nothing (no image) and calls `onTooLarge` once; `size` 0 renders without error.
    - Sequences:
      - **S13** · component · RF-113 RF-116: re-rendering with the same text and another size keeps the same `d`; another text gives its own `d`; a fitting text, then a too-large one (draws nothing, `onTooLarge` once), then a fitting one again draws again (no stale result).
      - **S14** · component · RF-116 (rule 3): `onTooLarge` is called from an effect, after the render: a parent that sets state in it causes no «Cannot update a component while rendering» warning (a `console.error` spy stays silent), and re-rendering with the same too-large text does not call it again.
    - Interruptions: not applicable.
    - Mistakes:
      - **S15** · unit · RF-113: `qrModules` is deterministic and returns a new matrix each call: changing the first one does not change the second.
      - **S16** · source · RF-117: `qr-matrix.ts` imports only `qrcode-generator` and types; `team-qr-code.tsx` takes only `Svg`, `Path` and `Rect` from `react-native-svg`, imports no function of `src/domain/`, and has no timer.
      - **S17** · check · none: `tests/support/` changed, so the full local Stryker run is done; `verify.sh` is green and the real versions and module counts are in the commit body and `review.md`.
  - Pending:

- [ ] **T010** · App: «Compartir equipo» on the team's screen and the share screen (RF-113, RF-115, RF-116, RF-117, RF-129, E-067, E-068, E-072, E-093, E-094, E-095)
  - Layer and files: app and UI · `src/app/teams/[teamId]/share.tsx` (new route), `src/app/teams/[teamId]/index.tsx` («Compartir equipo» under the two actions; rule 5), `src/app/_layout.tsx` (title of the route), `src/i18n/es.json` (`team.share`, `share.hint`, `share.codeLabel`, `share.tooLarge`, `share.close`), tests `tests/app/team-share.test.tsx`, `tests/app/team-share.layout.test.tsx` and `tests/app/team-share.source.test.ts` (new).
  - Done when: the team screen shows «Compartir equipo», which opens the share screen titled «Compartir equipo»; it shows the team's code (the text of `shareTeam`, read on focus) as large as the space allows, labelled «Código QR del equipo Alevín A» for screen readers, with no «» around the name (answer 9), with `share.hint` and the button «Cerrar» (E-067, answer 8); «Cerrar», `router.back()` and Android Back (the back handler double of spec 002) return to the team screen, which is unchanged, as is the database (RF-113, RF-115); opening it again after adding Bea shows a code with Bea (E-072); a team with no players and no category shows its code (E-094); a team too large shows `share.tooLarge` and no code (E-093); the screen is rendered at the four sizes of rule 4 with the code, the hint and the button (RF-129, E-068); no timer closes it (fake timers, 10 minutes: still shown, E-095); the source test finds no `expo-keep-awake`, `expo-brightness` or `expo-screen-capture`, and no write call in the route (RF-115, RF-117).
  - Scenarios (18): `tests/app/team-share.test.tsx`, `team-share.layout.test.tsx` and `team-share.source.test.ts`, all through `renderRouter` with the real stores and the in-memory database (`screen`), and the back handler double of spec 002.
    - Happy path:
      - **S1** · screen · RF-113 E-067: «Alevín A» (10 active players, Luis «00» deactivated): the team screen shows «Compartir equipo» under «Nuevo partido» and «Nuevo jugador», which keep their places; pressing it opens a screen titled «Compartir equipo».
      - **S2** · screen · RF-113 RF-114 E-067: the share screen has one image labelled exactly «Código QR del equipo Alevín A» (no «»), whose text decodes to the team with 11 players and Luis inactive; under it the hint «Abre “Importar equipo” en el otro dispositivo y apunta la cámara a este código.» and the button «Cerrar».
      - **S3** · screen · RF-113 RF-115: «Cerrar» goes back to the team screen, unchanged (players, matches); a dump of every table is the same before and after; no `fetch` was called.
      - **S4** · screen · RF-115: the header back button (`router.back()`) and Android Back (the double) also return to the team screen.
      - **S5** · screen · RF-113 E-072: after closing, Bea «12» is added with the form and the code is opened again: it decodes with Bea; the first one did not have her.
      - **S6** · screen · RF-114 E-094: a team with no players and no category shows its code (decodes to no players and no category), the hint and «Cerrar».
    - Boundaries:
      - **S7** · screen · RF-116 E-093: a team of 24 worst-case players shows «Este equipo tiene demasiados datos para un solo código.» and no image; the same when the state says `code` but `qrModules` returns `null` (spy on the library): the message, never a blank screen.
      - **S8** · screen · RF-116 E-092: the D86 absolute worst (2,030 bytes) and a team tuned to exactly 2,331 bytes show the code; one of 2,332 bytes shows the message.
      - **S9** · screen · RF-115 RF-129 E-068 (rule 4): at 375 × 667, 667 × 375, 1024 × 768 and 768 × 1024 the code, the hint and «Cerrar» are there; when the area for the code gets its `onLayout`, the code's `size` is the shorter side of that area and never more; the hint and button are under the code in portrait (a column) and beside it in landscape (a row).
      - **S10** · screen · RF-115 RF-129: a second layout (the device turned from 375 × 667 to 667 × 375) changes the `size` and the arrangement; a layout of zero size draws no code and does not crash.
    - Outside the rules: not applicable.
    - Odd data:
      - **S11** · screen · RF-113: a team named «Niños & "Cía" <A/B>» is labelled «Código QR del equipo Niños & "Cía" <A/B>» (i18next does not escape it), and a name such as «{{count}}» or «$t(share.close)» is written literally; a 40-character name works.
      - **S12** · screen · RF-113: `/teams/999/share`, `/teams/abc/share` and `/teams/-1/share` show the same `NotFound` as the team screen, with no code; a read that throws (a spy on `listPlayers`) shows it too.
    - Sequences:
      - **S13** · screen · RF-113 (rule 3): `shareTeam` is called once per visit, on focus, and not again on a re-render or a rotation; no «Cannot update a component while rendering» warning appears.
      - **S14** · screen · RF-113 E-072: share, «Cerrar», «Editar» and rename the team to «Alevín B», share again: the label and the decoded name say «Alevín B».
    - Interruptions:
      - **S15** · screen · RF-115 E-095: fake timers advanced 10 minutes, and an `AppState` change to background and back, leave the code, the hint and «Cerrar» as they were: nothing closes it and nothing navigates.
    - Mistakes:
      - **S16** · screen · RF-115: «Cerrar» pressed twice in a row goes back once (the coach ends on the team screen, not on the list of teams); «Compartir equipo» pressed twice in a row opens one share screen (Back once returns to the team).
      - **S17** · source · RF-115 RF-117: `src/` and `package.json` have no `expo-keep-awake`, `expo-brightness`, `expo-screen-capture`, `expo-sharing` or `Share.share`; `share.tsx` imports no repository and calls no store action except `shareTeam`, so it has no write call; texts only through `team.share`, `share.hint`, `share.codeLabel`, `share.tooLarge` and `share.close`.
      - **S18** · check · none: `es.json` gains exactly those five keys, the `_layout.tsx` title of the route is `team.share`, `teams/[teamId]/index.tsx` stays under 250 lines (or `TeamActions` moved to `src/ui/team-actions.tsx`), and `verify.sh` is green.
  - Pending:

**US1 checkpoint:** from a team's screen, «Compartir equipo» shows the whole team, deactivated players included and no match, as one large QR code that a QR reader reads back word for word; it stays until the coach closes it; a team that does not fit shows the warning instead; nothing changes on the device.

## US2 · Import a team from another device (P1)

- [ ] **T011** · Data: a team and all its players saved in one transaction (RF-124, RF-126, E-067, E-073, E-090)
  - Layer and files: data · `src/data/team-import-repository.ts` (new: `ImportedTeamValues`, `createTeamWithPlayers`; the name is not `importTeam`, which is the squad store's action, P-22), tests `src/data/team-import-repository.test.ts` and `src/data/team-import-repository.failures.test.ts` (new), on the real in-memory database of `tests/support/`.
  - Done when: `createTeamWithPlayers` creates one team with the given name, category and default format and one player per entry, with name, number and active state as given (E-067, E-073: Ana 7 and Luis 00 deactivated stay deactivated), and returns the team row; with no players it creates only the team; it never changes another team (one with the same name included); a throw on the players' insert leaves no team and no player in the database (E-090); a default format outside 4, 6 and 8 throws from the check constraint and leaves nothing; only Drizzle with parameters.
  - Scenarios (12): `src/data/team-import-repository.test.ts` and `team-import-repository.failures.test.ts`, all `data`, on the real in-memory database of `tests/support/`.
    - Happy path:
      - **S1** · data · RF-124 RF-126 E-067: `createTeamWithPlayers` with «Alevín A», «2014», 6 and 11 players returns the team row (id, name, category, default format) and the database holds that one team and 11 players with the given name, number and active state, all with that team's ID.
      - **S2** · data · RF-124 E-073: Ana «7» and Luis «00», both inactive, stay inactive and Juan stays active; `listPlayers` gives them as RF-016 sorts them.
      - **S3** · data · RF-124 E-094: with no players only the team is created (no player row); a null category is stored as NULL.
    - Boundaries:
      - **S4** · data · RF-124: default format 4, 6 and 8 are each saved; a 40-character name and category; numbers «0», «00» and «99»; and 200 players, about what a code of 2,953 bytes can hold, saved in one call.
    - Outside the rules:
      - **S5** · data · RF-124 RF-125: two active players «7», two players with the same name, and a team with the same name as an existing one are all saved; the existing team and its players are identical afterwards (a dump compared).
    - Odd data:
      - **S6** · data · RF-124: names with a quote, `'); DROP TABLE teams;--`, a backslash, an emoji, accents and a line feed are stored and read back as given; every table is still there. A lone surrogate is not tested here: SQLite stores it as U+FFFD, and the domain refuses it before it can arrive (T005 S13).
    - Sequences:
      - **S7** · data · RF-124 E-083: the same values imported twice give two teams with different IDs and 22 player rows, none shared; a player added to the second is not in the first.
      - **S8** · data · RF-124: the new team works with the other repositories (`getTeam`, `listPlayers`), and deleting it removes only its own players.
    - Interruptions:
      - **S9** · data · RF-126 E-090: a failure halfway: a trigger that aborts the insert of a player named «boom», placed 11th, leaves no team and no player (the counts are as before) and the call throws; an import made right after works (no open transaction, IDs go on).
    - Mistakes:
      - **S10** · data · RF-126: a default format outside 4, 6 and 8 (5, 0 and 12, by cast) throws from `teams_default_format_check` and leaves no team and no player.
      - **S11** · data · RF-126: the throw of the team insert (a trigger on `teams`) leaves nothing and reaches the caller, who sees the exception, not a swallowed result.
      - **S12** · source · RF-126: the repository uses only Drizzle with parameters (no `sql.raw`, no values joined into text), no `console`, imports only types from `src/domain/`, none of `src/state`, `src/ui` or `src/app`, and does not change the `players` array it is given (frozen).
  - Pending:

- [ ] **T012** · State: the squad store's `importTeam`: read first, write in one transaction, the list in order; the import failure for the list (RF-124, RF-126, E-067, E-071, E-083, E-090, E-099)
  - Layer and files: state · `src/state/squad-team-import.ts` (new: `ImportResult`, `ImportFailure`, the action), `src/state/squad-store.ts` (`importTeam`, `importFailure`, `markImportFailure` and `clearImportFailure` in the type and the store), tests `src/state/squad-store.import.test.ts` and `src/state/squad-store.import.failures.test.ts` (new).
  - Done when: `importTeam(team, name)` reads the sorted list first, saves through `createTeamWithPlayers`, and puts the new team into `teams` in its place by name (RF-126); it returns `saved` with the new ID; a new store on the same database reads the team and its players (E-067); importing the same team twice gives two teams (E-083); with two databases (two devices), a change of a player on one does not change the other (E-071); a throwing read or write returns `saveFailed` and leaves memory and disk as they were (E-090); `importFailure` starts `null`, `markImportFailure("saveFailed")` and `markImportFailure("readFailed")` set it to that value (E-090, E-099, R1), `clearImportFailure()` sets it back to `null`, and none of them writes to the database; `squad-store.ts` stays under 250 lines.
  - Scenarios (15): `src/state/squad-store.import.test.ts` and `squad-store.import.failures.test.ts`, all `state`, on the real in-memory database (two of them for the two-device scenario).
    - Happy path:
      - **S1** · state · RF-126 E-067: `importTeam(team, "Alevín A")` with «Cadete B» and «Zaragoza» on the device returns `saved` with the new ID; `teams` has it first, before «Cadete B» and «Zaragoza», in Spanish order (`compareTeams`); a new store on the same database reads the team and its 11 players, Luis inactive, and `openTeam` lists them as RF-016 sorts them whatever order the code had.
      - **S2** · state · RF-124 E-083: importing the same team twice gives two teams with different IDs.
      - **S3** · state · RF-124 E-071: with two databases (two devices), a change of Juan's number on one and the deactivation of Ana on the other do not reach each other.
      - **S4** · state · RF-124 RF-127: the name argument is the one saved, not the team's own: `importTeam(team, "Alevín A (2)")` stores «Alevín A (2)» and the list puts it after «Alevín A».
    - Boundaries:
      - **S5** · state · RF-126: the place in the list by name: before every team, after every team, between two, and an accented name («Álvaro») as the Spanish collation sorts it; into an empty list.
      - **S6** · state · RF-124: a team with no players, a null category, a 40-character name and 200 players are saved.
    - Outside the rules:
      - **S7** · state · RF-125 E-074: two active players numbered 7 are saved as they are.
    - Odd data:
      - **S8** · state · RF-124: the `team` argument is frozen and is not changed; names with emoji and accents come back the same.
    - Sequences:
      - **S9** · state · RF-113 RF-124 RF-126: after the import, `shareTeam(newId)` gives the same text as `encodeTeamCode` of the received team (a round trip at the state level); renaming the new team re-sorts the list; deleting it removes only its players.
      - **S10** · state · RF-126: one import notifies subscribers once (one new `teams`), not once per player.
    - Interruptions:
      - **S11** · state · RF-126 RF-130: a new store on the same database sees the imported team and a `null` `importFailure`: the failure is never saved.
    - Mistakes:
      - **S12** · state · RF-126 E-090 (rule 2): the read of the sorted list throws: `saveFailed`; `createTeamWithPlayers` was not called (spy), `teams` and the database are as before.
      - **S13** · state · RF-126 E-090 (rule 2): the write throws (a trigger): `saveFailed`; memory and disk are as before; a retry with the write working returns `saved`.
      - **S14** · state · RF-126 E-090 E-099 R1: `importFailure` starts `null`; `markImportFailure("saveFailed")` and `markImportFailure("readFailed")` set each value, the second replacing the first; `clearImportFailure()` sets `null` and, called when it already is `null`, gives no notification; none of the three writes (spies, dump); `importTeam` returning `saveFailed` does not set it itself (the session does).
      - **S15** · check · none: `squad-store.ts` stays under 250 lines and only wires the five names; the logic is in `squad-team-import.ts`; ESLint's limits pass.
  - Pending:

- [ ] **T013** · State: the import session: one reading per code, the summary or the name question, confirm and cancel, the messages, a failure (RF-118, RF-120, RF-121, RF-122, RF-123, RF-124, RF-125, RF-126, RF-127, RF-128, E-074, E-075, E-076, E-082, E-083, E-084, E-086, E-089, E-090, E-099)
  - Layer and files: state · `src/state/team-import-store.ts` (new: `ImportMessage`, `ImportStep`, `TeamImportState`, `TeamImportStore`, `createTeamImport`), `src/state/app-stores.ts` (`newTeamImport`), tests `src/state/team-import-store.test.ts`, `src/state/team-import-store.questions.test.ts`, `src/state/team-import-store.failures.test.ts` and `src/state/team-import-store.sequences.test.ts` (new).
  - Done when: a new store is `reading` with no message; `codeRead` of a web address or a damaged code stays `reading` with `notATeam` (E-084); of a version 2 code stays `reading` with `newerVersion` (E-086, answer 2); the message stays while codes that cannot be imported are read (a second web address keeps `notATeam`, a version 2 code after it changes it to `newerVersion`), fake timers advanced 10 minutes change nothing, and only a code that can be imported clears it, by leaving `reading` (R2, D128); of a valid code with a free name gives `summary` with the name and the number of every player, deactivated ones included (E-075, E-089, answer 6); with the name in use gives `nameInUse` with the received and the new name and no summary (E-076); while not `reading`, `codeRead` does nothing (D108: the same code read again with a question open creates nothing); `confirm` saves once (a second `confirm` does nothing) and gives `saved` with the ID, a team with two active players numbered 7 included (E-074); `cancel` in `summary` and in `nameInUse` gives `cancelled` and writes nothing (E-082, E-089, answer 1); a save that fails, the read before the write included (E-090, D115), gives `failed` and sets the squad store's `importFailure` to `saveFailed`; a read of the list of teams that throws in `codeRead` (E-099, D116) gives `failed` and sets it to `readFailed` (R1); neither writes anything, and a `codeRead` after `failed` does nothing, the same code included; reading the same code again after saving, with a new store, gives `nameInUse` «Cadete B (2)» (E-083); a store that is dropped without `confirm` leaves the database as it was (RF-120).
  - Scenarios (23): `src/state/team-import-store.test.ts`, `.questions.test.ts`, `.failures.test.ts` and `.sequences.test.ts`, all `state` or `property`, with real stores, the real domain and the in-memory database; codes are made with `encodeTeamCode` and by hand.
    - Happy path:
      - **S1** · state · RF-118: a new store is `reading` with no message; two calls of `newTeamImport()` give two stores that do not affect each other.
      - **S2** · state · RF-123 E-075 E-089: the code of «Alevín A» (10 active, Luis inactive) with «Cadete B» on the device gives `summary` with the name «Alevín A» and `playerCount` 11; the step holds only `kind`, `name` and `playerCount` (the team stays inside the store).
      - **S3** · state · RF-124 RF-126 E-067: `confirm()` gives `saved` with the new ID; `teams` has the team; a new store on the same database reads it with its 11 players.
      - **S4** · state · RF-127 E-076: with «Alevín A» on the device the step is `nameInUse` with the name and the new name «Alevín A (2)», and the steps recorded with `subscribe` never include `summary`; `confirm()` saves, both teams exist and the old one is unchanged.
      - **S5** · state · RF-123 RF-128 E-082 E-089: `cancel()` in `summary` and in `nameInUse` gives `cancelled`, writes nothing and leaves `teams` as it was.
    - Boundaries:
      - **S6** · state · RF-123 E-089: a team with no players is a summary with 0, one player with 1, 200 players with 200; deactivated players are counted.
      - **S7** · state · RF-126: `confirm()` twice (the second in the same tick, a third after `saved`) saves one team and keeps the same ID; `cancel()` after `saved` changes nothing; `confirm()` after `cancelled` writes nothing.
      - **S8** · state · RF-118 D108: `codeRead` while a question is open does nothing, the same code or another valid one: the step is the same and the list of teams is not read again.
    - Outside the rules:
      - **S9** · state · RF-125 E-074: a team with two active players numbered 7 reaches `summary` and is saved; the state raises no warning of its own.
    - Odd data:
      - **S10** · state · RF-121 E-084 E-085: a web address, `""`, a damaged code and a code with the number «07» leave the step `reading` with `notATeam`, write nothing and do not read the list of teams (spy).
      - **S11** · state · RF-122 E-086: a version 2 code leaves `reading` with `newerVersion`.
      - **S12** · state · RF-121 RF-122 D128: the message stays while codes that cannot be imported are read: a second web address keeps `notATeam`, a version 2 code after it changes it to `newerVersion`, a web address after that to `notATeam`; fake timers advanced 10 minutes change nothing; only a code that can be imported clears it, by leaving `reading`.
      - **S13** · state · RF-121: a text of 1 MB, one with NUL characters, one of spaces only and one of emoji give `notATeam` and no exception.
    - Sequences:
      - **S14** · state · RF-121 RF-123 D128: a code that is not a team, then a valid one with a free name: `summary` (it has no message); `cancel()` gives `cancelled`.
      - **S15** · state · RF-124 RF-127 E-083: save «Cadete B»; with a new store the same code gives `nameInUse` «Cadete B (2)»; after that import a third store gives «Cadete B (3)».
      - **S16** · state · RF-118 D108: the same code read twice in the same tick gives one `summary` and one read of the list of teams (spy count 1).
      - **S17** · property · RF-120 RF-126: for any random sequence of `codeRead` (a valid code with a free name, one in use, a web address, version 2, damaged, empty), `confirm` and `cancel`, at most one team is created and only after a `confirm` made in `summary` or `nameInUse`; `saved`, `cancelled` and `failed` are final; a message exists only in `reading`.
    - Interruptions:
      - **S18** · state · RF-120 RF-130: a store dropped in `summary` or in `nameInUse` without `confirm` leaves the database as it was (a dump compared); a new `newTeamImport()` is `reading` and remembers nothing.
    - Mistakes:
      - **S19** · state · RF-126 E-090 D115: the write throws on `confirm()`: `failed`, `importFailure` is `saveFailed`, memory and disk are as before, and a later `codeRead` of the same code, and `confirm()`, do nothing.
      - **S20** · state · RF-126 E-090 D115: the read before the write, inside `importTeam`, throws on `confirm()`: `failed` with `saveFailed` (not `readFailed`), nothing written.
      - **S21** · state · RF-126 E-099 D116 R1: `listTeams` throws in `codeRead` of a valid code: `failed`, `importFailure` is `readFailed`, nothing is written, and the same code read again does nothing.
      - **S22** · state · RF-118: actions in the wrong step do nothing: `confirm()` and `cancel()` in `reading` leave `reading` and its message as they were; `codeRead` after `saved`, `cancelled` and `failed`.
      - **S23** · source · RF-118 RF-121: `team-import-store.ts` imports no `react-native`, `src/ui` or `src/app`, has no `setTimeout`, `setInterval` or `console`, and no step or state field holds the text read: `JSON.stringify` of every step after reading does not contain the code's text.
  - Pending:

- [ ] **T014** · Config: `expo-camera` with the iOS permission text and no microphone, `RECORD_AUDIO` blocked, imports limited, new development builds (RF-117, RF-118, RF-119, E-069)
  - Layer and files: config · `package.json`, `package-lock.json` (`npx expo install expo-camera`), `eslint.config.js` (`expo-camera` joins the package rule of T008), `app.json` (the `expo-camera` plugin entry of `plan.md`, "Native configuration"; `android.permission.RECORD_AUDIO` in `android.blockedPermissions`), tests `tests/plugins/camera-permission.test.ts` and `tests/plugins/camera-permissions-android.test.ts` (new), the existing `tests/plugins/blocked-permissions*.test.ts` and `tests/plugins/blocked-permissions-project.ts` (the always-blocked list gains `RECORD_AUDIO`), `tests/scripts/qr-packages.source.test.ts` (adds `expo-camera`: only from `src/ui/`, only `CameraView`, `useCameraPermissions` and types, and none of `takePictureAsync`, `recordAsync`, `scanFromURLAsync`, `launchScanner`, `scanDocumentAsync` in `src/`), `review.md` (version installed, `npm audit`, OSV-Scanner).
  - Done when: `app.json` has the entry with the permission text word for word as the spec's table (the test writes it once); applying the plugins gives `NSCameraUsageDescription` with that text and no `NSMicrophoneUsageDescription`, and an Android manifest with `CAMERA` and no `RECORD_AUDIO`, which is also marked `tools:node="remove"` from `android.blockedPermissions`; the production config still blocks `INTERNET`, with the camera plugin in place, and the development config does not (E-069); the source test fails on any import of `expo-camera` outside `src/ui/` and on any of the five calls; `npm audit`, OSV-Scanner and Expo Doctor pass; `npm run ios` and `npm run android` build and open the app; `verify.sh` is green.
  - Scenarios (13): `tests/plugins/camera-permission.test.ts` and `camera-permissions-android.test.ts` (`plugin`: the plugins applied to a temporary project with `compileModsAsync`, as the tests of `with-backup-exclusion`), the updated `blocked-permissions*` tests, `tests/scripts/qr-packages.source.test.ts` (`static`) and checks.
    - Happy path:
      - **S1** · static · RF-118 RF-119: `app.json` has the `expo-camera` entry exactly once, with `cameraPermission` word for word «La cámara solo se usa para leer el código de un equipo compartido desde otro dispositivo.» (the test writes that text once, from the spec's table), `microphonePermission: false` and `recordAudioAndroid: false`, and `android.blockedPermissions` has `android.permission.RECORD_AUDIO`.
      - **S2** · plugin · RF-119: on the iOS project, `Info.plist` has `NSCameraUsageDescription` equal to that text, accents intact («cámara», «código»), and no `NSMicrophoneUsageDescription`.
      - **S3** · plugin · RF-117 RF-119: the Android manifest has `android.permission.CAMERA` as a permission and no `RECORD_AUDIO` as a permission; `RECORD_AUDIO` appears only as a `tools:node="remove"` entry from `blockedPermissions`.
      - **S4** · plugin · RF-117 E-069: with `APP_VARIANT=production` and the camera plugin in place, `INTERNET` is still removed by `tools:node="remove"`; with the development config it is not.
    - Boundaries:
      - **S5** · plugin · RF-119: the camera plugin alone with `recordAudioAndroid: false` adds `CAMERA` and not `RECORD_AUDIO`; with the option left at its default (a control inside the test) it does add `RECORD_AUDIO`, which shows the test would notice the option going missing.
      - **S6** · plugin · RF-117: the always-blocked list is `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` and `RECORD_AUDIO`, plus `INTERNET` only in production: the existing exact-list tests change to that list and fail first on the old one.
    - Outside the rules: not applicable.
    - Odd data:
      - **S7** · plugin · E-069: other `APP_VARIANT` values (empty, `staging`, `Production`) behave as the existing tests say for a non-production build: `INTERNET` stays; nothing new depends on them.
    - Sequences:
      - **S8** · plugin · RF-119: the plugins applied twice on the same project leave one `CAMERA`, one `NSCameraUsageDescription` and one removal entry per blocked permission.
    - Interruptions: not applicable.
    - Mistakes:
      - **S9** · plugin · RF-119: the text is pinned word for word: the checks, run on a config whose `cameraPermission` differs by one character, or without `microphonePermission: false`, report a failure (so a future edit of `app.json` that drifts is caught); `NSMicrophoneUsageDescription` is absent in the real result.
      - **S10** · static · RF-117 RF-118: the source test fails for `expo-camera` imported from `src/app/` or `src/state/` (fixtures), for `import * as Camera`, for a name other than `CameraView`, `useCameraPermissions` and types, and for each of `takePictureAsync`, `recordAsync`, `scanFromURLAsync`, `launchScanner` and `scanDocumentAsync` written as a method, as `CameraView.launchScanner(`, as a destructured name or as a string key, anywhere in `src/`; it passes on the real repository.
      - **S11** · check · RF-117: ESLint on virtual files: `expo-camera` from `src/state/x.ts` or `src/app/x.tsx` is an error of the package rule, from `src/ui/x.tsx` is not.
      - **S12** · check · none: `npm audit`, OSV-Scanner and Expo Doctor pass and their output and the version of `expo-camera` are in `review.md`; the commit body says what the SDK 58 docs of `expo-camera` say and any difference from `plan.md` (rule 8); `verify.sh` is green; `ios/` and `android/` are not committed.
      - **S13** · device · RF-118: `npm run ios` and `npm run android` build and open the app on the list of teams (no test code).
  - Pending:

- [ ] **T015** · Config: a config plugin removes the request to download Google's code scanner from the Android manifest (RF-117)
  - Layer and files: config · `plugins/with-no-code-scanner-download.js` (new; `plan.md`, "Native configuration"; ADR-010 decision 3), `app.json` (the plugin, listed once after `expo-camera`), tests `tests/plugins/with-no-code-scanner-download.test.ts` (new) with what they need in `tests/plugins/` (a temporary project and `compileModsAsync`, as the tests of `with-backup-exclusion`).
  - Done when: applying the plugin to a manifest shaped like the Expo template's gives, inside `<application>`, exactly one `<meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" tools:node="remove"/>` and the `tools` namespace declared once on `<manifest>`; a manifest that already declares the namespace keeps one; running the plugin twice gives the same manifest; nothing else in the manifest changes (permissions, the backup attributes of `with-backup-exclusion`, the activity); `app.json` lists the plugin exactly once; with the real `app.json` and `app.config.js`, the entry is there for `APP_VARIANT=production` and without it; `npm run android` builds and opens the app; `verify.sh` is green.
  - Scenarios (10): `tests/plugins/with-no-code-scanner-download.test.ts` (`plugin`, a temporary project and `compileModsAsync`) and checks.
    - Happy path:
      - **S1** · plugin · RF-117: a manifest shaped like the Expo template's gets, inside `<application>`, exactly one `<meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" tools:node="remove"/>`, and `xmlns:tools` declared once on `<manifest>`.
      - **S2** · plugin · RF-117: nothing else changes: the permissions, the backup attributes written by `with-backup-exclusion` (applied together), the activity and its intent filter are as before (a comparison of the manifest minus the two additions).
      - **S3** · static · RF-117: `app.json` lists `./plugins/with-no-code-scanner-download.js` exactly once, after `expo-camera`; the file exists and exports a function that uses `withAndroidManifest`.
    - Boundaries:
      - **S4** · plugin · RF-117: a manifest that already declares `xmlns:tools` keeps one declaration; an `<application>` with no `<meta-data>` gets the list; one with several (`expo.modules...`, `com.google.android.geo.API_KEY`) keeps them all in their order and gets ours added.
    - Outside the rules: not applicable.
    - Odd data:
      - **S5** · plugin · RF-117: a manifest that already holds our removal entry (a project that was prebuilt before) still ends with exactly one.
    - Sequences:
      - **S6** · plugin · RF-117: applied twice the result is the same manifest, byte for byte; applied with `expo-camera`, `with-backup-exclusion` and the blocked-permissions list in any order, the final entries are the same.
      - **S7** · static · RF-117: with the real `app.json` and `app.config.js` resolved, the plugin is listed once with `APP_VARIANT=production` and once without it (`app.config.js` does not drop it), and `expo-camera` is there in both.
    - Interruptions: not applicable.
    - Mistakes:
      - **S8** · plugin · RF-117: the plugin adds and removes no permission (the list of `uses-permission` equals the input's) and does not touch iOS (`Info.plist` equal).
      - **S9** · plugin · RF-117: the assertions read the exact `android:name` and `tools:node` value `remove`, so a plain `<meta-data>` without `tools:node`, or a manifest without the namespace, fails the test.
      - **S10** · check · none: `npm run android` builds and opens the app (the merged manifest is read in T016) and `verify.sh` is green.
  - Pending:

- [ ] **T016** · Config: the Android manifest of a real production build: permissions, features and meta-data listed, unneeded ones blocked, the APK size (RF-117, RF-119, E-069)
  - Layer and files: config and docs · `review.md` (the inventory), and, only if the inventory finds them, `app.json` (`android.blockedPermissions`), the expected lists of `tests/plugins/blocked-permissions*`, `docs/architecture.md` ("Permissions": the blocked list completed) and `docs/security.md` (the blocked-permissions audit item), with Fernando's approval through the orchestrator recorded in "Deviations". `ios/` and `android/` are never committed.
  - Done when: `APP_VARIANT=production npx expo prebuild --platform android --clean` and `./gradlew :app:assembleRelease` in `android/` build the APK; `review.md` lists, from the merged manifest under `android/app/build/intermediates/` and the manifest merger report (`android/app/build/outputs/logs/manifest-merger-release-report.txt`), every `uses-permission`, `uses-feature` and `meta-data` with the library it comes from, and `apkanalyzer manifest permissions` on the APK agrees; `CAMERA` is there; `INTERNET`, `RECORD_AUDIO` and `com.google.mlkit.vision.DEPENDENCIES` are not; every other permission is blocked (re-built and listed again) or justified, each with Fernando's approval; a `uses-feature` that requires the camera is recorded with the note of `plan.md` (D107); the APK size of `main` and of this build are in `review.md`; `android/` is moved out of the working copy before `verify.sh`; `verify.sh` is green.
  - Scenarios (9): no test reads the libraries' manifests (plan, «Risks»). The commands of «Done when» are the starting point, and the Verifier and the person must see each line in `review.md`; `android/` is generated, never committed.
    - Happy path:
      - **S1** · check · RF-117 E-069: `APP_VARIANT=production npx expo prebuild --platform android --clean` and `./gradlew :app:assembleRelease` in `android/` finish and the APK exists.
      - **S2** · check · RF-117 RF-119: `review.md` lists every `uses-permission`, `uses-feature` and `meta-data` of the merged manifest (under `android/app/build/intermediates/`), each with the library it comes from according to `manifest-merger-release-report.txt`; `apkanalyzer manifest permissions` and `apkanalyzer manifest print` on the APK show the same entries.
      - **S3** · check · RF-117 RF-119 E-069: `CAMERA` is in the list; `INTERNET`, `RECORD_AUDIO` and the `com.google.mlkit.vision.DEPENDENCIES` meta-data are not (a search of the merged manifest and of the `apkanalyzer` output finds none).
    - Boundaries:
      - **S4** · check · RF-117: every other permission is blocked in `android.blockedPermissions` (the app rebuilt and the list read again) or justified, each with Fernando's approval through the orchestrator in «Deviations»; the expected lists of `tests/plugins/blocked-permissions*`, `docs/architecture.md` «Permissions» and the `docs/security.md` item are changed in the same commit and equal `app.json`.
    - Outside the rules:
      - **S5** · check · RF-119 D107: a `uses-feature` that requires the camera, if one exists, is recorded with the note of `plan.md` (an APK installed by hand ignores it, so a device without a camera still reaches the no-camera message).
    - Odd data:
      - **S6** · check · RF-117 E-069: the build really is the production variant: the commands in `review.md` carry `APP_VARIANT=production`, and the merger report shows the `INTERNET` entry removed by the app's manifest; a build made without the variable would keep `INTERNET` and must not be the one recorded.
    - Sequences:
      - **S7** · check · RF-117: first inventory, then the extra permissions blocked, `prebuild --clean` and `assembleRelease` again, then a second inventory in which none of them appears; both are in `review.md`.
      - **S8** · check · none: the APK size of `main` and of this build, both production Release builds, are in `review.md` with the difference.
    - Interruptions: not applicable.
    - Mistakes:
      - **S9** · check · none: before `verify.sh` and Stryker `ls` finds no `android/` or `ios/` in the working copy and `git status` lists neither; `verify.sh` is green.
  - Pending:

- [ ] **T017** · UI: the camera reader: the permission asked once, denied with «Abrir ajustes», read again on return, no camera, the hint, reading stopped after a code (RF-118, RF-119, RF-120, RF-129, E-068, E-087, E-088, E-096)
  - Layer and files: UI · `src/ui/team-code-reader.tsx` (new: `TeamCodeReader`), `src/i18n/es.json` (`import.hint`, `import.cameraDenied`, `import.openSettings`, `import.cameraUnavailable`), the camera double `tests/support/camera-double.ts` (new; rule 12; full local Stryker run), tests `src/ui/team-code-reader.test.tsx`, `src/ui/team-code-reader.permission.test.tsx` and `src/ui/team-code-reader.source.test.ts` (new).
  - Done when: with the permission never asked, the reader asks once and shows the camera when it is granted (RF-119); denied, it shows «Sin permiso para usar la cámara no se puede importar un equipo.» and «Abrir ajustes», which calls `Linking.openSettings()` once, and no camera (E-087); the camera's `onMountError` shows «No se puede usar la cámara en este dispositivo.», with no camera, no other way to import and nothing imported (E-096, D107, D119), and the message is still there after fake timers advance 10 minutes (rule 13, D128); with the camera on, the hint «Apunta la cámara al código del otro dispositivo.» is visible and is the camera view's accessibility label (D104); the camera reads only QR codes (`barcodeTypes: ["qr"]`) with the back camera; `onBarcodeScanned` is passed only while `reading` is true and calls `onCodeRead` with the text read; while `reading` is false no event reaches `onCodeRead`; on iOS and on Android, an `AppState` `active` event reads the permission again: granted in the settings shows the camera, taken away shows the denied message (P-14); `canAskAgain` is not read; the reader is rendered in portrait and landscape at the four sizes of rule 4 (RF-129, E-068); unmounting it calls nothing (E-088); the source test: only `CameraView` and `useCameraPermissions` from `expo-camera`, texts only through the four keys.
  - Scenarios (16): `src/ui/team-code-reader.test.tsx`, `.permission.test.tsx` and `.source.test.ts`, and the double `tests/support/camera-double.ts` (it records the props of `CameraView`, delivers a text, fails the mount, sets the permission and sends `AppState` events). All `component` through the double; Jest never loads the real `expo-camera`. Red first: the new files start with «module not found».
    - Happy path:
      - **S1** · component · RF-118 RF-119: the permission is already granted: the reader shows the camera with `facing "back"` and `barcodeScannerSettings` `{ barcodeTypes: ["qr"] }`, asks for no permission, shows the hint «Apunta la cámara al código del otro dispositivo.», and that text is the camera view's accessibility label (D104).
      - **S2** · component · RF-119: the permission was never asked: `requestPermission` is called once when the reader opens; while the answer is pending the reader shows neither the camera nor the denied message; when granted, the camera shows.
      - **S3** · component · RF-118: with `reading` true the camera has `onBarcodeScanned`, and a text shown to the double reaches `onCodeRead` once, exactly as read.
      - **S4** · component · RF-119 E-087: denied (at start, or after the request): «Sin permiso para usar la cámara no se puede importar un equipo.» and «Abrir ajustes» show, no camera; pressing the button calls `Linking.openSettings()` once; a reader that starts denied does not call `requestPermission`.
    - Boundaries:
      - **S5** · component · RF-118 D108: with `reading` false the camera's `onBarcodeScanned` is `undefined` and `onCodeRead` has no call; changing `reading` to true, false and true again changes the prop each time.
      - **S6** · component · RF-118 D108: an event taken while `reading` was true and delivered after it turned false (a frame already in flight) does not reach `onCodeRead`.
    - Outside the rules: not applicable.
    - Odd data:
      - **S7** · component · RF-118 RF-121: texts reach `onCodeRead` unchanged, not trimmed and not filtered: `""`, a web address, 3,000 characters, one with a line feed and an emoji; two different codes in a row are both delivered in order (the store decides, the reader does not de-duplicate).
      - **S8** · component · RF-119 E-096 D107 D119: `onMountError` with a message such as «Camera in use by another app» shows «No se puede usar la cámara en este dispositivo.» and nothing of the error's text (no `console` call); the camera is gone, there is no other way to import, `onCodeRead` has no call; after fake timers advance 10 minutes the message is still there (rule 13, D128), and an `AppState` `active` event with the permission still granted leaves it.
    - Sequences:
      - **S9** · component · RF-119 P-14: undetermined, requested and denied shows the message; granted in the settings and the app `active`: the permission is read again and the camera shows; taken away and `active` again: the message returns; `inactive` and `background` events read nothing; the same with `Platform.OS` iOS and Android.
      - **S10** · component · RF-119 RF-129: re-rendering the reader (the device turned, `reading` changing) does not ask again: `requestPermission` stays at one call.
    - Interruptions:
      - **S11** · component · RF-120 E-088: unmounting while the request is pending, and resolving it afterwards, gives no warning and no `onCodeRead`; unmounting and then delivering a stale event calls nothing; no `AppState` subscription is left.
    - Mistakes:
      - **S12** · component · RF-119: `Linking.openSettings` rejects: no crash and no unhandled rejection, and the denied message and button stay.
      - **S13** · component · RF-129 E-068 (rule 4): at 375 × 667, 667 × 375, 1024 × 768 and 768 × 1024 the camera fills the reader (configuration), and the hint, the denied message with its button and the unavailable message are visible and not cut (no `numberOfLines`).
      - **S14** · source · RF-117 RF-118: only `CameraView` and `useCameraPermissions` (and types) come from `expo-camera`; texts only through `import.hint`, `import.cameraDenied`, `import.openSettings` and `import.cameraUnavailable`; no `canAskAgain`, `console`, timer or capture call.
      - **S15** · unit · none: `tests/support/camera-double.test.ts`, as `back-handler-double.test.ts` of spec 002: the double records the last props; showing a text calls the current `onBarcodeScanned` and fails loudly when there is none (so a test cannot show a code while not reading by mistake); `failMount`, `setPermission` and the `AppState` events work; `reset()` leaves nothing for the next test.
      - **S16** · check · none: `tests/support/` changed, so the full local Stryker run is done and `verify.sh` is green.
  - Pending:

- [ ] **T018** · App: the import screen: the reader, the summary, after saving, after cancelling and after a failure (RF-118, RF-120, RF-123, RF-124, RF-125, RF-126, E-067, E-070, E-073, E-074, E-088, E-089, E-090)
  - Layer and files: app and UI · `src/app/teams/import.tsx` (new route), `src/app/_layout.tsx` (title of the route, `teams.import`), `src/ui/import-questions.tsx` (new: the summary dialog), `src/i18n/es.json` (`teams.import`, `confirm.importTeam.title`, `confirm.importTeam.message_one`, `confirm.importTeam.message_other`, `confirm.importTeam.confirm`), tests `tests/app/team-import.test.tsx` and `tests/app/team-import.leave.test.tsx` (new), with the camera double and the back handler double; the tests push `/teams/import` over the list of teams with the router, because its button arrives in T019. Until T020 and T021, the screen draws nothing for the step `nameInUse` and nothing for a message over the reader, by design (`plan.md`, "Import screen", P-17): the tests of this task use only free names and codes that can be imported, and add no test for those two cases.
  - Done when: the import screen is titled «Importar equipo» and shows the reader; a code shown to the camera double gives the summary «¿Importar el equipo Alevín A?» and «Se creará un equipo nuevo con sus 11 jugadores.» for 10 active players and Luis deactivated («con su jugador.» for one), with «Importar» and «Cancelar», which closes only with its buttons (a tap outside and `onRequestClose` do nothing) (RF-123, E-089, answer 6); «Importar» lands on the new team's screen with its 11 players sorted as RF-016, Luis deactivated, no message, and Back goes to the list of teams (RF-126, E-067); the team has no matches (E-070); a new match's call-up has only the active players (E-073); two active players numbered 7 show the repeated-number warning (E-074, RF-125); «Cancelar» creates nothing and goes back to the list of teams (E-089, D111); a save that fails (the data layer throwing) closes the question, goes back to the list of teams, creates no team and no player, and the camera double showing the same code again creates nothing (E-090, D115); leaving the reader with `router.back()` or Android Back, before or after a code that is not a team, creates nothing (RF-120, E-088).
  - Scenarios (17): `tests/app/team-import.test.tsx` and `team-import.leave.test.tsx`, all `screen` through `renderRouter` with the real stores, the in-memory database, the camera double and the back handler double; the tests push `/teams/import` over the list. Until T020 and T021 the screen draws nothing for `nameInUse` and for a message over the reader, so these tests use only free names and codes that can be imported, and none asserts those two cases.
    - Happy path:
      - **S1** · screen · RF-118: `/teams/import` over the list shows the title «Importar equipo» and the reader with its hint.
      - **S2** · screen · RF-123 E-089: the code of «Alevín A» (10 active players, Luis deactivated) shown to the double opens a dialog «¿Importar el equipo Alevín A?», «Se creará un equipo nuevo con sus 11 jugadores.», «Importar» and «Cancelar»; the camera no longer has `onBarcodeScanned`.
      - **S3** · screen · RF-126 E-067: «Importar» lands on the new team's screen: «Alevín A», category, 11 players sorted as RF-016 with Luis deactivated, no message; the header back button goes to the list of teams, not to the reader, and no camera is mounted.
      - **S4** · screen · RF-124 E-070 E-073: the new team has no matches; a new match's call-up offers the 10 active players and not Luis.
      - **S5** · screen · RF-125 E-074: a code with two active players numbered 7 is imported and the team shows the repeated-number warning.
      - **S6** · screen · RF-123 D111 E-089: «Cancelar» goes back to the list of teams; no team and no player is created and no camera is mounted.
    - Boundaries:
      - **S7** · screen · RF-123: one player reads «Se creará un equipo nuevo con su jugador.», none «con sus 0 jugadores.», two «con sus 2 jugadores.»; a team of 200 players is imported.
    - Outside the rules: not applicable.
    - Odd data:
      - **S8** · screen · RF-123: a team named «Los «niños» {{count}}» or of 40 characters shows its name literally in the title and both buttons stay visible.
      - **S9** · screen · RF-123 RF-128: the dialog closes only with its buttons: a press outside it and `onRequestClose` (Android Back with the dialog open) do nothing; the dialog is still there and nothing is created.
    - Sequences:
      - **S10** · screen · RF-126 E-090 D115: a save that fails (a spy makes `createTeamWithPlayers` throw): the question closes, the coach is on the list of teams, no team and no player exists, no camera is mounted so `show` finds none and nothing is created; opening «Importar equipo» again later starts a fresh reader that works.
      - **S11** · screen · RF-120 E-088: leaving with the header back button and with Android Back, with no code read, after a web address, and after a version 2 code, goes back to the list and creates nothing; the second visit reads a valid code normally.
      - **S12** · screen · RF-126: two different teams imported in a row (list, import, team, back, import again) are both in the list with their own players.
    - Interruptions:
      - **S13** · screen · RF-123 RF-130: the app sent to the background and back with the summary open: it is still open and nothing is saved.
    - Mistakes:
      - **S14** · screen · RF-126: «Importar» pressed twice in a row creates one team; «Importar» and «Cancelar» in the same tick leave one team and the coach on its screen.
      - **S15** · screen · RF-119 E-087: with the camera permission denied the screen shows the reader's denied message and «Abrir ajustes», no dialog, and creates nothing.
      - **S16** · screen · RF-118 (rule 3): no «Cannot update a component while rendering» warning at any step, and one import store is made per visit even after re-renders.
      - **S17** · source · RF-117 RF-123: `import.tsx` and `import-questions.tsx` have no `fetch` and no `console`, texts only through the listed keys, and the summary component receives only `name` and `playerCount` (the received team never reaches the interface); `es.json` gains exactly `teams.import` and the four `confirm.importTeam.*` keys.
  - Pending:

- [ ] **T019** · App: «Importar equipo» on the list of teams, the message of a failed import there, the full round trip and the sizes (RF-118, RF-126, RF-129, E-067, E-068, E-090, E-099)
  - Layer and files: app and UI · `src/app/index.tsx` («Importar equipo» next to «Nuevo equipo», also when there is no team; `SaveErrorBanner` while `importFailure` is not `null`, with the text of the failure; `clearImportFailure()` when the list loses focus), `src/ui/save-error-banner.tsx` (the optional `message` prop of `plan.md`, "List of teams": `error.saveFailed` by default, or `db.openFailed`), tests `src/ui/save-error-banner.test.tsx`, `tests/app/team-list.import.test.tsx`, `tests/app/team-import.round-trip.test.tsx` and `tests/app/team-import.layout.test.tsx` (new).
  - Done when: the list of teams shows «Importar equipo» next to «Nuevo equipo», with teams and with none, and it opens the import screen; after a save that fails (E-090, D115) the coach is on the list, which shows «No se ha podido guardar el cambio. Inténtalo de nuevo.» (D125); after a read of the list of teams that fails (E-099, D116) the coach is on the list, which shows «No se han podido abrir tus datos. No se ha borrado nada.» and not the save message (D126, R1); in both cases no team or player is created; the message is still there after fake timers advance 10 minutes (rule 13, D127); it is gone after the coach opens a team and comes back, and after pressing «Importar equipo» and coming back; a successful import shows no message; `SaveErrorBanner` with no prop still shows `error.saveFailed`, as in its ten existing uses; the round trip: the share screen's text for a team of database 1, drawn by `qrModules` and read back by jsQR, shown to the reader of database 2, imports the same team (E-067); the list with both buttons and the import screen with the summary open are rendered at the four sizes of rule 4 (RF-129, E-068).
  - Scenarios (16): `src/ui/save-error-banner.test.tsx` (`component`), `tests/app/team-list.import.test.tsx`, `team-import.round-trip.test.tsx` and `team-import.layout.test.tsx` (`screen`), with the real stores, two in-memory databases for the round trip, jsQR and the camera double.
    - Happy path:
      - **S1** · screen · RF-118: the list of teams shows «Importar equipo» next to «Nuevo equipo» in one row, with teams and with none, «Todos los partidos» stays below, and pressing it opens the import screen.
      - **S2** · screen · RF-126 E-090 D125: after a save that fails the coach is on the list and sees the alert «No se ha podido guardar el cambio. Inténtalo de nuevo.»; no team and no player was created.
      - **S3** · screen · RF-126 E-099 D126 R1: after a failed read of the list of teams the list shows «No se han podido abrir tus datos. No se ha borrado nada.» and not the save text; nothing was created.
      - **S4** · screen · RF-126: after a successful import and Back, the list shows no message.
      - **S5** · component · RF-126: `SaveErrorBanner` with no prop still shows `error.saveFailed` (its existing uses and tests pass unchanged); with `message="db.openFailed"` it shows that text; both keep the `alert` role and the same look.
      - **S6** · screen · RF-113 RF-118 RF-124 E-067 E-070: the round trip: database 1's team «Alevín A» (accents, Luis deactivated, 3 matches) is shown on its share screen, its text drawn by `qrModules` and read back by jsQR, shown to the reader of database 2, «Importar»: the same name, category, format and 11 players, Luis deactivated, no matches; database 1 is unchanged (dump).
    - Boundaries:
      - **S7** · screen · RF-126 R2 D127: the message is still there after fake timers advance 10 minutes (rule 13); it is gone after the coach opens a team and comes back, after «Nuevo equipo», after «Importar equipo» and after «Todos los partidos», each and back.
      - **S8** · screen · RF-116 RF-114 E-092 E-094 E-074: the round trip with the D86 absolute worst team (version 38), the usual team and the empty team (no players, no category) arrives equal; a team with two active 7s arrives with its warning.
    - Outside the rules: not applicable.
    - Odd data:
      - **S9** · screen · RF-126 E-090 E-099: a failed save and, later, a failed read: only the latest text is shown, in one banner, never two.
      - **S10** · screen · RF-126: with no team on the device and an import that fails, the list shows the banner and the empty list together.
    - Sequences:
      - **S11** · screen · RF-126 E-090: failure, message on the list, «Importar equipo», a good import, and back to the list: no message.
      - **S12** · screen · RF-126 E-099: after the failure the coach presses «Importar equipo» again and a valid code imports (a fresh reader).
    - Interruptions:
      - **S13** · screen · RF-126 D127: with the message shown, the app sent to the background and back leaves it there; a re-render (the device turned) keeps it.
    - Mistakes:
      - **S14** · screen · RF-129 E-068 (rule 4): at 375 × 667, 667 × 375, 1024 × 768 and 768 × 1024 the list shows both buttons, pressable and in one row (configuration), and the import screen with the summary open shows its title, message and both buttons.
      - **S15** · screen · RF-126 R2: `clearImportFailure()` runs when the list loses focus and never during a render (spy), and a re-render while the message shows does not clear it.
      - **S16** · check · none: `src/app/index.tsx` stays under 250 lines; `verify.sh` is green.
  - Pending:

**US2 checkpoint (all but T022 and T023):** from the list of teams, «Importar equipo» opens the camera; a team's code gives the summary and, on «Importar», a new team with the same data, deactivated players included and no matches, on its own screen; nothing changes on the other device or in the other teams; leaving the reader or cancelling creates nothing; a failed save or a failed read creates nothing and the list says so with its own text. The real camera (T022), the links and closing the app (T023) close US2 after US3 and US4.

## US3 · Import a team whose name I already use (P2)

- [ ] **T020** · App: the name question «Ya hay un equipo …», «Crear» and «Cancelar» (RF-127, RF-128, E-076, E-077, E-079, E-080, E-081, E-082, E-083)
  - Layer and files: app and UI · `src/ui/import-questions.tsx` (the name question), `src/app/teams/import.tsx`, `src/i18n/es.json` (`confirm.nameInUse.title`, `confirm.nameInUse.message`, `confirm.nameInUse.confirm`), tests `tests/app/team-import.name-in-use.test.tsx` (new).
  - Done when: with «Alevín A» on the device, reading its code shows one question «Ya hay un equipo Alevín A», «Se creará uno nuevo llamado Alevín A (2).», «Crear» and «Cancelar», and no summary before or after it (E-076); «Crear» lands on «Alevín A (2)», and the list has both teams, the old one unchanged (E-076); E-077 gives «Alevín A (3)», E-079 «Alevín A (3)», E-080 the question with «alevín a» and none with «Alevin A», E-081 a 40-character name in the message; «Cancelar» creates nothing, the old team is unchanged and the coach is on the list of teams, with no field to type a name (E-082, RF-128); the question closes only with its buttons; reading the same code again after an import asks again and creates «Cadete B (2)» (E-083).
  - Scenarios (16): `tests/app/team-import.name-in-use.test.tsx`, all `screen` (renderRouter, real stores, the camera double).
    - Happy path:
      - **S1** · screen · RF-127 E-076: «Alevín A» on the device and its code shown: one question «Ya hay un equipo Alevín A», «Se creará uno nuevo llamado Alevín A (2).», «Crear» and «Cancelar»; the summary «¿Importar el equipo…?» is never drawn, before or after it.
      - **S2** · screen · RF-124 RF-127 E-076: «Crear» lands on the screen of «Alevín A (2)» with the players of the code; the list has both teams; the old «Alevín A» and its players are unchanged (a dump of its rows).
      - **S3** · screen · RF-128 E-082: «Cancelar» goes to the list of teams, nothing is created, the old team is unchanged, and the question has no text field.
    - Boundaries:
      - **S4** · screen · RF-127 E-077 E-079: with «Alevín A» and «Alevín A (2)» the message says «… Alevín A (3).»; reading a code named «Alevín A (2)» with both gives (3) too.
      - **S5** · screen · RF-127 E-078: with «Alevín A» and «Alevín A (3)» the message says «Alevín A (2)».
      - **S6** · screen · RF-127 E-080: «alevín a» on the device asks the question with «Alevín A (2)»; only «Alevin A» asks none (the summary shows); a team «Alevín A» of another category asks it.
      - **S7** · screen · RF-127 E-081 E-097 E-098: a 40-character name in use shows its first 36 characters and « (2)» in the message; one with a space as character 36 shows 35 and « (2)»; with the (2) taken, « (3)».
    - Outside the rules: not applicable.
    - Odd data:
      - **S8** · screen · RF-127: names with «», `{{newName}}`, accents, 40 characters and a final « (2)» show literally in the title and message, with both buttons visible.
    - Sequences:
      - **S9** · screen · RF-124 RF-127 E-083: «Cadete B» imported (free, summary), the same code again asks «Cadete B (2)» and «Crear» makes it, the third time asks (3); a player renamed in «Cadete B (2)» leaves «Cadete B» as it was.
      - **S10** · screen · RF-118 D108: with the question open the double shows the same code again: no second question, no team; after «Cancelar» and a new «Importar equipo» the same code asks again.
      - **S11** · screen · RF-128: the question closes only with its buttons: a press outside it and `onRequestClose` do nothing.
    - Interruptions:
      - **S12** · screen · RF-130: the app to the background and back with the question open: still open, nothing saved.
    - Mistakes:
      - **S13** · screen · RF-126: «Crear» pressed twice creates one team; «Crear» and «Cancelar» in the same tick leave one team.
      - **S14** · screen · RF-126 E-090 D115: a save that fails from the question puts the coach on the list with the save message and no new team.
      - **S15** · screen · RF-129 E-068 (rule 4): the question rendered at the four sizes shows its title, message and both buttons.
      - **S16** · source · RF-127: the question uses only `confirm.nameInUse.title`, `confirm.nameInUse.message` and `confirm.nameInUse.confirm` and common cancel text, has no `TextInput`; `import-questions.tsx` stays under 250 lines.
  - Pending:

**US3 checkpoint:** a code whose team name is already used asks one question that shows the new name with its number; «Crear» makes «Alevín A (2)», «Alevín A (3)»… and leaves the old team alone; «Cancelar» goes back to the list with nothing created.

## US4 · Get told when a code cannot be imported (P2)

- [ ] **T021** · App: the messages of a code that cannot be imported, with the reader still open (RF-121, RF-122, E-084, E-085, E-086)
  - Layer and files: app and UI · `src/ui/import-message.tsx` (new), `src/app/teams/import.tsx`, `src/i18n/es.json` (`import.notATeam`, `import.newerVersion`), tests `tests/app/team-import.messages.test.tsx` (new).
  - Done when: a web address and a damaged code show «Este código no es un equipo del Planificador de periodos.» over the reader, which keeps reading: a valid code shown next gives the summary (E-084, D94); a code with «07», a 41-character name or a format of 5 shows the same message and creates nothing (E-085); a version 2 code shows «Este código es de una versión más nueva de la app. Actualiza la app en este dispositivo.», creates nothing, and the reader stays open: a valid code shown next gives the summary (E-086, answer 2); each message is still there after fake timers advance 10 minutes (rule 13), is replaced by the other one when a code of the other kind is read, disappears when a code that can be imported is read (the summary shows, with no message), and is not there after the coach leaves the reader and opens it again (R2, D128); the text read is never shown or logged (only the fixed messages appear); the messages are rendered at the four sizes of rule 4.
  - Scenarios (12): `tests/app/team-import.messages.test.tsx`, all `screen` (renderRouter, real stores, the camera double, fake timers where said).
    - Happy path:
      - **S1** · screen · RF-121 E-084 D94: a web address shown to the double shows «Este código no es un equipo del Planificador de periodos.» over the reader, which stays mounted with its `onBarcodeScanned`; a valid code shown next gives the summary, and the message is not in the tree.
      - **S2** · screen · RF-122 E-086: a version 2 code shows «Este código es de una versión más nueva de la app. Actualiza la app en este dispositivo.», creates nothing and keeps the reader open; a valid code shown next gives the summary.
      - **S3** · screen · RF-121 E-085: a code with the number «07», one with a 41-character name, one with format 5 and one with a space at the end of a name each show the first message and create nothing (a dump compared).
    - Boundaries:
      - **S4** · screen · RF-121 RF-122 D128 (rule 13): each message is still there after fake timers advance 10 minutes; a code of the other kind replaces it, so only one message shows at a time.
      - **S5** · screen · RF-121 E-084: a code cut in half, an empty text `""` and a text of 3,000 characters each show the first message and nothing breaks.
    - Outside the rules: not applicable.
    - Odd data:
      - **S6** · screen · RF-121: the text read is never shown or logged: after `https://example.com/?nombre=Ana` and a damaged code that holds the name «Secreta», the rendered tree (text and accessibility labels) does not contain either text and the `console` spies have no call.
      - **S7** · screen · RF-121 D94: the same invalid code delivered 60 times in a row (a camera repeating) leaves one message and an unchanged step, with no error.
    - Sequences:
      - **S8** · screen · RF-121 RF-122 D128: web address, version 2, web address, then a valid code gives the summary with no message; after «Cancelar» and a new «Importar equipo» no message shows (leaving clears it).
      - **S9** · screen · RF-120 E-088 D128: with a message showing, the header back button and Android Back leave the reader and create nothing; reopening shows no message.
    - Interruptions:
      - **S10** · screen · D128: the app to the background and back with a message showing leaves it there.
    - Mistakes:
      - **S11** · screen · RF-129 E-068 (rule 4): at the four sizes of rule 4 the message and the hint are both visible, the message is not cut (no `numberOfLines`) and it is drawn over the preview.
      - **S12** · source · RF-121 RF-122: `import-message.tsx` takes the kind of message (`notATeam` or `newerVersion`) and not a text, uses only `import.notATeam` and `import.newerVersion`, and has no timer and no `console`; `es.json` gains exactly those two keys.
  - Pending:

**US4 checkpoint:** a code that is not a team of this app, damaged, with data that are not valid, or from a newer version imports nothing and says so until a code that can be imported is read or the coach leaves; a denied or missing camera says so (T017); a failed save or a failed read says so and creates nothing (T019).

## The early device check and the rest of US2

- [ ] **T022** · Early device check on the iPhone and the iPad: a real camera reads accents and the largest code, through the summary, the name question and the messages (RF-114, RF-116, RF-118, RF-121, RF-127, E-067, E-076, E-084, E-092)
  - Layer and files: `review.md` (early device check: devices, system versions, build type and commit, the result of each line), `specs/003-share-team-qr/device-checklist.md` (new: these lines and those of T027, step by step, as spec 002's `device-checklist.md`).
  - Done when: Fernando checks each line with builds of this branch on the iPhone and the iPad (development or Release, recorded), and the result of each line is in `review.md`:
    1. **Accents, iPad → iPhone and back:** a team typed on the iPad whose name, category and player names hold á, é, í, ó, ú, ü, ñ, their capitals, ¿ and ¡; the iPhone reads it: the summary appears and, after «Importar», every name is the same, letter for letter. «Este código no es un equipo…» means the camera misread the code and the check value refused it (the failure this line looks for); nothing at all means the code was not read yet. Then the iPhone shares it back and the iPad, which still has the team, shows the name question «Ya hay un equipo …» with the name and « (2)»; «Crear» makes that team, letter for letter (E-076).
    2. **The largest team (E-092):** Fernando builds the D86 absolute worst team on the iPhone simulator (pasting names from the Mac), shows its code, and the iPhone reads it from the Mac's screen; then the iPhone shows it and the iPad reads it from the iPhone's screen. Note the distance and how long it took.
    3. **A usual team:** 14 players with ordinary names, iPad → iPhone, at arm's length.
    4. **A code that is not a team (E-084):** the iPhone's reader is pointed at a web-address QR code (for example one on the Mac's screen): «Este código no es un equipo…» shows and stays; then the team's code is read and the summary replaces it (D94, D128). This tells a refused code from one not read on this camera.
  - If line 1 or 2 fails: a finding `F-003-NN` for Fernando before T023 starts. A change of the code format (for example an ASCII-only form, or level L) goes to "Deviations" of `plan.md` with his approval, and T004, T005 and T009, and every later test that builds a code from their fixtures, change on this branch; the version 1 format is not yet frozen, because no build has left Fernando's devices (`plan.md`, note on answer 13). The Android side waits for T027.
  - Scenarios (9): a task done by a person on real devices; no test code. The lines of «Done when» are the scenarios, and what the person must see and write in `review.md` is stated for each. A line that fails is a finding `F-003-NN` that Fernando decides before T023 starts.
    - Happy path:
      - **S1** · device · RF-118 RF-114 E-067: line 3, a usual team (14 players, ordinary names) from the iPad to the iPhone at arm's length: the camera reads it, the summary shows, after «Importar» the team has the same players.
      - **S2** · device · RF-114 RF-118 RF-127 E-067 E-076: line 1, a team typed on the iPad with every accent, ñ, ü, ¿, ¡ and the capitals in its name, category and players goes to the iPhone and, after «Importar», every name is the same letter for letter; the iPhone shares it back and the iPad shows «Ya hay un equipo …» with the name and « (2)», and «Crear» makes that team letter for letter.
    - Boundaries:
      - **S3** · device · RF-116 E-092: line 2, the D86 absolute worst team built on the iPhone simulator (names pasted from the Mac): the iPhone reads its code from the Mac's screen; then the iPhone shows it and the iPad reads it from the iPhone's screen; the distance and the time it took are noted.
    - Outside the rules: not applicable.
    - Odd data:
      - **S4** · device · RF-114 E-067: in line 1 each name of the typed list (a table in the checklist, one tick per name, capitals and ñ ü ¿ ¡ included) is compared with the imported one, not just the first and the last.
    - Sequences:
      - **S5** · device · RF-121 RF-118 E-084: line 4, the iPhone's reader pointed at a web-address QR code shows «Este código no es un equipo…» and keeps it; then the team's code is read and the summary replaces the message (D94, D128); this tells a refused code from one not read on this camera.
    - Interruptions: not applicable here (closing the app is line 7 of T027).
    - Mistakes:
      - **S6** · device · RF-119: the first time «Importar equipo» is pressed on a device where it was never asked, the system question shows the text «La cámara solo se usa para leer el código de un equipo compartido desde otro dispositivo.» (what the plist test cannot show).
      - **S7** · check · none: «Este código no es un equipo…» on a code that is a team means the camera misread it and the check value refused it: it is recorded as the failure line 1 looks for, never as a pass; «nothing at all» means the code was not read yet.
      - **S8** · check · none: if line 1 or 2 fails, the finding goes to Fernando; a change of the code format (an ASCII-only form, level L) is recorded in «Deviations» of `plan.md` with his approval, and T004, T005, T009 and every test that builds a code from their fixtures change on this branch.
      - **S9** · check · none: `review.md` has the devices, system versions, build type (development or Release) and commit of the early check and the result of each line, and `device-checklist.md` exists with these lines and those of T027 step by step.
  - Pending:

- [ ] **T023** · App: links never open the share or import screens, and closing the app leaves nothing half done (RF-117, RF-130, E-091)
  - Layer and files: app · `src/app/+native-intent.ts` (`redirectSystemPath`), its existing test, and `tests/app/team-import.interruption.test.tsx` (new).
  - Done when: `redirectSystemPath({ path, initial: true })` returns `/` for `/teams/import` and for `/teams/<any>/share` (with or without a query, a trailing slash, upper case or the scheme), and the path itself for any other route; with `initial: false` it still returns `null` for every path (SEC-S11-1); a new router (the app opened again) after the share screen, the reader or a question was open shows the list of teams, with no failure message, the database holds no new team, and the sharing team is unchanged (E-091); `verify.sh` is green.
  - Scenarios (12): `src/app/+native-intent.test.ts` (extended, `unit`) and `tests/app/team-import.interruption.test.tsx` (`screen`).
    - Happy path:
      - **S1** · unit · RF-117 D92: `redirectSystemPath({ path, initial: true })` returns `/` for `/teams/import`, `/teams/5/share` and `/teams/123/share`.
      - **S2** · unit · RF-117: with `initial: true` every other route comes back unchanged: `/`, `/teams/5`, `/teams/new`, `/teams/5/edit`, `/teams/5/players/new`, `/teams/5/matches/new`, `/matches`, `/matches/3`.
      - **S3** · unit · RF-117 (SEC-S11-1): with `initial: false` the result is `null` for every path of S1 and S2.
    - Boundaries:
      - **S4** · unit · RF-117: these forms of the two paths return `/`: with a query (`?a=1`, `?x=/teams/1`), with a hash, with a trailing slash (`/teams/import/`, `/teams/5/share/`), in upper or mixed case (`/TEAMS/IMPORT`, `/Teams/5/Share`) and with the scheme (`planificadorperiodos://teams/import`, `planificadorperiodos:///teams/5/share?x=1`).
      - **S5** · unit · RF-117: near misses stay as they are: `/teams/importar`, `/teams/imports`, `/teams/5/shared`, `/teams/5/sharex` and `/teams/share` (the team screen of a team whose ID is «share»).
    - Outside the rules: not applicable.
    - Odd data:
      - **S6** · unit · RF-117 D92: forms that could still reach the two screens return `/`: percent-encoded (`/teams/%69mport`, `/teams/%35/share`), doubled slashes (`//teams/import`, `/teams//import`), dot segments (`/teams/./import`, `/teams/../teams/import`) and spaces around the path; if the Implementer shows with the router that a form cannot resolve to either route, that line is dropped and the reason recorded; `""` and `/` come back unchanged.
    - Sequences:
      - **S7** · screen · RF-117 SEC-S11-1: a link while the app runs (`initial: false`) to `/teams/import` with the import screen open, and to `/teams/5/share` with the share screen open, leaves the stack as it is, with no second screen (`links-while-running` gains the two paths).
      - **S8** · screen · RF-117 D92: the app started by a link to `/teams/import` shows the list of teams and never mounts the camera; one to `/teams/5/share` shows the list and no code.
    - Interruptions:
      - **S9** · screen · RF-130 E-091: the share screen open and then a new router on the same database (the app opened again): the list of teams, no failure message, the sharing team and every row unchanged.
      - **S10** · screen · RF-130 E-091: the reader open (once also with a message showing), the summary open and the name question open, each followed by a new router: the list of teams, no new team in the database.
      - **S11** · screen · RF-130 R1: with a failure message showing on the list, a new router shows the list with no message (it is never saved).
    - Mistakes:
      - **S12** · check · none: `+native-intent.ts` has no `console` and imports nothing from `src/state` or `src/data`; the existing test of the file and `links-while-running` still pass; `verify.sh` is green.
  - Pending:

**US2 checkpoint:** everything of the US2 checkpoint above, and also: closing the app creates nothing and links never open the share or import screens; a real iPhone and iPad read accents and the largest code, through the summary, the name question and the messages.

## Checks and close

- [ ] **T024** · Maestro: sharing a team, the largest team and the one too large (RF-113, RF-115, RF-116, RF-130, E-067, E-072, E-091, E-092, E-093, E-094)
  - Layer and files: e2e · `e2e/003-share.yaml` and `e2e/003-share-largest.yaml` (new), static tests `tests/e2e/s003-share.test.ts` and `tests/e2e/s003-share-largest.test.ts` (new), `e2e/README.md` (two rows), output in `review.md`.
  - Done when: `003-share` creates «Alevín A» with players, one deactivated, opens «Compartir equipo», asserts the code by its label «Código QR del equipo Alevín A» and the hint (E-067), closes it with «Cerrar» and, on Android, with `back`, and asserts the team screen and its players unchanged (RF-113, RF-115); adds a player and shares again (E-072); shares a team with no players and no category (E-094); with the code shown, `stopApp` and `launchApp` show the list of teams (E-091); `003-share-largest` (iOS only: Maestro cannot type accented letters on Android) builds the D86 absolute worst team, asserts its code (E-092), adds four more such players and asserts `share.tooLarge` and no code (E-093); both pass on Release builds (rule 10), and `003-share` also passes once on an Android tablet emulator, recorded in `review.md` (answer 14).
  - Scenarios (11): Maestro flows `e2e/003-share.yaml` and `e2e/003-share-largest.yaml` (`maestro`) and their static tests (`static`). Maestro cannot read a QR code: the flows assert the code by its label. Names with accents are typed on iOS only.
    - Happy path:
      - **S1** · maestro · RF-113 RF-114 E-067: `003-share` creates «Alevín A» with players, one deactivated, opens the team and «Compartir equipo»: the label «Código QR del equipo Alevín A» and the hint are visible.
      - **S2** · maestro · RF-113 RF-115: «Cerrar» returns to the team screen with its players as before; on Android the same steps closed with `back` do the same.
      - **S3** · maestro · RF-113 E-072: a player is added, the code is shown again and closed again.
    - Boundaries:
      - **S4** · maestro · RF-114 E-094: a team with no players and no category shows the label and the hint.
      - **S5** · maestro · RF-116 E-092: `003-share-largest` (iOS only) builds the D86 absolute worst team (20 players, 40-character accented names, 40-character category), shares it and sees the label of the code.
      - **S6** · maestro · RF-116 E-093: four more such players are added and sharing shows «Este equipo tiene demasiados datos para un solo código.» and no label of a code (`assertNotVisible`).
    - Outside the rules: not applicable.
    - Odd data:
      - **S7** · static · RF-116: the steps that type accented letters are only inside the iOS-only flow or an iOS block (Maestro cannot type them on Android), and `003-share-largest` is guarded to iOS.
    - Sequences:
      - **S8** · maestro · RF-130 E-091: with the code shown, `stopApp` and `launchApp` (waiting for the list of teams) show the list of teams, and the team opened again is unchanged.
    - Interruptions: covered by S8.
    - Mistakes:
      - **S9** · static · RF-113 RF-130: `tests/e2e/s003-share.test.ts` and `s003-share-largest.test.ts`: the flow `name` starts with IDs of spec 003 and of T024, together every ID of the title, and the IDs appear only in the `name`; the app id is that of `app.json`; file names start with `003-`; every `launchApp` is followed by a wait for the list of teams; every text is in `es.json` or typed by the flow; typed long texts come in pieces of at most 170 characters; `back` only in an Android-only block; the steps are in the order of S1–S8.
      - **S10** · static · none: `e2e/README.md` has the two new rows.
      - **S11** · maestro · RF-113 RF-116: both flows pass on Release builds of the iPhone 17 simulator and the Android phone emulator (the largest on iOS only), with the commit and the build type in `review.md`; `003-share` also passes once on an Android tablet emulator, recorded (answer 14); a problem of the app found by a run gets an `F-003-NN` and is fixed before the task is ticked.
  - Pending:

- [ ] **T025** · Maestro: the import screen: the permission denied, the reader, leaving it, closing the app (RF-118, RF-119, RF-120, RF-130, E-087, E-088, E-091)
  - Layer and files: e2e · `e2e/003-import.yaml` (new), static test `tests/e2e/s003-import.test.ts` (new), `e2e/README.md` (one row), output in `review.md`.
  - Done when: the flow launches with the camera permission denied (`launchApp` with `permissions`), opens «Importar equipo» from the list, asserts «Sin permiso para usar la cámara no se puede importar un equipo.» and «Abrir ajustes» (E-087), goes back and asserts the list unchanged; launches with the permission allowed and asserts, per platform, the hint (Android emulator camera) or «No se puede usar la cámara en este dispositivo.» (iOS simulator, no camera), as the Test designer finds and records; leaves with the header back button and, on Android, `back`, and asserts the list unchanged (E-088); with the reader open, `stopApp` and `launchApp` show the list of teams (E-091); it passes on Release builds (rule 10), and also once on an Android tablet emulator, recorded in `review.md` (answer 14).
  - Scenarios (7): Maestro flow `e2e/003-import.yaml` (`maestro`) and its static test. The simulators cannot read a code; the flow covers what the device does alone.
    - Happy path:
      - **S1** · maestro · RF-119 E-087: launched with the camera permission denied (`launchApp` with `permissions`), «Importar equipo» from the list shows «Sin permiso para usar la cámara no se puede importar un equipo.» and «Abrir ajustes»; the header back button returns to the list with the teams as before.
      - **S2** · maestro · RF-118 RF-119: launched with the permission allowed, the Android emulator shows the hint «Apunta la cámara al código del otro dispositivo.» and the iOS simulator, which has no camera, shows «No se puede usar la cámara en este dispositivo.» (E-096); the Test designer finds in phase 6 which each platform shows and writes it in `review.md`. The assertion is never dropped or weakened (rule 7 of `AGENTS.md`): if a platform shows neither text, that is a finding `F-…` against RF-119, the flow is not ticked until it is fixed, and a limitation of the simulator is recorded in `review.md` and accepted by Fernando before the step is skipped.
    - Boundaries:
      - **S3** · maestro · RF-120 E-088: leaving the reader with the header back button and, on Android, with `back`: the list of teams is unchanged (the same teams) and nothing was created.
    - Outside the rules: not applicable.
    - Odd data:
      - **S4** · maestro · RF-119: «Abrir ajustes» is only asserted visible, never pressed (it leaves the app).
    - Sequences:
      - **S5** · maestro · RF-130 E-091: with the reader open, `stopApp` and `launchApp` (waiting for the list of teams) show the list of teams; «Importar equipo» then opens the reader again.
    - Interruptions: covered by S5.
    - Mistakes:
      - **S6** · static · RF-118 RF-130: `tests/e2e/s003-import.test.ts`: the flow `name` starts with IDs of spec 003 and of T025, together every ID of the title, and the IDs only in the `name`; the permission steps use `permissions`; the platform assertions are in `runFlow` with a platform condition; `back` only in an Android-only block; every text is in `es.json`; the README has the new row.
      - **S7** · maestro · RF-118 RF-119: the flow passes on Release builds of both platforms and once on an Android tablet emulator, recorded in `review.md` with the commit and the build type (answer 14).
  - Pending:

- [ ] **T026** · Config: version 1.1.0 for the test APK and the release
  - Layer and files: config · `app.json` (`version` from `1.0.0` to `1.1.0`, `MINOR` for a new feature, `docs/release.md`, "Each release", step 1; no `android.versionCode`).
  - Done when: `app.json` says `1.1.0` and nothing else in it changes; `verify.sh` is green; the commit is pushed, so the EAS build of T027 can be made from it (`cli.requireCommit`).
  - Scenarios (6): configuration task, no test code; the check is the diff and `verify.sh`.
    - Happy path:
      - **S1** · check · none: `app.json` says `"version": "1.1.0"` and `git diff` shows that line only (no `android.versionCode`, no other field).
      - **S2** · check · none: `verify.sh` is green, including the tests of the production profile (`eas-production-profile*`), which accept `1.1.0` as `MAJOR.MINOR.PATCH` with no `versionCode` in `app.json`.
    - Boundaries:
      - **S3** · check · none: the number is `1.1.0`, a MINOR for a new feature (`docs/release.md`, «Each release», step 1), not `1.0.1` or `2.0.0`.
    - Outside the rules: not applicable.
    - Odd data:
      - **S4** · check · none: a search of `src/`, `tests/`, `scripts/` and `docs/` finds no expectation that the app's own version is `1.0.0` (the tests that name `1.0.0` use their own fixtures).
    - Sequences:
      - **S5** · check · none: the commit is pushed: `git status -sb` shows the branch not ahead of its remote, so the EAS build of T027 can be made from it (`cli.requireCommit`).
    - Interruptions: not applicable.
    - Mistakes:
      - **S6** · check · none: `docs/release.md` and the «Published versions» table are not changed by this task (the test APK is not a published version).
  - Pending:

- [ ] **T027** · Device test on real devices (D110): iPhone, iPad and a friend's Android phone with the production APK (RF-113, RF-115, RF-117, RF-118, RF-119, RF-124, RF-127, RF-128, RF-129, RF-130, E-067, E-068, E-069, E-071, E-076, E-082, E-083, E-084, E-087, E-091, E-092, E-094, E-095)
  - Layer and files: `review.md` (device test: devices, system versions, builds, the result of each line; the test APK: EAS build ID, commit, `versionCode`, SHA-256, `apkanalyzer manifest permissions` and `apkanalyzer manifest print` output, marked as a test build and not added to "Published versions" of `docs/release.md`), `specs/003-share-team-qr/device-checklist.md` (the lines below).
  - Done when: Fernando builds the test APK with `npx eas-cli@28.2.0 build --profile production --platform android` from the commit of T026 (answer 12); before sharing it, `apkanalyzer` shows `CAMERA`, no `INTERNET`, no `RECORD_AUDIO` and no `com.google.mlkit.vision.DEPENDENCIES` meta-data; the friend installs it over the app he has (it shows "update" and keeps his data); Fernando checks each line, with Release builds on the iPhone and the iPad (`npx expo run:ios --configuration Release --device`), and the result of each line is in `review.md`:
    1. **iOS → iOS (E-067, RF-129):** the iPad shares «Alevín A» (10 active players and Luis 00 deactivated), the iPhone imports it: same name, category, format and players, Luis deactivated, the iPad's team unchanged.
    2. **Android ↔ iOS, both directions, both orientations (E-068, E-069):** in airplane mode with Wi-Fi and Bluetooth off, the Android phone in landscape shares a team and the iPad in portrait imports it; the iPhone in portrait shares one and the Android phone in landscape imports it. A team with accents goes in each direction and arrives letter for letter (the Android half of T022, line 1).
    3. **A copy, not a sync (E-071):** after line 1, change Juan's number on the iPhone and deactivate Ana on the iPad: neither change reaches the other.
    4. **The name in use (E-076, E-082, E-083):** import «Alevín A» again on the iPhone: the question shows «Alevín A (2)»; «Cancelar» goes to the list with nothing created; again and «Crear»: «Alevín A (2)» exists and «Alevín A» is unchanged.
    5. **A code that is not a team (E-084):** point the reader at a web-address QR code (for example one on the Mac's screen) and then at a team's code half covered: the web address gives the message with the reader still open and nothing created; the covered code gives no message (the camera cannot read it and the reader keeps waiting, or error correction reads it and the summary appears) and nothing is created until the coach confirms.
    6. **The camera (E-087):** on the iPhone, deny the permission at the first «Importar equipo»: the message and «Abrir ajustes», which opens the app's settings; allow it there and come back: the camera shows (P-14).
    7. **Closing the app (E-091):** from the app switcher, close the iPad with the code shown, and the iPhone with the reader open and then with the name question open: each opens on the list of teams; nothing new on the iPhone, the iPad's team unchanged.
    8. **The largest team (E-092):** the iPhone shares the D86 worst team of T022 to the Android phone, which reads it, and the Android phone shares it back to the iPad; note how close the camera had to be and how long it took.
    9. **An empty team (E-094):** «Benjamín C», no players and no category, from the iPad to the iPhone.
    10. **Left on the table (E-095):** the iPad shows a code for 5 minutes: the app never closes it; the iPad's own auto-lock may turn the screen off; on waking, the code is still there.
    11. **Glare and brightness:** one share with the sharing device at low brightness, and one with a light reflecting on its screen; note whether it reads.
  - Not tested on a real device: the Android tablet (accepted by Fernando, answer 14; risk in `plan.md`); E-086 (no newer version of the code exists yet; proved in Jest); E-090 and E-099 (a full device, a failing read; proved in Jest); E-096 (no device without a camera; proved in Jest, and on the iOS simulator if T025 shows it). A line that fails is a finding `F-003-NN` that Fernando decides.
  - Scenarios (14): a task done by Fernando and a friend on real devices; no test code. The checklist of «Done when» is the scenario list (`device-checklist.md` has it step by step), each with its result in `review.md`. A line that fails is a finding `F-003-NN` that Fernando decides.
    - Happy path:
      - **S1** · device · RF-113 RF-124 RF-129 E-067: line 1, iOS to iOS: the iPad shares «Alevín A» (10 active players and Luis 00 deactivated), the iPhone imports it with the same name, category, format and players, Luis deactivated, and the iPad's team unchanged.
      - **S2** · device · RF-117 RF-129 E-068 E-069: line 2, in airplane mode with Wi-Fi and Bluetooth off: the Android phone in landscape shares and the iPad in portrait imports; the iPhone in portrait shares and the Android phone in landscape imports.
      - **S3** · check · RF-117 E-069: before the APK is shared, `apkanalyzer manifest permissions` and `manifest print` show `CAMERA`, no `INTERNET`, no `RECORD_AUDIO` and no `com.google.mlkit.vision.DEPENDENCIES` meta-data; the EAS build ID, the commit of T026, the `versionCode` and the SHA-256 are in `review.md`, marked as a test build and not added to «Published versions»; the friend installs it over his app, it says «update» and his data are still there.
    - Boundaries:
      - **S4** · device · RF-116 E-092: line 8, the D86 worst team from the iPhone to the Android phone, and from the Android phone to the iPad: how close the camera had to be and how long it took are noted.
      - **S5** · device · RF-114 E-094: line 9, «Benjamín C» with no players and no category, from the iPad to the iPhone, arrives with no players and no category.
    - Outside the rules: not applicable.
    - Odd data:
      - **S6** · device · RF-114 RF-129 E-068: in line 2 a team with accents goes in each direction and arrives letter for letter (the Android half of T022, line 1).
      - **S7** · device · RF-121 E-084: line 5, the reader pointed at a web-address QR code (the message, the reader still open, nothing created) and at a team's code half covered (no message: the reader keeps waiting, or it reads the code and shows the summary; nothing created before the coach confirms).
    - Sequences:
      - **S8** · device · RF-124 E-071: line 3, after line 1, Juan's number changed on the iPhone and Ana deactivated on the iPad: neither change reaches the other device.
      - **S9** · device · RF-127 RF-128 E-076 E-082 E-083: line 4, «Alevín A» imported again on the iPhone: the question shows «Alevín A (2)»; «Cancelar» goes to the list with nothing created; again and «Crear»: «Alevín A (2)» exists and «Alevín A» is unchanged.
    - Interruptions:
      - **S10** · device · RF-130 E-091: line 7, from the app switcher: the iPad with the code shown, the iPhone with the reader open and then with the name question open: each opens on the list of teams, nothing new on the iPhone, the iPad's team unchanged.
      - **S11** · device · RF-115 E-095: line 10, the iPad shows a code for 5 minutes: the app never closes it; its own auto-lock may turn the screen off; on waking the code is still there.
    - Mistakes:
      - **S12** · device · RF-119 E-087: line 6, on the iPhone the permission denied at the first «Importar equipo» shows the message and «Abrir ajustes», which opens the app's settings; allowed there and back, the camera shows (P-14).
      - **S13** · device · RF-115 RF-116: line 11, one share with the sharing device at low brightness and one with a light reflecting on its screen: whether each reads is noted (information for `summary.md`, not a pass or fail).
      - **S14** · check · none: `review.md` lists what was not tested on a real device (the Android tablet, E-086, E-090, E-096, E-099, with their reasons) and has the devices, system versions, builds (Release with `npx expo run:ios --configuration Release --device`) and the result of each line.
  - Pending:

- [ ] **T028** · Full verification, Codex and Security review, `summary.md` and status "Closed"
  - Layer and files: `specs/003-share-team-qr/spec.md` (status "Closed"), `review.md`, `codex-review.md`, `summary.md`, `plan.md` ("Deviations" up to date), `tasks.md`.
  - Done when: `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` is green with the spec "Closed" (every RF and E of the spec has a test), with the Stryker time and the CI time of the PR; every Maestro flow green on Release builds of both platforms, those of specs 001 and 002 included; T022 and T027 ticked and every `F-003-NN` fixed or accepted by Fernando as pending; Security has audited the branch with the items of `docs/security.md` added in T001 (the camera permission and no microphone, `RECORD_AUDIO` blocked, the Android manifest of the production APK, ML Kit and the removed code-scanner meta-data, the new config plugin, the imports allowed from the three packages, the read code as untrusted input, the share and import routes and links, the transaction); Codex has reviewed it with `scripts/review.sh specs/003-share-team-qr`; no blocking finding; `summary.md` explains what was done, how and why with the real code, what changes for the coach, and the risks left (the Android tablet, D123 and D124; E-086, E-090, E-096 and E-099 not seen on devices); Fernando accepts and merges the PR "003: share a team with a QR code" with a merge commit; the 1.1.0 release then follows steps 2 to 9 of `docs/release.md`, "Each release" (step 1, the version, is T026).
  - Scenarios (8): closing task, no test code; the checks are the commands, the reviews and the device tests above.
    - Happy path:
      - **S1** · check · every RF and E of spec 003: `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` is green with the spec «Closed», so `scripts/check-traceability.mjs` finds a test for each of RF-113–RF-130 and E-067–E-099 and for the IDs of specs 001 and 002; its output, the Stryker time and the CI time of the PR are in `review.md`.
      - **S2** · check · none: coverage of `src/domain/` is at least 90 % and at least 80 % of mutants are killed; a survivor outside the 27 classified in spec 001 is a finding.
      - **S3** · check · none: every Maestro flow is green on Release builds of both platforms, those of specs 001 and 002 included, with the commit and the build type in `review.md`.
    - Boundaries:
      - **S4** · check · none: T001–T027 are ticked with their «Pending» lines up to date; T022 and T027 are ticked and every `F-003-NN` is fixed or accepted by Fernando as pending.
    - Outside the rules:
      - **S5** · check · none: Security has audited the items that T001 added to `docs/security.md` (the camera permission and no microphone, `RECORD_AUDIO` blocked, the Android manifest of the production APK, ML Kit and the removed meta-data, the new config plugin, the imports allowed from the three packages, the read code as untrusted input, the share and import routes and links, the transaction), each with its result in `review.md`.
    - Odd data:
      - **S6** · check · none: before the release, `zxing-wasm` and `barcode-detector` are not in the Release JavaScript bundle (a search of the bundle) and `apkanalyzer manifest print` of the final APK shows `CAMERA`, no `INTERNET`, no `RECORD_AUDIO` and no `com.google.mlkit.vision.DEPENDENCIES`.
    - Sequences:
      - **S7** · check · none: Codex reviewed the branch with `scripts/review.sh specs/003-share-team-qr`, `codex-review.md` has no blocking finding and says the explanations match what was done; `summary.md` explains what was done, how and why with the real code, what changes for the coach and the risks left (the Android tablet, D123 and D124; E-086, E-090, E-096 and E-099 not seen on devices); `plan.md` «Deviations» is up to date (the branch of the PR included).
    - Interruptions: not applicable.
    - Mistakes:
      - **S8** · check · none: the spec is «Closed» only after the green run; the PR «003: share a team with a QR code» is merged with a merge commit only after Fernando's yes (no auto-merge); `ios/` and `android/` are not committed; the 1.1.0 release then follows steps 2 to 9 of `docs/release.md`.
  - Pending:
