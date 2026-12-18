# ADR-010 · A team leaves the device only inside the QR code the coach shows

- **Status:** Proposed <!-- Proposed | Accepted | Superseded by ADR-NNN -->
- **Date:** 2026-12-18
- **Decided by:** — (proposed by the Planner on 2026-12-18 from D82, D90, D91 and D93 of spec 003, and completed the same day with Fernando's answers to the questions of the plan and of the phase 4 review, «Aceptamos las 14 propuestas», and with his answers to the three open points of the re-check, «Acepto las tres» (in this ADR, they and the re-check finding P-22 only changed glossary rows); Fernando accepts or rejects it in phase 4 in the same answer in which he approves spec 003 and its plan, and the commit "003: approval recorded", made by the orchestrator, sets this status to "Accepted" with the date and his words)

## Context

Spec 003 (`specs/003-share-team-qr/`) lets a coach copy a saved team, with its players, from one device to another: the sharing device shows a QR code on its screen and the receiving device reads it with its camera. The data never go through the network. Two principles of the constitution forbid it as they are written today:

- **Principle 3** says "Everything is stored on the device. No accounts, sync, analytics, third-party SDKs or network calls."
- **Principle 5** says children's names "never leave the device or appear in logs, and they are kept out of the system backups of Android and iOS."

The spec cannot be planned as an exception to them (spec 003, "Constitution and ADR-010"). Fernando decided on 2026-12-18 (D82) that the two principles change so that data leave the device only when the coach shows the QR code of a team, that the app still never uses the network, has no accounts and does not sync, that a QR library that makes no network calls and sends nothing out of the device is accepted, and that the names still stay out of logs and backups.

Three more points of the spec touch the constitution or the architecture:

- **The risk of showing the code (D90, D91).** While the code is on the screen, anyone nearby can read it, a screenshot keeps it, and the system keeps a picture of the screen for the app switcher. The code holds the data as plain text, so any QR reader shows the names, and some readers send what they read to an online service. Fernando accepted both risks: "whoever shows the code is responsible for sharing it or not" (D90), and the code holds plain text (D91).
- **The iOS camera permission text (D93).** iOS shows its own question before the app can use the camera, with a text that the app sets in its native configuration (`NSCameraUsageDescription` in `Info.plist`, written at prebuild from `app.json`). Principle 7 and `AGENTS.md` rule 9 say that every interface text lives in `src/i18n/es.json`. Fernando accepted a bounded exception for that one text.
- **The architecture.** The stack table, the glossary, the layers and the permissions of `docs/architecture.md` must name the new pieces before any code uses them (constitution, principle 17; `AGENTS.md` rule 11).

What the libraries do, as read for the plan on 2026-12-18 (`specs/003-share-team-qr/plan.md`, "New dependencies" and "What the sources say"):

- **Reading** uses `expo-camera` (SDK 58, `~58.0.15`). On iOS it reads QR codes with Apple's AVFoundation and links no third-party library (its podspec depends only on `ExpoModulesCore`). On Android it reads them with **Google ML Kit** (`com.google.mlkit:barcode-scanning:17.3.0`, the bundled model, so reading needs no download) on CameraX, and it also links `com.google.android.gms:play-services-code-scanner`, the library of Google's ready-made scanner (`launchScanner`). Its Android manifest carries the meta-data `com.google.mlkit.vision.DEPENDENCIES` = `barcode_ui`, which asks Google Play services to download that scanner's module, through Play services and the network, whether or not the app ever uses it. Google's ML Kit documentation says that ML Kit may contact Google's servers and send usage metrics of its APIs (not what the camera reads); this could not be opened from the planning session and is for Security to confirm. In the published Android build the Internet permission is blocked (`app.config.js`, ADR-009), so nothing can leave from it; development builds keep the Internet permission because they talk to Metro. No Expo module reads QR codes on Android without ML Kit.
- **Drawing** uses `qrcode-generator` (pure JavaScript, no dependencies, no network code) to compute the code and `react-native-svg` to draw it. `react-native-svg` contains components that download an image from a URL (`SvgUri`, `SvgCssUri`); the app never imports them.

## Decision

1. **Principle 3** becomes:

   > 3. **Offline, and data leave only in a team's QR code.** Everything is stored on the device. No accounts, sync, analytics or network calls. The only way data leave the device is the QR code of one team that the coach chooses to show, so that another device reads it with its camera (ADR-010). No third-party SDKs, except the libraries that draw and read that QR code; they make no network calls from the published app and send nothing out of the device (ADR-010).

2. **Principle 5** becomes:

   > 5. **Children's data.** The app stores children's names. They leave the device only inside the QR code of a team that the coach chooses to show (principle 3, ADR-010). They never appear in logs, and they are kept out of the system backups of Android and iOS.

3. **How the QR libraries fit principle 3.** A library may draw or read the QR code of a team only if it makes no network call of its own in the published app and sends nothing out of the device. Today that means:
   - `qrcode-generator` and `react-native-svg` draw the code. The app imports only `Svg`, `Path` and `Rect` from `react-native-svg`, never `SvgUri`, `SvgCssUri`, `SvgFromUri`, `SvgFromXml`, `LocalSvg` or `WithLocalSvg`.
   - `expo-camera` reads it. The app imports only `CameraView` and `useCameraPermissions` (and types) from it, and never calls `takePictureAsync`, `recordAsync`, `scanFromURLAsync`, `launchScanner` or `scanDocumentAsync`: the camera only reads, and no image is kept (RF-118).
   - **Google ML Kit on Android** is accepted inside `expo-camera` only, because the published Android build has no Internet permission, so ML Kit cannot send anything from it (Fernando, 2026-12-18, answer 10 of the plan of spec 003). Development builds, which keep the Internet permission for Metro, may let ML Kit send its usage metrics (never what the camera reads) to Google; that is accepted with the same answer. The test build given to another person for a device test is a production build, without the Internet permission.
   - **Google's code scanner is never downloaded.** The config plugin `plugins/with-no-code-scanner-download.js` adds `<meta-data android:name="com.google.mlkit.vision.DEPENDENCIES" tools:node="remove"/>` to the app's manifest, so Gradle's manifest merger drops the `barcode_ui` entry of `expo-camera` and nothing asks Google Play services to download the scanner module (Fernando, 2026-12-18, answer 11). The library `play-services-code-scanner` stays linked inside `expo-camera`, but its code runs only through `launchScanner`, which the app never calls. The built manifest is checked to have no such meta-data (T016 of spec 003, and every release).
   - `expo-camera`'s web code depends on `barcode-detector` and `zxing-wasm`, which are never bundled in the iOS and Android apps. The app is not built for web.
   - Each of these imports is checked by ESLint (package per layer) and by source tests, and each new or updated version is reviewed by the Security role.

4. **The risk that is accepted (D90, D91).** The app does nothing about people nearby reading the code, screenshots, or the picture of the app switcher: no warning and no protection, because whoever shows the code is responsible for sharing it or not (Fernando, 2026-12-18). The code holds the team's data as plain text, without encryption or a form that only this app understands, so the system camera or any QR reader shows the names, and a reader that sends its image or its text to an online service sends them out of both devices. Fernando accepted that risk on 2026-12-18 (D91). The app never sends the code anywhere: it only draws it on its own screen.

5. **What does not change.** The app never uses the network, has no accounts and does not sync: an import is a copy, and later changes on either device never reach the other (RF-124). The names never appear in logs. The app's data stay out of iCloud, computer backups, Android automatic backup and Android device-to-device transfer (RF-088 of spec 001): a QR code shown by the coach is not a system backup or transfer. Pointing the system camera at a code does not open the app (D92). Spec 001's out-of-scope "Sharing, exporting and backups" is lifted only for sharing a team with a QR code; exporting files and backups stay out. **Principle 1** ("Inform, never block") does not change either: it is about marking the grid. Not showing a code for a team that does not fit (RF-116, D87) and refusing a code that is not a valid team (RF-121, D96) block no mark; they are decisions of spec 003.

6. **Principle 7 and `AGENTS.md` rule 9: one bounded exception.** The text of the iOS camera permission question («La cámara solo se usa para leer el código de un equipo compartido desde otro dispositivo.», spec 003, "Spanish texts") lives in `app.json`, in the options of the `expo-camera` config plugin (`cameraPermission`), which writes it as `NSCameraUsageDescription` at prebuild. It is the only interface text outside `src/i18n/es.json`. A test pins it word for word. The wordings become:
   - Principle 7: "**In Spanish.** The interface is only in Spanish and its texts live in `src/i18n/es.json`. The one exception is the text of the iOS camera permission question, which iOS reads from the app's native configuration (`app.json`, ADR-010)."
   - `AGENTS.md` rule 9: "The texts the user sees go in `src/i18n/es.json`, never in the code. The one exception is the iOS camera permission text, in `app.json` (ADR-010)."
   - `docs/architecture.md`, "Conventions", last bullet: "**Interface texts** only in `src/i18n/es.json`, except the iOS camera permission text in `app.json` (ADR-010). ESLint forbids loose text in JSX."

7. **Architecture.** `docs/architecture.md` changes as follows:
   - **Stack table,** two new rows after "Splash":

     | Piece   | Choice                                | What for                                                          | Arrives in |
     | ------- | ------------------------------------- | ----------------------------------------------------------------- | ---------- |
     | Camera  | expo-camera                           | Read a team's QR code with the camera (ADR-010)                   | 003        |
     | QR code | qrcode-generator and react-native-svg | Compute a team's QR code and draw it as one vector path (ADR-010) | 003        |

     The "Tests" row becomes "Jest (jest-expo), React Native Testing Library, fast-check, Stryker, Maestro and jsQR (dev only, reads back in Jest the QR codes the app draws)", arriving in "Phase 0; Maestro in 001; jsQR in 003".

   - **How it runs,** "Expo Go is not used": "the config plugin in `plugins/`" becomes "the config plugins in `plugins/`", since spec 003 adds a second one.
   - **Layers,** a sentence under the table: "`expo-camera`, `react-native-svg` and `qrcode-generator` are imported only from `src/ui/`, never from `src/app/` or `src/state/` (ESLint). From `expo-camera` the app imports only `CameraView` and `useCameraPermissions`, and from `react-native-svg` only `Svg`, `Path` and `Rect` (source tests; ADR-010)."
   - **A new section "Permissions",** after "How it runs":
     - Android: `android.permission.CAMERA`, asked the first time the coach uses «Importar equipo» (spec 003). `android.permission.INTERNET` only in development builds; the published build blocks it (`app.config.js`, ADR-009). Blocked in every build, in `app.json` `android.blockedPermissions`: `SYSTEM_ALERT_WINDOW`, `VIBRATE`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `RECORD_AUDIO` (`expo-camera` is also configured with `recordAudioAndroid: false`; the block keeps it out if a library starts declaring it), and any other permission that a library adds and the app does not need (the list is completed by T016 of spec 003 from the manifest of a real production build). The meta-data `com.google.mlkit.vision.DEPENDENCIES` is removed by `plugins/with-no-code-scanner-download.js` (decision 3).
     - iOS: `NSCameraUsageDescription` only, with the text of decision 6; no `NSMicrophoneUsageDescription` (`microphonePermission: false`).
     - Only a Gradle build shows what the libraries' manifests add; no automatic test sees it. It is read in T016 of spec 003 and with `apkanalyzer` before every release (`docs/release.md`).
   - **Glossary,** these rows, before any code uses the names:

     | In the app (Spanish)          | Meaning                                                                                                                                                                               | In the code                                                                                                                                         |
     | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
     | Compartir equipo              | Show a saved team as a QR code on the screen so another device can read it; it changes nothing                                                                                        | `shareTeam`, `TeamShareView`, route `teams/[teamId]/share`                                                                                          |
     | Importar equipo               | Read a team's QR code with the camera and, after the coach confirms, create a new team from it; it never replaces or merges                                                           | `importTeam`, `ImportResult`, `ImportedTeamValues`, `createTeamImport`, `newTeamImport`, `TeamImportStore`, `TeamImportState`, route `teams/import` |
     | —                             | The steps of one import on the reader screen, and the message shown over the reader                                                                                                   | `ImportStep`, `ImportMessage`, `codeRead`                                                                                                           |
     | —                             | Saves a received team and all its players in one transaction (data layer)                                                                                                             | `createTeamWithPlayers`                                                                                                                             |
     | —                             | An import that failed to read the list of teams or to save; the list of teams shows `db.openFailed` or `error.saveFailed` until the coach leaves it                                   | `importFailure`, `ImportFailure`, `markImportFailure`, `clearImportFailure`                                                                         |
     | Código (código QR del equipo) | The text inside a team's QR code: a prefix, its version, a check value and the team with its players                                                                                  | `encodeTeamCode`, `TeamCodeEncoding`, `decodeTeamCode`, `TeamCodeReading`, `TEAM_CODE_PREFIX`, `TEAM_CODE_VERSION`                                  |
     | —                             | The team and players a code carries: name, category and default format; name, number and active state; and the check that a received team is valid as the app's forms would save it   | `SharedTeam`, `SharedPlayer`, `toSharedTeam`, `TEXT_MAX_LENGTH`                                                                                     |
     | —                             | Whether a code fits in one QR code, and the size of a text in bytes                                                                                                                   | `QR_CODE_CAPACITY_BYTES`, `fitsInOneQrCode`, `utf8Length`, `utf8Bytes`, `crc32`                                                                     |
     | Nombre en uso; «Alevín A (2)» | A received name already used on the device (equal ignoring case and spaces at the ends; accents count), and the new name with the first free number in brackets, cut to 40 characters | `isSameTeamName`, `importedTeamName`, `ImportName`                                                                                                  |
     | —                             | The drawing of a QR code from its modules                                                                                                                                             | `TeamQrCode`, `QrModules`, `qrModules`, `qrPath`                                                                                                    |
     | —                             | The camera view that reads a team's code                                                                                                                                              | `TeamCodeReader`                                                                                                                                    |

8. **`docs/security.md` and `docs/release.md`** change with the principles:
   - "Children's data" becomes: "The app stores children's names. They leave the device only inside the QR code of a team that the coach chooses to show (ADR-010), never through the network, and they stay out of logs and system backups. The stores are told that the app collects no data."
   - The control "Data leaving the device" reads: "Only inside a team's QR code shown by the coach; no analytics or third-party SDKs except the QR libraries of ADR-010; the Internet permission is blocked in the published Android build".
   - A new control "A QR code read by the camera": untrusted input, handled only by `decodeTeamCode` in `src/domain/`, refused whole when it is not valid, never logged or stored as read.
   - New audit items, listed in the plan of spec 003 ("Security"), are added to "Audit of each change"; the existing item on `android.blockedPermissions` names `RECORD_AUDIO` too.
   - "Before each release": the item "Declare in the App Store and Google Play that the app collects no data" gains "accounting for Google ML Kit inside `expo-camera` on Android (ADR-010)"; and a new item: `apkanalyzer manifest print` on the APK shows `CAMERA`, no `INTERNET`, no `RECORD_AUDIO` and no `com.google.mlkit.vision.DEPENDENCIES` meta-data, and `zxing-wasm` and `barcode-detector` are not in the Release JavaScript bundle.
   - `docs/release.md`, "Checking the APK on the Mac": after "`android.permission.INTERNET` must not appear", the line "`android.permission.CAMERA` must appear (spec 003), and no other permission beyond `docs/architecture.md`, "Permissions"; `apkanalyzer manifest print app.apk` must show no `com.google.mlkit.vision.DEPENDENCIES` meta-data (ADR-010)."

9. **Constitution change log,** one row, dated the day this ADR is accepted:

   | Date         | ADR     | Change                                                                                                                                                                                                                                   |
   | ------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | <acceptance> | ADR-010 | Principles 3 and 5: data, children's names included, leave the device only inside a team's QR code that the coach shows; QR libraries without network calls are allowed. Principle 7: the iOS camera permission text lives in `app.json` |

10. **When it applies.** This ADR is accepted in the commit "003: approval recorded", together with spec 003 and its plan. The texts of decisions 1, 2, 6, 7, 8 and 9 are then written into `docs/constitution.md`, `docs/architecture.md`, `docs/security.md`, `docs/release.md` and `AGENTS.md` by task T001 of spec 003, before any code of spec 003 is written. Until then this file is the only place they exist.

## Discarded alternatives

- **An exception to principles 3 and 5 for spec 003 only, without changing them:** the spec rules it out; the principles would say one thing and the app do another.
- **A code that only this app can read** (D91, option B): it would keep the names away from other QR readers, but it is not protection against someone who wants to decode it, and Fernando chose plain text.
- **A warning before showing the code, or hiding it in the app switcher** (D90, options B and C): declined by Fernando; the coach who shows the code decides.
- **Keeping the permission text in `es.json` and copying it into the native configuration at prebuild:** `app.config.js` would have to read a file, and `docs/security.md` asks that it reads only `APP_VARIANT` and does no file work.
- **Google's ready-made code scanner** (`CameraView.launchScanner`, Google code scanner on Android): Google Play services downloads its module, which needs the network and Play services, and its screen and texts are not the app's.
- **Accepting the `barcode_ui` download request in this ADR** instead of removing it: Play services would download code the app never runs; removing the entry costs one small, tested config plugin (answer 11).
- **Removing `play-services-code-scanner` from the build** (a Gradle exclusion): `expo-camera`'s Android code refers to it, so the build or the app could fail (not verified), for no gain once nothing asks for its download.
- **`react-native-vision-camera` or another camera library:** a third-party native library that also uses ML Kit on Android, when an Expo module already reads QR codes.
- **AirDrop or Quick Share with a file, Bluetooth, local Wi-Fi or the network:** discarded by Fernando when he chose the QR code (spec 003, "Clarifications").

## Consequences

- `docs/constitution.md`, `docs/architecture.md`, `docs/security.md`, `docs/release.md` and `AGENTS.md` change in T001 of spec 003, as decision 10 says.
- The Android app asks for the camera the first time «Importar equipo» is used, and its manifest gains `android.permission.CAMERA`. Any other permission that `expo-camera`, ML Kit or Google Play services adds is listed from the manifest of a real production build and blocked if the app does not need it (T016 of spec 003). The published APK still has no Internet permission and no request to download Google's code scanner.
- The project has a second config plugin, `plugins/with-no-code-scanner-download.js`, with its tests in `tests/plugins/`.
- The Android APK grows by the size of CameraX and ML Kit's bundled model (a few megabytes).
- Every change of `expo-camera`, `react-native-svg` or `qrcode-generator` (an Expo SDK upgrade included) gets a Security review of these points, and the APK's manifest is read again with `apkanalyzer`: no automatic test sees what the libraries' manifests add.
- When the app is published in a store, the privacy declarations ("the app collects no data") and Google Play's data safety form must account for ML Kit inside `expo-camera` on Android; and Apple may ask for a microphone purpose text at upload because `expo-camera` contains video recording code. Both are for the Security role's release audit.
- Spec 001 is read differently as listed in spec 003, "Changes to spec 001"; spec 001 itself is not edited.
- A later version of the app that changes the code's format must still read the codes of version 1 (RF-122).
