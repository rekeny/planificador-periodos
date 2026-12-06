# Device checklist · spec 002 (T020)

One session on real devices closes T020. Write the results in `review.md`, section "Device check (T020)": device, system version, build and the result of each line. A line that fails is a finding `F-002-NN`, and Fernando decides each one before T021.

**Devices:** an iPhone, the 5th-generation iPad, an Android phone and, if possible, an Android tablet (emulator). Portrait and landscape. **Build:** Release (`npx expo run:ios --configuration Release --device`, `npx expo run:android --variant release`), about 10 GB of free disk for iOS. This build is for testing only (see `e2e/README.md`).

**Already proved by Maestro on simulators (2026-12-04):** the three flows of spec 002 on the iPhone 17 simulator and on an Android 17 emulator. These lines check what Maestro cannot see: colours, sizes, screen readers, sleep, real gestures and real fingers.

## 1 · Lines and shading (RF-095, RF-096, E-047)

- [ ] Every cell, empty and marked, is visibly boxed; the X no longer looks "in limbo".
- [ ] Rows alternate white and very light grey, from the name to the last column; the header row and its corner are a slightly darker grey.
- [ ] In a grid with no warnings, nothing looks like a warning (no reddish line or shade).

## 2 · Sizes (RF-097)

- [ ] E-049: iPad, 8 periods, 12 players, portrait and landscape: nothing scrolls, as before spec 002.
- [ ] E-050: a 375-point phone (or the narrowest available) in portrait, 4 and 6 periods: every period across.
- [ ] E-051: a phone in landscape, 8 periods across, the rows scroll.

## 3 · Row in red (RF-098 to RF-100, E-043)

- [ ] E-043 on the iPad at arm's length (6 periods, Juan with X in P1–P4 and P6): Juan's whole row is clearly red, from the name to P6.
- [ ] His P5 is recognisable as a light red cell by its paler fill alone, with the same thin grey edges as the cells next to it and no dark red border; it looks the same as a light red cell in a row that is not red (RF-099, changed on 2026-12-05).
- [ ] After tapping Juan's P4 (E-046), his P4 and P5 are light red in a row that is not red: they are easy to spot in a white row and in a grey row (note it if not).
- [ ] Number, name, «J 5 · D 1» and the X are easy to read on the red row.
- [ ] The grey lines are still visible inside the red row (if not: note it; `plan.md` has a darker `GRID_LINE` fallback).
- [ ] The legend reads «Fila en rojo: no cumple la regla del tramo.»; tapping Juan's P4 removes the red row and that legend line.

## 4 · Screen readers (RF-111, RF-107, RF-105)

VoiceOver on iOS and TalkBack on Android:

- [ ] E-064: Juan is read with «no cumple la regla del tramo»; after tapping his P4 the phrase is gone.
- [ ] Locked, a tap on a cell reads the hint aloud once.
- [ ] E-062: the «Desbloquear» action, from the actions rotor (iOS) or the actions menu (Android), unlocks at once; a plain double tap does not.
- [ ] Locked controls are announced without "dimmed"/"disabled" (changed by F-M-03); the hint is what tells the coach they are blocked. Note whether that is clear enough.

## 5 · Header and toolbar (RF-110, RF-112, E-066)

- [ ] E-066: on the iPad in portrait with an overtime, «Convocatoria», «Editar», «Deshacer», «Bloquear», «Añadir prórroga» and «Quitar prórroga» are all fully visible, none cut or wrapped. Locked, «Desbloquear» fits too.
- [ ] A phone in landscape: the same check; note the device width.
- [ ] A 375-point phone in portrait (or the narrowest): the toolbar takes at most two lines; locking and unlocking does not change its number of lines nor move the grid, with and without an overtime (review P-11, P-13).

## 6 · Lock (RF-102 to RF-110)

- [ ] «Bloquear» locks at once, with no question; «Pantalla bloqueada» shows in the corner above the names.
- [ ] Locked: a tap or a long press on a cell, and a press on «Deshacer», «Añadir prórroga», «Quitar prórroga», «Convocatoria» and «Editar», change nothing and show the hint for about 3 seconds (on Android too: F-M-03).
- [ ] Locked, the grid and the warning strip still scroll.
- [ ] Holding «Desbloquear»: the bar fills; about 1 second does not unlock; 2 seconds unlocks; 2 seconds feels right.
- [ ] F-M-01: hold «Desbloquear» past 2 seconds, keep the finger down a moment, lift it, then tap a cell at once: the first tap marks it.
- [ ] Leaving is blocked and shows the hint: on iOS the header back button, the swipe from the left edge and a long press on the header back button (its menu); on Android the header back button, the Back button and the Back gesture — with the match opened from the team (a screen behind it) (SEC-002-02).
- [ ] E-060: locked, go to the home screen and back, and let the device sleep and wake it: still locked.
- [ ] E-061: rotate the iPad while locked: still locked, a tap changes nothing.
- [ ] On the iPad with 12 players and 8 periods, locked and with the hint showing, the whole grid still fits.
- [ ] On a phone, scrolled down so «Pantalla bloqueada» is out of view, «Desbloquear» and the greyed buttons still make the locked state clear (review P-10).
- [ ] Close the app from the app switcher and reopen the match: unlocked.

## 7 · Clear the grid (RF-089 to RF-094)

- [ ] «Limpiar cuadrícula» is in the details («Editar»), between «Guardar» and «Borrar partido»; inactive with no mark.
- [ ] Its dialog on a phone in landscape shows every button; «Cancelar», a tap outside and Android Back change nothing.
- [ ] After «Limpiar», still on the details; back on the grid every cell is empty, the overtimes stay; one «Deshacer» brings every mark back.

## 8 · Dark mode

- [ ] With the device in dark mode, the grid, the row in red, the hint and the lock look the same as in light mode.
