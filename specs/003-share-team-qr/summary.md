# Summary · 003 Share a team with a QR code

**Closed on 2026-12-26 without the Android device test** (Fernando's decision: no date for the friend's phone). No real Android phone has read or shown a code of this app; check it before the release.

One delivery, PR rekeny/planificador-periodos#58, branch `claude/wizardly-dirac-hosjm6` (the branch of the cloud session that started the work, instead of `003-share-team-qr`). Requested by Fernando on 2026-12-18; spec, plan and ADR-010 approved the same day. Version 1.1.0.

## What was done and what changes for the user

A coach can pass a team from one device to another without typing it again, with no network.

- **Show the code (US1).** The team screen has «Compartir equipo». It shows the team as a QR code as large as the screen allows: name, category, default format and every player, with number and whether they are active. No match goes in the code. A team too large for one code shows a message instead.
- **Import (US2).** The list of teams has «Importar equipo». It opens the camera; on reading a team it asks first, with the name and the number of players, and on «Importar» saves a new team with all its players at once and opens it. The team on the other device is not touched.
- **Name already used (US3).** One single question shows the new name, such as «Alevín A (2)». No team is ever overwritten.
- **Codes that cannot be imported (US4).** A code that is not a team, is damaged or comes from a newer version of the app imports nothing, shows a message over the camera, says it aloud with a screen reader, and keeps reading.
- **Camera permission.** Asked the first time «Importar equipo» is used. If denied, the screen offers «Abrir ajustes». The app never asks for the microphone.
- **Not from a link.** A link can open neither the share screen nor the camera.

## How: files and new pieces

