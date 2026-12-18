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
