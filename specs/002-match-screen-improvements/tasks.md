# Tasks · 002 Match screen improvements

Legend: `[ ]` pending · `[x]` done. Each task is one commit, `TNNN RF-NNN: description`.

<!-- The RF and E IDs go on the same line as the checkbox: scripts/check-traceability.mjs reads them. -->

One delivery on branch `002-match-screen-improvements` (`plan.md`, "Deliveries"). Task IDs continue after spec 001 (T100), as ADR-008 proposes; if Fernando keeps per-spec task IDs (`plan.md`, Pending 2), they are renumbered T001–T019 before approval. Every task is at most three hours of work. Tasks are done in the order they appear here: documents, US3 (P1), US2 (it changes the same grid files as US3, so it goes right after it), US1, US4, then the checks and the close.

## Rules for every task

These carry over the rules of D3 of spec 001 that still apply, adapted to this spec.

1. **Mutation testing.** T101–T107 do not change `src/domain/`, so `verify.sh` skips Stryker. T108 is the only change there; from T108 on every local run is `STRYKER_INCREMENTAL=1 npm run verify`, because the branch differs from `main` in `src/domain/`. A full local run (`STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`) is required in T108 and T119, and in any task that changes `tests/support/`, `tests/setup/`, `jest*.config.js` or `stryker.config.json` (Stryker does not see them; SEC-02 of spec 001); a task before T108 that changes them runs `npx stryker run --incremental --incrementalFile reports/stryker-incremental.json --force` on its own after the commit, as T064 of spec 001 did. Run Stryker with no `ios/` or `android/` folder in the working copy. A survivor outside the 27 classified in spec 001 is a finding.
2. **Read first, write last.** `clearGrid` saves through `commitMarkChange`, which reads the team's players before the write. Each new write path has a test where the write throws and one where the read before it throws.
3. **No shared-store update while rendering.** No new route is added; the details screen keeps opening nothing while rendering. New hooks read the session store with `useStore` and call its actions only from handlers or effects.
4. **Layout in the assembled screen.** New buttons and controls are tested in the assembled match or details screen at 375 × 667 and 667 × 375 (phone) and 1024 × 768 and 768 × 1024 (tablet), with an overtime: every button is rendered, and the lock adds no height above or below the grid (the grid container keeps its measured height). Jest has no layout engine, so these tests check the configuration; the geometry is checked on a device in T118.
5. **Size limits.** 250 lines per file and, in `src/`, 60 lines per function and complexity 10. `MatchScreen` (`src/app/matches/[matchId]/index.tsx`) is close to 60 lines: the lock's wiring lives in `src/ui/grid/use-match-lock.tsx`, and if the screen still passes the limit, its header options move to a `useMatchHeader` hook in `src/ui/grid/`.
6. **Texts.** Only the keys of the spec's "Spanish texts" table, named in each task's "Done when". A text that is not there stops the task (`[DOUBT]`) and goes to the spec first, with Fernando's approval.
7. **Glossary gate.** No code uses `clearMarks`, `hasAnyMark`, `clearGrid`, `canClearGrid`, `locked`, `lock`, `unlock`, `isLocked`, `UnlockControl`, `LockHint`, `useLockHint` or `RED_ROW` before the T101 commit, which accepts ADR-008 and adds them to the glossary. If Fernando renames one, it is renamed in `plan.md` and here first.
8. **Expo first.** Before code that touches an Expo or React Native API (`usePreventRemove`, `navigation.setOptions`, `Animated`, accessibility actions, `BackHandler`, `AppState`), the Implementer reads the SDK 58 docs (`https://docs.expo.dev/versions/v58.0.0/`) or the installed package's source, and writes what they say in the commit body, as T065 and T096 of spec 001 did. `plan.md` records what the Planner read on 2026-12-03.
9. **Maestro.** Flows are for a phone in portrait unless they say otherwise. They run on Release builds (`e2e/README.md`): `npx expo run:ios --configuration Release --no-bundler` on the iPhone 17 simulator and `npx expo run:android --variant release` on the phone emulator, with the commit and the build type written in `review.md`; the task is ticked only when its flows pass on both platforms. Each flow has a static Jest test in `tests/e2e/` (IDs only in the flow's `name`, the steps it must keep). File names start with `002-`, so the static tests of spec 001 that list `us1-`…`us7-` flows are not affected. A player row of the team screen is asserted with `Name|.*, Name.*` (F-E2E-01). The spec 001 limits still hold: wait for the list of teams after `launchApp`; on Android start with `MAESTRO_DRIVER_STARTUP_TIMEOUT=240000`; no `hideKeyboard` on Android; `scrollUntilVisible` before asserting inside the bounded warning strip; long texts in pieces of at most 170 characters. Each Maestro task includes one round of fixes to its own flow; a problem of the app found by a run gets an ID (`F-002-NN`) in `review.md` and is fixed on this branch, through phase 6 and with Fernando's approval, before the task is ticked.
10. **Device checks are their own task (T118).** Maestro tasks are ticked when their flows pass; what needs a person is in T118.
11. **Existing tests change only with the spec.** Spec 002 changes how a player in red is drawn and the legend's text. Tests that pinned the red name or the old text are rewritten in the task that changes the behaviour, keeping their intent (who is drawn in red, that the legend explains it, that a grid with no warnings has no warning colour); each task lists them under "Existing tests updated here". This is not weakening a test (`AGENTS.md`, rule 7).

## Documents

- [ ] **T101** · ADR-008 accepted: glossary terms, the grid colour file and global task IDs; ADR-004's counter; spec "In progress"
  - Layer and files: docs · `docs/decisions/ADR-008-spec-002-glossary-and-task-ids.md` (status "Accepted", date and Fernando's words), `docs/architecture.md` (the four glossary rows of ADR-008 and the "Visual design" sentence), `docs/decisions/ADR-004-global-ids-and-deliveries.md` (decision 1: the counter becomes "the highest are RF-111, E-065 and T119 after spec 002, so the next spec starts at RF-112, E-066 and T120", dated and with Fernando's approval; a dated line under the task-ID bullet: "From spec 002 on, task IDs are global too (ADR-008)"), `.agents/roles/planner.md` and `.agents/templates/tasks.md` (`T0NN` → `TNNN`), `specs/002-match-screen-improvements/spec.md` (status "In progress").
  - Done when: ADR-008 is "Accepted" with Fernando's approval of phase 4 quoted; the glossary has the four rows exactly as ADR-008 lists them; the "Visual design" sentence names both colour files; ADR-004 shows the new counter and the task-ID line, both dated; the role and the template show `TNNN`; the spec says "In progress"; `verify.sh` is green (no code changed). If Fernando chose per-spec task IDs (Pending 2), decision 3 of ADR-008 is removed, the task-ID line is not added and every task here is renumbered before this commit.
  - Scenarios: not applicable (documentation); the traceability check of `verify.sh` still passes with the spec "In progress" and no task ticked that lists an ID.
  - Pending: Pending 2 of `plan.md`.

- [ ] **T102** · Spec 001 read with spec 002: notes on RF-006, RF-057, RF-061, RF-063, RF-064, RF-072, RF-076 and RF-087, spec kept "Closed"
  - Layer and files: docs · `specs/001-planificador-v1/spec.md` only.
  - Done when: at the end of each of those eight requirement lines a dated sentence points to spec 002, with no other change to the line, so the line still starts with `- **RF-0NN** ·` and defines only its own ID: RF-006 and RF-072 "Read with spec 002 (RF-098, D62): never a light red cell and never «!»; a row in red is shaded in full, free periods and overtimes included."; RF-057 "Spec 002 (RF-093, D55): Undo also reverts a clear of the grid, in one press."; RF-061 "Read with spec 002 (RF-096, D61): no warning colour and no green by default; neutral grey lines and shading are allowed."; RF-063 and RF-064 "Spec 002 (RF-098–RF-100): the player in red is drawn as the whole row in red; the conditions do not change."; RF-076 "Spec 002 (RF-102, D59): «Bloquear» sits next to «Deshacer»; «Limpiar cuadrícula» is in the match details."; RF-087 "Spec 002 (RF-101, D65): the legend line reads «Fila en rojo: no cumple la regla del tramo.»". The `warning.playerInRed` row of the "Spanish texts" table gets "Replaced by spec 002 (RF-101)". A "Change history" row of today, level Medium, lists the eight notes. The status stays "Closed"; `scripts/check-traceability.mjs` finds no ID defined in two specs and still requires every ID of spec 001; `verify.sh` is green.
  - Scenarios: not applicable (documentation); the traceability script is the check: no `RF-098`… line in spec 001 starts with `- **`.
  - Pending: nothing.

## US3 · See a player in red at a glance (P1)

- [ ] **T103** · State: the spec 002 examples of the row in red, through the view (RF-098, RF-101, E-043, E-044, E-045, E-046, E-048)
  - Layer and files: state · test `src/state/match-view.red-row.examples.test.ts` (new), using the existing grid builders of `tests/support/` without changing them. No production code: spec 002 does not change who is in red (RF-098), so these tests are green when written; the Test designer records that in the commit body, with the reason (`plan.md`, "Test strategy").
  - Done when: one `it.each` table, one row per example, through `evaluateWarnings` and `buildMatchView`, asserts exactly what each example states at the view level: E-043 (Juan's row `isInRed`, no other; only Juan's P5 `isLightRed`, his P6 not; P1–P5 headers `incomplete`, P6 none; `ruleImpossible`; legend `["lightRedCell", "playerInRed", "incompletePeriod"]` in the domain's order; counter J 5 · D 1), E-044 (Pedro only), E-045 (nobody, legend without `playerInRed`), E-046 (after Juan's P4 is emptied: nobody in red, Juan's P4 and P5 `isLightRed`), E-048 (6 periods + 1 overtime: Juan in red, P6 and OT1 never `isLightRed`, header of P6 and OT1 without a mark, counter J 6 · D 1); every file under 250 lines.
  - Scenarios:
    - Happy path: E-043 and E-044.
    - Boundaries: E-046, the tap that ends the breach; E-045, the window not yet complete (RF-064).
    - Outside the rules: E-043: Juan with X in P1, P2, P3, P4 and P6, beyond the window's maximum.
    - Odd data: E-048, a mark in a free period and in an overtime of a red player.
    - Sequences: E-043 → E-046 on the same grid: `isInRed` goes from true to false.
    - Interruptions: not applicable (no saving here; the view is rebuilt the same way on reopening).
    - Mistakes: not applicable.
  - Pending: nothing.

- [ ] **T104** · UI: the grid colours and their WCAG contrast (RF-096, RF-099, RF-100)
  - Layer and files: UI · `src/ui/theme/grid-colors.ts` (new: `GRID_TEXT`, `ROW_BASE`, `ROW_SHADE`, `HEADER_ROW`, `GRID_LINE`, `HINT_BACKGROUND`, `UNLOCK_PROGRESS`, `UNLOCK_TRACK`, `LOCKED_TEXT`, with the values of `plan.md`, "Colours"), `src/ui/theme/warning-colors.ts` (`RED` → `RED_ROW` `#fca5a5`, `LIGHT_RED` `#fee2e2`, new `LIGHT_RED_BORDER` `#b91c1c`, comments with their RF), tests `src/ui/theme/grid-colors.test.ts` (new) and `src/ui/theme/warning-colors.test.ts`; `player-column.tsx` only renames its import of `RED` to `RED_ROW` so the build stays green (the drawing changes in T105). The contrast computation (relative luminance of WCAG 2.x) lives inside the test file, not in `tests/support/`.
  - Done when: every pair of the plan's contrast table is a row of an `it.each` whose title carries RF-100 (text 4.5:1, marks 3:1) or RF-099 (the light red border 3:1 against its fill and against `RED_ROW`), and passes; `RED_ROW`, `LIGHT_RED` and the banner's `#fecaca` are three different colours, and `LIGHT_RED` is lighter than `RED_ROW` (RF-099); no neutral colour has a red channel above its green or its blue, and none equals a warning colour (RF-096); each export is a `#rrggbb` string. If Fernando chose to keep `#fecaca` for the light red cell (Pending 4), the cell's value and the "differs from the banner" row follow his answer.
  - Scenarios:
    - Happy path: `GRID_TEXT` on `ROW_BASE` ≥ 4.5:1.
    - Boundaries: the lowest required pair, `LIGHT_RED_BORDER` on `RED_ROW` (3.41:1 ≥ 3:1); a computed ratio of exactly 4.5 passes and 4.49 fails (the helper is checked against two known pairs: black on white 21:1, white on white 1:1).
    - Outside the rules: not applicable.
    - Odd data: upper- and lower-case hex give the same ratio.
    - Sequences: not applicable.
    - Interruptions: not applicable.
    - Mistakes: a neutral colour mistaken for a red (red channel strongest) fails the RF-096 test.
  - Existing tests updated here: `src/ui/theme/warning-colors.test.ts`: "the light red is a different, lighter colour than the red of the player" keeps its assertion with `RED_ROW` in place of `RED`; the hex and red-channel table keeps both colours under their new names and adds `LIGHT_RED_BORDER`.
  - Pending: Pending 4 of `plan.md`.

- [ ] **T105** · UI: the whole row in red, from the player column to the last overtime, and the light red cell's border (RF-098, RF-099, RF-100, E-043, E-044, E-045, E-046, E-048)
  - Layer and files: UI · `src/ui/grid/row-colors.ts` (new, pure: `rowBackground(index, isInRed)`), `src/ui/grid/grid-cell.tsx` (prop `rowBackground`; light red fill and `LIGHT_RED_BORDER`, `borderWidth: 2`; `GRID_TEXT` for the X and the circle), `src/ui/grid/player-column.tsx` (row background from `rowBackground`, `GRID_TEXT` for number, name and counter, the name never red), `src/ui/grid/match-grid.tsx` (passes each row's background to its cells), tests `src/ui/grid/row-colors.test.ts` (new), `src/ui/grid/match-grid.red-row.test.tsx` (new), `src/ui/grid/player-column.warnings.test.tsx`, `src/ui/grid/grid-cell.warnings.test.tsx`, `src/ui/grid/match-grid.warnings.test.tsx`, and `tests/support/warning-reading.ts` (`redPlayers()` reads the rows whose background is `RED_ROW`; its header comment describes the row): a `tests/support/` change, so rule 1's Stryker run applies. The alternating shading of other rows is T107: here `rowBackground` returns `ROW_BASE` for every row not in red.
  - Done when: a row with `isInRed` has `RED_ROW` on its player-column part and on every cell, free periods and overtimes included (D62), and a row without it never has `RED_ROW`; a light red cell has `LIGHT_RED` and the 2-point `LIGHT_RED_BORDER` in a red row and in any other row alike, and no other cell has that border (RF-099); number, name, counter and marks of every row are `GRID_TEXT`, never red (RF-100, D64); the colours come only from the view's flags; E-043, E-044, E-045, E-046 and E-048 are drawn as the spec says through `MatchGrid` with the real view; cell sizes are unchanged (the layout tests of spec 001 pass unchanged); every file under 250 lines.
  - Scenarios:
    - Happy path: E-043: Juan's row red in the player column and in P1–P6, P6 included; his P5 light red with its border; nobody else red.
    - Boundaries: E-045: no row red although Pedro is short (window incomplete); E-046: after the tap, Juan's row not red and his P4 and P5 light red with the border.
    - Outside the rules: E-044: Pedro's row red in a complete window.
    - Odd data: E-048: the overtime and P6 cells of Juan red, with no light red and no border; a view row flagged `isInRed` with no warning in its grid is drawn red (the colour follows the flag alone); a row in red that is also the only row.
    - Sequences: the same `MatchGrid` re-rendered from E-043 to E-046 changes Juan's row back at once (RF-098).
    - Interruptions: not applicable.
    - Mistakes: a light red cell in a red row is still found by `lightRedCells()` (its own fill and border), so it is never taken for the row.
  - Existing tests updated here: `src/ui/grid/player-column.warnings.test.tsx` (its seven tests read "the name is `color: RED`"; they read "the row is `RED_ROW`" with the same players and the same expected true and false, and "the texts stay as they were" adds that they are `GRID_TEXT`); `src/ui/grid/grid-cell.warnings.test.tsx` and `match-grid.warnings.test.tsx` (where they assert that a cell has no background or not the light red one, they assert "not `LIGHT_RED` and not `RED_ROW`"; their RF-061 tests keep "no warning colour by default"); `tests/support/warning-reading.ts` (`redPlayers()` and the header comment).
  - Pending: nothing.

- [ ] **T106** · UI: the legend line «Fila en rojo: …» and what VoiceOver and TalkBack read for a player in red (RF-101, RF-111, E-043, E-045, E-064)
  - Layer and files: UI and texts · `src/i18n/es.json` (`warning.playerInRed` → «Fila en rojo: no cumple la regla del tramo.»; new `grid.playerInRedLabel` «no cumple la regla del tramo»), `src/ui/grid/player-column.tsx` (the name's `accessibilityLabel`), tests `src/ui/grid/player-column.accessibility.test.tsx` (new) and `src/ui/warnings/warning-legend.test.tsx`; texts in `tests/support/warning-reading.ts` (`LEGEND_TEXT.playerInRed`) and `tests/support/call-up-screen.ts` (the `CHROME` line), and in `e2e/us4-warnings.yaml` and `e2e/us5-subs.yaml` (every `assertVisible` and `assertNotVisible` of the old text), so the static tests of `tests/e2e/` that require every flow text to be in `es.json` stay green. These are `tests/support/` changes (rule 1).
  - Done when: the legend of E-043 shows «Fila en rojo: no cumple la regla del tramo.» with the light red cell and «!» lines, and the legend of E-045 does not (RF-101); the name of a player in red is read as the name followed by «no cumple la regla del tramo», and the name of any other player as the name alone; the label follows `isInRed` at once (E-064); no flow or helper keeps the old text «No cumple la regla del tramo.» (a search for it in `e2e/`, `tests/` and `src/` finds only spec 001's history); the flows are not run here (T116, T117 and T119 run them).
  - Scenarios:
    - Happy path: E-043 → the three legend lines; Juan's name read with the phrase.
    - Boundaries: E-045 → no legend line for the row and no phrase for Pedro.
    - Outside the rules: E-044, Pedro short in a complete window → the phrase on Pedro only.
    - Odd data: a name of 40 characters keeps the whole name in the label before the phrase; two players named the same, one in red → only that one's label has the phrase.
    - Sequences: E-064: E-043, then Juan's X in P4 tapped (E-046) → the phrase is gone from his label in the next render.
    - Interruptions: not applicable.
    - Mistakes: the cells' own labels (`grid.cell.*`) do not change.
  - Existing tests updated here: the old legend text in `tests/support/warning-reading.ts`, `tests/support/call-up-screen.ts`, `e2e/us4-warnings.yaml` (twelve lines) and `e2e/us5-subs.yaml` (one line) becomes the new one, with the same `assertVisible` or `assertNotVisible`; `src/ui/warnings/warning-legend.test.tsx` reads the text from `es.json` and keeps its assertions.
  - Pending: nothing.

**US3 checkpoint:** in a 6-period match, a player with X in P1–P4 turns his whole row red, his P5 still reads as light red with its border, the legend says «Fila en rojo: …», and a screen reader adds «no cumple la regla del tramo» to his name; the row goes back to normal as soon as he stops breaking the rule.

## US2 · Read the grid easily (P3)

- [ ] **T107** · UI: a border on every cell and alternating row shading, in the cells, the player column and the header row (RF-095, RF-096, RF-097, E-047, E-049, E-050, E-051)
  - Layer and files: UI · `src/ui/grid/row-colors.ts` (`ROW_SHADE` on odd indexes), `src/ui/grid/grid-cell.tsx`, `src/ui/grid/player-column.tsx`, `src/ui/grid/column-header.tsx` and `src/ui/grid/match-grid.tsx` (the corner above the player column with `HEADER_ROW`), tests `src/ui/grid/match-grid.lines.test.tsx` (new), `src/ui/grid/match-grid.lines.layout.test.tsx` (new) and `src/ui/grid/row-colors.test.ts`.
  - Done when: every cell, player-column row and header cell has a 1-point right and bottom line in `GRID_LINE` (a light red cell has its 2-point border instead); player rows alternate `ROW_BASE` and `ROW_SHADE` from the first row, in the player column and in the cells of the same row alike, so a row reads as one line (D60); a row in red is `RED_ROW` whatever its index; the header row and the corner are `HEADER_ROW`; in E-047 no cell and no row has `LIGHT_RED`, `LIGHT_RED_BORDER` or `RED_ROW` (RF-096); the cell width, row height and scroll flags of `gridLayout` and `viewportLayout` are the same as before for E-049 (1024 × 768 and 768 × 1024, 8 periods, 12 players), E-050 (375 × 667, 4 and 6 periods) and E-051 (667 × 375, 8 periods, 12 players: vertical scroll, no horizontal) (RF-097): borders sit inside the sizes; the existing layout tests of spec 001 pass unchanged.
  - Scenarios:
    - Happy path: E-047: every cell delimited, nothing red, only P5 «!».
    - Boundaries: E-050 at 375 points wide with 6 periods: cells of at least 44 points and no horizontal scroll, with the lines.
    - Outside the rules: not applicable.
    - Odd data: a grid of one player (one white row); 13 players (rows alternate to the end); E-049 with 12 players.
    - Sequences: a player in red in row 2 → the row is `RED_ROW`; when he stops being in red it goes back to `ROW_SHADE`, not to white.
    - Interruptions: the window changes from 768 × 1024 to 1024 × 768 → the same lines and shading, sizes as `gridLayout` gives.
    - Mistakes: the player column and the cells of the same row never get different shades.
  - Existing tests updated here: none expected; if a grid test asserts that a cell or a row has no background, it is changed to "no warning colour" (rule 11).
  - Pending: nothing.

**US2 checkpoint:** every cell of the grid, empty or marked, is clearly boxed and every row reads as one line from the name to the last column, on phone and tablet, in both orientations, with every size rule of spec 001 kept.

## US1 · Clear the grid (P2)

- [ ] **T108** · Domain: clear every mark, and know whether any mark is left (RF-089, RF-093, RF-094, E-034, E-035, E-041, E-042)
  - Layer and files: domain · `src/domain/clear-grid.ts` (new: `clearMarks`, `hasAnyMark`, signatures in `plan.md`), tests `src/domain/clear-grid.test.ts` and `src/domain/clear-grid.properties.test.ts` (new), using the existing fast-check generators of `tests/support/` without changing them. First change in `src/domain/`: the full local Stryker run of rule 1, with its time in the commit body.
  - Done when: `clearMarks` returns a grid with no marks and the same `format`, `overtimeCount` and `callUp` (the same references), never mutating its argument; `hasAnyMark` is true exactly when some existing cell holds X or a circled X; `undoLast(clearMarks(g), [undoEntryFor(g, clearMarks(g))])` gives `g` back for every valid grid `g` (no period of `g` has more than 5 X) and an empty history; coverage of the file 100 %, no surviving mutant in it.
  - Scenarios:
    - Happy path: E-034: 6 periods, P1–P5 with 5 X and P6 with 4 X and a circled X → no mark, 10 rows, 6 columns, same format.
    - Boundaries: E-042: a grid with no mark → `hasAnyMark` false and `clearMarks` returns a grid equal to it; one single circled X → `hasAnyMark` true.
    - Outside the rules: undoing a clear of a grid whose periods all have 5 X never makes a sixth X (property).
    - Odd data: E-035: 6 periods + 2 overtimes with marks → both overtime columns stay (`overtimeCount` 2), empty; an empty call-up; a `marks` key of a row not in the call-up does not make `hasAnyMark` true.
    - Sequences: E-041: Ana's P1 and Bea's P6 marked (two entries), clear (third entry), undo → both back at once; undo again → Bea's P6 empty.
    - Interruptions: not applicable (pure functions).
    - Mistakes: the clear's undo entry after an overtime is removed → the overtime's cells are skipped and the rest come back (RF-086).
  - Pending: nothing.

- [ ] **T109** · State: `clearGrid`, saved at once in one transaction with one undo entry, its failures and its guards (RF-089, RF-091, RF-092, RF-093, RF-094, E-034, E-035, E-036, E-037, E-039, E-040, E-041, E-042, E-065)
  - Layer and files: state · `src/state/match-session-clear.ts` (new: `createClearActions`), `src/state/match-session-store.ts` (`clearGrid` in the type, the slice spread), `src/state/match-view.ts` (`canClearGrid` from `hasAnyMark`), tests `src/state/match-session-store.clear.test.ts`, `.clear.failures.test.ts`, `.clear.sequences.test.ts`, `src/state/match-session-store.questions.blocked.clear.test.ts` (new) and `src/state/match-view.grid-flags.test.ts` (`canClearGrid`); the whole-session property `src/state/match-session-store.sequences.properties.test.ts` gets a `clearGrid` step through `tests/support/session-arbitraries.ts`, `session-interpreter.ts` and `session-reference.ts` (a `tests/support/` change: full local Stryker run).
  - Done when: `clearGrid()` with a question pending → `unchanged`, nothing read or written, the question still open (D78, E-065); with no open match or no mark → `unchanged`, nothing read or written, no undo entry (RF-094, E-042); otherwise it saves through `commitMarkChange` with `clearMarks(grid)`: the players are read first, every emptied cell is written in one transaction, one undo entry holding every previous mark is pushed, and the view is published with every counter at J 0 and the warnings of the empty grid (RF-091); the call-up, the format, the overtimes and the match details are unchanged in the database; a read or a write that throws → every mark stays, in memory and on disk, no undo entry, `saveFailed` true (RF-092, E-039); `view.canClearGrid` is false with no mark and true with one; the whole-session property passes with `clearGrid` steps (never a sixth X, the database holds what was published); every file under 250 lines.
  - Scenarios:
    - Happy path: E-034 with the real database: every cell empty, «J 0 · D 6» for every player, P1–P5 `incomplete`, no light red, nobody in red, no rule-impossible; a new store on the same database reads the same.
    - Boundaries: E-042: no mark → `unchanged` and no write (a spy on `saveCellChanges` shows no call); a single mark → cleared.
    - Outside the rules: E-037: 13 players, Ana and Bea with an X in P1 → cleared; the call-up range warning and rule-impossible stay (RF-091).
    - Odd data: E-035: two overtimes with marks → both columns stay, empty; E-036: Juan in red → after the clear nobody in red, no light red, no rule-impossible.
    - Sequences: E-041: tap Ana's P1 and Bea's P6, clear, `undo()` → both back at once and on disk; `undo()` again → Bea's P6 empty. A clear, `removeLastOvertime`, `undo()` → the marks of the removed overtime are skipped, the rest come back (RF-086).
    - Interruptions: E-040: clear, `closeMatch()`, `openMatch()` → empty; a new store on the same database (the app closed) → empty, and Undo has nothing.
    - Mistakes: E-039: P1 with 3 X and a throwing write → the three X stay, `saveFailed`, no undo entry; the same with the read before the write throwing (rule 2); E-065: a question pending → `unchanged`, the question still open; after `cancelQuestion()` the clear works.
  - Pending: nothing.

- [ ] **T110** · UI: «Limpiar cuadrícula» in the match details, its confirmation and its failure (RF-089, RF-090, RF-091, RF-092, RF-093, RF-094, E-034, E-038, E-039, E-041, E-042, E-065)
  - Layer and files: UI and app · `src/ui/match-clear-grid.tsx` (new: `ClearGridButton`), `src/app/matches/[matchId]/edit.tsx` (renders it between «Guardar» and the footer with «Borrar partido»), `src/i18n/es.json` (`grid.clear`, `confirm.clearGrid.title`, `confirm.clearGrid.message`, `confirm.clearGrid.confirm`), tests `tests/app/match-details.clear.test.tsx`, `tests/app/match-details.clear.undo.test.tsx` and `tests/app/match-details.clear.layout.test.tsx` (new); helpers in `tests/support/match-details-actions.ts` if they list the details' buttons (a `tests/support/` change: full local Stryker run).
  - Done when: the details screen shows «Limpiar cuadrícula» with the outline style of «Borrar partido»; with no mark it is inactive (`accessibilityState.disabled`, greyed) and a press opens nothing (E-042); a press opens the confirmation «¿Limpiar la cuadrícula?», «Se borrarán todas las marcas del partido.», «Limpiar» and «Cancelar», which closes only with its buttons (RF-090: a tap outside and `onRequestClose` do nothing, E-038); «Cancelar» changes nothing; «Limpiar» calls `clearGrid()` and, on `saved`, closes the dialog, stays on the details (Pending 3) and the button becomes inactive; on `saveFailed`, closes it and shows «No se ha podido guardar el cambio. Inténtalo de nuevo.» under the button, the marks unchanged (E-039); text typed in the details and not saved is still there after a clear; the button and its dialog are rendered at the four sizes of rule 4 and reachable by scrolling with the keyboard open, as «Borrar partido» (D3 rule 7 of spec 001).
  - Scenarios:
    - Happy path: E-034: «Editar», «Limpiar cuadrícula», «Limpiar» → back on the grid every cell is empty and the counters read «J 0 · D 6».
    - Boundaries: E-042: a match with no mark → the button inactive, a press shows no dialog; after a clear, the button turns inactive at once.
    - Outside the rules: not applicable.
    - Odd data: a match with only an overtime mark → the button active; after the clear the overtime column is still on the grid, empty.
    - Sequences: E-041 through the screens: tap two cells, «Editar», clear, back, «Deshacer» once → both marks back; «Deshacer» again → the last one gone. Format change and clear in the same visit to the details → both applied.
    - Interruptions: type a new home name, clear, leave without «Guardar» → the grid empty and the old home name (RF-082 of spec 001).
    - Mistakes: E-038: «Cancelar» → every mark as before; then the dialog again, a tap outside and Android Back → it stays open and nothing changes; two quick presses on «Limpiar» → one clear and one undo entry; E-039 with a throwing write; E-065: a question pending in the session (set through the store) and the details open → «Limpiar» changes nothing.
  - Pending: Pending 3 of `plan.md` (stay on the details).

**US1 checkpoint:** from «Editar», «Limpiar cuadrícula» asks first, empties every cell (overtimes kept, details and call-up untouched), is saved at once, and one «Deshacer» on the grid brings every mark back.

## US4 · Lock the match screen (P2)

- [ ] **T111** · State: `locked`, `lock` and `unlock` in the session, and every change refused while locked (RF-102, RF-103, RF-108, RF-109, E-052, E-053, E-054, E-058, E-059, E-063)
  - Layer and files: state · `src/state/match-session-lock.ts` (new: `createLockActions`, `isLocked`), `src/state/match-session-store.ts` (`locked`, `lock`, `unlock` in the type; `locked: false` in `EMPTY`), the guard as the first statement of `tapCell`, `addOvertime`, `removeLastOvertime` (`match-session-marks.ts`), `undo` (`match-session-undo.ts`), `addToCallUp`, `removeFromCallUp`, `createPlayerInMatch` (`match-session-call-up.ts`), `openCellMenu` (`match-session-menu.ts`), `changeFormat` (`match-session-format.ts`) and `clearGrid` (`match-session-clear.ts`); tests `src/state/match-session-store.lock.test.ts` and `src/state/match-session-store.lock.blocked.test.ts` (new); the whole-session property gets `lock` and `unlock` steps and the invariant below, through `tests/support/session-arbitraries.ts`, `session-interpreter.ts` and `session-reference.ts` (full local Stryker run).
  - Done when: `lock()` sets `locked` only with the session open and nothing pending, and otherwise does nothing (E-063); `unlock()` sets it to false; neither reads or writes the database, changes `history`, `saveFailed`, `grid` or `view`, nor publishes (RF-109); `openMatch` and `closeMatch` leave it false (RF-108); while locked, each of the ten guarded actions returns `unchanged`, reads and writes nothing (a spy on every repository shows no call), pushes and drops no undo entry and leaves `saveFailed` as it was (RF-103); `refreshCandidates` still works; the property passes with lock steps, and checks that a step taken while locked changes neither the grid, the history nor the database, and that `locked` and a pending question are never both set.
  - Scenarios:
    - Happy path: E-052: P1 with 3 X, `lock()`, `tapCell(Ana, P1)` → `unchanged`, P1 still 3 X on disk, history unchanged.
    - Boundaries: `lock()` twice → still locked; `unlock()` while unlocked → nothing.
    - Outside the rules: not applicable.
    - Odd data: E-054: with an overtime and a history, locked: `undo`, `addOvertime`, `removeLastOvertime` → `unchanged`, overtimes and history the same; `addToCallUp`, `removeFromCallUp`, `createPlayerInMatch`, `changeFormat`, `clearGrid` → `unchanged` and nothing written; E-053: `openCellMenu` on Ana's X in P2 → nothing pending.
    - Sequences: E-058: tap Ana's P1, `lock()`, `unlock()`, `undo()` → Ana's P1 empty; E-063: a question pending, `lock()` → not locked; `cancelQuestion()`, `lock()` → locked.
    - Interruptions: E-059: locked, a new store on the same database (the app closed) → `locked` false, every mark as before, nothing to undo; locked, `closeMatch()` then `openMatch()` → unlocked.
    - Mistakes: a refused action never sets `saveFailed` (nothing was attempted); `createPlayerInMatch` with invalid input while locked → `unchanged`, not `invalid`.
  - Pending: nothing.

- [ ] **T112** · UI: «Bloquear», the greyed controls, the cells while locked and «Pantalla bloqueada» (RF-102, RF-103, RF-104, RF-110, E-052, E-053, E-054, E-057, E-061, E-063)
  - Layer and files: UI and app · `src/ui/grid/grid-toolbar.tsx` («Bloquear» after «Deshacer»; `ToolbarButton` with a `locked` look; `GridButtons` gains `locked`, `onLock`, `onLockedPress` and `inHeader`, and in the header uses side padding 8 and gap 4 if Fernando approved Pending 5), `src/ui/grid/match-body-actions.tsx` (`ActionButton` with `locked`), `src/ui/grid/match-header-buttons.tsx`, `src/ui/grid/use-match-actions.tsx` (the lock props; «Quitar prórroga» never opens its confirmation while locked), `src/ui/grid/grid-cell.tsx` and `src/ui/grid/match-grid.tsx` (`locked`, `onLockedPress`; «Pantalla bloqueada» in the corner), `src/ui/grid/use-match-lock.tsx` (new: reads `locked`, gives the handlers; the hint and leaving come in T113 and T115, here `onLockedPress` does nothing visible yet), `src/app/matches/[matchId]/index.tsx` (wiring, rule 5), `src/i18n/es.json` (`grid.lock`, `grid.locked`), tests `tests/app/match-screen.lock.test.tsx`, `.lock.blocked.test.tsx` and `.lock.layout.test.tsx` (new), and `tests/support/call-up-screen.ts` (`GRID_BUTTONS` gains «Bloquear», so the call-up tests still read only the rows; a `tests/support/` change: full local Stryker run).
  - Done when: «Bloquear» is next to «Deshacer» in the toolbar (phone in portrait) and in the header (tablet, phone in landscape), and a press locks at once with no dialog (RF-102); while locked, the «Bloquear» place is empty until T114 adds «Desbloquear» there (the tests here unlock through the store); «Deshacer», «Añadir prórroga», «Quitar prórroga», «Convocatoria» and «Editar» stay visible, greyed and `accessibilityState.disabled`, and a press on any of them calls only `onLockedPress`: no action, no confirmation, no route (RF-103, E-054); a tap or a long press on any cell, empty or marked, calls only `onLockedPress` (E-052, E-053); the corner shows «Pantalla bloqueada»; the grid's vertical and horizontal scroll flags are the same locked and unlocked and the warning strip still scrolls (RF-104, E-057); the grid container's height is the same locked and unlocked at the four sizes of rule 4 (RF-110); unlocked, everything behaves as before (the spec 001 screen tests pass unchanged except `call-up-screen.ts`).
  - Scenarios:
    - Happy path: E-052: P1 with 3 X, «Bloquear», tap Ana's empty P1 → still empty, P1 with 3 X, no undo entry.
    - Boundaries: «Bloquear» on a grid with no mark and no history → locked; «Deshacer» was already inactive and stays greyed.
    - Outside the rules: not applicable.
    - Odd data: E-053: a long press on Ana's X in P2 → no menu, the X stays; a long press on an empty cell → nothing; E-054: «Añadir prórroga», «Quitar prórroga» (the overtime has marks), «Convocatoria», «Editar», «Deshacer» → nothing changes and no screen or dialog opens.
    - Sequences: lock, unlock through the store, tap → marks as usual.
    - Interruptions: E-061: locked at 768 × 1024, the window becomes 1024 × 768 → still locked, the buttons now in the header and greyed, a tap on a cell changes nothing; E-057: 8 periods and 2 overtimes at 375 × 667 with legend lines, locked → both scroll views still enabled and the legend lines the same.
    - Mistakes: E-063: a question open → «Bloquear» is under the modal dialog; a press on it (Jest can reach it) does not lock (the store refuses); after «Cancelar», «Bloquear» locks.
  - Pending: Pending 5 of `plan.md` (header spacing).

- [ ] **T113** · UI: the hint on how to unlock, shown by anything blocked and gone after 3 seconds (RF-105, E-052, E-054)
  - Layer and files: UI · `src/ui/grid/lock-hint.tsx` (new: `useLockHint`, `LockHint`), `src/ui/grid/use-match-lock.tsx` (`onLockedPress` shows it; unlocking hides it), `src/app/matches/[matchId]/index.tsx` (the wrapper around `MatchGrid` that holds it), `src/i18n/es.json` (`grid.lockedHint`), tests `src/ui/grid/lock-hint.test.tsx` and `tests/app/match-screen.lock.hint.test.tsx` (new), with Jest fake timers.
  - Done when: a press on any blocked control, and a tap or long press on any cell, while locked, shows «Pantalla bloqueada. Mantén pulsado “Desbloquear” para desbloquearla.» over the bottom of the grid; it hides by itself 3,000 ms after the last blocked press (a new press restarts the time); unlocking hides it at once; it has `pointerEvents="none"`, is absolutely positioned and takes no layout height (the grid container's height is the same with and without it, at the four sizes of rule 4); its timer is cleared on unmount; unlocked, no press shows it.
  - Scenarios:
    - Happy path: E-052: locked, tap Ana's empty P1 → the hint; 3 seconds later → gone.
    - Boundaries: at 2,999 ms still shown, at 3,000 ms gone; a second blocked tap at 2,000 ms → shown until 5,000 ms.
    - Outside the rules: not applicable.
    - Odd data: E-054: each of the five greyed buttons shows it; a long press on a cell shows it.
    - Sequences: hint shown → unlock (through the store) → hidden at once; lock again → not shown until a blocked press.
    - Interruptions: the screen unmounts with the hint showing → no timer left (no state update after unmount).
    - Mistakes: a scroll of the grid while the hint shows still scrolls (the hint does not catch touches).
  - Pending: nothing.

- [ ] **T114** · UI: «Desbloquear», held for 2 seconds with visible progress, and its accessible action (RF-106, RF-107, E-056, E-062)
  - Layer and files: UI · `src/ui/grid/unlock-control.tsx` (new: `UnlockControl`), `src/ui/grid/grid-toolbar.tsx` (shows it in place of «Bloquear» while locked; `GridButtons` gains `onUnlock`), `src/ui/grid/use-match-lock.tsx`, `src/i18n/es.json` (`grid.unlock`, `grid.unlockHint`), tests `src/ui/grid/unlock-control.test.tsx` and `tests/app/match-screen.unlock.test.tsx` (new), with Jest fake timers. The first thing the Test designer checks is whether `Animated.timing`'s completion callback runs under fake timers; if not, the `setTimeout` fallback of `plan.md` "Risks" is used and recorded in "Deviations".
  - Done when: while locked, «Desbloquear» (`accessibilityRole="button"`, `accessibilityHint` «Mantén pulsado dos segundos para desbloquear.») sits where «Bloquear» was, at least 44 points high; holding it fills its 4-point progress bar from empty to full in 2,000 ms and unlocks when the bar is full; releasing it, or the finger leaving it, before then leaves the screen locked and empties the bar at once, and the next hold starts from empty (RF-106); a quick press (or a VoiceOver or TalkBack double tap) does not unlock; the accessible action `unlock`, labelled «Desbloquear», unlocks at once (RF-107); a long press anywhere else never unlocks; after unlocking «Bloquear» is back in the same place.
  - Scenarios:
    - Happy path: E-056: hold 1 s and release → locked; hold 2 s → unlocked; tap Ana's empty P1 with P1 at 3 X → an X.
    - Boundaries: release at 1,999 ms → locked; hold to 2,000 ms → unlocked once (the unlock runs once even if the finger stays down).
    - Outside the rules: not applicable.
    - Odd data: E-062: `accessibilityAction` `unlock` → unlocked at once, with no timer; an unknown action name → nothing.
    - Sequences: hold 1.5 s, release, hold 1.5 s → still locked (the progress restarted); then hold 2 s → unlocked.
    - Interruptions: the window rotates during a hold (the control re-renders) → the hold goes on or restarts, never unlocks early; the screen unmounts during a hold → no unlock after unmount.
    - Mistakes: a long press of 2 s on a cell → still locked and the hint (D68).
  - Pending: nothing.

- [ ] **T115** · App: leaving the match blocked while locked: header back, iOS swipe-back, Android Back (RF-103, RF-105, RF-108, RF-110, E-055, E-060)
  - Layer and files: UI and app · `src/ui/grid/use-match-lock.tsx` (`usePreventRemove(locked, show)` from `expo-router`), `src/app/matches/[matchId]/index.tsx` (`headerTintColor` greyed while locked, in its `useLayoutEffect`), tests `tests/app/match-screen.lock.leave.test.tsx` and `tests/app/match-screen.lock.background.test.tsx` (new), with `renderRouter`. Before writing, the Implementer reads the installed `expo-router` 58's `usePreventRemove` and native stack (rule 8; `plan.md` records the Planner's reading) and writes in the commit body which ways of leaving it covers on each platform.
  - Done when: while locked, `router.back()` (the header back button and the iOS swipe both end in a pop), and the Android Back button (React Native's `BackHandler` mock pressed in the test) keep the match screen on top, keep it locked, show the hint, leave the session open and the Undo history unchanged; the header back button's tint is the greyed colour while locked and the default after unlocking; after unlocking, back leaves the match, the session closes and the match reopens unlocked (RF-108); `AppState` going to `background` and back to `active` keeps it locked (E-060); unlocked, leaving works as in spec 001 (its tests pass unchanged). If the `BackHandler` mock does not reach the router in Jest, the test dispatches the router's go-back for Android and the device check carries the real button (T117, T118).
  - Scenarios:
    - Happy path: E-055: locked, back → still on the grid, locked, the hint.
    - Boundaries: back pressed twice quickly → still on the grid; unlock and back → the team screen, session closed.
    - Outside the rules: not applicable.
    - Odd data: locked with a second grid of the same match underneath (two grid routes) → back from the top one is blocked.
    - Sequences: lock, back (blocked), unlock, «Deshacer» → the last mark before locking reverted (RF-109); lock, unlock, back → leaves.
    - Interruptions: E-060: locked, `AppState` `background` then `active` → still locked, the same view; locked, rotate (E-061, already in T112) → back still blocked.
    - Mistakes: locked, a deep link to the call-up of the same match pushed on top (`router.push`) → the call-up opens (not blocked, out of scope) but its buttons change nothing (the store refuses, T111); back from it lands on the grid, still locked.
  - Pending: nothing.

**US4 checkpoint:** «Bloquear» locks the match screen at once; nothing on it changes anything and every way of leaving is blocked, each showing the hint; the grid, the warnings and the legend still scroll; holding «Desbloquear» 2 seconds, or its accessible action, unlocks; the lock survives rotation and the background and is gone when the app is closed.

## Checks and close

- [ ] **T116** · Maestro flows of the row in red and of clearing the grid (RF-089, RF-090, RF-091, RF-093, RF-094, RF-098, RF-101, E-034, E-038, E-040, E-041, E-042, E-043, E-046)
  - Layer and files: e2e · `e2e/002-red-row.yaml` and `e2e/002-clear-grid.yaml` (new), static tests `tests/e2e/s002-red-row.test.ts` and `tests/e2e/s002-clear-grid.test.ts` (new), helpers in `tests/support/` if needed (full local Stryker run), `e2e/README.md` (two rows), output in `review.md`.
  - Done when: `002-red-row` builds E-043 (6 periods, 10 players, Juan with X in P1–P4 and P6), asserts the legend line «Fila en rojo: no cumple la regla del tramo.», Juan's P5 as «Juan, P5: casilla vacía», then taps Juan's P4 (E-046) and asserts the legend line is gone; `002-clear-grid` marks cells, opens «Editar», asserts «Limpiar cuadrícula», presses it and «Cancelar» (marks still there), presses it again, taps outside (`2%,50%`) and, on Android, `back` (the dialog stays, E-038), «Limpiar», goes back, asserts every marked cell reads «casilla vacía» (E-034), presses «Deshacer» once (E-041: both marks back) and again (the last one gone), clears again, leaves to the list and reopens the match from the team's list, then `stopApp` and `launchApp` and reopens it (E-040: empty both times), and checks that the button is inactive with no mark (E-042: a press shows no dialog); both pass on a Release build on the iPhone 17 simulator and on the Android phone emulator (rule 9); colours are not asserted (Maestro cannot read them; T118 checks them).
  - Scenarios: the acceptance criteria 1, 2, 5, 7 and 8 of US1 and 2, 4 and 6 of US3, through the interface.
  - Pending: nothing.

- [ ] **T117** · Maestro flow of the lock on iOS and Android (RF-102, RF-103, RF-104, RF-105, RF-106, RF-108, RF-109, E-052, E-053, E-054, E-055, E-056, E-057, E-058, E-059)
  - Layer and files: e2e · `e2e/002-lock.yaml` (new), static test `tests/e2e/s002-lock.test.ts` (new), `e2e/README.md` (one row), output in `review.md`.
  - Done when: the flow marks Ana's P1 (E-058 later), presses «Bloquear», asserts «Pantalla bloqueada»; taps Bea's empty P1 and asserts it still reads «casilla vacía» and the hint is visible (E-052); long-presses Ana's X (`longPressOn`) and asserts no menu option is visible (E-053); presses «Deshacer», «Añadir prórroga», «Convocatoria» and «Editar» and asserts nothing changed and no other screen opened (E-054); on iOS swipes from the left edge, and on Android presses `back`, and asserts the grid is still shown (E-055); scrolls the grid and the warning strip (E-057); holds «Desbloquear» about 1 second (a `swipe` that starts and ends on its centre with `duration: 1000`) and asserts «Pantalla bloqueada» still shows, then about 3 seconds and asserts «Bloquear» is back (E-056); presses «Deshacer» and asserts Ana's P1 is empty (E-058); locks again, `stopApp`, `launchApp`, reopens the match and asserts «Bloquear» (unlocked) and «Deshacer» inactive (E-059). It passes on a Release build on both platforms (rule 9). If a platform turns the 1-second swipe into a tap, the flow keeps only the long hold there and `review.md` says so (`plan.md`, "Risks").
  - Scenarios: the acceptance criteria 1–5, 7 and 8 of US4, through the interface; criterion 6 (screen readers) and the background (E-060) are in T118.
  - Pending: nothing.

- [ ] **T118** · Device check by hand: the grid's look, the row in red, the clear and the lock on phone and tablet (RF-095, RF-096, RF-097, RF-098, RF-099, RF-100, RF-107, RF-108, RF-110, RF-111, E-049, E-050, E-051, E-060, E-061, E-062, E-064)
  - Layer and files: `review.md` (device check: device, system version, build, result of each line).
  - Done when: Fernando checks, on an iPhone, the 5th-generation iPad and an Android phone (and an Android tablet if available), in portrait and landscape, each line of this checklist, and the result is in `review.md`:
    1. **Lines and shading (RF-095, RF-096):** every cell, empty and marked, visibly boxed; rows alternate white and very light grey from the name to the last column; nothing looks like a warning in a grid with no warnings (E-047).
    2. **Sizes (RF-097):** E-049 (iPad, 8 periods, 12 players, both orientations, nothing scrolls), E-050 (375-point phone in portrait, 4 and 6 periods across), E-051 (phone in landscape, 8 periods across, rows scroll).
    3. **Row in red (RF-098–RF-100):** E-043 on the iPad at arm's length: Juan's row clearly red; his P5 recognisable as light red by its border; number, name, «J 5 · D 1» and X easy to read; the grey lines still visible inside the red row (else the `GRID_LINE` fallback of `plan.md`).
    4. **Screen readers (RF-111, RF-107):** VoiceOver (iOS) and TalkBack (Android): E-064, Juan read with «no cumple la regla del tramo», gone after tapping his P4; E-062, locked, the «Desbloquear» action from the actions rotor (iOS) or the actions menu (Android) unlocks at once; a plain double tap does not.
    5. **Header (RF-110, Pending 5):** on the iPad in portrait with an overtime, «Convocatoria», «Editar», «Deshacer», «Bloquear», «Añadir prórroga» and «Quitar prórroga» all visible and pressable; locked, «Desbloquear» fits too; on a phone in landscape the same, noting the device width.
    6. **Lock (RF-108, RF-110):** E-060: locked, go to the home screen and back, and let the device sleep and wake it → still locked; E-061: rotate the iPad while locked → still locked, a tap changes nothing; on the iPad with 12 players and 8 periods, locked and with the hint showing, the whole grid still fits; on iOS the header back button and the swipe-back, on Android the header back button, the Back button and the Back gesture, are all blocked and show the hint; the hold progress is visible and 2 seconds feels right.
    7. **Dark mode:** the device set to dark mode → the grid, the row in red and the hint look the same as in light mode.
    8. **Clear:** «Limpiar cuadrícula» in the details, its dialog on a phone in landscape with every button visible.
  - Scenarios: the checklist above.
  - Pending: findings go to `review.md` as `F-002-NN`, and Fernando decides each one before T119.

- [ ] **T119** · Full verification, Codex and Security review, `summary.md` and status "Closed"
  - Layer and files: `specs/002-match-screen-improvements/spec.md` (status "Closed"), `review.md`, `codex-review.md`, `summary.md`, `plan.md` ("Deviations" up to date).
  - Done when: `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` green with the spec "Closed" (every RF and E of spec 002 has a test), with the Stryker time and the CI time of the PR; every Maestro flow green on Release builds of both platforms, the spec 001 flows included (their texts changed in T106); T118 ticked and every `F-002-NN` fixed or accepted by Fernando as pending; Security has reviewed the branch (navigation blocked while locked and the deep link that is not, the clear that deletes every mark, the accessible label that carries a child's name only on the device); Codex has reviewed it with `scripts/review.sh specs/002-match-screen-improvements`; no blocking finding; `summary.md` explains what was done, how and why with the real code, and what changes for the coach; Fernando accepts and merges the PR "002: match screen improvements".
  - Pending: nothing.
