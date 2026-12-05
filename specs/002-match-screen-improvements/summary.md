# Summary · 002 Match screen improvements

Closed on 2026-12-04. One delivery, branch `002-match-screen-improvements`, PR rekeny/planificador-periodos#48. Requested by Fernando on 2026-12-03 after testing the app on the iPad; spec and plan approved the same day.

## What was done and what changes for the user

- **Row in red (US3).** A player who breaks the rule of the window (the same conditions as RF-063 and RF-064 of spec 001) now has the whole row shaded red, from the name to the last overtime, instead of only the name in red. A light red cell inside that row keeps its own paler red and a 2-point dark red border, so it is still recognisable (changed on 2026-12-05: the border was dropped, the paler fill alone marks the cell; see "Change of 2026-12-05"). Text and marks stay dark and easy to read. The legend says «Fila en rojo: no cumple la regla del tramo.» and VoiceOver and TalkBack read the player's name followed by «no cumple la regla del tramo».
- **Grid lines (US2).** Every cell, the player column and the header have a thin grey line on the right and at the bottom; rows alternate white and very light grey, and the header row and its corner are a slightly darker grey. The X no longer float "in limbo". No size changed.
- **Clear the grid (US1).** The match details screen («Editar») has «Limpiar cuadrícula», between «Guardar» and «Borrar partido», inactive when there is no mark. It asks «¿Limpiar la cuadrícula?» and, on «Limpiar», empties every mark (the overtime columns, the call-up, the format and the details stay) and leaves the coach on the details. Back on the grid, one press of «Deshacer» brings every mark back. The clear is saved at once, in one transaction; if the save fails, nothing changes and the error shows.
- **Lock (US4).** «Bloquear», next to «Deshacer», locks the match screen at once. While locked: cells and buttons are greyed and change nothing; a tap on any of them shows, for about 3 seconds, «Pantalla bloqueada. Mantén pulsado “Desbloquear” para desbloquearla.», also read aloud; the grid and the warnings still scroll; leaving the match is blocked (header back button and swipe-back on iOS, header back button, Back button and Back gesture on Android). Holding «Desbloquear» for 2 seconds, with a bar that fills, unlocks; screen readers have a «Desbloquear» action that unlocks at once. Going to the home screen or letting the device sleep keeps the lock; leaving the match or closing the app removes it. «Pantalla bloqueada» shows in the corner above the names. On the iPad in portrait, the header buttons sit a little closer so all six fit with an overtime.

## How: files and new pieces

- **Domain:** `src/domain/clear-grid.ts` (new): `clearMarks` returns the grid with no marks; `hasAnyMark` says whether any existing cell has a mark. The only change in `src/domain/`.
- **State:** `src/state/match-session-clear.ts` (new) saves the clear through the existing `commitMarkChange` (one transaction, one undo entry); `src/state/match-session-lock.ts` (new) holds `lock`, `unlock` and `isLocked`; the ten actions that change something check `isLocked` first (`match-session-marks.ts`, `-menu.ts`, `-format.ts`, `-undo.ts`, `-call-up.ts`, `-clear.ts`); `match-session-store.ts` adds `locked`, reset when a match opens or closes; `match-view.ts` adds `canClearGrid`.
- **Interface:** `src/ui/theme/grid-colors.ts` (new, every grid colour as a constant) and `warning-colors.ts` (`RED_ROW`, `LIGHT_RED`, `LIGHT_RED_BORDER`, `WARNING_BANNER`; `LIGHT_RED_BORDER` removed on 2026-12-05, T022); `src/ui/grid/grid-rows.tsx` (new: rows, header row and the corner, split out of `match-grid.tsx`); `row-colors.ts` (new: row background and cell style); `unlock-control.tsx` (new: the 2-second hold and its bar); `lock-hint.tsx` (new: the hint); `use-match-lock.tsx` (new: the lock for the screen, the hint, `usePreventRemove` and the Android `BackHandler`); `grid-toolbar.tsx` (the lock slot with one `Pressable` for «Bloquear» and «Desbloquear»); `grid-cell.tsx`, `player-column.tsx`, `column-header.tsx`, `match-body-actions.tsx`, `match-header-buttons.tsx`; `src/ui/match-clear-grid.tsx` (new: the clear button and its dialog); `src/app/matches/[matchId]/index.tsx` and `edit.tsx`; eight new texts in `src/i18n/es.json`.
- **Tests:** about 700 new Jest tests (5,222 in all), a WCAG contrast test of every colour pair, fast-check properties for the clear and the lock, three new Maestro flows (`e2e/002-red-row.yaml`, `002-clear-grid.yaml`, `002-lock.yaml`) with their static tests, and a test double for the Android Back button (`tests/support/back-handler-double.ts`).
- **Documents:** ADR-008 (glossary terms and the grid colour file), ADR-004's ID counter, nine dated notes in spec 001 (it stays Closed), `device-checklist.md`.
- No new dependency.