- **Domain** (pure, `src/domain/`): `text-bytes.ts` (UTF-8 bytes and CRC-32), `qr-capacity.ts` (does it fit), `team-code.ts` (team to text), `team-code-decode.ts` and `team-code-validation.ts` (text to team, refusing anything not valid), `imported-team-name.ts` (the «(2)»).
- **Data:** `team-import-repository.ts` saves the team and its players in one transaction. No change to the schema and no migration.
- **State:** `team-share.ts`, `squad-team-import.ts`, `squad-team-list.ts` and `team-import-store.ts` (new); `squad-store.ts` and `app-stores.ts` (changed).
- **Interface:** `qr-matrix.ts`, `team-qr-code.tsx`, `team-code-reader.tsx`, `import-questions.tsx` and `import-message.tsx` (new, `src/ui/`); the routes `teams/[teamId]/share.tsx` and `teams/import.tsx` (new); the list of teams, the team screen, `_layout.tsx`, `+native-intent.ts` and `save-error-banner.tsx` (changed); the new texts in `src/i18n/es.json`; in `eslint.config.js`, the rules on who may import the new packages.
- **Native settings:** `app.json` (the `expo-camera` plugin with the iOS permission text; `RECORD_AUDIO` and `ACCESS_NETWORK_STATE` blocked; Expo Router's `_sitemap` screen off), three config plugins of our own in `plugins/` (no code-scanner download, no document scanner on Android, no ZXingObjC on iOS), and `package.json` (`expo-camera` built from source on Android).
- **New dependencies:** `expo-camera`, `qrcode-generator`, `react-native-svg`; `jsqr` only for the tests.
- **Tests:** Jest tests beside each piece and in `tests/`, test doubles for the camera and the SVG library, a jsQR round trip that reads the drawn code back, and three Maestro flows (`e2e/003-share.yaml`, `003-share-largest.yaml`, `003-import.yaml`).
- **Documents:** ADR-010, and its changes in the constitution, `docs/architecture.md`, `docs/security.md`, `docs/release.md` and `AGENTS.md`.

## Why: decisions made along the way

- **The code is a short text:** `PLANPER:1:<check>:<team as compact JSON>`. The prefix tells our codes from any other QR code, the version lets an older app say «Actualiza la app», and the CRC-32 refuses a code whose letters were read wrongly.
- **Libraries:** `expo-camera` reads the code. Its `launchScanner` was discarded, because Google's scanner is downloaded through the network and has its own screen. No Expo module draws a QR code, hence `qrcode-generator` and `react-native-svg` (`plan.md`).
- **A store per reader screen** holds the received team between reading and confirming. It reads once per code, and it dies with the screen, so leaving or closing the app imports nothing.
- **Every team showed «too large» on the iPhone (F-003-08),** with all the tests green. Jest loaded one build of `qrcode-generator` and Metro bundled another, without the UTF-8 converter. The app now has its own, and a test runs the build the app bundles. The early check on real devices (T022) is what found it.
- **A character that would cut a text (F-003-10).** SQLite ends a text at U+0000, so a code with it is refused.
- **Two libraries left out (SEC-003-01, SEC-003-02).** `expo-camera` brought a second barcode reader on iOS and a document scanner on Android, neither used. The first Android fix did nothing, because `expo-camera` came precompiled and ignored the setting; the built APK showed it, and the module is now built from source.
- **A link could open the share screen (F-003-07),** through the launcher address of the development client. The filter reads the address as the router does.
- **One import screen at a time:** a double tap on «Importar equipo» is guarded, because `expo-camera` allows one active preview.
- **A bigger APK:** the universal APK grew 27.4 MiB, mostly ML Kit's barcode library for four processor types, of which a phone uses one.
- **Known limit (F-003-09, accepted):** on iOS with no camera at all, such as the simulator, the reader shows its hint over an empty view instead of the no-camera message.

## To learn, with the real code

- **A result that can be one of several things** (`team-code-decode.ts`). TypeScript then makes each screen handle every case:

  ```ts
  export type TeamCodeReading =
    | { readonly kind: "team"; readonly team: SharedTeam }
    | { readonly kind: "notATeam" }
    | { readonly kind: "newerVersion" };
  ```

- **Never trust what was read:** `JSON.parse` gives anything, so `toSharedTeam(value: unknown)` checks the shape and every value before it is a `SharedTeam`.
- **Characters are not bytes:** `"Alevín".length` counts UTF-16 units; a QR code counts UTF-8 bytes (`utf8Length`). `>>> 0` keeps the CRC-32 an unsigned number.
- **All or nothing** (`team-import-repository.ts`): the team and its players are written inside `db.transaction((tx) => { … })`.
- **State that lives as long as a screen** (`teams/import.tsx`): `const [store] = useState(() => newTeamImport());`.
- **Switching the camera's reading off without closing it:** `onBarcodeScanned={props.reading ? deliver : undefined}`.
- **Changing the native app from JavaScript:** a config plugin edits the files prebuild generates; `tools:node="remove"` tells Gradle to leave out an entry that a library adds.
- **A test can pass on code the app never runs** (F-003-08): a package can ship one file for `require` and another for `import`.

## To check it

- `npm run verify` (`FORCE_MUTATION=1` for mutation testing).
- A new build, since there is native code: `npm run ios` or `npm run android`.
- Maestro, on Release builds (`e2e/README.md`): `maestro test e2e/003-share.yaml`, `e2e/003-import.yaml`, and on iOS `e2e/003-share-largest.yaml`.
- By hand, with two devices: share a team on one and import it on the other (`device-checklist.md`).

## Results

- **Verification:** with forced mutation at `707ab03`: 548 suites, 7,310 tests, mutation score 96.02 % with 27 survivors.
- **Maestro:** all 16 flows of specs 001–003 pass on the iOS simulators and on the Android emulators (`003-share-largest` is iOS only).
- **Codex:** the run of commit `90c0ed3` had one blocking finding (F-003-10); the run after the fixes, `b2140a7`, had none; the last one, `cc0f32c`, had one minor, optional cleanup.
- **Security:** no blocking finding; SEC-003-01 to SEC-003-05 fixed.
- **Real devices, iOS:** Fernando passed the early check on an iPhone 16 and a 5th-generation iPad (accents both ways, the largest team, a web address, VoiceOver), and lines 6 and 10 of the final test on the iPhone. After the library fixes, the iPhone still read a code.
- **Real devices, Android:** none. The app was tested on the Android emulators only, where no camera read a code.

## Pending

- **Before the release, on a real Android phone:** share and read a code between it and the iPhone, in both directions (lines 2 and 8 of `device-checklist.md`), with TalkBack on for the web-address message (line 5). This is the first proof that reading works there with the network permissions blocked and `expo-camera` built from source. Check the APK first (`docs/release.md`).
- **Never on a real device:** the Android tablet, none is available (D123, D124); E-086 (a newer version on one device), E-090 (saving fails), E-096 (no camera) and E-099 (the list cannot be read), covered by Jest.
- **Not tried on real devices** (`plan.md`, «Deviations», 2026-12-25): between the Android phone and the iPad; line 3, «Cancelar» of line 4, the half-covered code of line 5, and lines 7 and 9 of the final test, left to the automated tests; line 11 (glare) on iOS.
- **Before the release** (`docs/security.md`, `docs/release.md`): MobSF, the `Info.plist` of the built iOS app, `xattr` on the database folder and the store declarations.
- **Exceptions in `osv-scanner.toml`** added for packages of this spec (`css-what`, `domutils`) expire in March 2027.
- **Optional cleanup (Codex, `cc0f32c`):** `qr-matrix.ts` could use `TextEncoder` instead of its own UTF-8 function. No defect; not changed at the close.
- **Release of 1.1.0:** not done; steps 2 to 9 of `docs/release.md`, «Each release».
