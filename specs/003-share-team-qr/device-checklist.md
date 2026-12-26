# Device checklist · spec 003 (T022 and T027)

Two sessions on real devices: **T022**, early, on the iPhone and the iPad, and **T027**, at the end, also with a friend's Android phone. Write the results in `review.md`, section "Early device check (T022)" or "Device test (T027)": devices, system versions, build type, commit and the result of each line. A line that fails is a finding `F-003-NN`, and Fernando decides each one before the next task. The task names which lines are pass or fail.

## Before starting

- The builds add test teams next to the real ones on each device; installing keeps the data already there. Delete the test teams afterwards if you want.
- **Screen readers:** VoiceOver is in Ajustes → Accesibilidad → VoiceOver. Set the triple click of the side or home button (Ajustes → Accesibilidad → Función rápida) to turn it on and off fast.
- **Codes on the Mac's screen:** two images made for this check, a web address and the largest team. They are not kept in the repository: ask for them again if they are gone.

## Early check (T022)

Devices: the iPhone and the 5th-generation iPad. Build: Release.

### 0 · The permission question (RF-119)

- [ ] On each device, the first time you press «Importar equipo», the system question says «La cámara solo se usa para leer el código de un equipo compartido desde otro dispositivo.» Allow it.

### 1 · Accents, iPad → iPhone and back (E-067, E-076)

Type this team on the iPad. Team name: `¡Águilas Ñandú!` · Category: `¿Alevín Ú?` · any format.

| No. | Name              | Same on iPhone | Same back on iPad |
| --- | ----------------- | -------------- | ----------------- |
| 1   | `Álvaro Núñez`    | [ ]            | [ ]               |
| 2   | `Éric Güell`      | [ ]            | [ ]               |
| 3   | `Íñigo Díaz`      | [ ]            | [ ]               |
| 4   | `Óscar Ramón`     | [ ]            | [ ]               |
| 5   | `Úrsula Mártir`   | [ ]            | [ ]               |
| 6   | `ÜNA PEÑA`        | [ ]            | [ ]               |
| 7   | `José ¡Bien! Sí`  | [ ]            | [ ]               |
| 8   | `¿Quién? Begoña`  | [ ]            | [ ]               |
| 9   | `ÁÉÍÓÚÜÑ áéíóúüñ` | [ ]            | [ ]               |

- [ ] iPad: open the team → «Compartir equipo». iPhone: «Importar equipo», point at the iPad. The summary appears; press «Importar».
- [ ] On the iPhone, the team name, the category and every name in the table are the same, letter for letter.
- [ ] iPhone: «Compartir equipo». iPad: «Importar equipo». It asks «Ya hay un equipo …» with the name and « (2)». Press «Crear».
- [ ] The new team on the iPad has every name the same, letter for letter.

If «Este código no es un equipo…» shows here, it is a **failure**: the camera misread the code and the check value refused it. Nothing at all means the code has not been read yet.

### 2 · The largest team (E-092)

- [ ] iPhone: «Importar equipo», point at `qr-largest-team.png` on the Mac's screen (full size, screen bright). The summary shows 20 players; press «Importar». Distance: ____ · Time: ____
- [ ] iPhone: open that team → «Compartir equipo». iPad: «Importar equipo», read it from the iPhone's screen. Distance: ____ · Time: ____

The task text builds this team by hand on the iPhone simulator. The image holds the same team (20 players, every text 40 accented letters); record in `review.md` which way was used.

### 3 · A usual team

- [ ] A team of 14 players with ordinary names on the iPad, read by the iPhone at arm's length: the summary shows, and after «Importar» the players are the same.

### 4 · A code that is not a team (E-084, E-100)

- [ ] iPhone: turn VoiceOver on, «Importar equipo», point at `qr-web-address.png`. «Este código no es un equipo del Planificador de periodos.» shows and stays, and VoiceOver says it, word for word.
- [ ] Keeping the reader open, point at a team's code on the iPad: the summary replaces the message.

## Final device test (T027)

Devices: the iPhone, the iPad and a friend's Android phone. Builds: Release on iOS; on Android the production APK of the commit of T026, built by Fernando with `npx eas-cli@28.2.0 build --profile production --platform android` and checked with `apkanalyzer` before it is shared (`tasks.md`, T027). The friend installs it over his app: it says "update" and keeps his data.

**Reduced on 2026-12-25** (`plan.md`, «Deviations»): on iOS only lines 6 and 10 are still to do, both on the iPhone. The other iOS lines were seen in T022 or are left to the automated tests. The Android lines stay.

### 1 · iOS → iOS (E-067)

- [ ] The iPad shares «Alevín A» (10 active players and Luis 00 deactivated), the iPhone imports it: same name, category, format and players, Luis deactivated, the iPad's team unchanged.

### 2 · Android ↔ iOS, offline (E-068, E-069)

The iPhone takes the iPad's place (`plan.md`, «Deviations», 2026-12-25). In airplane mode with Wi-Fi and Bluetooth off:

- [ ] The Android phone in landscape shares a team with accents; the iPhone in portrait imports it, letter for letter.
- [ ] The iPhone in portrait shares a team with accents; the Android phone in landscape imports it, letter for letter.

### 3 · A copy, not a sync (E-071)

- [ ] After line 1, change Juan's number on the iPhone and deactivate Ana on the iPad: neither change reaches the other.

### 4 · The name in use (E-076, E-082, E-083)

- [ ] Import «Alevín A» again on the iPhone: the question shows «Alevín A (2)»; «Cancelar» goes to the list with nothing created.
- [ ] Again and «Crear»: «Alevín A (2)» exists and «Alevín A» is unchanged.

### 5 · A code that is not a team (E-084, E-100)

- [ ] Point the reader at `qr-web-address.png`: the message shows, the reader stays open, nothing is created.
- [ ] Point it at a team's code half covered: no message; either the reader keeps waiting or the summary appears, and nothing is created until you confirm.
- [ ] On the Android phone with TalkBack on, the web-address message is heard word for word.

### 6 · The camera permission (E-087)

- [x] iPhone: turn the app's camera permission off in Settings and open «Importar equipo»: the message and «Abrir ajustes», which opens the app's settings. Allow it there and come back: the camera shows.

### 7 · Closing the app (E-091)

- [ ] From the app switcher, close the iPad with the code shown: it opens on the list of teams, the team unchanged.
- [ ] Close the iPhone with the reader open, and again with the name question open: it opens on the list of teams, nothing new.

### 8 · The largest team (E-092)

- [ ] The iPhone shares the largest team of T022 to the Android phone, which reads it. Distance: ____ · Time: ____
- [ ] The Android phone shares it back to the iPhone (to the iPad before the deviation of 2026-12-25). Distance: ____ · Time: ____

### 9 · An empty team (E-094)

- [ ] «Benjamín C», no players and no category, from the iPad to the iPhone.

### 10 · Left on the table (E-095)

- [x] The iPhone shows a code for 5 minutes: the app never closes it; its own auto-lock may turn the screen off; on waking, the code is still there.

### 11 · Glare and brightness (information, not pass or fail)

- [ ] One share with the sharing device at low brightness: does it read? ____
- [ ] One with a light reflecting on its screen: does it read? ____

### Not tested on a real device

**Lines 2 and 8 and the TalkBack check of line 5 were not run:** the spec was closed on 2026-12-26 without the friend's Android phone, by Fernando's decision. Run them before the release.

The Android tablet (accepted by Fernando); E-086 (no newer version of the code exists yet), E-090 and E-099 (a full device, a failing read), all proved in Jest; E-096 (no device without a camera), proved in Jest.