## Why: decisions made along the way

- **The lock lives in the session store, next to the Undo history,** because it must live exactly as long: through rotation and the background, gone when leaving the match. Every action checks it first, so nothing changes while locked even if some button forgets to check.
- **Clearing is one more change of marks,** saved by the same `commitMarkChange` as a tap: one transaction, one undo entry, the same failure handling. No new database code.
- **Leaving is blocked by two pieces:** `usePreventRemove` (Expo Router, SDK 58) covers the header back button and the iOS swipe; a `BackHandler` listener covers Android Back even when the match is the only screen.
- **F-M-01 (found with Maestro on iOS):** the first tap after holding «Desbloquear» was lost, because the control under the finger was replaced by «Bloquear» at the unlock. Fixed by keeping one `Pressable` in the lock slot whose label changes.
- **F-M-03 (found with Maestro on Android):** on Android, a greyed control marked "disabled" for screen readers stops receiving touches (React Native turns it into `setEnabled(false)`), so the hint never showed. Locked controls are now only greyed, with no native disabled state, on both platforms; screen-reader users hear the hint instead.
- **Colours chosen by numbers:** three different reds (row, light red cell, warning banner) and a test that computes the WCAG contrast of every pair.
- **Body buttons greyed with a grey fill** while locked, because grey text on the blue fill would not read as inactive.

## To learn, with the real code

- **Store state that outlives a screen:** `locked` in `match-session-store.ts` against `useState` in a screen.
- **Guards:** `if (isLocked(host)) return { kind: "unchanged" };` as the first line of each action.
- **Animated hold:** `Animated.timing(progress, { toValue: 1, duration: 2000, easing: Easing.linear, useNativeDriver: false })` in `unlock-control.tsx`; its completion callback unlocks only when `finished`.
- **Accessibility:** `accessibilityActions` and `onAccessibilityAction` for «Desbloquear»; `AccessibilityInfo.announceForAccessibility` for the hint; an `accessibilityLabel` that adds the reason to a player in red.
- **Platform differences learnt on devices:** a React Native `accessibilityState.disabled` is only a label on iOS but turns the view off for touches on Android (F-M-03); replacing the view under a finger loses the next touch (F-M-01).
- **Tests:** Jest fake timers prove "1 second does not unlock, 2 seconds do"; a property "clear, then undo, gives the same grid back"; Maestro holds a button with a swipe that does not move.

## To check it

- `npm run verify` (or with `FORCE_MUTATION=1` for mutation testing).
- Maestro, on Release builds (see `e2e/README.md`): `maestro test e2e/002-red-row.yaml`, `e2e/002-clear-grid.yaml`, `e2e/002-lock.yaml`.
- By hand: `device-checklist.md` (T020).

## Results

- **Verification:** `STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` green at `d7499ec`: 437 suites, 5,222 tests, coverage 98.9 % statements, mutation score 94.98 % with the 27 survivors classified in spec 001 (matched one by one in phase 7).
- **Codex:** two runs, no blocking finding. F-C-02 and F-C-04 fixed; F-C-01 partly fixed and accepted as pending by Fernando; F-C-03 accepted.
- **Security:** no blocking or important finding; SEC-002-01 and SEC-002-02 minor (SEC-002-02 closes with the device check).
- **Maestro (2026-12-04):** every flow passes on the iPhone 17 simulator, the iPad Pro 11-inch in landscape and an Android 17 emulator, except two pre-existing flow issues outside this spec: F-M-02 (`us1-form-interruption` on iOS) and F-M-04 (`us2-match-and-call-up` on Android).
- **Device check (T020):** not done; waived by Fernando on 2026-12-04 to close the spec.

## Pending

- **No device check by hand (T020 waived by Fernando, 2026-12-04).** Not checked on real devices: colours and contrast on a real screen, sizes on the 5th-generation iPad and a 375-point phone, the lock slot widths (128 and 112 points, estimates), VoiceOver and TalkBack, sleep and wake while locked, dark mode, and the iOS back-button long-press menu while locked (SEC-002-02). `device-checklist.md` is the guide if you test it later on the iPad.
- F-C-01 accepted as pending: vertical scrolling while locked is proved in Jest only.
- Outside this spec: F-M-02 (`us1-form-interruption` on iOS) and F-M-04 (`us2-match-and-call-up` on Android, a small change in progress), and the local typed-routes typecheck of `tests/app/not-found.test.tsx`.

