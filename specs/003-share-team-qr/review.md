# Review · 003 Share a team with a QR code

## Pre-implementation analysis (phase 4)

First pass on 2026-12-18, by the reviewer subagent with a clean context. The commit was not recorded (this pass had no shell). Inputs: `spec.md` (Clarified), `plan.md` and `tasks.md` (Draft), `docs/decisions/ADR-010-share-team-qr.md` (Proposed), ADR-004, ADR-009, `AGENTS.md`, `docs/constitution.md`, `docs/architecture.md`, `docs/security.md`, `docs/release.md`, `.agents/roles/reviewer.md`, and the code the plan makes claims about: `app.json`, `app.config.js`, `package.json`, `eslint.config.js`, `src/app/+native-intent.ts`, `src/app/index.tsx`, `src/app/_layout.tsx`, `src/state/squad-store.ts`, `src/domain/squad-validation.ts`, `src/ui/input-limits.ts`, `src/ui/choice-dialog.tsx`, `src/i18n/` and `tests/plugins/blocked-permissions-project.ts`.

| #    | Finding                                                                                                                                                           | Severity  | Status |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ |
| P-01 | The spec says it "cannot be approved" until ADR-010 is accepted, but the plan accepts the ADR in T001, after the approval commit                                  | Important | Open   |
| P-02 | ADR-010 discards `launchScanner` because Play services downloads its module, but the manifest meta-data `barcode_ui` that expo-camera adds asks for that download | Important | Open   |
| P-03 | Pending 6 (after a failed save the reader reads again) makes the camera re-read the same code at once: the message flashes and the question comes back            | Important | Open   |
| P-04 | RF-123 says the summary "does not count the deactivated players", E-089 and the plan count them (11 = 10 active + 1 deactivated)                                  | Important | Open   |
| P-05 | Everything that decides whether a real camera reads the code (character set, a version 38 code, Android frame size) is first tested in T022, after T001–T021      | Important | Open   |
| P-06 | T014 proves the Android permissions with tests that cannot see library manifests; the merged manifest needs a Gradle build with `APP_VARIANT=production`          | Important | Open   |
| P-07 | RF-129 names the Android tablet; no real tablet is available, and the plan only records the risk instead of asking Fernando to accept it                          | Important | Open   |
| P-08 | Docs left out of T001: ADR decision 8 drops the sentence "the stores are told that the app collects no data"; `docs/release.md` and principle 1 are not touched   | Minor     | Open   |
| P-09 | RF-119 added the no-camera behaviour (D107) but no example covers it                                                                                              | Minor     | Open   |
| P-10 | The version estimates of the capacity table look one to two versions high; "agree by construction" is in fact a test                                              | Minor     | Open   |
| P-11 | `utf8Bytes` is a hand-written UTF-8 encoder in the domain; a global `TextEncoder` may do (principle 6)                                                            | Minor     | Open   |
| P-12 | T014 and T016 are likely over the three-hour limit                                                                                                                | Minor     | Open   |
| P-13 | The glossary rows of ADR-010 miss several names that tasks.md rule 7 says must exist before code                                                                  | Minor     | Open   |
| P-14 | Returning from the device settings: the plan says iOS ends the app (unverified) and only re-reads the permission on Android; `canAskAgain` is not used            | Minor     | Open   |
| P-15 | Spec 001 is not annotated, unlike spec 002's T002; its RF-011 and scope lines will contradict the app with no pointer                                             | Minor     | Open   |
| P-16 | The 1.1.0 version bump needs its own PR (`docs/release.md`, "Each release", step 1); T023 mentions the release but no task or PR carries it                       | Minor     | Open   |

### P-01 · The spec's gate and the plan's order

`spec.md` ("Constitution and ADR-010") says "Until ADR-010 is accepted, this spec cannot be approved", and `plan.md` repeats it. But "Deliveries" writes Fernando's approval in the commit "003: approval recorded" before T001, and T001 is the task that sets ADR-010 to "Accepted". Read literally, the approval comes first.

Fix: say in "Deliveries" and in T001 that Fernando's acceptance of ADR-010 is part of the same approval, and that the approval commit also sets the ADR status to "Accepted" with his words (T001 then only applies the texts), or soften the spec sentence to "cannot be implemented". Also, ADR-010 decision 3 still says "Fernando decides at the approval of this ADR" about ML Kit in development builds; T001 must rewrite that sentence with his answer (it does list it), and the approval commit should record it.

### P-02 · `barcode_ui` and `play-services-code-scanner`

`plan.md` ("What the sources say") reports that expo-camera's Android manifest carries the meta-data `com.google.mlkit.vision.DEPENDENCIES = barcode_ui` and that its Gradle file links `play-services-code-scanner`. That meta-data is the way an app asks Google Play services to download the code scanner module when the app is installed. The app never calls `launchScanner`, but the download is requested anyway, by Play services, with the network, outside the app's own Internet permission. ADR-010 discards `launchScanner` precisely because of that download ("needs the network and Play services"), and then accepts a build that may trigger it. The plan only says "looked at" before each release.

Fix (for Fernando at approval, as a new pending point): either (a) remove the meta-data (and, if possible, the code-scanner module) from the merged manifest with a config plugin in `plugins/` using `tools:node="remove"`, tested like `with-backup-exclusion`; or (b) accept it in ADR-010 decision 3 in writing, with the reason that Play services, not the app, does the download. Principle 3's new wording ("send nothing out of the device") should match whichever is chosen. T014 must list the meta-data entries of the merged manifest next to the permissions.

### P-03 · A failed save and the reader that reads again

Plan pending 6 proposes: after a failed save, the question closes, the message shows over the reader, and the reader "reads again, so pointing at the code again is the try again". But the phone is still pointing at the code: `onBarcodeScanned` fires again within a frame or two (the 500 ms dedupe of expo-camera is per identical event, and the step change resets `reading`), the store goes from `reading`+`saveFailed` to `summary` or `nameInUse`, and the coach sees the message disappear and the same question reappear. If the failure is permanent (disk full), this loops. D108 ("one reading per code, it only reads again if the coach goes back to the reader") says the opposite of what the proposal does.

Fix: change the proposal in pending 6 to the alternative (back to the list of teams with the message) or to "the message shows and the reader stays stopped until the coach presses a button". Either needs one more line in the spec (a failed save closes the reader or stops it) and a changed "Done when" in T013 and T019. The same applies to the read of the list of teams that fails before the question.

### P-04 · "It does not count the deactivated players"

RF-123 ends its second sentence with "It does not count the deactivated players". E-089 says "«Alevín A» and 11 players (no count of deactivated players)" and E-067 gives 10 active plus Luis deactivated, so 11 includes the deactivated player; D98 asked "should the summary say how many players are deactivated?" and the answer was no. The plan and T013 and T016 follow E-089 (all players, deactivated included). The RF-123 sentence can be read the other way (11 → 10) by a Test designer.

Fix (Specifier, a wording change that needs no new decision): "The number of players includes the deactivated ones, and the summary does not say how many are deactivated."

### P-05 · The real-camera unknowns come last

The plan correctly says no automatic test reads a real code. But several things can make the whole feature fail for real, and they are tested only in T022, after 21 tasks and after the code format has been tested, frozen as a fixture (T005) and drawn (T009):

- **Character set.** In byte mode without an ECI header, scanners decide how to turn the bytes into text. Both ZXing-style readers (ML Kit on Android) and Apple's reader have a history of reading UTF-8 as ISO-8859-1 or the reverse. The plan's answer is the CRC, which turns a misread into «Este código no es un equipo…». That avoids wrong names, but if a platform misreads every accent, every Spanish team with an accent is refused on that platform and the message tells the coach nothing useful. The plan rates this "Low"; it is the failure with the highest cost and it is unverified.
- **Density.** The D86 worst case is about version 38 at level M (169 modules); an ordinary 20-player team is about version 30. On Android, CameraX's analysis stream is often low resolution by default. Whether expo-camera 58 analyses at a size that reads these codes from a phone screen is not known (not verified: `expo-camera` is not installed here).
- **Generator.** `qrcode-generator` 2.0.4's UTF-8 behaviour is verified by T009 (jsQR reads it back), but jsQR is not the camera.

Fix: put one early check on real devices after T015 (the share screen and the reader both exist after T010 and T015): the iPad or iPhone shows the T009 fixtures (usual team, ordinary 20 players, absolute worst) with accents, and the other iPhone and the friend's Android phone read them. If a platform misreads accents, the code format changes (for example a charset-safe text) before T004's fixtures and T005's frozen version 1 codes are written. Alternatively, move T022 lines 1, 2 and 8 into a "T015b" checkpoint. A delivery boundary there is also a candidate (the plan's "Deliveries" discards splitting; this is the reason to reconsider it).

### P-06 · What proves the Android permissions

Questions asked: camera only, no microphone, `INTERNET` still blocked in production, and how the plan proves it.