## Change of 2026-12-05 · Light red cell without its own border (RF-099, T022–T023)

Medium change asked for by Fernando on 2026-12-05; spec and plan approved the same day. Branch `002-light-red-without-border`. The spec stays Closed.

### What was done and what changes for the user

A cell the player should not play any more (light red, RF-062) now changes only its background: it keeps its pale pink fill and loses the thick dark red frame it had. Its edges are the same thin grey line as every other cell. The row in red, the warning banner and the three different reds do not change. On the iPad, Juan's P5 inside his red row and his P4 and P5 in white and grey rows are all easy to spot.

### How: files touched and new pieces

- `src/ui/grid/row-colors.ts`: `cellStyle` now returns `{ backgroundColor: cell.isLightRed ? LIGHT_RED : rowBackgroundColor, ...GRID_LINES }`, so a light red cell and a normal cell differ only in `backgroundColor`.
- `src/ui/theme/warning-colors.ts`: `LIGHT_RED_BORDER` (`#b91c1c`) removed; the module exports three colours.
- Tests: eight test files updated, each border assertion replaced, not deleted. The helper `borderedCells()` of `tests/support/warning-reading.ts` became `cellsOffGridLines()`, which lists every cell whose edges are not exactly the grid line, so "no cell has a border of its own" is checked on the whole grid. The accepted contrast figures (1.55, 1.22, 1.11 and 2.08) are pinned as values. 5,239 tests in all (5,222 at the close).
- Documents: RF-099 and the RF-062 note of spec 002, a dated note on RF-062 of spec 001, `plan.md` ("Change of 2026-12-05"), `tasks.md` (T022, T023 and the superseded border scenarios), `device-checklist.md` (section 3), `review.md`; the second Codex run of the close moved to `codex-review-2.md`.

### Why: decisions made along the way

- **Fill only, grid line kept.** Fernando wanted only the background to change. Dropping every edge would make the cell lose its box; the thin grid line keeps it boxed like the cells next to it.
- **The tint stays `#fee2e2`.** Without the border the cell is fainter: about 1.55:1 against the red row, 1.22:1 against a white row and 1.11:1 against a grey one, below the 3:1 for non-text. A darker pink would come closer to the red row and stand out less inside it. Fernando accepted the risk and the iPad test judged it: it reads well.
- **The constant is removed, not left unused,** and a test checks it is not exported, so nobody draws the border again by mistake.
- **A glob advisory blocked the verification on the way** (GHSA-c6wh-w8c3-cv3g, published 2026-12-04, failing on `main` too). Fernando chose to handle it apart: SMALL-22 added the exception and was merged first (PR rekeny/planificador-periodos#51), then `main` was merged into this branch.
- **Local typecheck.** A stale generated `.expo/types/router.d.ts` made the local typecheck fail on `tests/app/not-found.test.tsx`; it was moved away (Expo regenerates it), CI is not affected, and no test was changed.

### To learn, with the real code

- **Spread in an object literal.** `{ backgroundColor: ..., ...GRID_LINES }` copies every key of `GRID_LINES` (the four edge widths and the colour) into the new style, so the light red cell and the normal cell share exactly the same edges and differ only in the key written before.
- **The conditional (ternary) operator.** `cell.isLightRed ? LIGHT_RED : rowBackgroundColor` picks one of two values in one expression; before, two whole style objects were chosen.
- **Testing a style in React Native.** A style can be an array of objects; the tests flatten it (`StyleSheet.flatten`) and read each edge, so a test does not depend on how the style was written.

### To check it

```bash
npm run verify
```

On the iPad (or a simulator), a 6-period match with Juan's X in P1–P4 and P6: his row is red and his P5 is a pale pink cell with thin grey edges; tap his P4 and his P4 and P5 stay pale pink in a row that is not red.

### Results

- **Verification:** `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` green at `1ed182c`: 437 suites, 5,239 tests, coverage 98.91 % statements, mutation score 94.98 % with the same 27 survivors classified in spec 001.
- **Codex:** no blocking or important finding; F-C-05 and F-C-06 (documentation) fixed in T023.
- **Security and Maestro:** not needed (see `review.md`).
- **Device test:** 5th-generation iPad, iPadOS 16.7.16, Release build: section 3 of `device-checklist.md` passes («Todo se ve bien», Fernando, 2026-12-05).

### Pending

- Not checked on an Android phone.
- If the pale pink ever looks too faint in real matches, a later medium change chooses the tints again.