- The Jest tests of T014 apply the config plugins to a template manifest (`tests/plugins/blocked-permissions-project.ts`: a temporary project whose manifest has the Expo template's five permissions). They see what the config plugins write (`CAMERA` from the expo-camera plugin, no `RECORD_AUDIO` with `recordAudioAndroid: false`, `INTERNET` blocked with `APP_VARIANT=production`). They cannot see what Gradle merges in from the manifests of CameraX, ML Kit, Google's data transport and Play services.
- Only the merged manifest shows that. T014 asks for it, but names `npx expo run:android --variant release`, which builds without `APP_VARIANT=production` (INTERNET stays) and a production `prebuild`, which writes the source manifest and does not merge libraries. The merged manifest of the production variant is what has to be read: `APP_VARIANT=production` with a Gradle build, then `apkanalyzer manifest permissions` and the merged manifest (`app/build/intermediates/merged_manifests/…`).
- The final proof for E-069 is the `apkanalyzer` line of T022 on the EAS production APK and T023's Security audit; both are by hand. That is acceptable (the existing release checklist does the same) but should be said: no automatic test catches a library update that adds a permission, and `blockedPermissions` (`tools:node="remove"`) is what would remove one. From memory, not verified here: ML Kit's common library and Google's data transport usually declare `ACCESS_NETWORK_STATE` and `INTERNET`.
- Cheap defence in depth: add `android.permission.RECORD_AUDIO` to `android.blockedPermissions` too, so "never added" holds even if a library starts declaring it (ADR-010 says "never added"; today only an option of the plugin enforces it). The existing tests with exact blocked lists would be updated in T014 (it already says so).
- T014 should also list `uses-feature` and `meta-data` entries of the merged manifest, not only `uses-permission` (see P-02; the plan says expo-camera has no `uses-feature`, so devices without a camera can install the app, which D107 relies on).

### P-07 · The Android tablet

RF-129 and the scope say "any two of iPhone, iPad, Android phone and Android tablet". D106/D110 give the devices: iPhone, iPad and a friend's Android phone; no tablet. The plan's "Risks" row accepts it ("Certain", recorded in `summary.md`) and T022 says "Not tested on a real device: the Android tablet", but Fernando is not asked. Rule 3 of `AGENTS.md`: the spec rules. Add it as a pending question ("do you accept RF-129 as checked for the Android tablet only through Jest sizes and, if possible, a tablet emulator?") and record the answer in the spec (for example a line in RF-129 or a clarification).

### P-08 · Documents T001 leaves out

- ADR-010 decision 8 rewrites "Children's data" in `docs/security.md` and drops "and the stores are told that the app collects no data", while "Before each release" still says "Declare in the App Store and Google Play that the app collects no data". The ADR's consequences say the declarations must account for ML Kit, but the checklist item is not changed. Keep the sentence or change the release item in the same T001, so the two lines do not disagree.
- `docs/release.md` ("Checking the APK on the Mac") says only that `INTERNET` must not appear; after this spec `CAMERA` is expected. One line.
- Principle 1 ("Inform, never block … the only limit is 5 X") and the first paragraph of `AGENTS.md` ("never blocks the coach, except for the limit of 5 X per period") are read against RF-116 (no code is shown for a team that is too large) and RF-121 (an invalid code is refused whole). The plan's constitution check argues it; ADR-010 does not. One sentence in the ADR ("principle 1 is about marking the grid") would close it, or none if Fernando prefers; the spec decisions are his (D87, D96).

### P-09 · No example for the no-camera case

RF-119 now includes "a device with no camera, or whose camera cannot be started or is in use": D107 was answered, and "Criterion: E-087" is the denied-permission example. The behaviour is in T015 (the `onMountError` test) but has no E. Add an example (for example E-096, which means the counter moves to E-096 in ADR-004 and T002) or accept that it has none, since there is no way to try it on a real device. Plan note: the iOS simulator has no camera, so T021 sees it on iOS only if `onMountError` fires there, which the plan itself says it may not.

### P-10 · Capacity figures

I rechecked the arithmetic of "Capacity": team part `172 + P`, player `91` bytes, `P = 1,839`, prefix 19 bytes, total 2,030; 23 players 2,306; 24 players 2,398. All are right. Level capacities (L 2,953, M 2,331, Q 1,663, H 1,273 bytes at version 40) are right as I know the ISO table. Observations:

- By my memory of the byte-mode capacity table at level M (v37 holds 1,989 and v38 2,099 bytes), 2,030 bytes is version 38 (169 modules), not "39–40 (173–177 modules)"; and 1,275 is version 30, not "29–30" (v29 holds 1,264). Not verified here. T009 measures the real versions anyway; correct the table then.
- "The domain and the library agree by construction" is not by construction: two independent numbers (2,331 in the domain, the library's own limit) are compared by a test. That is fine; say "by a test".
- 2,030 bytes assumes names without `"`, `\` or control characters (each takes 2 or 6 bytes in JSON). A 40-character name full of quotes is 80 bytes like an accented one, so the D86 worst case stands; a name with 3-byte characters does not fit, as the plan says.
- The decoder accepts up to 2,953 bytes and the encoder emits at most 2,331: harmless, and it lets a later version use level L.

### P-11 · Hand-written UTF-8

`utf8Bytes` and its lone-surrogate rule in `src/domain/text-bytes.ts` are code to write, test and mutation-test. `TextEncoder` is a global of Hermes (React Native 0.74 and later) and of the Jest environment, not a package, so the domain could use it without breaking "imports nothing external". If it is not available in jest-expo 58 or Hermes, keep the hand-written one. Ask the Implementer to check before T003 (principle 6; the plan's own "Nothing just in case"). `crc32` stays.

### P-12 · Task size

T014 (install, config, new builds, a Release APK and a production Gradle build, a permission inventory, an APK size measurement, tests, `review.md`) and T016 (a route, the list change, a dialog, five texts, four test files, a round trip with jsQR, four sizes) are likely over three hours; T010 and T015 are close. Same precedent as P-08 of spec 002 and P-11/P-27 of spec 001. Suggest splitting T014 into "install and plugin" and "inventory of the built manifest", and T016 into "import screen with the summary" and "button on the list". Not blocking.

### P-13 · Glossary

Rule 7 of `tasks.md` forbids using the glossary names before T001, and ADR-010 decision 7 adds eight rows. Names used by the plan and not in them: `ImportMessage`, `TeamImportState`, `ImportResult`, `ImportedTeamValues`, `TeamCodeEncoding`, `TEXT_MAX_LENGTH`, `newTeamImport`, `QrModules`, `qrModules`/`qrPath` are there, `TeamShareView` is there. The architecture says "A new concept is added here before it is used", and ADR-008 lists types as well. Add the missing ones to decision 7 (one row of "—" meaning each is enough) or say the glossary lists concepts and not every type.

### P-14 · Settings and the permission

The plan says "on iOS, changing the permission ends the app, so it opens on the list of teams; on Android the reader asks for the status again when the app becomes active". The iOS claim is unverified (it depends on the iOS version and the permission) and only T022 line 6 touches it. If iOS does not end the app, the reader is left on the denied message with a stale status. Re-reading the permission on `AppState` `active` on both platforms costs the same lines. Also `canAskAgain` is named in "To learn" but not used in the design; the spec asks for the settings button in every denial, so it can stay unused, but then say so.

### P-15 · Spec 001

Spec 003 ("Changes to spec 001") decides not to edit spec 001, unlike spec 002, whose T002 added dated notes there. Consequence: a reader of spec 001 sees RF-011 and the scope ("Sharing, exporting and backups" out) with no pointer to the new behaviour. `AGENTS.md` allows a medium change to a closed spec that keeps it closed. Optional: one dated note in spec 001 pointing to spec 003 in T002. Fernando's call.

### P-16 · The version and the release

Pending 8 plans a test APK from the branch and "version 1.1.0 after the merge". `docs/release.md` says the bump of `version` in `app.json` goes through a PR merged to `main` before the build. T023 says "the 1.1.0 release then follows `docs/release.md`", but nothing says that the bump is a PR of its own (a small change, `SMALL-NN`) or part of this PR. Decide in pending 8: if the bump is in this PR, the test APK of T022 already has 1.1.0 and the friend's install is an update from 1.0.0 with a higher `versionCode` (as the plan says it is).

## Checks done

### Every RF and E has a task, every task points to IDs that exist

- RF-113–RF-130: each is on at least one task line (RF-113 T007, T010, T020; RF-114 T004, T005, T007, T009; RF-115 T010, T020, T022; RF-116 T003, T004, T007, T009, T010, T020; RF-117 T004, T005, T008, T010, T014, T017, T022; RF-118 T013–T016, T021, T022; RF-119 T014, T015, T021, T022; RF-120 T013, T015, T016, T021; RF-121 and RF-122 T005, T013, T019; RF-123 T013, T016; RF-124 T011–T013, T016, T022; RF-125 T013, T016; RF-126 T011, T012, T016, T019; RF-127 T006, T013, T018, T022; RF-128 T013, T018, T022; RF-129 T010, T015, T016, T022; RF-130 T017, T020, T021, T022).
- E-067–E-095: all 29 are on a task line. E-078 only on T006 (a pure domain example, enough). E-086 and E-090 have no real-device line and say so (T022 "Not tested on a real device"); they are proved in Jest (T005, T013, T019; T011–T013, T019).
- Every ID on a task exists in the spec. The IDs on T022 and on T020/T021 (no test code, Maestro `name` and device lines) also appear on earlier tasks with Jest tests, so `check-traceability.mjs` cannot be left with an untested ID by ticking T022; E-069 is tested in config form in T014 and E-095 in T010. T001, T002 and T023 carry no IDs. The ID counter written in T002 (RF-130, E-095, D110) matches the spec; the next free ones are RF-131 and E-096 (see P-09 if an example is added).
- No open `[DOUBT]` in the spec (the only match in the folder is the rule text of `tasks.md`, rule 6).

### Order of the tasks

Documents (T001–T002), then domain (T003–T006), state (T007), packages (T008), UI (T009), app (T010), data (T011), state (T012, T013), config (T014), UI (T015), app (T016–T019), Maestro (T020, T021), device test (T022), close (T023). Tests before code in each task (the cycle of `AGENTS.md`); domain before the layers that use it; each package is installed before the code that uses it; ADR-010 and the glossary are applied before any code. No dependency points forward. The US2 state needs the rules of US3 and US4, and `tasks.md` says so as the reason for putting all domain rules first. `T017` (links) comes after the routes exist and before the close; between T016 and T017 the import route can be opened by a link on this branch only, which is harmless.

### The ADR and the constitution and architecture changes

- Constitution: principles 3, 5 and 7 and the change log are in ADR-010 decisions 1, 2, 6 and 9; the plan's constitution table changes nothing else. `AGENTS.md` rule 9 is decision 6. Architecture: the stack rows and the "Tests" row, the layers sentence, "Permissions", the "Interface texts" convention and the glossary are decision 7. Security: decision 8. Principles 1, 2, 4, 6, 8–19 are met without a change (see P-08 for principle 1).
- The ESLint package rule for `qrcode-generator`, `react-native-svg` and `expo-camera` is in T008 and T014 and has the form of the existing rules in `eslint.config.js` (`onlyPackages`, `disallow` by layer). `src/state/` already may not import `react-native`. `jsqr` outside tests is a source test.
- Third-party code, each with what was and was not verified:
  - `qrcode-generator`, `react-native-svg`, `jsqr`: facts come from the plan (npm registry, read 2026-12-18); not re-checked here. None is in `package.json` or `package-lock.json` yet and `node_modules` is not installed in this checkout, so I could not read their `package.json`, scripts or sources. T008 asks for `npm view <package> scripts`, `npm audit`, OSV-Scanner and Expo Doctor and records them.
  - `expo-camera` and Google ML Kit on Android: **cannot be verified in the repository** (no `expo-camera` in `package.json` or the lockfile, no `node_modules`, and this pass had no shell or network). Verified: nothing about ML Kit exists in the repo outside the plan, the ADR and the spec. Unverified: Google's statement that ML Kit may send usage metrics (documentation, not reachable even to the Planner); the Gradle dependencies and the `barcode_ui` meta-data of `expo-camera` 58.0.15 (the Planner read the `sdk-58` branch); the plugin options; the manifest entries that ML Kit, data transport and Play services add. All are checked by T014 on a built APK (see P-02, P-06) and by Security in T023; ADR-010 decision 3 is only as good as that check. My reading of the existing code: the project never reads the camera, the microphone or any manifest of a library today, so nothing in the current tests will catch these entries.
  - The ADR text on the production build is right: the `INTERNET` block is in `app.config.js` (`APP_VARIANT=production`) and `eas.json` sets it (ADR-009), so ML Kit's own network use cannot happen in the APK that coaches install; it can in the development and test builds, as pending 7 says. P-02 is the gap in that argument.

### Permissions

Camera only: `CAMERA` (Android), `NSCameraUsageDescription` (iOS) in `app.json` (the plan's block is the right shape for the existing plugin list); no microphone: `microphonePermission: false`, `recordAudioAndroid: false`; `INTERNET`: blocked by `app.config.js` in production, with the camera plugin in place and tested at config level (T014) and on the APK by `apkanalyzer` (T022 line 2). See P-06 for what the tests cannot see.

### Capacity and the size check

See P-10. The check lives in the domain (`fitsInOneQrCode`, bytes, not characters) and the drawing refuses what does not fit (`qrModules` is `null`), so a team too large never reaches the library. The decision to fit the D86 worst case at level M and not Q is arithmetic and holds (2,030 against 2,331 and 1,663).

### Level and proportion

Large is right: a new feature, a change of the constitution, three native packages, a permission, and a `src/domain/` change. One delivery with 23 tasks is in line with spec 002 (21) and the plan gives the reason for not splitting (US1 and US2 are both P1 and neither is useful alone). Proportion against principles 6 and 13: the plan's extras (a version and a check value in the code, a frozen version 1 fixture, jsQR round trips, two Maestro flows, a device checklist) each answer a risk the spec names (RF-121, RF-122, RF-116, RF-129) and none is "just in case"; the one to question is the hand-written UTF-8 (P-11). The two risks that could make the whole feature fail, the real camera and the Android tablet, are P-05 and P-07.

### Texts

The 17 keys of the spec table, the plural pair of `confirm.importTeam.message` (the same pattern as `confirm.deleteTeam`), and `error.saveFailed` and `common.cancel`, which already exist in `src/i18n/es.json`. `interpolation.escapeValue` is `false` in `src/i18n/index.ts`, so a team name with `&` or `'` is not escaped in a label or a dialog. `ChoiceDialog` in `confirm` mode closes only with its buttons (`onRequestClose` is empty), as RF-123 and RF-128 ask. The iOS text in `app.json` is the one exception of decision 6, pinned by a test in T014 and listed word for word as in the spec table.

## Things the plan decides that the spec does not say (rule 6), beyond its ten pending questions

- **P-03:** what the reader does after a failed save is pending 6, but the proposal conflicts with D108 and loops.
- **P-02:** the Play services download through `barcode_ui` is not in the spec or the ADR.
- **P-07:** the Android tablet is accepted as untested without asking.
- **P-14:** re-reading the permission only on Android is a plan choice.
- Technical choices that are explained and need no answer: the code format (`PLANPER:1:<check>:<json>`, CRC-32, array form), level M, the share screen as a stack screen, the full-width «Compartir equipo» button (a small layout choice the spec leaves to the plan), one SQLite transaction, and `redirectSystemPath` returning `/` for the share and import paths on the first link (hardening; the spec's D92 only says the system camera does not open the app). I found no user-visible behaviour outside these and the ten points.
- Comments on the ten pending points: 1, 2, 3, 4, 9 and 10 are reasonable as proposed. 5: «Cerrar» is a better text than «Aceptar» for a button that closes a code; it needs the spec table row (Fernando's approval of the text). 6: see P-03. 7: see P-02. 8: fine as proposed; see P-16 for the version.

## New questions for the developer

In addition to the ten of `plan.md`:

11. **`barcode_ui` (P-02):** remove the Play services code-scanner meta-data from the Android build with a small config plugin, or accept it in ADR-010 as a Play services download that the app does not make?
12. **The Android tablet (P-07):** accept RF-129 as unchecked on a real Android tablet?
13. **An early device check (P-05):** accept one check on the real devices after T015, before the rest, with the possible change of the code format if a platform misreads accents or cannot read the largest code?

## Verdict

No blocking finding. The spec, the plan, the tasks and ADR-010 agree on the requirements, the order and the layers, every RF and E has a task, and the plan respects the constitution as ADR-010 changes it. The seven Important findings change the plan, the ADR or one line of the spec (P-01, P-03, P-04, P-07 are wording and a decision; P-02, P-05 and P-06 are task changes), so they should be fixed or answered before approval; the Minor ones can be fixed with them or recorded as accepted. After the ten pending questions and the three new ones are answered and the Important findings fixed, the set is ready for the developer's approval.

## Re-check (phase 4), 2026-12-18

Second pass by the reviewer subagent with a clean context, after Fernando's 14 answers (D111–D124, E-096–E-099), the update of `plan.md` and `tasks.md` (T001–T028) and ADR-010. The commit was not recorded (no shell in this pass). Read in full: `spec.md` (Clarified), `plan.md` and `tasks.md` (Draft), ADR-010 (Proposed), `docs/constitution.md`, the first analysis above, and, for the claims the plan makes about the code, `src/domain/squad-validation.ts`, `src/ui/input-limits.ts`, `eas.json` and `docs/release.md`. The files were not edited by this pass. Not verified here, as in the first pass: anything about `expo-camera`, ML Kit, `qrcode-generator` and `jsqr` (nothing is installed in this checkout).

### Status of the P-findings

| #    | Status                   | How it stands now                                                                                                                                                                                                                                                                                                                     |
| ---- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P-01 | Fixed                    | One answer approves spec, plan and ADR-010; the approval commit sets the ADR to "Accepted"; T001 only applies the texts; decision 3 no longer says "Fernando decides at the approval". The spec sentence "cannot be approved until ADR-010 is accepted" stays and holds because both happen in the same answer. See P-19 (small gap). |
| P-02 | Fixed                    | Answer 11: `plugins/with-no-code-scanner-download.js` (T015), the built manifest checked in T016 and T027, ADR-010 decisions 3 and 7, a risk row for the case that removing the entry breaks reading.                                                                                                                                 |
| P-03 | Fixed                    | D115, D116, RF-126, E-090, E-099: after a failure the coach goes back to the list, the store ignores every later `codeRead` (T013), the list shows the message (T019). The text of the read-failure message is one of the three known open points.                                                                                    |
| P-04 | Fixed                    | RF-123 and D118 now say the total includes the deactivated players; E-089, T013 and T018 agree.                                                                                                                                                                                                                                       |
| P-05 | Fixed, with one defect   | T020 puts a real-camera check on the iPhone and the iPad before the format is frozen; the Android reader stays for T027 (answer 13, risk row, accepted). The text of T020 cannot be run as written: see P-17.                                                                                                                         |
| P-06 | Fixed                    | `RECORD_AUDIO` joins `blockedPermissions` (T014); T016 builds with `APP_VARIANT=production` through Gradle, reads the merged manifest and the merger report, and lists `uses-permission`, `uses-feature` and `meta-data`; the plan says no automatic test sees the libraries' manifests and names the manual checks.                  |
| P-07 | Fixed                    | D123 and D124 in the spec, RF-129 says the tablet is not checked on a real device, a risk row, and the Maestro flows run once on an Android tablet emulator (T024, T025).                                                                                                                                                             |
| P-08 | Fixed                    | ADR-010 decision 8 keeps "the stores are told that the app collects no data" and adds ML Kit to the release item; `docs/release.md` gets the `CAMERA` line; decision 5 argues principle 1. All in T001.                                                                                                                               |
| P-09 | Fixed                    | E-096 on RF-119 and on T017 (`onMountError`); ADR-004's counter in T002 is RF-130, E-099, D124 and matches the spec. See P-21 about how D120 is recorded.                                                                                                                                                                             |
| P-10 | Fixed                    | I recomputed the table: 2,030 bytes is version 38 at M (v37 holds 1,989, v38 2,099, from memory of the ISO table), 463 bytes is version 17, "by a test" replaces "by construction". One residual figure: P-20.                                                                                                                        |
| P-11 | Fixed                    | T003 checks the global `TextEncoder` first and records the answer in the commit body.                                                                                                                                                                                                                                                 |
| P-12 | Fixed, watch three tasks | The old T014 is now T014, T015, T016 and the old T016 is T018 and T019. T013 (four test files), T017 (reader, camera double, `AppState`, four texts, three test files) and T018 (route, dialog, five texts, two test files) are still close to three hours; split them when they turn out to be too big, as in specs 001 and 002.     |
| P-13 | Fixed                    | Every name the plan uses before code is in the glossary rows of ADR-010 decision 7 (`ImportMessage`, `ImportStep`, `TeamImportState`, `ImportResult`, `ImportedTeamValues`, `TeamCodeEncoding`, `TEXT_MAX_LENGTH`, `newTeamImport`, `QrModules`, `qrPath`, `importFailed`…). P-22 is about one duplicated name.                       |
| P-14 | Fixed                    | T017 reads the permission again when the app becomes active, on both platforms; `canAskAgain` is declared unused, with the reason; T027 line 6 checks it.                                                                                                                                                                             |
| P-15 | Justified, closed        | Spec 003 decided not to edit spec 001 and lists the changes in "Changes to spec 001"; the plan keeps that decision and says a note in spec 001 is one more file in T002 if Fernando asks. The question was not among the 14; it can be one line at the approval, or dropped.                                                          |
| P-16 | Fixed                    | T026 is its own task in this PR; `eas.json` has `appVersionSource: remote` and `autoIncrement`, so the test APK and the later release get increasing `versionCode`s as the plan says, and `docs/release.md` step 1 (bump merged to `main` before the build) is met by the PR for the published build.                                 |

### Checks done

- **Every RF and E has a task.** RF-113–RF-130 and E-067–E-099: each ID is on at least one task line, and every ID on a task exists in the spec. New since the first pass: E-096 on T017; E-097 and E-098 on T006; E-099 on T013 and T019; RF-126 on T013, T018 and T019. T001, T002, T026 and T028 carry no IDs. IDs on T020 and T027 (no test code) and on the Maestro tasks also appear on earlier tasks with Jest tests, so `check-traceability.mjs` is not left with an untested ID.
- **No open `[DOUBT]`** in the spec; the 14 answers are in "Clarifications" (D111–D124), and answers 10–13 (ML Kit, the plugin, the test APK and version, the early check) are recorded in the plan and ADR-010, which is enough because they change no behaviour the coach sees.
- **Spec, plan, tasks and ADR agree on:** the 18 texts (the spec table, the list in "Texts", each task's "Done when"; `share.close` and `import.cameraUnavailable` included), E-081/E-097/E-098 and T006 (36 characters plus « (2)», 35 plus « (2)» when a space is cut, the first free number checked on the cut name), the summary count (D118), the reader that stays stopped after a failure (D108, D115, D116), the order T001–T028, the file list, the permissions (`CAMERA` only, `RECORD_AUDIO` blocked twice, `INTERNET` blocked in production), and the wording of principles 3, 5 and 7 as ADR-010 decisions 1, 2 and 6 write them against `docs/constitution.md` as it is today. The plan's "validity" rule matches the code: `validateTeamInput` trims (so "unchanged" is a comparison against the input), `validatePlayerInput` never trims the number, `VALID_NUMBER` refuses «07», and the 40 limit is only in `NAME_MAX_LENGTH`, so `toSharedTeam` must check the length itself, as the plan says.
- **Order of tasks:** no dependency points forward except the one in P-17. The libraries come before the code that uses them (T008, T014), the config plugin and the manifest check (T015, T016) after `expo-camera` and before the reader, the domain before state, state before the screens.
- **New dependencies:** unchanged since the first pass (`expo-camera`, `react-native-svg`, `qrcode-generator`, `jsqr` for tests); each has its reason, alternative, licence and review in `plan.md`. Level Large is right.
- **Nothing new invented (rule 6):** the answers add no behaviour that Fernando did not accept, apart from what P-18 and P-21 point at. The `importFailed` flag, the way back to the list and `redirectSystemPath` are technical choices that the plan explains.

### New findings

| #    | Finding                                                                                                            | Severity  | Status |
| ---- | ------------------------------------------------------------------------------------------------------------------ | --------- | ------ |
| P-17 | T020 (the early device check) needs the name question (T022) and the messages (T023), which come after it          | Important | Open   |
| P-18 | Nothing says when the message over the reader (`notATeam`, `newerVersion`) goes away                               | Minor     | Open   |
| P-19 | The approval commit does not set the spec's status to "Approved"                                                   | Minor     | Open   |
| P-20 | The "ordinary D86 team" is 1,240 bytes only with one-digit numbers; T004 states it as exact                        | Minor     | Open   |
| P-21 | The record of the answers has three small mismatches (D120, the "P-10" citation, the numbering of questions 11–14) | Minor     | Open   |
| P-22 | `importTeam` is the name of two different functions (data layer and squad store)                                   | Minor     | Open   |

### P-17 · T020 cannot be run with what exists at T020

T018 builds the import screen with the summary only; the name question is T022 and the messages are T023. At T020, therefore:

- Line 1 ends with "the iPhone shares it back and the iPad imports it (name question, «Crear»)". The iPad still has the original team, so the store goes to `nameInUse`, and the screen has nothing to show for that step: the reader is stopped and the coach sees no question and no way out except Back.
- Line 1 also says the summary appears "not «Este código no es un equipo…»". That message does not exist until T023. A code refused because the camera misread an accent (the case the line is looking for) shows nothing at all, so Fernando cannot tell "refused for the check value" from "not read yet".

This is tied to the second open point (where the early check goes), but it is a defect of the text of T020 whatever the answer is. Fix, either way: (a) move T022 and T023 before T020 (the check is still before the Maestro flows, the links work and T027, and the name question and the messages are already in place); or (b) keep T020 where it is and reword it: the return trip uses a team name that is not in use (or the original is deleted first), the pass signal is "the summary appears", the failure signal is "nothing appears", and the plan says the screen at that point has no messages. (a) is the smaller change and tests the real screens. Also say in T018 what the screen does for `nameInUse` and for a message until T022 and T023 (nothing, by design), so the Test designer does not invent it.

### P-18 · When the reader's message goes away

RF-121, RF-122 and D94 say the reader "stays open to read another code", and T023 says the message shows "over the reader, which keeps reading". Neither the spec nor the plan says when the message disappears: with the next code that can be imported (the step changes), when the camera stops seeing the code, after some seconds, or never until the coach leaves. With the store as designed it stays until a valid code is read. The Test designer would have to choose. Record the choice in the plan as a layout decision (suggestion: it stays until a code that can be imported is read or the coach leaves the reader; no timer), and say so in T023.

### P-19 · The status of the spec in the approval commit

`plan.md` ("Deliveries") and `tasks.md` list what the commit "003: approval recorded" writes: "Approved by" in the spec and the plan, the plan "Approved", the ADR "Accepted". The spec's own status ("Clarified") is not in the list, and T002 then sets "In progress". The spec template has the state "Approved" between them. Add "sets the spec to Approved" to the description of the commit in both files.

### P-20 · Bytes of the ordinary D86 team

"Capacity" counts 55 bytes per player for the ordinary team (a name of 47 bytes with its quotes and a number of one digit, `"7"`, 3 bytes). With two-digit numbers, which the absolute worst case uses (`"12"`, 4 bytes), each player is 56 bytes and the team is 1,260 bytes, 4 below the version 29 limit (1,264). T004's "Done when" says the ordinary team "is 1,240 bytes" as if exact. Fix: define the numbers of the fixture (the plan's figure holds with one-digit numbers), or write "about 1,240 to 1,260" and a version "29 or 30". Not a risk for the decision (it fits at M with room either way).

### P-21 · Recording of the answers

- D120 ("an example for the no-camera case, E-096", "Accepted (review P-09)") is recorded as Fernando's answer in the chat, but it is not one of the 14 questions listed in `plan.md`, "Answers and findings" (the 14 give D111–D119 and D121–D124). If he did say yes, nothing changes; if not, it is a Specifier addition that his approval of the spec covers, and the table should say so.
- The paragraph "Doubts" of the spec says D111–D124 come from "P-03, P-04, P-07, P-10"; the table says D120 is from P-09, and P-10 (capacity figures) gave no decision. Read "P-10" as "P-09".
- `plan.md` says questions 11–13 were the reviewer's and 14 the orchestrator's. In the table, 12 is the plan's own pending 8 (the APK and the version) and the reviewer's question 12 (the Android tablet) is 14; question 13 is the reviewer's. No effect on the content.

### P-22 · Two functions called `importTeam`

The data layer exports `importTeam(db, values)` (T011) and the squad store gets `importTeam(team, name)` (T012), which calls the first. In `squad-team-import.ts` that needs an alias or a rename; the glossary lists both names in the same row. Choose a different name for one (for example the data function) before T001, since the glossary gate (rule 7 of `tasks.md`) makes later renames go back through ADR-010 and the plan.

### Open points of the developer, not counted as findings

1. The text of the message when reading the list of teams fails (D116, E-099): the plan shows `error.saveFailed` on the list for both failures, and the spec says only "an error message".
2. The place of the early device check (T020), which P-17 touches: see its fix.
3. How long the failure message stays on the list of teams: the plan's choice is until the coach leaves the list.

### Verdict of the re-check

No blocking finding. The first analysis's findings are all fixed or justified (P-15 is a choice for Fernando, not a defect). One Important finding is new (P-17) and five Minor ones; none changes a requirement or an example. Once Fernando answers the three open points, the Planner should (1) rewrite T020 or reorder T020, T022 and T023 as P-17 says, and (2) fix the Minor items P-18 to P-22 or record them as accepted; they are wording and ordering changes in `plan.md`, `tasks.md`, the spec text and ADR-010's glossary, with no new decision. With those, the set is ready for the developer's approval. Rule 6 and the constitution are met as ADR-010 changes it.

## Findings of the Codex review of PR 58 (2026-12-18, commit bdcf930)

Both are comments of the automated Codex reviewer on the documents; each was checked against the files before acting. Fixed in commit "003 F-003-01" (the commit message should have used one ID per finding; the IDs are kept as written).

- **F-003-01 · A partly covered code cannot always show the message (RF-121, E-084).** Valid. A camera that cannot read a code delivers no text to the app, so the reader keeps waiting and shows nothing; one that error correction can read is a valid team. The message is only for a text that was read and is not a team. Fixed in E-084 of the spec and in T022 and T027.
- **F-003-02 · 20 emoji per name do not make a team too large (RF-116, E-093).** Valid. An emoji is 4 bytes but 2 UTF-16 units, so a name of 40 units has 20 of them and takes 80 bytes, the same as 40 accented letters: the team fits (2,030 bytes). Only 3-byte characters such as «€» (120 bytes per name) make it too large. Fixed in T004 S11 and in the plan's "What may not fit".
- **F-003-03 · «Alevín A» goes before «Cadete B», not between «Cadete B» and «Zaragoza» (RF-126, T012 S1).** Valid. `compareTeams` uses the Spanish order and `src/domain/team-order.test.ts` already requires «Alevín A» before «Cadete B». The scenario now expects it first. Found by the Codex review of PR 58 at commit ef7d476.
- **F-003-04 · A lone surrogate cannot be both accepted and stored as given (RF-121, RF-124; T005 S13, T007 S7, T011 S6).** Valid. SQLite turns a lone UTF-16 surrogate into U+FFFD when it stores a text, so a name with one cannot come back as given, and accepting it would change the data (D96 says nothing is fixed). It is refused as invalid data, like a space at an end; the two scenarios that stored one no longer do. Found by the Codex review of PR 58 at commit 8040f00.
- **F-003-05 · The Maestro step for the no-camera case must not be dropped (RF-119, E-096; T025 S2).** Valid. Dropping the step when a simulator shows neither text would remove the check that finds the failure, against rule 7 of `AGENTS.md`. The step stays; a platform that shows neither text is a finding, and a simulator limitation needs Fernando's acceptance first. Same review.

## T008 · The QR packages installed (2026-12-19)

Installed with `npx expo install qrcode-generator react-native-svg` and `npx expo install jsqr -- --save-dev`.

| Package            | Version in the lock | In `package.json`           |
| ------------------ | ------------------- | --------------------------- |
| `qrcode-generator` | 2.0.4               | `^2.0.4`, `dependencies`    |
| `react-native-svg` | 15.16.0             | `15.16.0`, `dependencies`   |
| `jsqr`             | 1.4.0               | `^1.4.0`, `devDependencies` |

These are the versions of `plan.md`, "New dependencies". The lock also gets `react-native-svg`'s dependencies: `css-select` 5.2.2, `css-tree` 1.1.3, `css-what` 6.2.2 and 9 smaller packages.

**Install scripts.** `npm view <package> scripts`, neither has `preinstall`, `install` or `postinstall`:

- `qrcode-generator`: `{ test: 'wtr' }`.
- `jsqr`: `lint`, `test`, `build`, `watch`, `prebuild` (`rimraf dist`, run only when the package is built) and `generate-test-data`.

**`npm audit`.** No high or critical advisory. All packages: 36 moderate before, 39 after. `--omit=dev`: 20 before, 23 after; `jsqr` is not in it. The three new entries are `css-what`, `css-select` and `react-native-svg`, all from the advisories below. `scripts/check-npm-audit.mjs` passes.

**OSV-Scanner 2.7.1** (`osv-scanner scan source --lockfile=package-lock.json`): **fails, exit 1**.

| OSV id              | CVSS | Package  | Version | Fixed in |
| ------------------- | ---- | -------- | ------- | -------- |
| GHSA-2xp8-p559-r942 | 5.3  | css-what | 6.2.2   | 8.1.0    |
| GHSA-4x64-245j-54h4 | 5.3  | css-what | 6.2.2   | 8.1.0    |
| GHSA-9j36-46c5-8qff | 5.3  | css-what | 6.2.2   | 8.1.0    |

**F-003-06 · `react-native-svg` brings a `css-what` with three advisories.** **Accepted with an exception until 2027-03-18** (option a, approved by Fernando on 2026-12-20, no longer blocking): `osv-scanner.toml` has one entry per advisory. It must be re-checked before the release.

- They were published on 2026-12-10, before the plan was approved; the plan did not check them.
- They come only through `react-native-svg` 15.16.0 → `css-select` 5.2.2 → `css-what` 6.2.2. There is no fixed version in range: the fix is `css-what` 8.1.0, `css-select` 5 asks for `^6.1.0`, and `react-native-svg` 15.16.2 (the newest) still asks for `css-select` `^5.1.0`.
- The three need an untrusted CSS selector. `css-select` is used only by `react-native-svg`'s CSS components (`src/css/`), which the app never imports: ADR-010 and the new tests allow only `Svg`, `Path` and `Rect`. Its code is not in the app: the orchestrator followed the imports of the root module of `react-native-svg` (113 files), which reach only `react` and `react-native`; `SvgCss` and the other CSS components exported there are stubs from `src/deprecated.tsx` that only throw a message, and `src/css/` is reached only through the `react-native-svg/css` subpath, which the new rule forbids.
- Options considered: (a, taken) an exception in `osv-scanner.toml` for the three ids, with reason, expiry of 90 days at most and Fernando's approval (`docs/security.md`, "Exceptions"); (b, not taken) an npm `overrides` to `css-what` 8.1.0, a major version that `css-select` does not declare and that is ESM only, not tried and not in the plan.

**Expo Doctor.** `npx expo-doctor@1.21.6`: 20 of 20 checks pass, so nothing is excluded in `package.json`.

**Device builds (T008 S10), 2026-12-19.** Debug builds with the dev server, on the tree of this task.

- `npm run ios` on the iPhone 17 simulator: the build succeeds with `RNSVG` and the app opens on the list of teams.
- `npm run android` on the `Medium_Phone_API_37.0` emulator: the build succeeds and the app opens on the list of teams. Android asked for the "nearby devices" permission of the development build; it was declined and the app reached the dev server through `adb reverse`.
- The first iOS attempt failed in `pod install`: the local `ios/` (2026-12-13) had a `Podfile.lock` older than the installed Expo packages. `ios/` and `android/` were regenerated with `npx expo prebuild --clean`.

**Verification.** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, `ios/` and `android/` moved out, 2026-12-19, 703 s, **exit 1, only for F-003-06**:

- types, lint, format, focused tests, traceability, database and Expo Doctor: green;
- tests: 465 suites, 6,056 tests passed; coverage 98.97 % statements, 96.12 % branches, 99.2 % lines;
- mutation score 95.99, 27 survivors (those classified in spec 001);
- dependencies: `npm audit` passes, OSV-Scanner fails on the three `css-what` advisories, so the script stops there. The two steps after it were run by hand: `gitleaks git` finds no leaks and `semgrep` passes.

A first run failed at the types step: the dev server of the device builds had written `.expo/types/router.d.ts` (generated, ignored by git), and with it `tests/app/not-found.test.tsx` does not type-check. The folder was removed and the run repeated.

**Verification after the exception, with `main` merged (2026-12-20).** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, with `ios/` and `android/` in the repo: **green, exit 0, 770 s**. 467 suites and 6,063 tests passed; coverage 98.97 % statements, 96.12 % branches, 99.2 % lines; mutation score 95.99 with the same 27 survivors; Route types, Expo Doctor (20 of 20), `npm audit`, OSV-Scanner, `gitleaks` and `semgrep` pass. `scripts/check-npm-audit.mjs` accepts the three new entries of `osv-scanner.toml` (expiry 2027-03-18, 88 days away).

## T009 · The QR drawing (2026-12-21)

**How the library makes bytes** (`qrcode-generator` 2.0.4, read before writing, rule 8). `addData` calls the global `qrcode.stringToBytes`. Its default keeps only `charCodeAt(i) & 0xff` of each UTF-16 unit, so «ñ» (U+00F1) survives but «€» (U+20AC) and every emoji do not. `qrcode.stringToBytesFuncs["UTF-8"]` exists and handles surrogate pairs. `qrModules` sets it for the call and restores the previous function in a `finally`; `make()` throws a string (`code length overflow`) when the text does not fit version 40, and `qrModules` returns `null` for it.

**Measured fixtures (S17)**, with the code of this task, level M, UTF-8:

| Fixture                          | Bytes | Version | Modules a side |
| -------------------------------- | ----- | ------- | -------------- |
| Usual team (14 players)          | 461   | 17      | 85             |
| Ordinary D86 team                | 1,251 | 29      | 133            |
| D86 absolute worst (20 players)  | 2,030 | 38      | 169            |
| Text of exactly the capacity     | 2,331 | 40      | 177            |
| 1,664 ASCII bytes (over level Q) | 1,664 | 34      | 153            |

All match the table of `plan.md` (P-20: the ordinary D86 team is version 29), so `plan.md` does not change. 2,332 bytes give `null`, as `QR_CODE_CAPACITY_BYTES` says.

**Verification.** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, `ios/` and `android/` in the repo, 2026-12-21: **green, exit 0**, about 15 minutes. 474 suites and 6,209 tests passed; coverage 98.98 % statements, 96.06 % branches, 99.21 % lines; mutation score 95.99, 27 survivors (the same as before, none in the new files). A first run stopped at the format step only because this section was not formatted yet.

## T010 · The share screen (2026-12-21)

**What was built.** The route `teams/[teamId]/share`, the button «Compartir equipo» on the team screen, the title of the route in the layout and the five texts in `es.json`. The route asks the store for `shareTeam(teamId)` once per visit, in a focus effect, and imports no repository and no function of `src/domain/`. The code is drawn by `TeamQrCode` inside `share-code-area`, with `size` equal to the shorter side of what that area reports. A team too large, or a code the drawing cannot fit, shows only `share.tooLarge`.

**Checks.**

- `npx jest tests/app/team-share`: 7 suites, 78 tests, all green on the first run after the code; no test was edited.
- Not verifiable in Jest: the real geometry (size on screen, column and row). It waits for the devices (T022, T027).
- `scripts/verify.sh`: see "Verification" below.

**Verification.** `scripts/verify.sh`, 2026-12-21: **green, exit 0**. 481 suites and 6,287 tests passed; mutation score 95.99, 27 survivors (the same as before). Two lessons of the first runs: the chrome lists of two test helpers (`tests/support/team-screen.ts` and `tests/support/team-matches.ts`) needed «Compartir equipo» added, as for any new button of the team screen (29 old tests read it as a player); and `ShareTeamScreen` was split in two components to stay under 60 lines per function.

## T011 · Saving an imported team (2026-12-21)

**What was built.** `src/data/team-import-repository.ts`: `ImportedTeamValues` and `createTeamWithPlayers`, one transaction with one insert of the team and, when there are players, one insert of all of them. Nothing is caught, so a failure rolls everything back and reaches the caller.

**Checks.**

- `npx jest src/data/team-import-repository`: 2 suites, 29 tests, all green on the first run after the code; no test was edited.
- `tsc`, ESLint and Prettier on the new files: clean.

**Verification.** `STRYKER_INCREMENTAL=1 npm run verify`, 2026-12-21: **green, exit 0**, about 15 minutes. 484 suites and 6,318 tests passed; coverage 98.97 % statements, 96.14 % branches, 99.18 % lines; mutation score 95.99, 27 survivors (the same count as before). It ran in a copy outside the repository (a temporary git worktree at `9079fb0` with `npm ci`, plus the five files of this task staged), because a parallel session had a worktree under `.claude/worktrees/` and Jest in the main checkout would also run its stale test copies. A first run was cut off by a restart of the machine and gave no result.

## T012 · Importing a team into the list (2026-12-21)

**What was built.** `src/state/squad-team-import.ts`: `ImportResult`, `ImportFailure`, `importTeam` (reads the sorted list, saves through `createTeamWithPlayers`, sets `teams`), `markImportFailure` and `clearImportFailure`. `squad-store.ts` only wires `importTeam`, `importFailure`, `markImportFailure` and `clearImportFailure`. `toTeam` and `sortedTeams` moved to `src/state/squad-team-list.ts`, which both use.

**Checks.**

- `npx jest src/state`: 96 suites, 1,049 tests, all green; no test was edited.
- `tsc` and ESLint on `src/state`: clean.

**Verification.** `STRYKER_INCREMENTAL=1 npm run verify`, 2026-12-21, in the main checkout with `ios/` and `android/` moved aside and put back: **green, exit 0**. 489 suites and 6,405 tests passed; coverage 99.01 % statements, 96.23 % branches, 99.23 % lines; mutation score 95.99, 27 survivors (the same count as before; 1,074 of 1,078 results reused); Expo Doctor 20 of 20; no leaks; static analysis passed.

## Finding of the Codex review of PR 58 on links (2026-12-21)

- **F-003-07 · P1 · A link that starts the app can open a team's share screen (RF-117, D92).** Source: Codex review of PR 58. The link that starts the app was followed whatever its path, so an external link could open the share screen of a team, with its QR code, without the coach choosing to. **Status: fixed.**
  - **What changed:** `src/app/+native-intent.ts` (the filter of T023, brought forward): for the link that starts the app it returns `/` when Expo Router would resolve the address to `teams/<any>/share` or `teams/import`; any other address comes back unchanged, and a link received while the app runs is still ignored (SEC-S11-1).
  - **Forms checked:** bare paths and the app scheme with one, two or three slashes or none; upper case; query, hash, trailing and doubled slashes; percent-encoded digits and dot segments; backslashes, tabs, newlines and spaces; a user before the host; other schemes and `https`; the launcher addresses `?__expo_url=` and `expo-development-client/?url=`. Unchanged: the other routes, the near misses, `planificadorperiodos:///` and a development launcher that points at Metro. Tests: `tests/app/native-intent.links.test.ts` and `tests/app/links-at-start.share.test.tsx`.
  - **Checked in Jest only, not on a device.**
  - **Test helper changed:** `openShareAlone` in `tests/support/team-share-screen.ts` opened the share route with `initialUrl`, which goes through the filter as the link that starts the app, so 9 tests of `tests/app/team-share.odd-data.test.tsx` failed. The test designer changed only that helper: the app starts on the list and navigates to the route, which it checks is the only screen.
  - **Verification:** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` (because `tests/support/` changed), with `ios/` and `android/` moved aside and put back, 2026-12-21: **green, exit 0**, 697 s. 491 suites and 6,600 tests passed; coverage 99.02 % statements, 96.25 % branches, 99.24 % lines; mutation score 95.99, 27 survivors (the same count as before; no result reused); Expo Doctor 20 of 20; no leaks; static analysis passed.
  - **For the Security audit (T016, T028), not verified:** Expo Router's `_sitemap` screen is on, because `app.json` does not set `sitemap: false`.

## T013 · The import session (2026-12-21)

**What was built.** `src/state/team-import-store.ts`: `ImportMessage`, `ImportStep`, `TeamImportState`, `TeamImportStore` and `createTeamImport`, a Zustand store that decodes each text read while `reading`, reads the names of the teams to choose between the summary and the name question, and saves or drops the received team once. `src/state/app-stores.ts` gains `newTeamImport()`.

**Checks.**

- `npx jest src/state/team-import-store`: 5 suites, 60 tests, all green on the first run after the code; no test was edited.
- `tsc`, ESLint and Prettier on `src/state` and `tests/support`: clean.

**Verification.** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` (because `tests/support/` changed), 2026-12-21, with `ios/` and `android/` moved aside and put back: **red, exit 1**, 716 s, at "Dependencies". Passed before it: route types, types, lint, format, focused tests, 496 suites and 6,660 tests, coverage 99.04 % statements, 96.29 % branches, 99.25 % lines, traceability, database, Expo Doctor 20 of 20, mutation score 95.99 with 27 survivors (the same count as before). `scripts/check-npm-audit.mjs` then failed: `unapproved high or critical advisories: GHSA-rwwr-mcmf-whxp: plist`. The steps after it, run by hand: OSV-Scanner **exit 1**, gitleaks no leaks, Semgrep exit 0.

| OSV id              | CVSS | Package | Version | Fixed in | Comes from                                                                                 |
| ------------------- | ---- | ------- | ------- | -------- | ------------------------------------------------------------------------------------------ |
| GHSA-rwwr-mcmf-whxp | 8.7  | plist   | 3.1.1   | 5.0.1    | `expo-splash-screen` → `@expo/config-plugins` → `xcode` → `simple-plist` (asks for ^3.0.5) |
| GHSA-wp8c-jm64-5g84 | 8.7  | parse5  | 7.3.0   | 8.1.1    | `jest-expo` → `jest-environment-jsdom` → `jsdom` (development only)                        |

This task changes no dependency: `package.json` and `package-lock.json` are those of `06e3f1d`. Both OSV records were modified on 2026-12-21.

**Verification after SMALL-32.** `main`, with SMALL-32 (PR 64: dated exceptions for both advisories), was merged into the branch; the one conflict, in `osv-scanner.toml`, was solved by keeping the entries of both sides and joining the two header lines. `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, 2026-12-22, on the merged tree with this task: **green, exit 0**. 497 suites and 6,662 tests, coverage 99.04 % statements, 96.29 % branches, 99.25 % lines, Expo Doctor 20 of 20, mutation score 95.99 with 27 survivors, dependencies, secrets and static analysis clean. OSV-Scanner reports one unused exception, GHSA-c6wh-w8c3-cv3g (`glob`), for the dependency audit before publishing.

## T014 · The camera and its permissions (2026-12-22)

**What was built.** `expo-camera` **58.0.15** (MIT), installed with `npx expo install expo-camera`; its entry in `app.json` with the iOS permission text, `microphonePermission: false` and `recordAudioAndroid: false`; `android.permission.RECORD_AUDIO` in `android.blockedPermissions`; `expo-camera` in the ESLint package rule of ADR-010. The install added four packages to `package-lock.json`: `expo-camera`, `barcode-detector`, `zxing-wasm` and `@types/emscripten` (a type package that comes with them; `plan.md` does not name it).

**Checks.**

- The tests of the task: 8 suites, 276 tests, all green; no test was edited. Before the code, 52 failed and 224 passed (the Test designer's count).
- `tsc`, ESLint and Prettier: clean.
- `npm audit --omit=dev` through `scripts/check-npm-audit.mjs`: no unapproved high or critical advisories. No new exception.
- OSV-Scanner: 1,294 packages, no issues found, 16 advisories filtered by the existing exceptions; GHSA-c6wh-w8c3-cv3g unused, as before.
- Expo Doctor: 20 of 20.

**Builds (S13).** `ios/` and `android/` were regenerated with `npx expo prebuild` before building, because `expo run` does not apply a changed `app.json` to folders that already exist. Both builds are Debug development builds.

- `npm run ios -- --device 02C4A817-EA7B-43CA-8B50-78DE78A8DDDF` (iPhone 17 simulator, iOS 26.5): build succeeded, 0 errors, and the app opened on the list of teams. The built `Info.plist` has `NSCameraUsageDescription` with the text of the spec and no `NSMicrophoneUsageDescription`.
- `npm run android` (emulator `Medium_Phone_API_37.0`): `BUILD SUCCESSFUL`, and the app opened on the list of teams. The installed app asks for `CAMERA` and not `RECORD_AUDIO`.
- Metro, the emulator and the adb server started for these builds were stopped afterwards.

**Verification.** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` (because `tests/support/` changed), 2026-12-22, with `ios/` and `android/` moved aside and put back: **green, exit 0**. 500 suites and 6,793 tests passed; coverage 99.04 % statements, 96.29 % branches, 99.25 % lines; Expo Doctor 20 of 20; mutation score 95.99, 27 survivors (the same count as before); dependencies, secrets and static analysis clean.

## T015 · The request to download the code scanner removed (2026-12-22)

**What was built.** `plugins/with-no-code-scanner-download.js`, listed once in `app.json`, after `expo-camera`. With `withAndroidManifest` it declares the `tools` namespace on `<manifest>` and leaves inside `<application>` exactly one `<meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" tools:node="remove"/>`, replacing any entry with that name. No new dependency.

**Checks.**

- `tests/plugins`: 16 suites, 328 tests, all green; no test was edited. Before the code, 20 failed and 308 passed.
- S10: `npx expo prebuild --platform android` and then `npm run android` (emulator `Medium_Phone_API_37.0`, Debug development build): `BUILD SUCCESSFUL`, and the app opened on the list of teams. `android/app/src/main/AndroidManifest.xml` has the removal entry and the `tools` namespace once.
- The merged manifest of the APK was not read: that is T016.
- Metro, the emulator, the adb server and the Gradle daemon started for this build were stopped afterwards.

**Verification.** `STRYKER_INCREMENTAL=1 npm run verify` (`tests/support/` did not change), 2026-12-22, with `ios/` and `android/` moved aside and put back: **green, exit 0**. 502 suites and 6,824 tests passed; traceability OK; Expo Doctor 20 of 20; mutation score 95.99, 27 survivors (the same count as before); dependencies, secrets and static analysis clean. The Jest step took about 22 minutes because the Mac went into maintenance sleep during the run.

## T016 · The built Android manifest (2026-12-22)

**State: finished.** Two inventories (S7): the first below, then `ACCESS_NETWORK_STATE` blocked with Fernando's approval and a second build and inventory, at the end of this section.

**Builds (S1, S6).** The first two, in the same way, on this Mac:

```sh
APP_VARIANT=production npx expo prebuild --platform android --clean
cd android && NODE_ENV=production APP_VARIANT=production ./gradlew --no-daemon :app:assembleRelease
```

- This branch at `435e0c0`: `BUILD SUCCESSFUL in 10m 8s`.
- `main` at `79c04bd`, in a separate worktree with its own `npm ci` (removed afterwards): `BUILD SUCCESSFUL in 24m 10s`.
- Both APKs are signed with the debug key of the generated project (`CN=Android Debug`, certificate SHA-256 `fac61745…1033b9c`), not with the release keystore.
- The merger report shows `INTERNET` removed by the app's manifest (rejected from `expo.modules.filesystem` and `transport-backend-cct`), so this is the production variant.

**APK size (S8).** Universal APKs with four ABIs.

| Build       | Bytes       | MiB   |
| ----------- | ----------- | ----- |
| `main`      | 102,328,651 | 97.6  |
| This branch | 131,037,125 | 125.0 |
| Difference  | +28,708,474 | +27.4 |

This is more than the "few megabytes" of `plan.md`, "Risks". ML Kit's `barcode-scanning` 17.3.0 alone brings `libbarhopper_v3.so` for the four ABIs (4.9, 3.2, 6.1 and 5.9 MB, 20.2 MB in all) and 0.9 MB of models; a phone uses only one of the four.

**Permissions, first inventory (S2, S3).** Merged manifest `android/app/build/intermediates/merged_manifests/release/processReleaseManifest/AndroidManifest.xml`; `apkanalyzer manifest permissions`, `apkanalyzer manifest print` and `aapt2 dump permissions` show the same three.

| `uses-permission`                                                            | Comes from (merger report)                                                    | In `main` | Verdict                      |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------- | ---------------------------- |
| `android.permission.CAMERA`                                                  | app manifest (the `expo-camera` plugin) and `expo.modules.camera`             | no        | Expected (RF-117)            |
| `android.permission.ACCESS_NETWORK_STATE`                                    | `androidx.media3:media3-common`, `transport-backend-cct`, `transport-runtime` | no        | Fernando to decide           |
| `com.fernando.planificadorperiodos.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | `androidx.core:core`; declared by the app itself, `signature` level           | yes       | Fernando to decide (justify) |

`INTERNET`, `RECORD_AUDIO` and `com.google.mlkit.vision.DEPENDENCIES` are not in the merged manifest or in the APK. The app manifest also removes `INTERNET`, `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE`; the report rejects `expo.modules.camera`'s `barcode_ui` meta-data.

`media3-common` arrives through `expo-camera` → `camera-video` → `media3-muxer`; the two `transport` libraries through ML Kit (Google's data transport, which queues ML Kit's usage metrics).

**Features (S5).** The merged manifest declares no `uses-feature`. `aapt2 dump badging` reports these implied ones:

- `android.hardware.camera`, implied by `CAMERA` (new). It requires a camera only for store filtering: an APK installed by hand ignores it, so a device without a camera still reaches the no-camera message (D107).
- `android.hardware.screen.portrait`, implied by an activity with a portrait orientation (new; Google's code and document scanner activities declare it). Same note.
- `android.hardware.faketouch`, the default of every app (also in `main`).

**`meta-data` (S2).**

| `meta-data`                                                                                                                            | Comes from                                                    | In `main` |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | --------- |
| `expo.modules.updates.ENABLED` (`false`), `ENABLE_BSDIFF_PATCH_SUPPORT`, `EXPO_UPDATES_CHECK_ON_LAUNCH`, `EXPO_UPDATES_LAUNCH_WAIT_MS` | app manifest (Expo prebuild; `expo-updates` is not installed) | yes       |
| `org.unimodules.core.AppLoader#react-native-headless`                                                                                  | `expo-modules-core`                                           | yes       |
| `com.facebook.soloader.enabled`                                                                                                        | `expo-modules-core`, `soloader`                               | yes       |
| `android.support.FILE_PROVIDER_PATHS`                                                                                                  | `expo.modules.filesystem`                                     | yes       |
| `androidx.emoji2.text.EmojiCompatInitializer`                                                                                          | `androidx.emoji2:emoji2`                                      | yes       |
| `androidx.lifecycle.ProcessLifecycleInitializer`                                                                                       | `androidx.lifecycle:lifecycle-process`                        | yes       |
| `androidx.profileinstaller.ProfileInstallerInitializer`                                                                                | `androidx.profileinstaller:profileinstaller`                  | yes       |
| `androidx.camera.core.impl.MetadataHolderService.DEFAULT_CONFIG_PROVIDER`                                                              | `androidx.camera:camera-camera2`                              | no        |
| `com.google.android.gms.version`                                                                                                       | `play-services-basement`                                      | no        |
| `com.google.firebase.components:…BarcodeRegistrar`                                                                                     | `play-services-mlkit-barcode-scanning`                        | no        |
| `com.google.firebase.components:…VisionCommonRegistrar`                                                                                | `com.google.mlkit:vision-common`                              | no        |
| `com.google.firebase.components:…CommonComponentRegistrar`                                                                             | `com.google.mlkit:common`                                     | no        |
| `backend:com.google.android.datatransport.cct.CctBackendFactory`                                                                       | `transport-backend-cct`                                       | no        |

**For Security (T028), not asked by the scenarios.** The libraries also add components: the two delegate activities of Google's code and document scanners (not exported; the app never calls them), `MlKitInitProvider`, `MlKitComponentDiscoveryService`, `GoogleApiActivity` and the data transport services and receiver (none exported).

**Evidence on blocking `ACCESS_NETWORK_STATE`** (read from the bytecode of the resolved libraries; not tried on a device):

- `CctTransportBackend.decorate` calls `ConnectivityManager.getActiveNetworkInfo`, which needs the permission. `DefaultScheduler` calls `decorate` inside a `catch (Exception)`, before it stores the event, so the metric would be dropped with a logged warning.
- `SchedulerConfig` uses `setRequiredNetworkType` (which Android 14 and later refuses without the permission, from memory) and `Uploader` calls `getActiveNetworkInfo` unguarded. Both run only for stored events, and there would be none.
- `media3-common` uses it only in `NetworkTypeObserver`; no match in `media3-muxer` or `camera-video`. None either in the ML Kit and Play services libraries scanned.
- No source of `expo-dev-launcher`, `expo-dev-menu`, `expo-camera` or `expo-modules-core` calls it; `expo-dev-launcher` declares it in its debug manifest.

**Decision (S4).** Fernando, 2026-12-22: «Apruebo bloquear `ACCESS_NETWORK_STATE`y dejar el permiso interno como justificado». `android.permission.ACCESS_NETWORK_STATE` joins `android.blockedPermissions` in `app.json`, for every build (`plan.md`, "Deviations"). `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` is justified: `androidx.core` declares it for the app itself, with `signature` level, to protect the app's own not-exported receivers; it gives no access to data or to the device.

**Second inventory (S7).** The same two commands on this branch with `ACCESS_NETWORK_STATE` blocked: `BUILD SUCCESSFUL in 9m 23s`, debug-signed, 131,037,101 bytes (the size difference with `main` is unchanged, +27.4 MiB).

- Permissions (merged manifest, `apkanalyzer` and `aapt2`): `android.permission.CAMERA` and `…DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`. No other.
- `INTERNET`, `RECORD_AUDIO`, `ACCESS_NETWORK_STATE` and `com.google.mlkit.vision.DEPENDENCIES`: in neither the merged manifest nor the APK.
- The merger report shows `ACCESS_NETWORK_STATE` added by the app manifest as a removal and rejected from `media3-common`, `transport-backend-cct` and `transport-runtime`.
- The merged manifest differs from the first one only in that line; `uses-feature` and `meta-data` are the same.

**Not verified.** That reading a code works on Android with the permission blocked, without a crash: no build of this task was run. T027, or an emulator run before it, must confirm it, with the log watched for a `SecurityException`.

**Verification (S9).** With no `android/` or `ios/` in the working copy, `STRYKER_INCREMENTAL=1 npm run verify`, 2026-12-22: **green, exit 0**. 502 suites and 6,827 tests passed; traceability OK; Expo Doctor 20 of 20; mutation score 95.99, 27 survivors (the same count as before); dependencies, secrets and static analysis clean. Before `app.json` changed, the new expected list made 24 tests of `tests/plugins/` fail.

## T017 · The camera reader (2026-12-22)

**State: done.** The first verification was red on new advisories; the second, after the approved exceptions, is green (both below).

**What was built.** `src/ui/team-code-reader.tsx` (`TeamCodeReader`) and the four `import.*` texts in `es.json`. No new dependency and no native build.

**What the SDK 58 docs say (rule 8).** `expo-camera`: `useCameraPermissions` returns the status, the request method and the get method; `onMountError` is called when the preview cannot start; only one camera preview can be active at a time, and `Camera` components should be unmounted when their screen loses focus. `CameraView` does not support children (a warning in the installed source, not in the docs page). `Linking.openSettings()` opens the app's page in the settings and returns a promise. `AppState` (React Native docs): `active`, `background` and, on iOS only, `inactive`; `addEventListener("change", …)` returns a subscription with `remove()`.

**Verification.** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, 2026-12-22, with no `ios/` or `android/` in the working copy: **red, exit 1**.

- Green before the failure: route types, types, lint, format, focused tests; 507 suites and 6,896 tests; coverage 99.05% statements, 96.34% branches, 98.96% functions, 99.26% lines; traceability OK; Expo Doctor 20 of 20; mutation score 95.99, 27 survivors (the same count as before).
- Red: OSV-Scanner, five advisories of `domutils` 3.2.2 (fixed in 4.1.0), published on 2026-12-22 about 18:50 UTC: GHSA-42h4-gpjh-8xhf (7.5), GHSA-5pwf-qwq7-cwxj, GHSA-f3vc-4w2g-4762, GHSA-pvqx-4ghw-x6gp and GHSA-qx47-vpjg-465w (5.3 each).
- `domutils` comes from `react-native-svg` 15.16.0 → `css-select` 5.2.2 (`^3.0.1`), added in T008 and not touched here. The latest `react-native-svg`, 15.16.2, still asks for `css-select` `^5.1.0`. No exception was added: it needs Fernando's approval.
- The steps after it, run by hand: Gitleaks no leaks (history, `src` and `tests/support`); Semgrep exit 0.

**Verification after the exceptions.** Fernando approved dated exceptions for the five advisories in `osv-scanner.toml`, until 2027-03-18, as for `css-what` (2026-12-22); `main` has no `domutils`, so they are on this branch only. `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, 2026-12-22, with no `ios/` or `android/`: **green, exit 0**. 507 suites and 6,896 tests, coverage 99.05 % statements, 96.34 % branches, 99.26 % lines, traceability OK, Expo Doctor 20 of 20, mutation score 95.99 with 27 survivors, dependencies, secrets and static analysis clean.

## T018 · The import screen (2026-12-22)

**State: done.** The first verification was red for two causes outside the task; the second is green (both below).

**What was built.** The route `src/app/teams/import.tsx` with its title in `_layout.tsx`, the summary question `src/ui/import-questions.tsx` and the texts `teams.import` and the four `confirm.importTeam.*`. The screen creates one import session per visit, lets the reader read only in the step `reading`, replaces itself with the new team after «Importar» and goes back to the list after «Cancelar» or a failure. No new dependency and no native build. As planned (P-17), it draws nothing yet for a name in use or a code that cannot be imported.

**What the SDK 58 docs say (rule 8).** Expo Router: `router.replace` navigates to a route without adding it to the history, and `router.back` goes back in the history.

**Tests.** The 58 tests of `tests/app/team-import*` were red before the code and pass with it, unchanged.

**Verification.** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, 2026-12-22, with no `ios/` or `android/` in the working copy: **red, exit 1**.

- Green before the failure: route types, types, lint, format, focused tests; 514 suites and 6,954 tests; coverage 99.06 % statements, 96.37 % branches, 98.97 % functions, 99.27 % lines; traceability OK; database check OK.
- Red: Expo Doctor, 19 of 20. SDK 58 now expects newer patch releases of seven packages: `expo` 58.1.5, `expo-router` 58.1.2, `expo-linking` 58.0.18, `expo-splash-screen` 58.0.16, `expo-sqlite` 58.0.20, `@expo/ui` 58.2.1 and `jest-expo` 58.0.18. No package was changed.
- The steps after it, run by hand: mutation score 95.99 with 27 survivors (the same count as before); npm audit check, Gitleaks and Semgrep clean.
- Red as well: OSV-Scanner, one advisory not covered by the exceptions of T017: GHSA-67qx-9g9r-35qr (7.5, published on 2026-12-22), `domutils` 3.2.2, memory exhaustion in `getFeed()`, fixed in 4.1.0. Neither `css-select` nor `react-native-svg` calls `getFeed` or `parseFeed` (a search of their sources). No exception was added: it needs Fernando's approval.

**Second verification (2026-12-23).** The advisory got a dated exception (`c277da1`, on this branch), and the patch releases came in with `main` (SMALL-33, PR 65), merged into the branch; the conflicts in `package.json` and `package-lock.json` were solved with the versions of `main` plus the dependencies of this spec, and `npm ci` accepts the result. `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` on the merged tree with this task: **green, exit 0**. 514 suites and 6,954 tests, coverage 99.06 % statements, 96.37 % branches, 99.27 % lines, traceability OK, Expo Doctor 20 of 20, mutation score 95.99 with 27 survivors, dependencies, secrets and static analysis clean.

## T019 · «Importar equipo» on the list of teams (2026-12-23)

**State: done.**

**What was built.** On the list of teams, «Importar equipo» next to «Nuevo equipo», with teams and with none, guarded against a double tap (S17, decided by Fernando). After a failed import the list shows `SaveErrorBanner` with the save text or the «data could not be opened» text (its new optional prop `message`) until the list loses focus. No new file in `src/ui/`, no new dependency, no new text and no native build.

**What the sources say (rule 8).** The SDK 58 docs of Expo Router (`versions/v58.0.0/sdk/router`): `useFocusEffect` runs its effect each time the route is focused and its cleanup when the route loses focus, «not on unmount», with the callback wrapped in `React.useCallback`; `router.push` navigates with a push. The installed `expo-router` 58.1.2 also runs the cleanup when the component that called the hook unmounts, so the hook is called by the screen and not by the buttons, which are drawn again when the list goes from empty to not empty.

**Tests.** 56 of the 59 tests of the task were red before the code; the 59 pass with it, unchanged.

**Verification.** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, 2026-12-23, with no `ios/` or `android/` in the working copy: **green, exit 0**. 522 suites and 7,013 tests; coverage 99.06 % statements, 96.39 % branches, 98.98 % functions, 99.27 % lines; traceability OK; database check OK; Expo Doctor 20 of 20; mutation score 95.99 with 27 survivors (the same count as before); npm audit, OSV-Scanner, Gitleaks and Semgrep clean. OSV-Scanner also reports one unused exception, GHSA-c6wh-w8c3-cv3g; nothing was changed.

**To check on a device (T022, T027).** The row of two buttons with a large system font, and the message at the end of a long list of teams.

## T020 · The name question (2026-12-23)

**State: done.**

**What was built.** When the received name is in use, the import screen asks «Ya hay un equipo …» with the new name, «Crear» and «Cancelar» (RF-127, RF-128). `ImportQuestions` draws either this question or the summary in the same `ChoiceDialog`, so only one can be open and it closes only with its buttons. Three new texts (`confirm.nameInUse.*`). The store already had the step `nameInUse` (T013), so no state or domain code changes. No new dependency, no Expo or React Native API newly touched and no native build.

**Tests.** 37 of the 41 tests of the task were red before the code; the 41 pass with it, unchanged.

**Verification.** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, 2026-12-23, with no `ios/` or `android/` in the working copy: **green, exit 0**. 527 suites and 7,054 tests; coverage 99.06 % statements, 96.41 % branches, 98.98 % functions, 99.27 % lines; traceability OK; database check OK; Expo Doctor 20 of 20; mutation score 95.99 with 27 survivors (the same count as before); npm audit, OSV-Scanner, Gitleaks and Semgrep clean. OSV-Scanner still reports one unused exception, GHSA-c6wh-w8c3-cv3g; nothing was changed.

**To check on a device (T022, T027).** The question over the camera preview, with a name of 40 characters.

## T021 · The messages over the reader (2026-12-23)

**State: done.**

**What was built.** A code that cannot be imported now says why at the bottom of the reader, which keeps reading: «Este código no es un equipo del Planificador de periodos.» or «Este código es de una versión más nueva de la app. Actualiza la app en este dispositivo.» (RF-121, RF-122). `src/ui/import-message.tsx` takes the kind of message, never a text. It has no timer: it goes when a code that can be imported is read or the coach leaves the reader (D128). The store already published the message (T013), so no state or domain code changes. No new dependency, no Expo or React Native API newly touched and no native build.

**Tests.** The 49 tests of the task were red before the code; they pass with it, unchanged.

**Verification.** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, 2026-12-23, with no `ios/` or `android/` in the working copy: **green, exit 0**. 532 suites and 7,103 tests; coverage 99.07 % statements, 96.42 % branches, 98.98 % functions, 99.27 % lines; traceability OK; database check OK; Expo Doctor 20 of 20; mutation score 95.99 with 27 survivors (the same count as before); npm audit, OSV-Scanner, Gitleaks and Semgrep clean. OSV-Scanner still reports one unused exception, GHSA-c6wh-w8c3-cv3g; nothing was changed.

**Open question.** Whether a screen reader should announce these two messages: the spec does not say (D104 covers the label of the code and the hint).

**To check on a device (T022, T027).** The message against the hint on a small phone in landscape; a partly covered code gives no message (E-084).

## T029 · The announcement of the messages over the reader (2026-12-23)

**State: done.**

**What was built.** VoiceOver and TalkBack announce the two messages over the reader when they appear, word for word as shown (RF-121, RF-122, E-100, D129). `ImportMessageBanner` calls `AccessibilityInfo.announceForAccessibility` in an effect that depends on the text, so a message that stays is not said again and the one that replaces it is. No new text, timer, live region, package or permission, and no native build.

**What the source says (rule 8).** The React Native 0.88 docs give `announceForAccessibility(announcement: string)`, "Post a string to be announced by the screen reader", with no deprecation or caveat. In the installed `AccessibilityInfoModule.kt`, Android sends it as a `TYPE_ANNOUNCEMENT` event, which Android 16 (API 36) deprecates.

**Tests.** The 28 tests of the task were red before the code; they pass with it, unchanged.

**Verification.** `STRYKER_INCREMENTAL=1 npm run verify`, 2026-12-23, with no `ios/` or `android/` in the working copy: **green, exit 0**. 534 suites and 7,131 tests; coverage 99.07 % statements, 96.42 % branches, 98.98 % functions, 99.27 % lines; traceability OK; database check OK; Expo Doctor 20 of 20; mutation score 95.99 with 27 survivors (the same count as before; 1,056 of 1,078 mutant results reused); npm audit, OSV-Scanner, Gitleaks and Semgrep clean. OSV-Scanner still reports one unused exception, GHSA-c6wh-w8c3-cv3g; nothing was changed.

**To check on a device (T022, T027).** VoiceOver on the iPhone and TalkBack on an Android phone say the message (E-100). Jest only proves that the app asks for the announcement.

## T022 · Finding F-003-08 (2026-12-24)

**F-003-08 · Blocking · «Compartir equipo» says every team is too large (RF-113, RF-116, E-092, E-093). Fixed.**

- **Found by:** the device check on the iPhone (T022), Release build of commit `0c23da8`.
- **Symptom:** `share.tooLarge` for every team, however small, and no code.
- **Cause:** `src/ui/qr-matrix.ts` set `qrcode.stringToBytesFuncs["UTF-8"]`. `qrcode-generator` 2.0.4 has that object in `dist/qrcode.js`, which `require` gives, but not in `dist/qrcode.mjs`, which `import` gives and Metro bundles for iOS and Android. Reading it threw a `TypeError`, and the catch of `qrModules` turns every error into `null`, which the screen reads as «does not fit». The `.d.ts` of the package declares the object for both builds, so the type check could not see it.
- **Why the tests did not see it:** Jest loads the other build of the library (`dist/qrcode.js`), so every test of the drawing, the jsQR round trips included, ran code that the app does not run.
- **Fix:** `qr-matrix.ts` has its own UTF-8 function (a lone surrogate is U+FFFD) and sets it as `qrcode.stringToBytes` for the call, so the conversion is the same with both builds. It does not rely on a `TextEncoder` of the runtime. The catch of `qrModules` is unchanged.
- **Test:** `tests/app/team-share.bundled-qr.test.tsx` replaces the library with its `dist/qrcode.mjs` and reads the code of the share screen with jsQR. Before the fix, 5 of its 8 tests failed; after it, the 8 pass, unchanged.
- **Verification:** `STRYKER_INCREMENTAL=1 npm run verify`, 2026-12-24, with no `ios/` or `android/` in the working copy: **green, exit 0**. 535 suites and 7,139 tests; traceability OK; database check OK; Expo Doctor 20 of 20; mutation score 95.99 with 27 survivors (the same count as before); npm audit, OSV-Scanner, Gitleaks and Semgrep clean. OSV-Scanner reports two unused exceptions, GHSA-c6wh-w8c3-cv3g and GHSA-rwwr-mcmf-whxp; nothing was changed.
- **Pending:** to check again on the iPhone with a Release build that holds the fix (T022).

## Early device check (T022) (2026-12-24)

Done by Fernando. **Devices:** iPhone 16 (iOS 27.2.1) and iPad 5th generation, `iPad6,11` (iPadOS 16.7.16). **Build:** Release, installed from the Mac. The first run used commit `0c23da8` and found F-003-08 (below «T022 · Finding F-003-08»): no team could be shown as a code. The lines that show or read a code were run with commit `edc17d0`, which holds the fix.

| Line                          | What was checked                                                                                                      | Result                                                                                         |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 0 · permission (RF-119)       | The system question of the first «Importar equipo» shows the camera text.                                             | **Passed.**                                                                                    |
| 1 · accents (E-067, E-076)    | The accents team from one device to the other and back, with the name question.                                       | **Passed** both ways: every name arrived as typed.                                             |
| 2 · the largest team (E-092)  | The iPhone reads the largest team from the Mac's screen; then the iPad reads it from the iPhone's screen.             | **Passed** both ways. The first reading was very quick. Distances and times were not measured. |
| 3 · a usual team              | A team with ordinary names from one device to the other.                                                              | **Passed**, with 12 players (the line says 14).                                                |
| 4 · not a team (E-084, E-100) | The web address: the message shows and stays, VoiceOver says it, and a team's code then replaces it with the summary. | **Passed.** The first try had VoiceOver off; it was repeated with it on.                       |

- **Also seen:** Fernando's own team, which has matches, was shared and read without anything odd.
- **Line 2, another way than in `tasks.md`:** the largest team was not built by hand on the iPhone simulator. Its code was an image made on the Mac (20 players, every text 40 accented letters, level M), shown full screen. The code that the iPad read from the iPhone was drawn by the app itself, from the team imported from that image.
- **No change of the code format** is needed.
- **Left for T027:** the Android phone, and the lines of `device-checklist.md` under «Final device test».

## T023 · Links and closing the app (2026-12-25)

The behaviour was already in place (the link filter since F-003-07; nothing of an import is saved before the coach confirms, and a failure message is never saved), so **no code changed**: the task adds the tests that were missing. All passed as written; each one was shown to fail by breaking, in a throwaway copy, what it protects.

| Scenarios                                                                 | Tests                                                                                    | What turns them red                                             |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| S7 · a link while the app runs stacks no share or import screen           | `links-while-running.test.tsx` (8 more), `links-while-running.team-screens.test.tsx` (8) | following the link; sending it to the list                      |
| S8 · a link that starts the app never mounts the camera                   | `links-at-start.import.test.tsx` (25)                                                    | the filter forgetting `/teams/import`                           |
| S9 · closed with the code shown                                           | `team-import.interruption.test.tsx` (1)                                                  | the share screen writing a row; reopening on the same screen    |
| S10 · closed with the reader, a message, the summary or the name question | the same file (5)                                                                        | saving before the coach confirms, or on going to the background |
| S11 · closed with a failure message on the list                           | the same file (2)                                                                        | keeping the message for the next start                          |

**S12:** `+native-intent.ts` has no `console` and imports only `expo-linking`.

**Limit:** Jest simulates «closed and opened again» (to the background, the router taken down, a new store on the same database, a new router). A real kill is checked in T025 and T027.

## T024 · Maestro flows of sharing (2026-12-25)

Code of commit `a0510ff` in Release builds (the flows and their static tests are not part of the app), Maestro 2.12.1, only on simulators and emulators.

| Flow                     | Device                                                              | Steps completed | Failed | Time  |
| ------------------------ | ------------------------------------------------------------------- | --------------- | ------ | ----- |
| `003-share.yaml`         | iPhone 17 simulator                                                 | 101             | 0      | 153 s |
| `003-share-largest.yaml` | iPhone 17 simulator                                                 | 42              | 0      | 274 s |
| `003-share.yaml`         | Android phone emulator (1080×2400, API 37)                          | 109             | 0      | 194 s |
| `003-share.yaml`         | Android tablet emulator (Pixel Tablet, 2560×1600 landscape, API 37) | 109             | 0      | 200 s |

The Android build is a local arm64 Release APK. No run found a problem of the app.

**The tablet run needed a second attempt.** The first time the temporary emulator did not start (its data partition asked for more free disk than there was), and the script waited for it without a limit until it was stopped about eight hours later. It was repeated with a 6 GB data partition and a time limit on every wait. The temporary emulator was deleted afterwards.

**Limit:** Maestro cannot read a QR code, so the flows assert the code by its accessibility label. Reading it with a camera is covered by T022 and T027.

## T025 · Finding F-003-09 (2026-12-25)

**Finding (RF-119, E-096), accepted as a known limitation.** On an iOS device with no camera, «Importar equipo» shows the hint over an empty preview, not «No se puede usar la cámara en este dispositivo.». Seen on the iPhone 17 simulator (iOS 26.5) with a Release build of `a0510ff`.

- **Cause:** `expo-camera` 58.0.15 on iOS returns without any event when there is no camera device (`ios/Current/CameraSessionManager.swift`, `startSession`), so `onMountError` never fires, and it is what the reader listens to (`src/ui/team-code-reader.tsx`). Jest passes because its camera double fires it. A camera that exists and fails to start does report the error.
- **Reach:** the iOS simulator, or a device with a broken camera. Every iPhone and iPad the app is for has a camera. Android was not checked: the emulator has a camera.
- **Decision:** Fernando accepted it on 2026-12-25 (chat: «Sí, acéptala y sigue»). The app does not change. The flow of T025 does not assert the camera texts on iOS (scenario S2), and the message stays covered in Jest.

## T025 · Maestro flow of the import screen (2026-12-25)

Code of commit `a0510ff` in Release builds (the commits after it change no app code), Maestro 2.12.1, only on simulators and emulators. The Android build is a local arm64 Release APK.

| Flow              | Device                                                              | Steps completed | Failed | Time |
| ----------------- | ------------------------------------------------------------------- | --------------- | ------ | ---- |
| `003-import.yaml` | iPhone 17 simulator, iOS 26.5                                       | 42              | 0      | 48 s |
| `003-import.yaml` | Android phone emulator (1080×2400, API 37)                          | 49              | 0      | 52 s |
| `003-import.yaml` | Android tablet emulator (Pixel Tablet, 2560×1600 landscape, API 37) | 49              | 0      | 54 s |

**What each platform shows** with the camera allowed: the Android emulators show the hint over their simulated camera; the iOS simulator, which has no camera, also shows the hint, over an empty preview (F-003-09 above). With the permission denied, both show the message and «Abrir ajustes»; Android asks first on a clean install.

**A first tablet run failed, not because of the app:** the English keyboard of the new emulator corrected the team name «Infantil C» to «Infantile C». The flow now types «Cadete C», and the three runs above are of that version.

**Limit:** no simulator or emulator can read a code. Reading is covered by T022 and T027.

## Device test (T027), iOS part (2026-12-25)

Done by Fernando. **Device:** iPhone 16 (iOS 27.2.1). **Build:** Release, version 1.1.0, commit `6206834`, installed from the Mac over the previous one. The iPad got the same version but no line of this part uses it. What is not repeated, and why, is in `plan.md`, «Deviations», 2026-12-25.

| Line                           | What was checked                                                                                                     | Result      |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ----------- |
| 6 · camera permission (E-087)  | The permission turned off in Settings: the message and «Abrir ajustes», the permission given back, the reader works. | **Passed.** |
| 10 · left on the table (E-095) | A code shown for 5 minutes on the iPhone.                                                                            | **Passed.** |

**Still to do:** the test APK and the Android lines (2, 8 and the TalkBack check of 5) with the friend's phone.

**Android lines not run (2026-12-26).** Fernando decided to close the spec without waiting for the friend's phone (chat, «No esperemos la prueba con mi amigo con Android»). Not run: the test APK from EAS, lines 2 and 8, the TalkBack check of line 5 (the Android half of E-100) and the upgrade over an installed app. No real Android phone has read or shown a code of this app. The orchestrator advised checking it before the release of 1.1.0.

## Codex review (phase 8), 2026-12-25, commit 90c0ed3

Run with `scripts/review.sh specs/003-share-team-qr` against `main`; the output is in `codex-review.md` of this folder. Codex asked for changes: **one blocking finding**, no important or minor ones.

- **F-003-10 · Blocking · A team name, category or player name with a NUL character is saved cut short or empty (RF-121, RF-124).** Open. `src/domain/team-code-validation.ts`, `isSavableText` (line 18), accepts `\u0000`. The iOS SQLite adapter binds text with `sqlite3_bind_text(..., -1, ...)`, which stops at the first NUL: `A\u0000B` is saved as `A`, and a name that starts with NUL is saved empty. Codex reproduced valid-checksum codes that decode as `team` with these values. **Fix proposed by Codex:** reject `\u0000` in `isSavableText`, and add regression cases for the three text fields (including a leading NUL), asserting that the whole code is refused and that the database does not change. The current tests miss this native-storage difference.

**Expected, not defects (recorded as the orchestrator asked):**

- `summary.md` does not exist yet: it belongs to the pending T028.
- T027 is still open: the Android device test waits for the friend's phone. Codex says Android device acceptance remains pending.

**Codex's own limits, for the record:** Codex could not run Jest, because its read-only sandbox blocked the cache write, so the tests did not load. The full `scripts/verify.sh`, mutation testing and native checks were not rerun in this review. Codex reports TypeScript, ESLint, traceability and the focused or skipped-test check as passing. The Maestro reduction of iOS line 6 and 10 (F-003-09 accepted, and the device-test deviations of 2026-12-25) is not counted as a finding. Codex also reports no findings for constitution, architecture, glossary, security (other than F-003-10), explanations or simplicity.

**Verdict of this review:** **not approved.** F-003-10 is blocking and open; it must be fixed (phase 6, with a regression test first) and this review repeated before phase 8 is closed.

## Security (phase 8), 2026-12-25, commit 90c0ed3

- **Date and commit:** 2026-12-25, branch `003-share-team-qr` work (`claude/wizardly-dirac-hosjm6`) at `90c0ed3`, compared with `origin/main` (`2a70329`; the local `main` is behind it). Role: Security, clean context, nothing in the repository was changed. Run before the end of T027 (`plan.md`, «Deviations», 2026-12-25).
- **Scope:** every item T001 added to `docs/security.md`, the rest of «Audit of each change», dependencies, secrets, the exceptions of `osv-scanner.toml` and the three items left for T028 (`@types/emscripten`, `activity-compose`, `_sitemap`).
- **APK used:** a local arm64 Release APK (SHA-256 `ec2c130f…0c32f17`, debug-signed, version 1.0.0), read only. It is **not the production variant**: it was built without `APP_VARIANT=production`, so it has `INTERNET` and the `exp+planificador-periodos` scheme. It can show the libraries' permissions, meta-data and bundle, not the absence of `INTERNET`. **The check of the production APK stays pending.** No device, emulator or native build was used.
- **Verdict: no blocking finding.** Two important findings (native libraries that are shipped, never run and not recorded), which need Fernando's decision, and three minor ones.

| #          | Finding                                                                                                   | Severity  | Status |
| ---------- | --------------------------------------------------------------------------------------------------------- | --------- | ------ |
| SEC-003-01 | The iOS app embeds `ZXingObjC`, a third-party barcode library that ADR-010 and `plan.md` say is not there | Important | Fixed  |
| SEC-003-02 | The Android APK carries Google's document scanner library (a beta), never used and not recorded           | Important | Fixed  |
| SEC-003-03 | A crafted code with U+0000 is accepted and, on iOS, saved altered (a name can end up empty)               | Minor     | Fixed  |
| SEC-003-04 | A link at app start opens Expo Router's `_sitemap` screen, and one tap there opens the import screen      | Minor     | Fixed  |
| SEC-003-05 | Two exceptions of `osv-scanner.toml` are no longer used                                                   | Minor     | Fixed  |

### SEC-003-01 · `ZXingObjC` is linked into the iOS app · Important

- **What:** `expo-camera` 58.0.15 has a second pod, `ExpoCameraBarcodeScanning` (`ios/ExpoCameraBarcodeScanning.podspec`), which depends on `ZXingObjC/PDF417` and `ZXingObjC/OneD`. It is linked unless the Podfile property `expo.camera.barcode-scanner-enabled` is `false` (`spm.config.json`, `autolinkWhen`). The Release iPhone build of 2026-12-25 (T027, build log) embeds `Planificadordeperiodos.app/Frameworks/ZXingObjC.framework`.
- **Contradicts:** ADR-010 («On iOS it reads QR codes with Apple's AVFoundation and links no third-party library (its podspec depends only on `ExpoModulesCore`)»), `plan.md`, «What the sources say», and constitution principle 3 (no third-party SDKs except the libraries that draw and read the QR code). The plan read only `ExpoCamera.podspec`.
- **Reach:** it does not run in this app. Its provider handles PDF417, Code 39 and Codabar (`ExpoCameraZXingProvider.swift`), and `BarcodeScanner.swift` enables it only when a requested type is one of those; the reader asks for `qr` alone. No new permission. It is in no lockfile of the repository, so `npm audit` and OSV-Scanner do not see it; an OSV query of the commit `expo-camera` pins (`510db5f6…`) returned no advisory.
- **Recommendation:** Fernando decides. (a) Leave it out with a small config plugin of our own that sets that Podfile property, and check on the iPhone that a code is still read. The `barcodeScannerEnabled: false` option of the `expo-camera` plugin must **not** be used: it would also remove ML Kit on Android; and that plugin deletes the property when the option is not `false`, so the order of the two needs a test. (b) Or keep it and correct ADR-010 and `plan.md`, with his acceptance written down. No new dependency in either case. It does not affect the Android APK.

### SEC-003-02 · Google's document scanner is in the Android APK · Important

- **What:** `expo-camera`'s `android/build.gradle` adds `com.google.android.gms:play-services-mlkit-document-scanner:16.0.0-beta1` unless the Gradle property `expo.camera.document-scanner-enabled` is `false`. The APK has it (`play-services-mlkit-document-scanner.properties`, classes in the dex, `GmsDocumentScanningDelegateActivity` in the manifest).
- **Contradicts:** «Accepting a dependency without a reason» (Security role) and constitution principle 3: it neither draws nor reads the QR code. ADR-010 and `plan.md` weigh the code scanner and ML Kit, not this library. `review.md`, T016, lists its activity for this audit.
- **Reach:** the activity is not exported, the app never calls `scanDocumentAsync` (source test) and it adds no permission. The low technical risk is why it is not blocking.
- **Recommendation:** Fernando decides, **before the test APK is built** if he wants it out: a config plugin that writes `expo.camera.document-scanner-enabled=false` to `gradle.properties` (no new dependency), then a Gradle build and a new inventory of the manifest; or keep it and record it in ADR-010.

### SEC-003-03 · U+0000 passes the validation of a received team · Minor

- **What:** `decodeTeamCode` accepts a team or player name that holds U+0000, even one made only of it (`trim()` does not remove it). On iOS `expo-sqlite` binds the text with length `-1` (`ios/SQLiteBindValue.swift:26`) and reads it back as a C string (`ios/SQLiteColumnValue.swift:28`), so the text is cut at the first U+0000.
- **Effect:** a code made by hand can, once the coach confirms, create a team or a player with an empty name, or a name already in use without the name question (`"Alevín A\u0000x"` is compared whole and stored as `Alevín A`). This is against RF-121 («a code that is not valid is refused whole, never fixed»). No data leave the device and the team can be deleted.
- **Evidence:** the domain files run in a scratch copy accepted the U+0000 cases (and refused a lone surrogate, deep nesting, `__proto__` objects and a 5 MB text, without throwing). The cut is read from the source of `expo-sqlite`, not run on a device. Jest uses `better-sqlite3`, which keeps the whole text, so no present test can see it.
- **Recommendation:** refuse U+0000 in `isSavableText` (`src/domain/team-code-validation.ts`), with a test. The other control characters and the bidirectional overrides are also accepted (newlines, U+202E); they can only disturb what is drawn. Refusing them is a choice for the spec, not asked by this finding.

### SEC-003-04 · `_sitemap` is on in Release builds · Minor

- **What:** `app.json` does not set `sitemap: false`, so Expo Router adds its `_sitemap` screen (present in the Release bundle). `redirectSystemPath` lets `planificadorperiodos://_sitemap` through when it starts the app.
- **Effect:** the screen lists every route. Tapping `teams/import.tsx` opens the import screen, with the camera, which `redirectSystemPath` keeps away from links (RF-117, D92). The share entry goes to the literal `[teamId]`, which `parseTeamId` refuses, so no team is shown. Nothing is written without reading a code and confirming. The screen is older than this spec; what is new is what can be reached from it. Read from the source (`expo-router` 58.1.2) and the bundle, not tried on a device.
- **Recommendation:** `["expo-router", { "sitemap": false }]` in `app.json` (an option of the installed plugin), with a test, before the release.

### SEC-003-05 · Unused exceptions · Minor

- GHSA-c6wh-w8c3-cv3g (`glob`) now affects only `glob` 14, and GHSA-rwwr-mcmf-whxp (`plist`) only `plist` 5.0.0 (both records on osv.dev, changed on 2026-12-21 and 2026-12-23). OSV-Scanner reports both as unused. Remove them in a change approved as `docs/security.md`, «Exceptions», asks.

### The items of T001 (scenario S5 of T028)

| Item                                | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Camera permission and no microphone | OK. `app.json` has the text of ADR-010, `microphonePermission: false` and `recordAudioAndroid: false`. `expo config --type introspect` (production) gives `NSCameraUsageDescription` with that text and no `NSMicrophoneUsageDescription`; the APK has `CAMERA`. The `Info.plist` of the built iOS app was not read here (checked in T014).                                                                                                                                                                                                                         |
| `RECORD_AUDIO` blocked              | OK. In `android.blockedPermissions`; not in the APK.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Android manifest                    | Local APK: `CAMERA`, `INTERNET` (variant, see above) and the app's own `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` (`signature`), nothing else; no `ACCESS_NETWORK_STATE`. `allowBackup="false"`, and `dataExtractionRules` and `fullBackupContent` exclude the nine domains (cloud backup, device transfer, full backup). The components added by libraries are not exported, except `ProfileInstallReceiver`, which requires `DUMP`. **Production APK: pending.**                                                                                                  |
| ML Kit and the removed meta-data    | OK. No `com.google.mlkit.vision.DEPENDENCIES` in the APK; the plugin adds the `tools:node="remove"` entry. ML Kit brings `MlKitInitProvider` and Google's data transport. Google's page «ML Kit Android data disclosure» (read 2026-12-25) says the SDKs collect device and app information, identifiers and performance metrics for diagnostics and send them by HTTPS: this is what ADR-010 left for Security to confirm. The production build has no `INTERNET`, so the app cannot send it; every other build can, so only the production APK may reach a coach. |
| The new config plugin               | OK. `plugins/with-no-code-scanner-download.js` only edits the manifest, is listed once, has no file, network or `eval` work and can run twice. `app.config.js` and `eas.json` are unchanged.                                                                                                                                                                                                                                                                                                                                                                        |
| Imports from the three packages     | OK. Only `src/ui/`: `CameraView`, `useCameraPermissions` and a type; `Svg`, `Path`, `Rect`; `qrcode-generator`. No `takePictureAsync`, `recordAsync`, `scanFromURLAsync`, `launchScanner` or `scanDocumentAsync` in `src/`. ESLint rule and source tests in place.                                                                                                                                                                                                                                                                                                  |
| The read code as untrusted input    | OK except SEC-003-03. It goes only from the reader to `decodeTeamCode`; size limit first, fixed prefix and version, CRC, `JSON.parse` inside `try`, arrays of fixed length, types checked. Never logged, stored as read, shown or put in a route; the messages are fixed texts. `escapeValue: false` is safe in React Native text.                                                                                                                                                                                                                                  |
| Share and import routes and links   | OK except SEC-003-04. The share screen only reads, its id goes through `parseTeamId`, and its only entry in the app is «Compartir equipo». `redirectSystemPath` sends share and import links to the list at start and ignores links while the app runs.                                                                                                                                                                                                                                                                                                             |
| The transaction                     | OK. `createTeamWithPlayers` saves team and players in one Drizzle transaction with parameters; the question can be answered once (store and dialog); writes come only from «Importar» or «Crear»; after a failure the screen is left and the reader does not read again.                                                                                                                                                                                                                                                                                            |

Also checked: no `console`, `fetch`, `XMLHttpRequest`, `WebSocket`, `AsyncStorage` or `devtools`/`persist` in `src/` outside tests; `execSync` only for the two fixed `PRAGMA`s, with `useNewConnection: true`; the backup plugin is listed once and is unchanged (the generated `AppDelegate.swift` was not looked at again); `verify.yml` keeps `contents: read` and actions pinned by commit.

**Release bundle (scenario S6, local APK).** `zxing-wasm`, `zxing_reader`, `barcode-detector`, `BarcodeDetector`, `WebAssembly`, `jsdelivr` and `.wasm`: no match in `assets/index.android.bundle`, and no `.wasm` file in the APK. The same search finds `PLANPER:`, `import.notATeam` and `CameraView`. To repeat on the production APK.

### Dependencies and secrets

- **New in `package-lock.json`:** `expo-camera` 58.0.15, `react-native-svg` 15.16.0, `qrcode-generator` 2.0.4 (all MIT) and `jsqr` 1.4.0 (Apache-2.0, development only), with their reasons in `plan.md`; transitive: `barcode-detector`, `zxing-wasm`, `@types/emscripten` (MIT), `css-select`, `css-what`, `domutils`, `domhandler`, `domelementtype`, `dom-serializer`, `nth-check` (BSD), `boolbase` (ISC), `css-tree` (MIT), `mdn-data` (CC0). All from the npm registry with integrity, none with an install script.
- `npm audit`: no unapproved high or critical advisory, with and without development dependencies. OSV-Scanner: 1,294 packages, no issues with the exceptions; 21 advisories without them, the same ids as in the file. Every exception expires within 90 days.
- **Exceptions of `react-native-svg`** (`css-what`, `domutils`): the bundle has `RNSVGPath` and none of the strings of `css-select`, `css-what`, `css-tree` or `domutils` searched for. The text of GHSA-67qx-9g9r-35qr, not read when its exception was written, is about `getFeed()`/`parseFeed()`, which nothing here calls: the reason holds.
- **Android native libraries** (in no lockfile): 108 versions taken from the APK and the plan, queried in OSV: no advisory. Not all of the APK's libraries carry a version file, so this is partial.
- **Secrets:** gitleaks over the whole history (539 commits), no leaks. No key, keystore or `.env` file is tracked. Semgrep on `src`, `scripts` and `plugins`: 0 findings.
- **Tests run:** `npx jest tests/plugins tests/scripts/camera-package tests/scripts/qr-packages tests/app/native-intent tests/app/links src/data/team-import src/domain/team-code`: 35 suites, 1,166 tests, green.

### Items left for T028

- **`@types/emscripten`:** type declarations only, MIT, comes with `zxing-wasm` (web only), not in the app. Accepted; worth one line in `plan.md`.
- **`androidx.activity:activity-compose` 1.10.1 (SEC-S27-2):** in the APK at that version; no permission or manifest component of its own, no OSV advisory. Closed for this release. SEC-003-01 and SEC-003-02 show the same blind spot: native libraries have to be read from a build.
- **`_sitemap`:** SEC-003-04.

### Still pending

1. **Production APK (EAS), before it is shared (T027, S3):** permissions only `CAMERA` and the app's own one; no `INTERNET`, `RECORD_AUDIO`, `ACCESS_NETWORK_STATE`, `com.google.mlkit.vision.DEPENDENCIES` or `exp+` scheme; `zxing-wasm` and `barcode-detector` not in the bundle.
2. **Reading a code on Android** with `ACCESS_NETWORK_STATE` and `INTERNET` blocked, with no crash (T016, «Not verified»): the Android lines of T027 are the first time.
3. **Before the release**, as `docs/security.md` asks and not done here: MobSF, the `Info.plist` of the built iOS app, `xattr` on the database folder, the store declarations.

**Note of the orchestrator:** SEC-003-03 and F-003-10 are the same defect. Codex rates it blocking, and that rating stands.

## Fixes of the Codex and Security reviews (2026-12-25)

Approved by Fernando (chat, «Sí, corrige los cinco»). Tests first, one commit per finding.

| Finding               | Commit               | What changed                                                                                 | Checked                                                                                                                                                                                                            |
| --------------------- | -------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F-003-10 = SEC-003-03 | `932f679`            | A received text with U+0000 refuses the whole code.                                          | Jest (domain and import path).                                                                                                                                                                                     |
| SEC-003-01            | `e2eb46b`            | `plugins/with-no-zxing.js`.                                                                  | Release iPhone build: no `ZXingObjC.framework`, no file and no symbol of it.                                                                                                                                       |
| SEC-003-02            | `16622a0`, `d00ce62` | `plugins/with-no-document-scanner.js`, and `expo-camera` built from source (`package.json`). | Local production APK: no activity, no file and no defined class of the scanner; only references from the camera module. ML Kit's barcode classes stay. Permissions: `CAMERA` and the app's own one, no `INTERNET`. |
| SEC-003-04            | `fb98618`            | `sitemap: false` on `expo-router`.                                                           | Jest.                                                                                                                                                                                                              |
| SEC-003-05            | `9a49a17`            | The two unused exceptions removed.                                                           | OSV-Scanner, no unused ignore.                                                                                                                                                                                     |

**The first fix of SEC-003-02 was not enough.** After `16622a0` the APK still had the scanner: `expo-camera` is used precompiled on Android, so the Gradle property was never read. Building it from source makes the property count. The test of the property did not see it; `tests/plugins/camera-built-from-source.test.ts` now asks the real autolinking.

**Verification:** `STRYKER_INCREMENTAL=1 npm run verify` green at `d00ce62`: 548 suites, 7,310 tests, mutation score 96.02 (27 survivors, none in the changed file), Expo Doctor 20/20, scans clean.

**The fixed APK on the Android phone emulator (API 37):** `003-import.yaml` (49 steps) and `003-share.yaml` (109 steps) passed, with no crash in the log. **Not verified:** that this build reads a code on Android (the emulator's camera could not be pointed at one); the Android lines of T027 are the check.

**Read on the iPhone (SEC-003-01), 2026-12-26:** Fernando pointed «Importar equipo» of the Release build of `9a49a17` at a code holding a web address, and the app showed «Este código no es un equipo del Planificador de periodos.», so the camera still reads codes without the removed library. The Codex review was repeated (section below).

`tests/scripts/advisory-exceptions.test.ts` still has a check that justified one of the removed exceptions; it passes and was left.

## Codex review (phase 8), 2026-12-25, commit b2140a7

Run with `scripts/review.sh specs/003-share-team-qr` against `main`, on the clean branch at `b2140a7` (`git diff main...HEAD`). The output is in `codex-review.md` of this folder. This repeats the review of commit 90c0ed3 after the fixes of the section above.

**New findings: blocking none, important none, minor none.** Codex's categories (requirements and scope, constitution, architecture and conventions, tests, security, explanations, simplicity) report no findings. Codex says the NUL rejection and the native dependency fixes address the previous findings.

- **F-003-10 (blocking, from the review of 90c0ed3): closed.** Codex reports no finding on it, and it confirms the NUL rejection. Its tests were checked by Codex in memory (NUL rejection for the three text fields), and Jest did not load in its sandbox, so the full `scripts/verify.sh` should be run again before the close (T028).
- **SEC-003-03:** the same defect, closed with F-003-10.

**Expected, not defects:**

- `summary.md` does not exist yet: it belongs to the pending T028.
- T027 is still open: the Android device test waits for the friend's phone, and the post-fix iPhone reading check (SEC-003-01) is pending.

**Codex's own limits, for the record:** Jest could not run in Codex's read-only sandbox (cache write blocked), so the tests did not load in this review. Full `scripts/verify.sh`, mutation testing and native checks were not rerun. TypeScript, ESLint, source formatting, traceability and the focused or skipped-test check passed. The accepted F-003-09 camera limitation remains recorded.

**Verdict of this review:** **no blocking finding open.** F-003-10 is closed. The spec is not closed: T027, the post-fix iPhone reading check and T028 remain pending.

## Full verification with forced mutation (T028), 2026-12-26, commit 707ab03

Run by the orchestrator, before the Android device test (T027), as Fernando asked (chat, «Sí, adelántalos»). If the code changes after that test, it is run again.

`FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`: **green**.

- 548 test suites, 7,310 tests; coverage 99.03 % of statements and 99.28 % of lines.
- Mutation score of `src/domain/` 96.02: 27 survivors, the same number as the earlier runs. Stryker took 7 min 14 s.
- Expo Doctor 20/20; dependencies, secrets and static analysis clean.
- CI of the PR on the same commit: green, 18 minutes.
- With the status of `spec.md` set to «Closed» for this one check (and restored), `scripts/check-traceability.mjs` passes: every RF and E has a test.

## Maestro (phase 9), 2026-12-26

Run by the orchestrator on simulators and emulators only, with Maestro 2.12.1. **All 16 flows passed on both platforms, none failed** (31 runs; `003-share-largest` is iOS only).

- **iOS:** Release build of `707ab03` for the simulator, iOS 26.5. All on the iPhone 17, except `us4-warnings` on the iPad Pro 11-inch (M5) in landscape.
- **Android:** local production APK of `d00ce62` (debug-signed; since that commit only documents changed), SHA-256 starting `37a12ac8db1d6078`, API 37, animations off. All on the phone emulator (`Medium_Phone_API_37.0`, 1080×2400), except `us4-warnings` on a temporary tablet emulator (`pixel_tablet`, 2560×1600), deleted afterwards.

| Flow                     | iOS (commands) | Android (commands) |
| ------------------------ | -------------- | ------------------ |
| `us1-teams-and-players`  | passed (124)   | passed (132)       |
| `us1-form-interruption`  | passed (64)    | passed (66)        |
| `us2-match-and-call-up`  | passed (286)   | passed (296)       |
| `us3-planning`           | passed (208)   | passed (212)       |
| `us3-interruption`       | passed (105)   | passed (105)       |
| `us4-warnings`           | passed (362)   | passed (362)       |
| `us5-subs`               | passed (344)   | passed (344)       |
| `us5-undo-after-call-up` | passed (109)   | passed (109)       |
| `us6-matches`            | passed (287)   | passed (294)       |
| `us7-squad`              | passed (253)   | passed (257)       |
| `002-red-row`            | passed (110)   | passed (110)       |
| `002-clear-grid`         | passed (115)   | passed (114)       |
| `002-lock`               | passed (125)   | passed (125)       |
| `003-share`              | passed (101)   | passed (109)       |
| `003-share-largest`      | passed (42)    | iOS only           |
| `003-import`             | passed (42)    | passed (49)        |

`us4-warnings` had not been run on Android before.

**Not covered by these runs:** reading a QR code with a camera (T027), and a physical device.

## Codex review (phase 8), 2026-12-26, commit cc0f32c

Run with `scripts/review.sh specs/003-share-team-qr` against `main`, on the clean branch at `cc0f32c` (`git diff main...HEAD`). The output is in `codex-review.md` of this folder. This is the final run before the merge: the only change since `b2140a7` is documentation (`summary.md` is new, and the spec, plan, tasks and this review record the decision to close without the Android part of the device test, T027, lines 2 and 8 and the TalkBack check).

**Findings: blocking none, important none, minor one.**

- **MINOR · Simplify the duplicated UTF-8 encoder** (`src/ui/qr-matrix.ts`, line 8). Codex suggests a module-scoped `TextEncoder` returning `Array.from(encoder.encode(text))`, keeping the override and restoration of `qrcode.stringToBytes` and the encoding regression tests. Codex says it is optional cleanup, with no confirmed functional defect. **Status: open, not blocking.** It may be taken as pending or fixed before the release of 1.1.0.

Codex's categories, all with no findings: requirements, examples and scope (RF-113 to RF-130 and E-067 to E-100 have test traceability); constitution, layers, conventions and glossary; test preservation and effectiveness (no unapproved deletions, skips or weakening); security (no findings in the reviewed sources and configuration); explanations and reports (`summary.md` matches the implementation and the accepted limitations); simplicity (the one minor suggestion above).

**Documents checked against the work (phase 8, documentation):** `summary.md` matches the records of this review, of `review.md` for T022, T024, T025, T027 (iOS part), T028 and the Maestro run of 2026-12-26, and of the security fixes (SEC-003-01 to SEC-003-05). The Android part is recorded as not done (lines 2 and 8, TalkBack on line 5, and the upgrade over an installed app), and the summary and this review say so. No document claims that the Android device test was run.

**Limits of this run, for the record:** Codex could not run Jest, because its read-only sandbox blocked the cache write, so the tests did not load in this review. TypeScript, ESLint, traceability and the focused or skipped-test check passed. The full `scripts/verify.sh` was not rerun here: it was run at `707ab03` (T028) and is running in the background for this commit. Real Android camera interoperability and TalkBack are not verified on physical devices, as the developer accepted on 2026-12-26.

**Verdict of this review:** **no blocking finding open.** The missing Android device test is the developer's decision, not a finding of this review.

## Full verification at the close (T028), 2026-12-26, commit cc0f32c

Spec «Closed». `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`: **green**, with the records of the last Codex review in the working copy.

- 548 test suites, 7,310 tests; coverage 99.03 % of statements and 99.28 % of lines; traceability OK.
- Mutation score of `src/domain/` 96.02, 27 survivors. Stryker took 7 min 4 s.
- Expo Doctor 20/20; dependencies, secrets and static analysis clean.
- A first run failed only the format check, because the Codex review was writing `codex-review.md` at the same time.
