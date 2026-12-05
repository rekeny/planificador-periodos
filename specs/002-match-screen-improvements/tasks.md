# Tasks · 002 Match screen improvements

Legend: `[ ]` pending · `[x]` done. Each task is one commit, `T0NN RF-NNN: description`.

<!-- The RF and E IDs go on the same line as the checkbox: scripts/check-traceability.mjs reads them. -->

One delivery on branch `002-match-screen-improvements` (`plan.md`, "Deliveries"; decided by Fernando on 2026-12-03). Task IDs are per spec, as ADR-004 says (decision of 2026-12-03): T001–T021 here are tasks of spec 002, and a task of spec 001 is always written "of spec 001". Every task is at most three hours of work. Tasks are done in the order they appear here: documents, US3 (P1), US2 (it changes the same grid files as US3, so it goes right after it), US1, US4, then the checks and the close.

**New tasks on 2026-12-05 (light red cell without its own border), without renumbering.** A medium change of RF-099 decided by Fernando on 2026-12-05 adds T022–T023, on branch `002-light-red-without-border` (`plan.md`, "Change of 2026-12-05"). They are in their own section at the end, "Change of 2026-12-05". The scenarios of earlier tasks that asserted the border are kept and marked "Superseded on 2026-12-05 by T022".

Before T001, the commit "002: approval recorded" writes Fernando's approval in "Approved by" of `spec.md` and `plan.md` and sets the plan "Approved" (review P-12). It is not a task.

## Rules for every task

These carry over the rules of D3 of spec 001 that still apply, adapted to this spec.

1. **Mutation testing.** T001–T008 do not change `src/domain/`, so `verify.sh` skips Stryker. T009 is the only change there; from T009 on every local run is `STRYKER_INCREMENTAL=1 npm run verify`, because the branch differs from `main` in `src/domain/`. A full local run (`STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`) is required in T009 and T021, and in any later task that changes `tests/support/`, `tests/setup/`, `jest*.config.js` or `stryker.config.json` (Stryker does not see them; SEC-02 of spec 001). A task before T009 that changes them (T006, T007) runs `npx stryker run --incremental --incrementalFile reports/stryker-incremental.json --force` on its own after the commit, as T064 of spec 001 did. Run Stryker with no `ios/` or `android/` folder in the working copy. A survivor outside the 27 classified in spec 001 is a finding.
2. **Read first, write last.** `clearGrid` saves through `commitMarkChange`, which reads the team's players before the write. Each new write path has a test where the write throws and one where the read before it throws.
3. **No shared-store update while rendering.** No new route is added; the details screen keeps opening nothing while rendering. New hooks read the session store with `useStore` and call its actions only from handlers or effects.
4. **Layout in the assembled screen.** New buttons and controls are tested in the assembled match or details screen at 375 × 667 and 667 × 375 (phone) and 1024 × 768 and 768 × 1024 (tablet), with an overtime: every button is rendered, and the lock adds no height above or below the grid (the grid container keeps its measured height). Jest has no layout engine, so these tests check the configuration; the geometry is checked on a device in T020.
5. **Size limits.** 250 lines per file and, in `src/`, 60 lines per function and complexity 10. Three files are close: `src/ui/grid/match-grid.tsx` (231 lines, `MatchGrid` about 55) is split in T004 before anything is added to it; `src/ui/grid/grid-cell.tsx` keeps one render path, its style built by `cellStyle` in `row-colors.ts`; `MatchScreen` (`src/app/matches/[matchId]/index.tsx`) gets the lock's wiring from `src/ui/grid/use-match-lock.tsx`, and if it still passes the limit, its header options move to a `useMatchHeader` hook in `src/ui/grid/`. `src/state/match-session-call-up.ts` (230 lines) gets three guard lines.
6. **Texts.** Only the keys of the spec's "Spanish texts" table, named in each task's "Done when". A text that is not there stops the task (`[DOUBT]`) and goes to the spec first, with Fernando's approval.
7. **Glossary gate.** No code uses `clearMarks`, `hasAnyMark`, `clearGrid`, `canClearGrid`, `locked`, `lock`, `unlock`, `isLocked`, `UnlockControl`, `LockHint`, `useLockHint` or `RED_ROW` before the T001 commit, which accepts ADR-008 and adds them to the glossary. If Fernando renames one, it is renamed in `plan.md` and here first.
8. **Expo first.** Before code that touches an Expo or React Native API (`usePreventRemove`, `useFocusEffect`, `navigation.setOptions`, `Animated`, `AccessibilityInfo`, accessibility actions, `BackHandler`, `AppState`), the Implementer reads the SDK 58 docs (`https://docs.expo.dev/versions/v58.0.0/`) or the installed package's source, and writes what they say in the commit body, as T065 and T096 of spec 001 did. `plan.md` records what the Planner read on 2026-12-03.
9. **Maestro.** Flows are for a phone in portrait unless they say otherwise. They run on Release builds (`e2e/README.md`): `npx expo run:ios --configuration Release --no-bundler` on the iPhone 17 simulator and `npx expo run:android --variant release` on the phone emulator, with the commit and the build type written in `review.md`; the task is ticked only when its flows pass on both platforms. Each flow has a static Jest test in `tests/e2e/` (IDs only in the flow's `name`, the steps it must keep). File names start with `002-`, so the static tests of spec 001 that list `us1-`…`us7-` flows are not affected. A player row of the team screen is asserted with `Name|.*, Name.*` (F-E2E-01 of spec 001). The spec 001 limits still hold: wait for the list of teams after `launchApp`; on Android start with `MAESTRO_DRIVER_STARTUP_TIMEOUT=240000`; no `hideKeyboard` on Android; `scrollUntilVisible` before asserting inside the bounded warning strip; long texts in pieces of at most 170 characters. Each Maestro task includes one round of fixes to its own flow; a problem of the app found by a run gets an ID (`F-002-NN`) in `review.md` and is fixed on this branch, through phase 6 and with Fernando's approval, before the task is ticked.
10. **Device checks are their own task (T020).** Maestro tasks are ticked when their flows pass; what needs a person is in T020.
11. **Existing tests change only with the spec.** Spec 002 changes how a player in red is drawn, the light red cell and the legend's text. Tests that pinned the red name or the old text are rewritten in the task that changes the behaviour, keeping their intent (who is drawn in red, that the legend explains it, that a grid with no warnings has no warning colour); each task lists them under "Existing tests updated here". This is not weakening a test (`AGENTS.md`, rule 7).

## Scenarios (phase 5, 2026-12-03)

Each task's "Scenarios" lists the seven kinds of `docs/architecture.md`, "Tests", with one numbered scenario per line, `**S1** · level · IDs: situation and expected result`, and the number of scenarios in the heading. Test names carry the IDs of their line. A scenario that names an ID of spec 001 (RF-055, RF-057, RF-076, RF-077, RF-082, RF-086) pins a behaviour of that spec that this one touches.

- **Levels:** `unit` and `property` (Jest tables and fast-check), `state` (store with the real in-memory database), `component` and `screen` (React Native Testing Library; `screen` is the assembled route through `renderRouter`), `source` and `static` (a read of the source or of a flow file), `maestro`, `device` (by hand, T020), `check` (a command or a read, no test code).
- **Red first.** A task that adds a file (`clear-grid.ts`, `grid-colors.ts`, `row-colors.ts`, `unlock-control.tsx`, `lock-hint.tsx`, `use-match-lock.tsx`) starts red with "module not found" in its new test; the Test designer writes the test against the signatures of `plan.md` and records that this is the red. A task that changes an existing component (`locked`, `rowBackground`) starts red on an assertion. T003 and T004 are green when written (they pin existing behaviour, see their scenarios).
- **Jest platform.** Jest runs as iOS and React Native's `BackHandler` does nothing there, so Android Back is tested with a double (T017) and the screen tests of the lock also run with `Platform.OS` set to `android` (T014 S4). The iOS swipe-back and the header back button of the native stack are proved in T019 and T020 only.
- **Timers.** The 2-second hold, the 3-second hint and every timer use Jest fake timers; `Animated.timing` with `useNativeDriver: false` was checked under them in phase 5 (T013).

## Documents

- [x] **T001** · ADR-008 accepted: glossary terms and the grid colour file; ADR-004's counter; spec "In progress"
  - Layer and files: docs · `docs/decisions/ADR-008-spec-002-glossary.md` (status "Accepted", date and Fernando's words), `docs/architecture.md` (the four glossary rows of ADR-008 and the "Visual design" sentence), `docs/decisions/ADR-004-global-ids-and-deliveries.md` (decision 1, the counter only: "the highest are RF-112, E-066 and D81 after spec 002, so the next spec starts at RF-113 and E-067", dated and with Fernando's approval; task IDs stay per spec and that bullet does not change), `specs/002-match-screen-improvements/spec.md` (status "In progress").
  - Done when: ADR-008 is "Accepted" with Fernando's approval of phase 4 quoted; the glossary has the four rows exactly as ADR-008 lists them; the "Visual design" sentence names both colour files; ADR-004 shows the new counter, dated; the spec says "In progress"; `verify.sh` is green (no code changed).
  - Scenarios (5): documentation task, no test code. What `verify.sh` and a search check instead (kinds that do not apply are marked):
    - Happy path:
      - **S1** · check · none: `docs/architecture.md` has the four glossary rows exactly as ADR-008 lists them, and the "Visual design" sentence names `src/ui/theme/grid-colors.ts` and `src/ui/theme/warning-colors.ts`.
      - **S2** · check · none: ADR-008 reads "Accepted", dated 2026-12-03, with Fernando's approval of phase 4 quoted; ADR-004's counter reads RF-112, E-066 and D81, "next spec starts at RF-113 and E-067", dated, and its task-ID bullet is unchanged.
      - **S3** · check · none: `spec.md` reads "In progress"; `node scripts/check-traceability.mjs` passes (no ticked task of spec 002 lists an ID yet; spec 001 is still checked in full).
    - Boundaries: not applicable.
    - Outside the rules: not applicable.
    - Odd data: not applicable.
    - Sequences: not applicable.
    - Interruptions: not applicable.
    - Mistakes:
      - **S4** · check · none (glossary gate, rule 7): before this commit a search of `src/` and `tests/` for `clearMarks`, `hasAnyMark`, `clearGrid`, `canClearGrid`, `UnlockControl`, `LockHint`, `useLockHint`, `isLocked` and `RED_ROW` finds nothing; after it, nothing in code uses them yet (the first user is T005 or T009).
      - **S5** · check · none: `npm run format` leaves the changed Markdown files as they are (Prettier checks them).
  - Pending: nothing.

- [x] **T002** · Spec 001 read with spec 002: notes on RF-006, RF-057, RF-061, RF-062, RF-063, RF-064, RF-072, RF-076 and RF-087, spec kept "Closed"
  - Layer and files: docs · `specs/001-planificador-v1/spec.md` only.
  - Done when: at the end of each of those nine requirement lines a dated sentence points to spec 002, with no other change to the line, so the line still starts with `- **RF-0NN** ·` and defines only its own ID: RF-006 and RF-072 "Read with spec 002 (RF-098, D62): never a light red cell and never «!»; a row in red is shaded in full, free periods and overtimes included."; RF-057 "Spec 002 (RF-093, D55): Undo also reverts a clear of the grid, in one press."; RF-061 "Read with spec 002 (RF-096, D61): no warning colour and no green by default; neutral grey lines and shading are allowed."; RF-062 "Spec 002 (RF-099, D80): the light red cell has its own fill, different from the row in red and from the warning banner, and a mandatory 2-point dark red border; the conditions do not change." (its border part superseded on 2026-12-05 by a second dated note on the same line of spec 001, written with the spec change); RF-063 and RF-064 "Spec 002 (RF-098–RF-100): the player in red is drawn as the whole row in red; the conditions do not change."; RF-076 "Spec 002 (RF-102, RF-112, D59, D81): «Bloquear» sits next to «Deshacer», with tighter header spacing; «Limpiar cuadrícula» is in the match details."; RF-087 "Spec 002 (RF-101, D65): the legend line reads «Fila en rojo: no cumple la regla del tramo.»". The `warning.playerInRed` row of the "Spanish texts" table gets "Replaced by spec 002 (RF-101)". A "Change history" row of today, level Medium, lists the nine notes. The status stays "Closed"; `scripts/check-traceability.mjs` finds no ID defined in two specs and still requires every ID of spec 001; `verify.sh` is green.
  - Scenarios (4): documentation task, no test code. The checks are the traceability script and a diff:
    - Happy path:
      - **S1** · check · none: each of the nine lines (RF-006, RF-057, RF-061, RF-062, RF-063, RF-064, RF-072, RF-076, RF-087) of spec 001 still starts with `- **RF-0NN** ·` and ends with its dated sentence, word for word as this task says; `git diff` shows only text appended to those nine lines, plus the `warning.playerInRed` row note and one "Change history" row of today, level Medium, naming the nine notes.
      - **S2** · check · none: `node scripts/check-traceability.mjs` passes: spec 001 stays "Closed" and still requires every one of its IDs; no ID is defined in two specs.
    - Boundaries: not applicable.
    - Outside the rules: not applicable.
    - Odd data:
      - **S3** · check · none: a search for lines of spec 001 that mention an ID of spec 002 (`RF-089`–`RF-112`, `E-034`–`E-066`) finds only the nine notes and the change-history row, and none of them starts with `- **` or `| E-`, so the script's `definedIds` does not read them as definitions.
    - Sequences: not applicable.
    - Interruptions: not applicable.
    - Mistakes:
      - **S4** · check · none: the RF-062 note says «RF-099, D80» and the RF-087 note says «RF-101, D65» (the two easiest to mix up with RF-061 and RF-063/RF-064); the nine notes are on the right requirement lines (checked by reading the diff, as the Reviewer will).
  - Pending: nothing.

## US3 · See a player in red at a glance (P1)

- [x] **T003** · State: the spec 002 examples of the row in red, through the view (RF-098, RF-101, E-043, E-044, E-045, E-046, E-048)
  - Layer and files: state · test `src/state/match-view.red-row.examples.test.ts` (new), using the existing grid builders of `tests/support/` without changing them. No production code: spec 002 does not change who is in red (RF-098), so these tests are green when written; the Test designer records that in the commit body, with the reason (`plan.md`, "Test strategy").
  - Done when: one `it.each` table, one row per example, through `evaluateWarnings` and `buildMatchView`, asserts exactly what each example states at the view level: E-043 (Juan's row `isInRed`, no other; only Juan's P5 `isLightRed`, his P6 not; P1–P5 headers `incomplete`, P6 none; `ruleImpossible`; legend `["lightRedCell", "playerInRed", "incompletePeriod"]` in the domain's order; counter J 5 · D 1), E-044 (Pedro only), E-045 (nobody, legend without `playerInRed`), E-046 (after Juan's P4 is emptied: nobody in red, Juan's P4 and P5 `isLightRed`), E-048 (6 periods + 1 overtime: Juan in red, P6 and OT1 never `isLightRed`, header of P6 and OT1 without a mark, counter J 6 · D 1); every file under 250 lines.
  - Scenarios (8): all at the view level (`evaluateWarnings` then `buildMatchView`), `it.each` table with one row per example, plus two plain tests. Green when written (nothing in the code changes), so the Test designer breaks the code on purpose, one change at a time, and checks each table row can fail: (a) `isInRed` always false in the row view, (b) `isLightRed` also true for P6 and OT1, (c) `playerInRed` dropped from the legend, (d) a header mark on a free period; each break is reverted and written in the commit body, as T098 of spec 001 did.
    - Happy path:
      - **S1** · unit · RF-098 RF-101 E-043: 6 periods, 10 players, Juan X in P1, P2, P3, P4, P6. Only Juan's row `isInRed`; only his P5 `isLightRed`, his P6 not; P1–P5 headers `incomplete`, P6 none; `ruleImpossible` true; legend `["lightRedCell", "playerInRed", "incompletePeriod"]` in that order; his counter 5 played and 1 rested.
      - **S2** · unit · RF-098 E-044: 6 periods, P1–P5 with 5 X each, Pedro only an X in P1: Pedro `isInRed`, only Pedro's row is in red; no other row is. The test also pins the light red cells 101:P2, 101:P4, 102:P2 and 102:P4 (rule of E-001 of spec 001).
    - Boundaries:
      - **S3** · unit · RF-098 RF-101 E-045: the situation of E-005 of spec 001 (6 periods, 12 players, P5 with 3 X, Pedro only an X in P1): no row `isInRed`, Pedro's included; the legend has no `playerInRed`.
      - **S4** · unit · RF-098 E-046: from E-043 with Juan's P4 emptied: nobody `isInRed`; Juan's P4 and P5 `isLightRed`; the legend loses `playerInRed` and keeps `lightRedCell`.
    - Outside the rules:
      - **S5** · unit · RF-098 E-043: Juan's 4 X in the window leave him one rest where the rule asks for two: the app only warns (his row is red, no mark is refused).
    - Odd data:
      - **S6** · unit · RF-098 E-048: 6 periods + 1 overtime, Juan X in P1–P4, P6 and OT1: `isInRed`; P6 and OT1 never `isLightRed`; the headers of P6 and OT1 carry no mark; his counter 6 played and 1 rested.
      - **S7** · unit · RF-098: a grid with one player in red and nobody else (the only row) and a grid where every row is in red: every red row is flagged, no other flag changes.
    - Sequences:
      - **S8** · unit · RF-098 E-043 E-046: the same grid before and after the tap on Juan's P4, built twice: `isInRed` goes true then false, and a third view after tapping P4 again goes true.
    - Interruptions: not applicable (no saving here; the view is rebuilt the same way after reopening a match).
    - Mistakes: not applicable.
  - Pending: nothing. Green when written, as expected; the four deliberate breaks (a)-(d) were run and reverted, see the commit body.

- [x] **T004** · UI: `Rows`, `HeaderRow` and `GridCorner` out of `match-grid.tsx`, with no change in what is drawn
  - Layer and files: UI · `src/ui/grid/grid-rows.tsx` (new: `Rows` and `HeaderRow` moved from `match-grid.tsx`, and `GridCorner`, the empty view above the player column, today inline in `MatchGrid`), `src/ui/grid/match-grid.tsx` (imports them). No new prop, style or behaviour. Added after the phase 4 review (P-03): later tasks add props to these pieces, and `match-grid.tsx` (231 lines, `MatchGrid` about 55) would pass the limits.
  - Done when: `match-grid.tsx` is under 180 lines and `MatchGrid` under 45; `grid-rows.tsx` holds the three pieces; every existing test of `src/ui/grid/` and `tests/app/` passes unchanged, the source test `src/ui/grid/match-grid.source.test.ts` included (if it reads `match-grid.tsx` for something that moved, it reads `grid-rows.tsx` too, with the same assertion); `verify.sh` is green.
  - Scenarios (5): a refactor with no new behaviour; the existing tests are the check. Tests that are written or changed here are characterisation tests, green before and after the move:
    - Happy path:
      - **S1** · component · RF-077 RF-076: every existing test of `src/ui/grid/` and `tests/app/` (grid, layout, offset, viewport, warnings, screen tests) passes with no edit.
    - Boundaries:
      - **S2** · component · RF-077: the spacer above the player column (`GridCorner`) has the height measured on `grid-header-row` (Codex F2 of spec 001): the test fires `onLayout` with 52 on the header row and finds the spacer at 52, then at 44 after a second layout. If no existing test asserts this, it is added to `match-grid.layout.test.tsx` first and seen green before the move.
    - Outside the rules: not applicable.
    - Odd data:
      - **S3** · component · RF-077: the test ids `grid-viewport`, `grid-vertical-scroll`, `grid-horizontal-scroll` and `grid-header-row` are still found once each, and the tree order of the cell buttons (`cellButtons()`) and of the headers (`columnTitles()`) is the same as before for E-049's 12 players and 8 periods and for a grid with an overtime.
    - Sequences: not applicable.
    - Interruptions: not applicable.
    - Mistakes:
      - **S4** · source · RF-077 RF-076: `match-grid.source.test.ts` reads `grid-rows.tsx` too (its `FILES` list gains it), with the same assertions: type-only imports from the domain and the state, no data layer, no store, no `Platform`, no `TABLET_MIN_SHORT_SIDE`.
      - **S5** · check · none: break on purpose, then revert: removing the corner's `height: headerRowHeight` makes S2 fail; swapping two cells in `Rows` makes S3 fail. `match-grid.tsx` is under 180 lines and `MatchGrid` under 45 (ESLint and a read of the file).
  - Pending: nothing. `cellStyle` named in plan.md is not part of this task (it belongs to `row-colors.ts`, a later task). `match-grid.tsx` is 169 lines, `grid-rows.tsx` 82.

- [x] **T005** · UI: the grid colours, the banner's colour as a constant, and their WCAG contrast (RF-096, RF-099, RF-100) (the light red border's colour and contrast superseded on 2026-12-05 by T022)
  - Layer and files: UI · `src/ui/theme/grid-colors.ts` (new: `GRID_TEXT`, `ROW_BASE`, `ROW_SHADE`, `HEADER_ROW`, `GRID_LINE`, `HINT_BACKGROUND`, `HINT_TEXT`, `UNLOCK_PROGRESS`, `UNLOCK_TRACK`, `LOCKED_TEXT`, values of `plan.md`, "Colours"), `src/ui/theme/warning-colors.ts` (new `RED_ROW` `#fca5a5`, `LIGHT_RED_BORDER` `#b91c1c` (superseded on 2026-12-05 by T022, which removes it) and `WARNING_BANNER` `#fecaca`; `LIGHT_RED` becomes `#fee2e2`; **`RED` stays until T006**, review P-01), `src/ui/warnings/rule-impossible-banner.tsx` (imports `WARNING_BANNER` instead of its literal, same colour), `src/ui/grid/grid-toolbar.tsx` (its disabled grey literal becomes `LOCKED_TEXT`, same colour), tests `src/ui/theme/grid-colors.test.ts` (new), `src/ui/theme/warning-colors.test.ts` and `src/ui/grid/grid-toolbar.colors.test.tsx` (new). The contrast computation (relative luminance of WCAG 2.x) lives inside the test file, not in `tests/support/`.
  - Done when: every pair of the plan's contrast table is a row of an `it.each` whose title carries RF-100 (text 4.5:1, marks 3:1) or RF-099 (the light red border 3:1 against its fill and against `RED_ROW`), and passes; `RED_ROW`, `LIGHT_RED` and `WARNING_BANNER` are three different colours and `LIGHT_RED` is lighter than `RED_ROW` (RF-099, D80); no neutral colour has a red channel above its green or its blue, and none equals a warning colour (RF-096); each export is a `#rrggbb` string; the banner and the toolbar draw exactly the colours they drew before; the name of a player in red is still `RED` (T006 changes it); `verify.sh` is green. **Superseded on 2026-12-05 by T022:** the RF-099 rows of the light red border and `LIGHT_RED_BORDER` itself are removed; the three reds, their order of lightness and the accepted 1.55:1 between `LIGHT_RED` and `RED_ROW` are what T022 checks.
  - Scenarios (9): `src/ui/theme/grid-colors.test.ts` and `warning-colors.test.ts`, all `[unit]`; the WCAG relative-luminance helper is inside the test file.
    - Happy path:
      - **S1** · unit · RF-100: `it.each` over every pair of the plan's contrast table, with the expected ratio to two decimals (±0.01) and the threshold (4.5 text, 3 non-text): `GRID_TEXT` on `ROW_BASE` 17.74, on `ROW_SHADE` 16.12, on `HEADER_ROW` 14.33, on `RED_ROW` 9.35, on `LIGHT_RED` 14.52; `HINT_TEXT` on `HINT_BACKGROUND` 17.74; `#1d4ed8` on white 6.70; `UNLOCK_PROGRESS` on `UNLOCK_TRACK` 5.41; «Limpiar cuadrícula» `#b00020` on white 7.33 and on `#f2f2f2` 6.54. A changed constant changes the ratio and fails the row.
      - **S2** · unit · RF-099: `LIGHT_RED_BORDER` on `LIGHT_RED` 5.30, on `RED_ROW` 3.41, on `ROW_BASE` 6.47 and on `ROW_SHADE` 5.88, each at least 3. **Superseded on 2026-12-05 by T022:** the border is gone, so these four rows go with the constant; T022 replaces them with the accepted, not required, figures of the fill and its edges: `LIGHT_RED` against `RED_ROW` 1.55, `ROW_BASE` 1.22 and `ROW_SHADE` 1.11, and `GRID_LINE` on `LIGHT_RED` 2.08.
    - Boundaries:
      - **S3** · unit · RF-100: the lowest required pair, `LIGHT_RED_BORDER` on `RED_ROW` (3.41 against 3), passes; a constructed pair at 4.49 fails the 4.5 check and one at exactly 3.00 passes the 3 check. **Superseded on 2026-12-05 by T022 (first half only):** the lowest required pair is now `UNLOCK_PROGRESS` on `UNLOCK_TRACK` (5.41 against 3); the constructed pairs stay as they are. The upper-case hex row that used `LIGHT_RED_BORDER` on `RED_ROW` uses `GRID_TEXT` on `RED_ROW`.
      - **S4** · unit · RF-100: the helper on known pairs: black on white 21:1, white on white 1:1, and `ratio(a, b)` equals `ratio(b, a)`.
    - Outside the rules: not applicable.
    - Odd data:
      - **S5** · unit · RF-096: upper-case and lower-case hex give the same ratio; every exported colour of both files matches `^#[0-9a-f]{6}$` (no `#fff`, no `rgb()`).
    - Sequences: not applicable.
    - Interruptions: not applicable.
    - Mistakes:
      - **S6** · unit · RF-096: no neutral colour (`GRID_TEXT`, `ROW_BASE`, `ROW_SHADE`, `HEADER_ROW`, `GRID_LINE`, `HINT_BACKGROUND`, `HINT_TEXT`, `UNLOCK_TRACK`, `UNLOCK_PROGRESS`, `LOCKED_TEXT`) has a red channel above its green or its blue one, and none equals a warning colour (`RED_ROW`, `LIGHT_RED`, `LIGHT_RED_BORDER`, `WARNING_BANNER`, `RED`); a made-up neutral `#9ca3af` with red raised to `#ef`, passed to the same check, fails it. **Changed on 2026-12-05 by T022:** the warning colours are `RED_ROW`, `LIGHT_RED` and `WARNING_BANNER` (`LIGHT_RED_BORDER` removed, `RED` already gone in T006); the check is the same.
      - **S7** · unit · RF-099: `RED_ROW`, `LIGHT_RED` and `WARNING_BANNER` are three different colours; `LIGHT_RED` is lighter than `RED_ROW` (relative luminance); `LIGHT_RED_BORDER` is darker than the three fills (D80). **Superseded on 2026-12-05 by T022 (the border half only):** the three colours stay different and `LIGHT_RED` stays lighter than `RED_ROW`; instead of the border being darker, T022 pins the accepted `LIGHT_RED` against `RED_ROW` 1.55:1 and checks that `LIGHT_RED` is also different from, and lighter than, `WARNING_BANNER`.
      - **S8** · component · RF-099: `rule-impossible-banner.test.tsx` reads the banner's flattened background and expects `WARNING_BANNER`, and `WARNING_BANNER` equals `#fecaca` (the banner looks as in spec 001); the toolbar's disabled text colour equals `LOCKED_TEXT` and `#9ca3af`.
      - **S9** · unit · RF-099: `RED` still exists and is still what colours the name of a player in red until T006 (the existing `player-column.warnings.test.tsx` passes unchanged).
  - Existing tests updated here: `src/ui/theme/warning-colors.test.ts`: its hex and red-channel table adds `RED_ROW`, `LIGHT_RED_BORDER` and `WARNING_BANNER`; "the light red is a different, lighter colour than the red of the player" keeps its assertion against `RED` and gains the same against `RED_ROW`. **Changed on 2026-12-05 by T022:** the `LIGHT_RED_BORDER` rows of that table go, and a test pins that it is no longer exported.
  - Pending: nothing.

- [x] **T006** · UI: the whole row in red, from the player column to the last overtime, and the light red cell's mandatory border (RF-098, RF-099, RF-100, E-043, E-044, E-045, E-046, E-048) (the border superseded on 2026-12-05 by T022)
  - Layer and files: UI · `src/ui/grid/row-colors.ts` (new, pure: `rowBackground(index, isInRed)`, `cellStyle`), `src/ui/grid/grid-cell.tsx` (prop `rowBackground`; light red fill and `LIGHT_RED_BORDER`, `borderWidth: 2` (superseded on 2026-12-05 by T022: the light red fill with the grid lines of every cell); `GRID_TEXT` for the X and the circle), `src/ui/grid/player-column.tsx` (row background from `rowBackground`, `GRID_TEXT` for number, name and counter, the name never red), `src/ui/grid/grid-rows.tsx` (passes each row's background to its cells), `src/ui/theme/warning-colors.ts` (**`RED` removed**, together with its last user and its test, review P-01), tests `src/ui/grid/row-colors.test.ts` (new), `src/ui/grid/match-grid.red-row.test.tsx` (new), `src/ui/grid/player-column.warnings.test.tsx`, `src/ui/grid/grid-cell.warnings.test.tsx`, `src/ui/grid/match-grid.warnings.test.tsx`, `src/ui/theme/warning-colors.test.ts`, and `tests/support/warning-reading.ts` (`redPlayers()` reads the rows whose background is `RED_ROW`; its header comment describes the row): a `tests/support/` change, so rule 1's Stryker run applies. The alternating shading of other rows is T008: here `rowBackground` returns `ROW_BASE` for every row not in red.
  - Done when: a row with `isInRed` has `RED_ROW` on its player-column part and on every cell, free periods and overtimes included (D62), and a row without it never has `RED_ROW`; every light red cell has `LIGHT_RED` and the 2-point `LIGHT_RED_BORDER`, in a red row and in any other row alike, and no other cell has that border (RF-099, D80: the border is mandatory, it is what tells the cell apart; **superseded on 2026-12-05 by T022:** the light red cell has `LIGHT_RED` and the grid line of every cell, no border of its own); number, name, counter and marks of every row are `GRID_TEXT`, never red (RF-100, D64); the colours come only from the view's flags; E-043, E-044, E-045, E-046 and E-048 are drawn as the spec says through `MatchGrid` with the real view; no file imports `RED`; cell sizes are unchanged (the layout tests of spec 001 pass unchanged); every file under 250 lines.
  - Scenarios (15): through `MatchGrid` with a real view (`buildMatchView`) and the helpers of `tests/support/warning-reading.ts`; `row-colors.test.ts` is pure. `[component]` unless said.
    - Happy path:
      - **S1** · component · RF-098 RF-099 E-043: Juan's row is `RED_ROW` in his part of the player column and in every cell P1–P6, his P5 excepted; his P5 has `LIGHT_RED`, `borderWidth: 2` and `LIGHT_RED_BORDER`; no other row has `RED_ROW`; no other cell is light red. **Superseded on 2026-12-05 by T022 (the border only):** his P5 has `LIGHT_RED` and exactly the edges of the cells next to it (`GRID_LINES`); the rest of the scenario stays.
      - **S2** · component · RF-100 E-043: number, name, counter, the X and the circle of a circled X in every row are `GRID_TEXT`, and no text or mark of any row is drawn in a red colour.
      - **S3** · component · RF-098 E-044: Pedro's row is `RED_ROW` in a complete window; the rows of the others are not.
    - Boundaries:
      - **S4** · component · RF-098 E-045: no row is `RED_ROW` while a period of the window has fewer than 5 X, Pedro included.
      - **S5** · component · RF-098 RF-099 E-046: after the tap, Juan's row is not red, and his P4 and P5 are light red with the same 2-point border as in S1 (the border belongs to the cell, in a red row or not). **Superseded on 2026-12-05 by T022 (the border only):** his P4 and P5 are `LIGHT_RED` with the grid lines of every cell, as P5 in S1.
      - **S6** · component · RF-099: in E-046 exactly the two light red cells have `LIGHT_RED_BORDER` and no other cell of the grid does; in E-043 exactly one. **Superseded on 2026-12-05 by T022:** in E-043 and in E-046 no cell of the grid has edges other than the grid line (`cellsOffGridLines()` is empty) and no cell has `borderWidth` 2, while `lightRedCells()` still finds exactly one and two cells.
    - Outside the rules:
      - **S7** · component · RF-098 E-043: Juan has 4 X in the window, fewer rests than the rule asks, and is still drawn red, with none of his marks (P6 included) refused or hidden.
    - Odd data:
      - **S8** · component · RF-098 E-048: Juan's P6 and OT1 cells are `RED_ROW`, with no light red, no border and no «!»; the headers of P6 and OT1 have no mark.
      - **S9** · component · RF-098: a row built with `isInRed: true` and no warning in its grid is drawn red, and one built with `isInRed: false` that has a light red cell is not (the colour follows the flag alone); a view where every row is in red draws every row `RED_ROW`.
      - **S10** · component · RF-100: a name of 40 characters and a number of two digits in a red row are drawn in `GRID_TEXT`, one line, with an ellipsis (as spec 001).
      - **S11** · unit · RF-098: `rowBackground(index, isInRed)` returns `RED_ROW` whatever the index when `isInRed`, and `ROW_BASE` for indexes 0, 1, 2 and 3 when not (T008 changes the odd ones to `ROW_SHADE`); `cellStyle` returns for an empty, a starter and a sub cell the given row background and no 2-point border, and for a light red cell `LIGHT_RED`, `borderWidth` 2 and `LIGHT_RED_BORDER`, whatever the row background (`it.each` over state × light red × row background). **Superseded on 2026-12-05 by T022 (the `cellStyle` half):** `cellStyle` returns, for every cell, the row background or `LIGHT_RED` with exactly `GRID_LINES`, so a light red cell and its neighbour differ only in `backgroundColor`, whatever the row background.
    - Sequences:
      - **S12** · component · RF-098 E-043 E-046: the same `MatchGrid` re-rendered from E-043 to E-046 and back to E-043 changes Juan's row at once, player column and cells together (RF-098: "as soon as the player stops being in red").
    - Interruptions: not applicable.
    - Mistakes:
      - **S13** · component · RF-099: a light red cell inside a red row is still found by `lightRedCells()` (its own fill) and `redPlayers()` reads rows by `RED_ROW`, so a light red cell is never taken for part of the row, nor the row for a light red cell.
      - **S14** · component · RF-097: the layout tests of spec 001 pass unchanged: cell width and row height are those of `gridLayout`, with the border inside the size (no margin or padding added).
      - **S15** · source · RF-098: no file under `src/` or `tests/` imports `RED` (a read of the sources, or `tsc`); `row-colors.ts` imports no function from `src/domain/` (the interface does not compute rules).
  - Existing tests updated here: `src/ui/grid/player-column.warnings.test.tsx` (its seven tests read "the name is `color: RED`"; they read "the row is `RED_ROW`" with the same players and the same expected true and false, and "the texts stay as they were" adds that they are `GRID_TEXT`); `src/ui/grid/grid-cell.warnings.test.tsx` and `match-grid.warnings.test.tsx` (where they assert that a cell has no background or not the light red one, they assert "not `LIGHT_RED` and not `RED_ROW`"; their RF-061 tests keep "no warning colour by default"); `src/ui/theme/warning-colors.test.ts` (the rows about `RED` go, `RED_ROW` keeps the same assertions); `tests/support/warning-reading.ts` (`redPlayers()` and the header comment).
  - Pending: nothing. Note: the text of T003 S6 and T006 S8 says OT1 for the overtime cell, which is its domain key; the screen labels that column «PR1» and the tests read it by that label.

- [x] **T007** · UI: the legend line «Fila en rojo: …» and what VoiceOver and TalkBack read for a player in red (RF-101, RF-111, E-043, E-045, E-064)
  - Layer and files: UI and texts · `src/i18n/es.json` (`warning.playerInRed` → «Fila en rojo: no cumple la regla del tramo.»; new `grid.playerInRedLabel` «no cumple la regla del tramo»), `src/ui/grid/player-column.tsx` (the name's `accessibilityLabel`), tests `src/ui/grid/player-column.accessibility.test.tsx` (new) and `src/ui/warnings/warning-legend.test.tsx`; texts in `tests/support/warning-reading.ts` (`LEGEND_TEXT.playerInRed`) and `tests/support/call-up-screen.ts` (the `CHROME` line), and in `e2e/us4-warnings.yaml` and `e2e/us5-subs.yaml` (every `assertVisible` and `assertNotVisible` of the old text), so the static tests of `tests/e2e/` that require every flow text to be in `es.json` stay green. These are `tests/support/` changes (rule 1).
  - Done when: the legend of E-043 shows «Fila en rojo: no cumple la regla del tramo.» with the light red cell and «!» lines, and the legend of E-045 does not (RF-101); the name of a player in red is read as the name followed by «no cumple la regla del tramo», and the name of any other player as the name alone; the label follows `isInRed` at once (E-064); no flow or helper keeps the old text «No cumple la regla del tramo.» (a search for it in `e2e/`, `tests/` and `src/` finds only spec 001's history); the flows are not run here (T018, T019 and T021 run them).
  - Scenarios (9): `player-column.accessibility.test.tsx` and `warning-legend.test.tsx` at component level, one screen test with the real session for the sequence. The old text is removed from `es.json`, so the flows that still carry it fail their static tests until they are changed: that is the red for the flows.
    - Happy path:
      - **S1** · component · RF-101 E-043: the legend of E-043 shows the three lines `lightRedCell`, `playerInRed` and `incompletePeriod`; the `playerInRed` line reads «Fila en rojo: no cumple la regla del tramo.» (read from `es.json`, and the literal written once in the test so the Spanish is pinned).
      - **S2** · component · RF-111 E-064: Juan's name is read as his name followed by «no cumple la regla del tramo» (it starts with the name and ends with the phrase, which appears once; the separator between them is not pinned).
    - Boundaries:
      - **S3** · component · RF-101 RF-111 E-045: no legend line for the row in red, and Pedro's name is read as his name alone.
    - Outside the rules:
      - **S4** · component · RF-111 E-044: Pedro short in a complete window: the phrase is on Pedro only.
    - Odd data:
      - **S5** · component · RF-111: a name of 40 characters keeps all of it before the phrase; two players with the same name, one in red: only the red one's label has the phrase (told apart by row order).
      - **S6** · component · RF-101: with all four legend items shown, only the `playerInRed` text changed; the other three are the texts of spec 001.
    - Sequences:
      - **S7** · screen · RF-111 E-064 E-046: real session, 6 periods: the situation of E-043, then a tap on Juan's X in P4: his name's label has the phrase before the tap and not after it, and the legend line goes with it.
    - Interruptions: not applicable.
    - Mistakes:
      - **S8** · component · RF-111: the cells' own labels (`grid.cell.*`) and the number and counter texts do not change, in or out of a red row; the phrase is on the name only.
      - **S9** · static · RF-101: the existing static tests of `tests/e2e/` (every flow text is in `es.json`) pass after `e2e/us4-warnings.yaml` and `e2e/us5-subs.yaml` use the new text, and a search for «No cumple la regla del tramo.» (old, capital N, without «Fila en rojo:») in `e2e/`, `tests/` and `src/` finds nothing; `es.json` has `grid.playerInRedLabel` and no other new key.
  - Test files added to the task's list by the Test designer: `tests/app/match-screen.red-row.test.tsx` (S7, real stores, `renderRouter`).
  - Existing tests updated here: the old legend text in `tests/support/warning-reading.ts`, `tests/support/call-up-screen.ts`, `e2e/us4-warnings.yaml` (twelve lines) and `e2e/us5-subs.yaml` (one line) becomes the new one, with the same `assertVisible` or `assertNotVisible`; `src/ui/warnings/warning-legend.test.tsx` reads the text from `es.json` and keeps its assertions.
  - Pending: nothing.

**US3 checkpoint:** in a 6-period match, a player with X in P1–P4 turns his whole row red, his P5 still reads as light red by its border (from 2026-12-05, T022: by its paler fill alone), the legend says «Fila en rojo: …», and a screen reader adds «no cumple la regla del tramo» to his name; the row goes back to normal as soon as he stops breaking the rule.

## US2 · Read the grid easily (P3)

- [x] **T008** · UI: a border on every cell and alternating row shading, in the cells, the player column and the header row (RF-095, RF-096, RF-097, E-047, E-049, E-050, E-051)
  - Layer and files: UI · `src/ui/grid/row-colors.ts` (`ROW_SHADE` on odd indexes), `src/ui/grid/grid-cell.tsx`, `src/ui/grid/player-column.tsx`, `src/ui/grid/column-header.tsx` and `src/ui/grid/grid-rows.tsx` (`HeaderRow` and `GridCorner` with `HEADER_ROW`), tests `src/ui/grid/match-grid.lines.test.tsx` (new), `src/ui/grid/match-grid.lines.layout.test.tsx` (new) and `src/ui/grid/row-colors.test.ts`.
  - Done when: every cell, player-column row and header cell has a 1-point right and bottom line in `GRID_LINE` (a light red cell has its 2-point border instead; **superseded on 2026-12-05 by T022:** a light red cell has the same line); player rows alternate `ROW_BASE` and `ROW_SHADE` from the first row, in the player column and in the cells of the same row alike, so a row reads as one line (D60); a row in red is `RED_ROW` whatever its index; the header row and the corner are `HEADER_ROW`; in E-047 no cell and no row has `LIGHT_RED`, `LIGHT_RED_BORDER` or `RED_ROW` (RF-096); the cell width, row height and scroll flags of `gridLayout` and `viewportLayout` are the same as before for E-049 (1024 × 768 and 768 × 1024, 8 periods, 12 players), E-050 (375 × 667, 4 and 6 periods) and E-051 (667 × 375, 8 periods, 12 players: vertical scroll, no horizontal) (RF-097): borders sit inside the sizes; the existing layout tests of spec 001 pass unchanged.
  - Scenarios (14): `match-grid.lines.test.tsx` (borders and shading), `match-grid.lines.layout.test.tsx` (sizes), `row-colors.test.ts`; one fast-check property. The border width, `GRID_LINE` and the backgrounds are read with `StyleSheet.flatten`.
    - Happy path:
      - **S1** · component · RF-095 E-047: every cell (empty, X and circled X), every row of the player column, every header cell and the corner has a 1-point right line and a 1-point bottom line in `GRID_LINE`; a light red cell has its 2-point `LIGHT_RED_BORDER` instead; the header cells and the corner are `HEADER_ROW`; header texts are `GRID_TEXT`. **Superseded on 2026-12-05 by T022 (the light red half):** every cell, the light red cells of E-002 included, has the 1-point right and bottom line in `GRID_LINE` and nothing on the top and left edges.
      - **S2** · component · RF-095: player rows alternate `ROW_BASE`, `ROW_SHADE`, `ROW_BASE`… from the first row, and in each row the player column part and all its cells have the same background (D60: a row reads as one line).
      - **S3** · component · RF-096 E-047: the situation of E-007 of spec 001: no cell or row has `LIGHT_RED`, `LIGHT_RED_BORDER` or `RED_ROW`; `lightRedCells()` and `redPlayers()` are empty; only P5 shows «!». **Changed on 2026-12-05 by T022:** `LIGHT_RED_BORDER` no longer exists; no cell or row has `LIGHT_RED` or `RED_ROW`, and `cellsOffGridLines()` is empty. The tree walk of S4 checks `RED_ROW`, `LIGHT_RED` and `WARNING_BANNER`.
      - **S4** · component · RF-096: in a grid with no warnings, walking every node of the tree finds no `backgroundColor`, `borderColor` or `color` equal to any warning colour.
    - Boundaries:
      - **S5** · component · RF-097 E-050: at 375 × 667, 4 and then 6 periods without overtimes: cell width at least 44, horizontal scroll disabled, the cell's style width and height equal `gridLayout`'s `cellWidth` and `rowHeight`, with no margin or padding added by the lines.
      - **S6** · component · RF-097 E-049: at 1024 × 768 and 768 × 1024, 8 periods and 12 players: neither scroll enabled, the same sizes as before this task.
      - **S7** · component · RF-097 E-051: at 667 × 375, 8 periods and 12 players: vertical scroll enabled, horizontal disabled.
    - Outside the rules: not applicable.
    - Odd data:
      - **S8** · component · RF-095: one player: one `ROW_BASE` row; 13 players: rows alternate to the end (the 13th is `ROW_BASE`); no player at all: the header row alone, no error.
      - **S9** · component · RF-095: the overtime header cells and cells have the same lines as the period ones (6 periods + 2 overtimes).
      - **S10** · component · RF-095 RF-097: the row of the player column and the row of cells have the same `height` (`rowHeight`), so they line up (E-049's 12 players).
    - Sequences:
      - **S11** · component · RF-098 RF-095: a player in red in the second row: `RED_ROW` in the player column and the cells; when he stops, the row goes back to `ROW_SHADE`, not to white.
      - **S12** · unit · RF-095: `rowBackground(index, isInRed)` table: indexes 0–5, red and not red.
    - Interruptions:
      - **S13** · component · RF-095 RF-097: the window changes from 768 × 1024 to 1024 × 768 and back: the same lines and shading, the sizes those `gridLayout` gives.
    - Mistakes:
      - **S14** · property · RF-095: for random numbers of players (1–13) and random sets of rows in red, in every row the player column and every cell that is not light red have the same background, and no two neighbouring non-red rows have the same background.
  - Existing tests updated here: none expected; if a grid test asserts that a cell or a row has no background, it is changed to "no warning colour" (rule 11).
  - Pending: nothing.

**US2 checkpoint:** every cell of the grid, empty or marked, is clearly boxed and every row reads as one line from the name to the last column, on phone and tablet, in both orientations, with every size rule of spec 001 kept.

## US1 · Clear the grid (P2)

- [x] **T009** · Domain: clear every mark, and know whether any mark is left (RF-089, RF-093, RF-094, E-034, E-035, E-041, E-042)
  - Layer and files: domain · `src/domain/clear-grid.ts` (new: `clearMarks`, `hasAnyMark`, signatures in `plan.md`), tests `src/domain/clear-grid.test.ts` and `src/domain/clear-grid.properties.test.ts` (new), using the existing fast-check generators of `tests/support/` without changing them. First change in `src/domain/`: the full local Stryker run of rule 1, with its time in the commit body.
  - Done when: `clearMarks` returns a grid with no marks and the same `format`, `overtimeCount` and `callUp` (the same references), never mutating its argument; `hasAnyMark` is true exactly when some existing cell holds X or a circled X; `undoLast(clearMarks(g), [undoEntryFor(g, clearMarks(g))])` gives `g` back for every valid grid `g` (no period of `g` has more than 5 X) and an empty history; coverage of the file 100 %, no surviving mutant in it.
  - Scenarios (14): `clear-grid.test.ts` (`it.each` tables) and `clear-grid.properties.test.ts` (fast-check, the generators of `tests/support/` unchanged). `[unit]` is a table row, `[property]` a fast-check property (1,000 runs). Stryker runs in full here.
    - Happy path:
      - **S1** · unit · RF-089 E-034: 6 periods, 10 players, P1–P5 with 5 X and P6 with 4 X and a circled X: `clearMarks` leaves no mark, the same 10 rows and 6 columns, the same format.
      - **S2** · unit · RF-089 E-035: 6 periods + 2 overtimes with marks in both: `overtimeCount` is still 2 and every cell of both overtimes is `"empty"`.
    - Boundaries:
      - **S3** · unit · RF-094 E-042: no mark: `hasAnyMark` false and `clearMarks` returns a grid equal to the input; one single circled X: `hasAnyMark` true; one X in the last cell of the last overtime: true; `it.each` over first and last row and column.
      - **S4** · property · RF-094: `hasAnyMark(clearMarks(g))` is false and `hasAnyMark(g)` is false exactly when every existing cell is `"empty"`.
    - Outside the rules:
      - **S5** · property · RF-093 RF-055: for a grid with 5 X in every period (the fullest valid grid), undoing the clear never leaves a period with more than 5 X.
    - Odd data:
      - **S6** · unit · RF-094: a `marks` key of a row that is not in the call-up, or of a column past `overtimeCount`, does not make `hasAnyMark` true, and Undo of the clear never brings it back (`undoLast` skips non-existent cells). Decided by the orchestrator in phase 6: strays do not occur in practice; `undo.ts` unchanged.
      - **S7** · unit · RF-089: an empty call-up and a grid of one player: `clearMarks` and `hasAnyMark` work, false and unchanged.
      - **S8** · unit · RF-089: `clearMarks` never mutates its argument (a deeply frozen grid does not throw and is the same afterwards) and returns the same references for `callUp`, `format` and `overtimeCount`; `clearMarks(clearMarks(g))` equals `clearMarks(g)`.
      - **S9** · property · RF-089: for random valid grids of the three formats with 0–3 overtimes and 8–13 players, `clearMarks` keeps format, overtimes and call-up and leaves no mark.
    - Sequences:
      - **S10** · unit · RF-093 E-041: Ana's P1 and Bea's P6 marked (two entries), the clear (a third), `undoLast`: both marks back at once and two entries left; `undoLast` again: Bea's P6 empty.
      - **S11** · unit · RF-093: mark, clear, mark another cell, `undoLast` (the new mark gone, the cleared grid), `undoLast` (the first marks back).
      - **S12** · property · RF-093: `undoLast(clearMarks(g), [...history, undoEntryFor(g, clearMarks(g))])` gives `g` back with `history` as before, for every valid grid `g`.
    - Interruptions: not applicable (pure functions).
    - Mistakes:
      - **S13** · unit · RF-093 RF-086: the clear's entry is applied after an overtime was removed: the cells of that overtime are skipped, every other mark comes back and no period has more than 5 X.
      - **S14** · unit · RF-094: `hasAnyMark` is true for an X and for a circled X separately (kills a mutant that only looks at one of them), and `clearMarks` returns `marks: {}` and not `undefined`.
  - Pending: nothing (the full local Stryker run is recorded in the commit body).

- [x] **T010** · State: `clearGrid`, saved at once in one transaction with one undo entry, its failures and its guards (RF-089, RF-091, RF-092, RF-093, RF-094, E-034, E-035, E-036, E-037, E-039, E-040, E-041, E-042, E-065)
  - Layer and files: state · `src/state/match-session-clear.ts` (new: `createClearActions`), `src/state/match-session-store.ts` (`clearGrid` in the type, the slice spread), `src/state/match-view.ts` (`canClearGrid` from `hasAnyMark`), tests `src/state/match-session-store.clear.test.ts`, `.clear.failures.test.ts`, `.clear.sequences.test.ts`, `src/state/match-session-store.questions.blocked.clear.test.ts` (new) and `src/state/match-view.grid-flags.test.ts` (`canClearGrid`); the whole-session property (T098 of spec 001, `src/state/match-session-store.sequences.properties.test.ts`) gets a `clearGrid` step through `tests/support/session-arbitraries.ts`, `session-history-model.ts` and the new `match-session-clear.ts` (a `tests/support/` change: full local Stryker run).
  - Done when: `clearGrid()` with a question pending → `unchanged`, nothing read or written, the question still open (D78, E-065); with no open match or no mark → `unchanged`, nothing read or written, no undo entry (RF-094, E-042); otherwise it saves through `commitMarkChange` with `clearMarks(grid)`: the players are read first, every emptied cell is written in one transaction, one undo entry holding every previous mark is pushed, and the view is published with every counter at J 0 and the warnings of the empty grid (RF-091); the call-up, the format, the overtimes and the match details are unchanged in the database; a read or a write that throws → every mark stays, in memory and on disk, no undo entry, `saveFailed` true (RF-092, E-039); `view.canClearGrid` is false with no mark and true with one; the whole-session property passes with `clearGrid` steps (never a sixth X, the database holds what was published); every file under 250 lines.
  - Scenarios (19): state tests with the real in-memory database (`tests/support/test-database.ts`, `match-session-fixtures.ts`), spies on the repositories for "nothing read, nothing written", and a throwing `saveCellChanges` or `listPlayers` for the failures. `[state]` is a store test, `[property]` a whole-session property. `tests/support/` changes: full local Stryker run.
    - Happy path:
      - **S1** · state · RF-089 RF-091 E-034: 6 periods, 10 players, P1–P5 with 5 X and P6 with 4 X and a circled X: `clearGrid()` returns `saved`; every cell is empty; every counter is 0 played and 6 rested; P1–P5 are `incomplete`; no `≠`, no light red cell, nobody in red, no rule-impossible warning; the legend only has `incompletePeriod`; a new store on the same database reads the same grid and view.
      - **S2** · state · RF-089 E-035: two overtimes with marks: after the clear `overtimeCount` is 2, both overtime columns are in the view, empty, and the match still has two overtimes in the database.
    - Boundaries:
      - **S3** · state · RF-094 E-042: no mark: `unchanged`; a spy on `saveCellChanges` and `listPlayers` shows no call; the history is the same; `saveFailed` keeps the value it had (true after an earlier failure, false otherwise).
      - **S4** · state · RF-094: a single circled X in an overtime: `saved`, one entry added; `view.canClearGrid` is false with no mark, true with one, false after the clear, true again after `undo()`.
    - Outside the rules:
      - **S5** · state · RF-091 E-037: 13 players, Ana and Bea with an X in P1: cleared; the call-up range warning (maximum 12) and the rule-impossible warning are still there, P1–P5 are `incomplete`.
      - **S6** · state · RF-055 RF-093: P1 with 5 X, clear, tap a cell of P1 (one X), `undo()` (the tap), `undo()` (the clear): P1 has exactly 5 X.
    - Odd data:
      - **S7** · state · RF-091 E-036: Juan X in P1–P4 (in red, P5 light red, rule-impossible): after the clear nobody is in red, no cell is light red and there is no rule-impossible warning; P1–P5 are `incomplete`.
      - **S8** · state · RF-089: two matches of the same team in one database: clearing one leaves the other's marks in the database (opened with a second store).
      - **S9** · state · RF-089 RF-091: the match's date, time, names, scores, notes, format and call-up entries (names and numbers kept) are equal in the database before and after the clear.
    - Sequences:
      - **S10** · state · RF-093 E-041: tap Ana's P1, tap Bea's P6, `clearGrid()`, `undo()`: both marks are back in memory and on disk (a new store reads them); a second `undo()` empties Bea's P6 on disk.
      - **S11** · state · RF-093 RF-086: clear, `removeLastOvertime()`, `undo()`: the marks of the removed overtime are skipped and the rest come back.
      - **S12** · state · RF-093: mark A, clear, mark B, clear: four entries; four `undo()` calls give B alone, empty, A alone, empty.
      - **S13** · state · RF-091 RF-092: a failed clear, then a clear that works: `saveFailed` is true after the first and false after the second, and the history has one entry.
    - Interruptions:
      - **S14** · state · RF-091 E-040: clear, `closeMatch()`, `openMatch()`: empty, history empty, `canClearGrid` false; a new store on the same database (the app closed and opened) reads the same and has nothing to undo.
    - Mistakes:
      - **S15** · state · RF-092 E-039: P1 with 3 X and `saveCellChanges` throwing: `saveFailed`, the three X are still in memory and on disk, the history has no new entry, `pending` is null, and `undo()` still reverts the third X (the history was not touched).
      - **S16** · state · RF-092 (rule 2 of `tasks.md`): the same with `listPlayers`, which is read before the write, throwing: nothing written, nothing changed, `saveFailed`.
      - **S17** · state · RF-089 E-065: with each of the four pending kinds (`subOrStarter`, `chooseReplaced`, `confirmRemoveStarter`, `cellMenu`), `clearGrid()` is `unchanged`, reads and writes nothing, and the question is still open; after `cancelQuestion()` it clears.
      - **S18** · state · RF-094: no open match (closed, not found): `unchanged`, no repository call; two `clearGrid()` calls in a row: `saved` then `unchanged`, one entry.
      - **S19** · property · RF-055 RF-091: the whole-session property gains a `clearGrid` step: no sequence leaves a period above 5 X, and after every step a new store on the same database reads the grid the first one published (the reference in `session-reference.ts` and the interpreter learn the clear).
  - Pending: nothing.

- [x] **T011** · UI: «Limpiar cuadrícula» in the match details, its confirmation and its failure (RF-089, RF-090, RF-091, RF-092, RF-093, RF-094, E-034, E-038, E-039, E-041, E-042, E-065)
  - Layer and files: UI and app · `src/ui/match-clear-grid.tsx` (new: `ClearGridButton`), `src/app/matches/[matchId]/edit.tsx` (renders it between «Guardar» and the footer with «Borrar partido»), `src/i18n/es.json` (`grid.clear`, `confirm.clearGrid.title`, `confirm.clearGrid.message`, `confirm.clearGrid.confirm`), tests `tests/app/match-details.clear.test.tsx`, `tests/app/match-details.clear.undo.test.tsx` and `tests/app/match-details.clear.layout.test.tsx` (new); helpers in `tests/support/match-details-actions.ts` if they list the details' buttons (a `tests/support/` change: full local Stryker run).
  - Done when: the details screen shows «Limpiar cuadrícula» with the outline style of «Borrar partido»; with no mark it is inactive (`accessibilityState.disabled`, greyed) and a press opens nothing (E-042); a press opens the confirmation «¿Limpiar la cuadrícula?», «Se borrarán todas las marcas del partido.», «Limpiar» and «Cancelar», which closes only with its buttons (RF-090: a tap outside and `onRequestClose` do nothing, E-038); «Cancelar» changes nothing; «Limpiar» calls `clearGrid()` and, on `saved`, closes the dialog and stays on the details, with the button now inactive (D79, E-034); on `saveFailed`, closes it and shows «No se ha podido guardar el cambio. Inténtalo de nuevo.» under the button, the marks unchanged (E-039); text typed in the details and not saved is still there after a clear; the button and its dialog are rendered at the four sizes of rule 4 and reachable by scrolling with the keyboard open, as «Borrar partido» (D3 rule 7 of spec 001).
  - Scenarios (15): screen tests through `renderRouter` with real stores (`tests/app/match-details.clear*.test.tsx`), the confirmation simulated as the delete confirmation tests do (`tests/app/match-details.delete.test.tsx`). Window sizes of rule 4: 375 × 667, 667 × 375, 1024 × 768 and 768 × 1024.
    - Happy path:
      - **S1** · screen · RF-089 RF-091 E-034: a match with marks: «Editar» shows «Limpiar cuadrícula» (active, outline style, between «Guardar» and the footer with «Borrar partido»); pressing it shows «¿Limpiar la cuadrícula?», «Se borrarán todas las marcas del partido.», «Limpiar» and «Cancelar»; «Limpiar»: the dialog closes, the details screen is still shown with the button now inactive, and back on the grid every cell reads «casilla vacía», every counter «J 0 · D 6» and P1–P5 show «!».
    - Boundaries:
      - **S2** · screen · RF-094 E-042: no mark: the button has `accessibilityState.disabled`, is greyed, and pressing it opens no dialog.
      - **S3** · screen · RF-094: right after a clear the button becomes inactive without leaving the screen; after a mark and an «Editar» again it is active.
    - Outside the rules: not applicable.
    - Odd data:
      - **S4** · screen · RF-089 E-035: only an overtime has marks: the button is active; after the clear the overtime column is still on the grid, empty.
      - **S5** · screen · RF-091 E-037: 13 players with marks: after the clear the call-up range banner and the rule-impossible banner are on the grid.
    - Sequences:
      - **S6** · screen · RF-093 E-041: tap two cells, «Editar», clear, back, «Deshacer» once: both marks back; «Deshacer» again: the last one gone.
      - **S7** · screen · RF-089: change the format (with its confirmation) and clear in the same visit to the details: both applied; clear, mark a cell, «Editar» again: the button is active and clears again.
    - Interruptions:
      - **S8** · screen · RF-089 RF-082: type a new home name, clear, leave without «Guardar»: the grid is empty and the old home name is saved; type a new home name, clear, «Guardar»: the new name is saved and the grid is empty (D79: what was typed survives the clear).
      - **S9** · screen · RF-090: the window changes from 375 × 667 to 667 × 375 with the confirmation open: still open, with «Limpiar» and «Cancelar» reachable.
      - **S10** · screen · RF-089 RF-076: the button and its dialog are rendered, and reachable by scrolling with the keyboard open, at the four sizes of rule 4 (as «Borrar partido»).
    - Mistakes:
      - **S11** · screen · RF-090 E-038: «Cancelar»: every mark as before and the dialog gone; open it again, a tap outside and the Android Back request (`onRequestClose`): it stays open and nothing changes.
      - **S12** · screen · RF-089: two quick presses on «Limpiar»: one clear, one undo entry, one dialog.
      - **S13** · screen · RF-092 E-039: `saveCellChanges` throws: the dialog closes, «No se ha podido guardar el cambio. Inténtalo de nuevo.» shows under the button, the three X of P1 stay, and the button is still active; a second try that works hides the message.
      - **S14** · screen · RF-092: the same with `listPlayers` throwing before the write.
      - **S15** · screen · RF-089 E-065: a question pending in the session (set through the store; in the real app its dialog covers the screen, as D3-7 of spec 001 says) and the details open: «Limpiar» changes nothing, the question is still open, and after `cancelQuestion()` the clear works. Whether «Editar» itself must refuse is a question for the orchestrator (see the report); until it is answered the test only asserts that the question dialog is a visible `Modal` over the grid.
  - Pending: nothing. Whether «Editar» itself must refuse while a question is pending (S15) was decided by the orchestrator in phase 5 (2026-12-03): no guard on «Editar», as D3-7 of spec 001; the open question's `Modal` covers the screen, the store refuses the clear, and T020 checks on a device that the dialog covers «Editar».

**US1 checkpoint:** from «Editar», «Limpiar cuadrícula» asks first, empties every cell (overtimes kept, details and call-up untouched), is saved at once, leaves the coach on the details, and one «Deshacer» on the grid brings every mark back.

## US4 · Lock the match screen (P2)

- [x] **T012** · State: `locked`, `lock` and `unlock` in the session, and every change refused while locked (RF-102, RF-103, RF-108, RF-109, E-052, E-053, E-054, E-058, E-059, E-063)
  - Layer and files: state · `src/state/match-session-lock.ts` (new: `createLockActions`, `isLocked`), `src/state/match-session-store.ts` (`locked`, `lock`, `unlock` in the type; `locked: false` in `EMPTY`), the guard as the first statement of `tapCell`, `addOvertime`, `removeLastOvertime` (`match-session-marks.ts`), `undo` (`match-session-undo.ts`), `addToCallUp`, `removeFromCallUp`, `createPlayerInMatch` (`match-session-call-up.ts`), `openCellMenu` (`match-session-menu.ts`), `changeFormat` (`match-session-format.ts`) and `clearGrid` (`match-session-clear.ts`); tests `src/state/match-session-store.lock.test.ts` and `src/state/match-session-store.lock.blocked.test.ts` (new); the whole-session property gets `lock` and `unlock` steps and the invariant below, through `tests/support/session-arbitraries.ts`, `session-interpreter.ts`, `session-history-model.ts` and the new `match-session-lock.ts` (`session-reference.ts` is not touched; full local Stryker run).
  - Done when: `lock()` sets `locked` only with the session open and nothing pending, and otherwise does nothing (E-063); `unlock()` sets it to false; neither reads or writes the database, changes `history`, `saveFailed`, `grid` or `view`, nor publishes (RF-109); `openMatch` and `closeMatch` leave it false (RF-108); while locked, each of the ten guarded actions returns `unchanged`, reads and writes nothing (a spy on every repository shows no call), pushes and drops no undo entry and leaves `saveFailed` as it was (RF-103); `refreshCandidates` still works; the property passes with lock steps, and checks that a step taken while locked changes neither the grid, the history nor the database, and that `locked` and a pending question are never both set; `match-session-call-up.ts` under 250 lines.
  - Scenarios (16): `match-session-store.lock.test.ts` and `.lock.blocked.test.ts`; the real in-memory database; a spy on every repository function for "nothing read or written". The whole-session property gains `lock` and `unlock` steps (full local Stryker run).
    - Happy path:
      - **S1** · state · RF-102 RF-103 E-052: P1 with 3 X, `lock()`, `tapCell(Ana, P1)`: `unchanged`, P1 still 3 X in memory and on disk, the history is the same.
      - **S2** · state · RF-102 RF-109: `lock()` and `unlock()` change `locked` and nothing else: `grid`, `warnings`, `view` and `history` keep the same references, `saveFailed` is as it was, and no repository function is called.
    - Boundaries:
      - **S3** · state · RF-102: `lock()` twice is still locked; `unlock()` when unlocked does nothing; `lock()` with the session closed or the match not found leaves `locked` false.
      - **S4** · state · RF-103: `it.each` over the ten guarded actions (`tapCell`, `openCellMenu`, `undo`, `addOvertime`, `removeLastOvertime`, `addToCallUp`, `removeFromCallUp`, `createPlayerInMatch`, `changeFormat`, `clearGrid`): each returns `unchanged`, no repository is read or written, no undo entry is pushed or dropped, and `saveFailed` keeps its value, started both false and true.
    - Outside the rules:
      - **S5** · state · RF-102: the lock never refuses what the regulations allow: after `unlock()` the same taps mark any combination (a fourth X, a mark in a free period) and only the sixth X of a period is refused, as before.
    - Odd data:
      - **S6** · state · RF-103 E-054: with an overtime and a history, locked: `undo`, `addOvertime` and `removeLastOvertime` are `unchanged`; overtimes and history the same.
      - **S7** · state · RF-103: locked, `addToCallUp` and `removeFromCallUp` with ids that exist and with ids that do not, `createPlayerInMatch` with valid and with invalid input (empty name), `changeFormat` to the same format and to another one: always `unchanged` (never `invalid`), nothing written.
      - **S8** · state · RF-103 E-053: locked, `openCellMenu` on Ana's X in P2: `unchanged` and `pending` stays null.
      - **S9** · state · RF-103: `refreshCandidates()` still works while locked and does not unlock; `answerSub()`, `cancelQuestion()` and the other answers with nothing pending are `unchanged` as before.
    - Sequences:
      - **S10** · state · RF-109 E-058: tap Ana's P1, `lock()`, `unlock()`, `undo()`: Ana's P1 is empty, and the history had the same entries before and after the lock.
      - **S11** · state · RF-102 E-063: with each of the four pending kinds, `lock()` leaves `locked` false and the question open; after `cancelQuestion()`, `lock()` locks.
      - **S12** · state · RF-102: unlocked after `unlock()`, every guarded action works again.
    - Interruptions:
      - **S13** · state · RF-108 E-059: locked, a new store on the same database (the app closed): `locked` false, every mark as before, nothing to undo.
      - **S14** · state · RF-108: locked, `closeMatch()` then `openMatch()` of the same match: unlocked, history empty.
    - Mistakes:
      - **S15** · state · RF-103: a write that would throw, tried while locked: `unchanged` and `saveFailed` false (nothing was attempted).
      - **S16** · property · RF-103 RF-109 RF-055: the whole-session property with `lock` and `unlock` steps: a step taken while locked changes neither the grid, the history nor the database; `locked` and a pending question are never both set; no sequence leaves a period above 5 X; the database holds what was published.
  - Pending: nothing. A guard line is added to each action instead of a shared helper; `match-session-call-up.ts` ends at 240 lines, under the 250 limit.

- [x] **T013** · UI: the «Desbloquear» control, held for 2 seconds with visible progress, and its accessible action (RF-106, RF-107, E-056, E-062)
  - Layer and files: UI · `src/ui/grid/unlock-control.tsx` (new: `UnlockControl({ onUnlock })`), `src/i18n/es.json` (`grid.unlock`, `grid.unlockHint`), test `src/ui/grid/unlock-control.test.tsx` (new), with Jest fake timers. The control is built and tested on its own; T014 puts it on the screen together with «Bloquear», so no commit can lock without a way to unlock (review P-08). The first thing the Test designer checks is whether `Animated.timing`'s completion callback runs under fake timers; if not, the `setTimeout` fallback of `plan.md` "Risks" is used and recorded in "Deviations".
  - Done when: `UnlockControl` (`accessibilityRole="button"`, label «Desbloquear», `accessibilityHint` «Mantén pulsado dos segundos para desbloquear.», at least 44 points high) fills its 4-point progress bar (`UNLOCK_PROGRESS` on `UNLOCK_TRACK`) from empty to full in 2,000 ms while held and calls `onUnlock` once when the bar is full; releasing it, or the finger leaving it, before then does not call `onUnlock` and empties the bar at once, and the next hold starts from empty (RF-106); a quick press (as a VoiceOver or TalkBack double tap) does not call it; the accessible action `unlock`, labelled «Desbloquear», calls it at once (RF-107).
  - Scenarios (12): `unlock-control.test.tsx` with Jest fake timers. Settled in phase 5 by a throwaway test (2026-12-03, deleted): `Animated.timing` with `useNativeDriver: false` runs under fake timers, calls its completion callback at 2,000 ms and its width interpolation reads `"50%"` at 1,000 ms and `"100%"` at 2,000 ms, so the `setTimeout` fallback of the plan's risk table is not needed; `fireEvent(button, "accessibilityAction", …)` and a spy on `AccessibilityInfo.announceForAccessibility` also work. The Test designer repeats that check as the first test of the file.
    - Happy path:
      - **S1** · component · RF-106 E-056: hold (`pressIn`) 1,000 ms then release: `onUnlock` not called, the bar empty after the release.
      - **S2** · component · RF-106 E-056: hold 2,000 ms: `onUnlock` called once.
      - **S3** · component · RF-106: progress is visible: the bar width is 0% before the hold and about 25%, 50% and 75% after 500, 1,000 and 1,500 ms; the bar is 4 points high in `UNLOCK_PROGRESS` over a `UNLOCK_TRACK` track.
    - Boundaries:
      - **S4** · component · RF-106: release at 1,999 ms: not called; hold to 2,000 ms and keep the finger down 10 more seconds: called once only.
    - Outside the rules: not applicable.
    - Odd data:
      - **S5** · component · RF-107 E-062: the accessible action `unlock` calls `onUnlock` at once, with no timer pending (`jest.getTimerCount()` is 0); an action with another name does nothing; the control has role button, label «Desbloquear», hint «Mantén pulsado dos segundos para desbloquear.», exactly one accessibility action named `unlock` labelled «Desbloquear», and a minimum height of at least 44.
      - **S6** · component · RF-106 RF-107: a quick press and release (a VoiceOver or TalkBack double tap) does not call `onUnlock`.
    - Sequences:
      - **S7** · component · RF-106: hold 1,500 ms, release, hold 1,500 ms: not called, the bar was empty at the start of the second hold (about 5% after 100 ms); then hold 2,000 ms: called once.
      - **S8** · component · RF-107: hold 1,000 ms then use the accessible action: called once, and the later release does not call it again.
    - Interruptions:
      - **S9** · component · RF-106: the control unmounts during a hold: 5,000 ms later `onUnlock` was never called and `console.error` was not called (no update after unmount).
      - **S10** · component · RF-106: a re-render with a new `onUnlock` during a hold does not call it early, and at 2,000 ms the new function is called and the old one is not.
    - Mistakes:
      - **S11** · component · RF-106: the finger leaves the control at 1,000 ms (`pressOut`): not called, the bar empty at once.
      - **S12** · component · RF-106: two `pressIn` without a `pressOut` in between (a repeated event): one animation, one call at 2,000 ms.
    - Added by the Test designer in phase 6 (four more tests, 28 in all):
      - **S13** · component · RF-106: a re-render keeps the bar where it was during a hold.
      - **S14** · component · RF-107: the accessible action with the finger kept down: the hold does not unlock a second time.
      - **S15** · component · RF-106 RF-107: `es.json` holds `grid.unlock` and `grid.unlockHint` with the texts the control reads.
      - **S16** · source · RF-106 RF-107: `unlock-control.source.test.ts` (types-only domain imports, no data layer or haptics, texts only through `grid.unlock` and `grid.unlockHint`, `Animated.timing` of 2,000 ms with the JS driver, colours only from `grid-colors.ts`).
  - Pending: nothing.

- [x] **T014** · UI: «Bloquear» and «Desbloquear» next to «Deshacer», the tighter header and «Pantalla bloqueada» (RF-102, RF-106, RF-110, RF-112, E-056, E-063, E-066)
  - Layer and files: UI and app · `src/ui/grid/grid-toolbar.tsx` («Bloquear» after «Deshacer», or `UnlockControl` in its place while locked; `GridButtons` gains `locked`, `onLock`, `onUnlock` and `inHeader`; in the header, side padding 8 and gap 4, RF-112), `src/ui/grid/match-header-buttons.tsx` (passes `inHeader`), `src/ui/grid/use-match-actions.tsx` (the lock props), `src/ui/grid/use-match-lock.tsx` (new: reads `locked` from the session store, gives `onLock` and `onUnlock`), `src/ui/grid/grid-rows.tsx` (`GridCorner` draws «Pantalla bloqueada» while locked) and `src/ui/grid/match-grid.tsx` (passes `locked`), `src/app/matches/[matchId]/index.tsx` (wiring, rule 5), `src/i18n/es.json` (`grid.lock`, `grid.locked`), tests `tests/app/match-screen.lock.test.tsx`, `tests/app/match-screen.lock.sequences.test.tsx`, `tests/app/match-screen.lock.layout.test.tsx`, `src/ui/grid/grid-toolbar.lock.test.tsx` and `src/ui/grid/grid-rows.corner.test.tsx` (new), with the steps in `tests/support/match-screen-lock.ts` (new), and `tests/support/call-up-screen.ts` (`GRID_BUTTONS` gains «Bloquear», so the call-up tests still read only the rows; a `tests/support/` change: full local Stryker run).
  - Done when: «Bloquear» is right after «Deshacer» in the toolbar (phone in portrait) and in the header (tablet, phone in landscape), and a press locks at once with no dialog (RF-102); while locked, «Desbloquear» is in the same place and holding it 2 s unlocks, after which «Bloquear» is back (E-056 through the screen); the grid's corner shows «Pantalla bloqueada» while locked; this "Done when" states, and a comment in `GridCorner` says, that the corner scrolls with the grid and that «Desbloquear» in the header or toolbar is what always shows the locked state (`plan.md`, "The grid", review P-10); in the header every button has side padding 8 and the row gap 4, and in the toolbar 12 and 8, with a 44-point minimum height everywhere (RF-112); «Bloquear» and «Desbloquear» share one place whose `minWidth` is the same locked and unlocked (`LOCK_SLOT_MIN_WIDTH` in the toolbar, `LOCK_SLOT_MIN_WIDTH_HEADER` in the header, wide enough for «Desbloquear», label centred), so locking never changes the width or the number of lines of the toolbar or the header (review P-13; `plan.md`, "One width for the lock place"); at 768 × 1024 with 6 periods and an overtime, the header renders «Convocatoria», «Editar», «Deshacer», «Bloquear», «Añadir prórroga» and «Quitar prórroga», each with `numberOfLines={1}` so none wraps (E-066, configuration only: the width is checked on the iPad in T020); the grid container's height is the same locked and unlocked at the four sizes of rule 4 (RF-110); unlocked, everything behaves as before (the spec 001 screen tests pass unchanged except `call-up-screen.ts`). Taps on the grid and on the other buttons are refused by the store from T012; their greyed look and the hint come in T015 and T016.
  - Scenarios (16): `match-screen.lock.test.tsx` and `match-screen.lock.layout.test.tsx` through `renderRouter` with real stores and fake timers; a header button is a host element under `RNSScreenStackHeaderConfig` (see `tests/support/match-screen-grid.ts`). Jest has no layout engine: widths and heights are checked as configuration (flattened styles), the geometry on a device in T020. `tests/support/call-up-screen.ts` gains «Bloquear» in `GRID_BUTTONS` (full local Stryker run).
    - Happy path:
      - **S1** · screen · RF-102 E-056: on a phone in portrait the toolbar reads «Deshacer», «Bloquear», «Añadir prórroga» in that order; «Bloquear» locks at once with no dialog: «Pantalla bloqueada» shows in the grid's corner, «Desbloquear» takes the place of «Bloquear», and a tap on Ana's empty P1 leaves it empty (and the database as it was).
      - **S2** · screen · RF-106 E-056: holding «Desbloquear» 1,000 ms leaves it locked; holding it 2,000 ms unlocks: «Bloquear» is back, the corner text is gone and the next tap marks an X in Ana's P1.
      - **S3** · screen · RF-107 E-062: the accessible action of «Desbloquear» unlocks at once; a double tap (press and release) does not.
      - **S4** · screen · RF-102 RF-110: the same journey as S1 and S2 with `Platform.OS` set to `ios` and then `android` (`it.each`): same result.
      - **S5** · screen · RF-102 RF-112: at 1024 × 768 and at 667 × 375 «Bloquear» is in the native header, right after «Deshacer», and «Desbloquear» takes its place when locked.
    - Boundaries:
      - **S6** · screen · RF-112 E-066: 768 × 1024, 6 periods + 1 overtime, unlocked: the header holds «Convocatoria», «Editar», «Deshacer», «Bloquear», «Añadir prórroga» and «Quitar prórroga», in that order, each text with `numberOfLines` 1 (so none wraps); every header button, «Convocatoria» and «Editar» included, has side padding 8 and the row has a gap of 4; locked, «Desbloquear» is in the same place and the other five are present.
      - **S7** · screen · RF-112: in the toolbar (phone in portrait) side padding is 12 and the gap 8, as in spec 001; the minimum height is 44 in the header and in the toolbar.
      - **S8** · screen · RF-110 (review P-13): the lock place has the same `minWidth` before and after «Bloquear» (`LOCK_SLOT_MIN_WIDTH` in the toolbar and `LOCK_SLOT_MIN_WIDTH_HEADER` in the header; the header one is not larger than the toolbar one), its label centred, at 375 × 667 without an overtime and at 768 × 1024 with one; the toolbar and the header keep the same buttons in the same order, with the lock place in the same position, and `flexWrap` as it was.
      - **S9** · screen · RF-110: the grid container's configuration is the same locked and unlocked at the four sizes of rule 4: no extra element above or below the grid appears when locking (the children of the screen, in order, are the same but for the lock place).
      - **S10** · component · RF-102: the corner shows «Pantalla bloqueada» only while locked (12 points, bold, at most two lines, `GRID_TEXT` on `HEADER_ROW`), and the corner keeps the header row's measured height.
    - Outside the rules: not applicable.
    - Odd data:
      - **S11** · screen · RF-102: «Bloquear» with no mark and no history locks; 667 × 375 with an overtime: «Bloquear» in the header with the other five; 375 × 667 with an overtime: the toolbar holds the four buttons (it may wrap, `flexWrap` set) in the same order locked and unlocked.
    - Sequences:
      - **S12** · screen · RF-102: lock, unlock, lock again: locked; a double press on «Bloquear» is one lock.
      - **S13** · screen · RF-109: mark Ana's P1, lock, unlock, «Deshacer»: Ana's P1 is empty again; «Deshacer» was not touched by the lock.
    - Interruptions:
      - **S14** · screen · RF-102 RF-110: locked at 768 × 1024, the window becomes 1024 × 768 and back: still locked, «Desbloquear» in the header each time; the same from 375 × 667 to 667 × 375, where the toolbar becomes the header.
    - Mistakes:
      - **S15** · screen · RF-102 E-063: with a question open (set through the store; Jest reaches the button under the `Modal`), a press on «Bloquear» does not lock and the question stays open; after «Cancelar», «Bloquear» locks; the same with the cell menu open.
      - **S16** · component · RF-106: «Desbloquear» in the toolbar and in the header has the accessibility hint and action of T013 (the control is the same piece).
  - Pending: nothing. `GridButtonsProps` keeps `locked`, `onLock`, `onUnlock` and `inHeader` optional so the spec 001 toolbar layout test renders it unchanged; `UnlockControl` gained an `inHeader` prop (side padding 8 in the header) so the lock place keeps one width. The geometry is still checked on a device in T020.

- [x] **T015** · UI: the blocked controls greyed and still pressable, and the cells while locked (RF-103, RF-104, RF-110, E-052, E-053, E-054, E-057, E-061)
  - Layer and files: UI and app · `src/ui/grid/grid-toolbar.tsx` (`ToolbarButton` with `locked`: `LOCKED_TEXT`, `accessibilityState.disabled`, pressable whatever its normal `disabled`), `src/ui/grid/match-body-actions.tsx` (`ActionButton` with `locked`), `src/ui/grid/match-header-buttons.tsx`, `src/ui/grid/use-match-actions.tsx` («Quitar prórroga» never opens its confirmation while locked), `src/ui/grid/grid-cell.tsx` and `src/ui/grid/grid-rows.tsx` (`locked`, `onLockedPress`), `src/ui/grid/use-match-lock.tsx` (`onLockedPress`, which does nothing visible until T016), tests `tests/app/match-screen.lock.blocked.test.tsx`, `tests/app/match-screen.lock.blocked.sequences.test.tsx`, `tests/app/match-screen.lock.scroll.test.tsx`, `src/ui/grid/grid-cell.locked.test.tsx`, `src/ui/grid/grid-toolbar.locked.test.tsx` and `src/ui/grid/match-body-actions.locked.test.tsx` (new). Split out of the old lock task after the phase 4 review (P-08).
  - Done when: while locked, «Deshacer», «Añadir prórroga», «Quitar prórroga», «Convocatoria» and «Editar» stay visible, in `LOCKED_TEXT` and greyed, with no `accessibilityState.disabled` (changed by F-M-03, 2026-12-04), and **every one stays pressable whatever its normal state**, so «Deshacer» with nothing to undo also reaches `onLockedPress` (review P-05); a press on any of them calls only `onLockedPress`: no store action, no confirmation, no route (RF-103, E-054); a tap or a long press on any cell, empty or marked, calls only `onLockedPress`, and cells keep their look and carry no `accessibilityState.disabled` (changed by F-M-03, 2026-12-04) (E-052, E-053); the grid's vertical and horizontal scroll flags are the same locked and unlocked and the warning strip still scrolls (RF-104, E-057); the header back button is not part of this task (T017); unlocked, every button is as in spec 001 («Deshacer» disabled with nothing to undo).
  - Scenarios (14): `match-screen.lock.blocked.test.tsx` and `match-screen.lock.scroll.test.tsx` (screen), plus component tests of `GridCell`, `ToolbarButton` and `ActionButton` with a spy as `onLockedPress`. The hint itself is T016: here only "what changes, and which handler is called" is asserted.
    - Happy path:
      - **S1** · component · RF-103 E-052: a locked `GridCell`, empty or marked: a tap calls `onLockedPress` once and never `onTapCell`; a long press (the gesture helper of `tests/support/cell-long-press.ts`) calls `onLockedPress` once and never `onLongPressCell`; the cell's look is the same as unlocked and it has no `accessibilityState.disabled` (changed by F-M-03, 2026-12-04).
      - **S2** · component · RF-103: a locked `ToolbarButton` and `ActionButton`: text in `LOCKED_TEXT`, greyed, no `accessibilityState.disabled` (changed by F-M-03, 2026-12-04), a press calls `onLockedPress` once and never its own handler.
      - **S3** · screen · RF-103 E-052: P1 with 3 X, locked, tap Ana's empty P1: still empty, P1 still 3 X, the database as it was, no undo entry.
    - Boundaries:
      - **S4** · screen · RF-103 (review P-05): locked with no history, «Deshacer» is pressable and calls `onLockedPress`; unlocked with no history it is disabled as before and a press does nothing.
      - **S5** · screen · RF-103: no overtime: «Quitar prórroga» is not drawn, locked or not; «Añadir prórroga» is greyed and pressable while locked.
    - Outside the rules: not applicable.
    - Odd data:
      - **S6** · screen · RF-103 E-053: a long press on Ana's X in P2: no menu option appears, `pending` stays null, the X stays; a long press on an empty cell: nothing changes.
      - **S7** · screen · RF-103 E-054: with an overtime that has marks and a history: «Deshacer», «Añadir prórroga», «Quitar prórroga», «Convocatoria» and «Editar» (in the header and, at 375 × 667, in the body) each change nothing: no mark undone, no overtime added or removed, no confirmation, and the route is still `/matches/1`.
      - **S8** · screen · RF-106: a long press anywhere else never unlocks: pressing and holding a cell, the corner, a greyed button and the grid for 5,000 ms of fake time leaves it locked, with «Desbloquear» still shown.
      - **S9** · component · RF-104: a locked screen reader user still reads the grid: the cells' accessibility labels are the same as unlocked (only the disabled state is added).
    - Sequences:
      - **S10** · screen · RF-102 RF-103: locked, unlocked: a tap marks as usual, a long press on an X opens the menu, «Deshacer» is disabled again with no history; nothing of the lock is left behind.
    - Interruptions:
      - **S11** · screen · RF-110 E-061: locked at 768 × 1024, the window becomes 1024 × 768: still locked, the buttons now in the header and greyed, a tap on a cell changes nothing; the same from 375 × 667 to 667 × 375.
      - **S12** · screen · RF-104 E-057: 8 periods + 2 overtimes at 375 × 667, with legend lines, locked: `grid-vertical-scroll`, `grid-horizontal-scroll` and the warning strip's scroll view have the same `scrollEnabled` as unlocked; every text (marks, counters, warnings, legend) is the same before and after locking; a scroll event on each of them does not call `onLockedPress`.
    - Mistakes:
      - **S13** · screen · RF-103: a press on greyed «Quitar prórroga» with marks in the overtime opens no confirmation and removes nothing.
      - **S14** · component · RF-103: an unlocked `ToolbarButton` and `GridCell` never call `onLockedPress`.
  - Pending: nothing. While locked the body's «Convocatoria» and «Editar» (blue fill, white text) get a neutral `HEADER_ROW` fill with `LOCKED_TEXT`, by the orchestrator's decision (no new colour). `useMatchLock` returns `onLockedPress` as a no-op until T016; `MatchGrid` takes it as a prop and passes it to the cells.

- [x] **T016** · UI: the hint on how to unlock, shown and read aloud by anything blocked, gone after 3 seconds (RF-105, E-052, E-054)
  - Layer and files: UI · `src/ui/grid/lock-hint.tsx` (new: `useLockHint`, `LockHint`), `src/ui/grid/use-match-lock.tsx` (`onLockedPress` shows it; unlocking hides it), `src/app/matches/[matchId]/index.tsx` (the wrapper around `MatchGrid` that holds it), `src/i18n/es.json` (`grid.lockedHint`), tests `src/ui/grid/lock-hint.test.tsx`, `src/ui/grid/lock-hint.source.test.ts`, `tests/app/match-screen.lock.hint.test.tsx`, `tests/app/match-screen.lock.hint.layout.test.tsx` and `tests/app/match-screen.lock.hint.unlocked.test.tsx` (new), with Jest fake timers, and `tests/support/hint-timers.ts` (new support file that counts the hint's timers).
  - Done when: a press on any blocked control, and a tap or long press on any cell, while locked, shows «Pantalla bloqueada. Mantén pulsado “Desbloquear” para desbloquearla.» over the bottom of the grid, and calls `AccessibilityInfo.announceForAccessibility` with that text, so VoiceOver and TalkBack read it (review P-06; no `accessibilityLiveRegion`, so TalkBack does not read it twice); it hides by itself 3,000 ms after the last blocked press (a new press restarts the time and announces again); unlocking hides it at once; it has `pointerEvents="none"`, is absolutely positioned and takes no layout height (the grid container's height is the same with and without it, at the four sizes of rule 4); it never covers «Desbloquear»; its timer is cleared on unmount; unlocked, no press shows it.
  - Scenarios (11): `lock-hint.test.tsx` (hook and component) and `match-screen.lock.hint.test.tsx`, fake timers, `AccessibilityInfo.announceForAccessibility` spied.
    - Happy path:
      - **S1** · screen · RF-105 E-052: locked, tap Ana's empty P1: «Pantalla bloqueada. Mantén pulsado “Desbloquear” para desbloquearla.» shows (the text written once with its curly quotes), `announceForAccessibility` is called once with that text, and 3,000 ms later it is gone.
    - Boundaries:
      - **S2** · screen · RF-105: at 2,999 ms still shown, at 3,000 ms gone; a second blocked tap at 2,000 ms keeps it until 5,000 ms and announces it again.
    - Outside the rules: not applicable.
    - Odd data:
      - **S3** · screen · RF-105 E-054: each of the five greyed buttons shows the hint, «Deshacer» with no history included; a long press on a cell, a tap on a marked cell, on a light red cell and on a cell of a red row show it too.
      - **S4** · component · RF-105: ten quick blocked taps leave one hint and one pending timer (`jest.getTimerCount()` is 1).
      - **S5** · component · RF-105: the hint is absolutely positioned at the bottom centre, with `pointerEvents="none"`, white 16-point text on `HINT_BACKGROUND`, and has no `accessibilityLiveRegion` (so TalkBack reads it once, through the announcement).
    - Sequences:
      - **S6** · screen · RF-105 RF-106: hint shown, hold «Desbloquear» 2,000 ms: it is gone at once, no timer is left, and after locking again it does not show until a blocked press.
      - **S7** · screen · RF-105 RF-110: after locking, hint shown, rotating the window: still shown until its 3,000 ms, once.
    - Interruptions:
      - **S8** · screen · RF-105: the screen unmounts with the hint showing: no timer is left and `console.error` was not called.
    - Mistakes:
      - **S9** · screen · RF-110: the hint takes no layout space: the grid wrapper's children and the screen's children are the same with and without it at the four sizes of rule 4, and it is inside the wrapper around `MatchGrid`, so it is never over «Desbloquear» (in the header or the toolbar).
      - **S10** · screen · RF-104 RF-105: scrolling the grid while the hint shows still scrolls (`scrollEnabled` unchanged, the hint ignores touches).
      - **S11** · screen · RF-105: unlocked, no press shows the hint and `announceForAccessibility` is never called.
  - Pending: nothing. `useMatchLock` owns the hint (`useLockHint`) and returns `hintVisible`; the screen draws `LockHint` inside a `gridArea` view (`flex: 1`) that wraps `MatchGrid`. Maestro and device check come in T020.

- [x] **T017** · App: leaving the match blocked while locked: header back, iOS swipe-back, Android Back (RF-103, RF-105, RF-108, RF-110, E-055, E-060)
  - Layer and files: UI and app · `src/ui/grid/use-match-lock.tsx` (`usePreventRemove(locked, show)` from `expo-router`; a `BackHandler` `hardwareBackPress` listener registered in `useFocusEffect` that, while locked, shows the hint and returns `true`, and otherwise returns `false`), `src/app/matches/[matchId]/index.tsx` (`headerTintColor` `LOCKED_TEXT` while locked, in its `useLayoutEffect`), tests `tests/app/match-screen.lock.leave.test.tsx`, `tests/app/match-screen.lock.android-back.test.tsx` and `tests/app/match-screen.lock.background.test.tsx` (new), with `renderRouter`. Before writing, the Implementer reads the installed `expo-router` 58's `usePreventRemove`, its native stack and `build/fork/useBackButton.native.js` (rule 8; `plan.md` records the Planner's and the Reviewer's reading) and writes in the commit body which ways of leaving each piece covers on each platform. The `BackHandler` listener is part of the design, not a fallback (review P-09).
  - Done when: while locked, `router.back()` (the header back button and the iOS swipe both end in a pop) keeps the match screen on top, keeps it locked, shows the hint, leaves the session open and the Undo history unchanged; the Android Back button (React Native's `BackHandler` mock pressed in the test) does the same, also when the match screen is the only route of the stack (opened by a link, `canGoBack()` false), where it must not let the app close; the header back button's tint is `LOCKED_TEXT` while locked and the default after unlocking; after unlocking, back and Android Back leave the match as in spec 001, the session closes and the match reopens unlocked (RF-108); the listener is removed when the screen loses focus (a screen on top handles Back itself); `AppState` going to `background` and back to `active` keeps it locked (E-060); unlocked, leaving works as in spec 001 (its tests pass unchanged).
  - Scenarios (13): `match-screen.lock.leave.test.tsx`, `.lock.android-back.test.tsx` and `.lock.background.test.tsx` through `renderRouter`. New helper `tests/support/back-handler-double.ts` (a `tests/support/` change: full local Stryker run): in Jest the platform is iOS and React Native's `BackHandler.addEventListener` does nothing, so the double records every `hardwareBackPress` listener and presses Back as Android does (last registered first, stop at the first that returns `true`). What Jest cannot prove (the iOS swipe-back and header back button through `preventNativeDismiss`, the Android Back gesture) is in T019 and T020.
    - Happy path:
      - **S1** · screen · RF-103 RF-105 E-055: locked, `router.back()` (what the header back button and the iOS swipe end in): the match screen is still on top, locked, the hint is shown, the session is open and the history is the same.
      - **S2** · screen · RF-103 RF-105 E-055: locked, Android Back through the double: the same, and our listener returned `true`.
    - Boundaries:
      - **S3** · screen · RF-103: back pressed twice quickly: still on the grid; unlock and back: the team screen, the session closed (`status` not open).
      - **S4** · screen · RF-103 RF-110: the match screen as the only route of the stack (`initialUrl: /matches/1`, `canGoBack()` false), locked, Android Back: our listener returns `true` and is called before the router's (the app is not left); unlocked, the same press returns `false` for ours and the router's behaviour of spec 001 stays.
    - Outside the rules: not applicable.
    - Odd data:
      - **S5** · screen · RF-103: two grids of the same match in the stack (`/ → /matches/1 → /matches → /matches/1`), locked: back and Android Back from the top one are blocked.
      - **S6** · screen · RF-103: the header back button's tint (`headerTintColor` in the header config) is `LOCKED_TEXT` while locked and the default after unlocking.
    - Sequences:
      - **S7** · screen · RF-109 RF-103: lock, back (blocked), unlock, «Deshacer»: the last mark made before locking is reverted.
      - **S8** · screen · RF-108: lock, unlock, back: it leaves, the session closes; reopening the match shows it unlocked.
      - **S9** · screen · RF-103: unlocked, leaving works as in spec 001 (the existing tests of `match-undo-routes.leave.test.tsx` pass unchanged).
    - Interruptions:
      - **S10** · screen · RF-108 E-060: locked, `AppState` goes to `background` and back to `active` (every `AppState` listener the screen registered is called with each state): still locked, the same view, the Undo history intact.
      - **S11** · screen · RF-108 RF-110 E-061: locked, the window rotates: back and Android Back are still blocked.
    - Mistakes:
      - **S12** · screen · RF-103: locked, the call-up of the same match is pushed over the grid with `router.push` (a defence in depth: the interface cannot reach it and `redirectSystemPath` ignores a link that arrives while the app runs, SEC-S11-1): its buttons change nothing (the store refuses; the database is as it was); Android Back from it lands on the grid, still locked, because our listener is not registered while the grid is not focused and is registered again after.
      - **S13** · unit · RF-103: `redirectSystemPath({ path, initial: false })` still returns `null` (the existing test of `incoming-links` is the check), so no link can open another screen over a locked grid.
  - Pending: nothing. Files of the tests: `tests/app/match-screen.lock.leave.test.tsx`, `tests/app/match-screen.lock.android-back.test.tsx`, `tests/app/match-screen.lock.background.test.tsx`, `tests/support/back-handler-double.ts` (+ `back-handler-double.test.ts`) and `tests/support/match-screen-leave.ts`. Full local Stryker run: 94.98 %, 27 survivors, the same classified ones of spec 001. `preventNativeDismiss` (iOS swipe-back and the native header back button) and the real Android Back are proved only in T019 (Maestro) and T020 (device).

**US4 checkpoint:** «Bloquear» locks the match screen at once; nothing on it changes anything and every way of leaving is blocked, each showing and announcing the hint; the grid, the warnings and the legend still scroll; holding «Desbloquear» 2 seconds, or its accessible action, unlocks; the lock survives rotation and the background and is gone when the app is closed; the header fits on the 768-point iPad in portrait.

## Checks and close

- [x] **T018** · Maestro flows of the row in red and of clearing the grid (RF-089, RF-090, RF-091, RF-093, RF-094, RF-098, RF-101, E-034, E-038, E-040, E-041, E-042, E-043, E-046)
  - Layer and files: e2e · `e2e/002-red-row.yaml` and `e2e/002-clear-grid.yaml` (new), static tests `tests/e2e/s002-red-row.test.ts` and `tests/e2e/s002-clear-grid.test.ts` (new), helpers in `tests/support/` if needed (full local Stryker run), `e2e/README.md` (two rows), output in `review.md`.
  - Done when: `002-red-row` builds E-043 (6 periods, 10 players, Juan with X in P1–P4 and P6), asserts the legend line «Fila en rojo: no cumple la regla del tramo.», Juan's P5 as «Juan, P5: casilla vacía», then taps Juan's P4 (E-046) and asserts the legend line is gone; `002-clear-grid` marks cells, opens «Editar», asserts «Limpiar cuadrícula», presses it and «Cancelar» (marks still there), presses it again, taps outside (`2%,50%`) and, on Android, `back` (the dialog stays, E-038), «Limpiar», asserts it is still on the details (E-034, D79), goes back, asserts every marked cell reads «casilla vacía» (E-034), presses «Deshacer» once (E-041: both marks back) and again (the last one gone), clears again, leaves to the list and reopens the match from the team's list, then `stopApp` and `launchApp` and reopens it (E-040: empty both times), and checks that the button is inactive with no mark (E-042: a press shows no dialog); both pass on a Release build on the iPhone 17 simulator and on the Android phone emulator (rule 9); colours are not asserted (Maestro cannot read them; T020 checks them).
  - Scenarios (9): Maestro flows `002-red-row` and `002-clear-grid` on a phone in portrait, each on the iPhone 17 simulator and the Android phone emulator (rule 9), and their static tests in `tests/e2e/`. Maestro cannot read colours, so the row is proved through the legend line and the cell labels; its colours are in Jest and in T020. Acceptance criteria through the interface: US1 1, 2, 5, 7, 8 and 9, and US3 1, 4 and 6 (the planner's text said US3 2: the flow builds E-043, which is criterion 1; criterion 2, E-044, is proved in Jest and looked at in T020).
    - Happy path:
      - **S1** · maestro · RF-098 RF-101 E-043: build 6 periods, 10 players, Juan X in P1–P4 and P6; the legend line «Fila en rojo: no cumple la regla del tramo.» is visible, and «Juan, P5: casilla vacía» is visible.
      - **S2** · maestro · RF-089 RF-091 E-034: mark cells, «Editar», «Limpiar cuadrícula» shown, press it, «Limpiar»: still on the details («Guardar» visible), back on the grid every marked cell reads «casilla vacía».
      - **S3** · maestro · RF-093 E-041: «Deshacer» once brings both marks back; again, the last one is gone.
    - Boundaries:
      - **S4** · maestro · RF-094 E-042: with no mark, «Limpiar cuadrícula» is shown as `enabled: false` and pressing it shows no «¿Limpiar la cuadrícula?».
      - **S5** · maestro · RF-098 RF-101 E-046: tap Juan's X in P4: the legend line of the row in red is gone.
    - Outside the rules: not applicable.
    - Odd data: not applicable.
    - Sequences:
      - **S6** · maestro · RF-091 RF-093 E-040: clear, leave to the list and reopen the match from the team's list: empty.
    - Interruptions:
      - **S7** · maestro · RF-091 E-040: after a clear, `stopApp` and `launchApp` (wait for the list of teams), reopen the match: empty.
    - Mistakes:
      - **S8** · maestro · RF-090 E-038: «Limpiar cuadrícula», «Cancelar»: marks as before; again, tap outside at `2%,50%` and, on Android only, `back`: the dialog is still visible and nothing changed.
      - **S9** · static · RF-089 RF-090: `tests/e2e/s002-red-row.test.ts` and `s002-clear-grid.test.ts`: the flow name starts with IDs that are in spec 002 and in T018, together every ID of the T018 title; the app id is that of `app.json`; every text is in `es.json` or typed by the flow; no `hideKeyboard` on Android; the steps of S2, S3, S6–S8 are present in that order; `back` only inside an Android-only block; no colour is asserted.
  - Test files added by the Test designer: `tests/support/s002-flows.ts` if the two static tests share steps (a `tests/support/` change: full local Stryker run).
  - Pending: Maestro passes on iOS and Android (2026-12-04, see review.md). F-M-04 (`us2-match-and-call-up` on Android, number keyboard) and F-M-02 (`us1-form-interruption` on iOS) are pre-existing flow issues outside spec 002.

- [x] **T019** · Maestro flow of the lock on iOS and Android (RF-102, RF-103, RF-104, RF-105, RF-106, RF-108, RF-109, E-052, E-053, E-054, E-055, E-056, E-057, E-058, E-059)
  - Layer and files: e2e · `e2e/002-lock.yaml` (new), static test `tests/e2e/s002-lock.test.ts` (new), `e2e/README.md` (one row), output in `review.md`.
  - Done when: the flow marks Ana's P1 (E-058 later), presses «Bloquear», asserts «Pantalla bloqueada»; taps Bea's empty P1 and asserts it still reads «casilla vacía» and the hint is visible (E-052); long-presses Ana's X (`longPressOn`) and asserts no menu option is visible (E-053); presses «Deshacer», «Añadir prórroga», «Convocatoria» and «Editar» and asserts nothing changed and no other screen opened (E-054); on iOS swipes from the left edge, and on Android presses `back`, and asserts the grid is still shown (E-055); scrolls the grid and the warning strip (E-057); holds «Desbloquear» about 1 second (a `swipe` that starts and ends on its centre with `duration: 1000`) and asserts «Pantalla bloqueada» still shows, then about 3 seconds and asserts «Bloquear» is back (E-056); presses «Deshacer» and asserts Ana's P1 is empty (E-058); locks again, `stopApp`, `launchApp`, reopens the match and asserts «Bloquear» (unlocked) and «Deshacer» inactive (E-059). It passes on a Release build on both platforms (rule 9). If a platform turns the 1-second swipe into a tap, the flow keeps only the long hold there and `review.md` says so (`plan.md`, "Risks").
  - Scenarios (11): Maestro flow `002-lock` on both platforms and its static test `tests/e2e/s002-lock.test.ts`. A Maestro text matches the whole text, so «Pantalla bloqueada» does not match the hint, which starts with the same words; the hint is asserted by its second sentence. Acceptance criteria through the interface: US4 1, 2, 3, 4, 5, 7 and 8; criterion 6 (screen readers), the iPad header (E-066) and criterion 9 on real devices are in T020.
    - Happy path:
      - **S1** · maestro · RF-102 E-052: mark Ana's P1, «Bloquear»: «Pantalla bloqueada» is visible; tap Bea's empty P1: it still reads «casilla vacía» and the hint is visible.
      - **S2** · maestro · RF-106 E-056: hold «Desbloquear» about 1 second (a `swipe` that starts and ends on its centre, `duration: 1000`): «Pantalla bloqueada» still shows; hold about 3 seconds: «Bloquear» is back.
    - Boundaries:
      - **S3** · maestro · RF-105: the hint is visible after a blocked tap and not visible about 4 seconds later (`assertNotVisible` after a wait).
    - Outside the rules: not applicable.
    - Odd data:
      - **S4** · maestro · RF-103 E-053: `longPressOn` Ana's X: no menu option of the cell menu is visible and the X is still there.
      - **S5** · maestro · RF-103 E-054: «Deshacer», «Añadir prórroga», «Convocatoria» and «Editar» (greyed): nothing changes: no «PR1» column, the grid is still shown, no call-up or details title.
    - Sequences:
      - **S6** · maestro · RF-109 E-058: unlock, «Deshacer»: Ana's P1 is empty again.
      - **S7** · maestro · RF-104 E-057: locked, scroll the grid and the warning strip (`scrollUntilVisible` first): the marks and warnings are the same.
    - Interruptions:
      - **S8** · maestro · RF-108 E-059: lock again, `stopApp`, `launchApp` (wait for the list of teams), reopen the match: «Bloquear» is shown and «Deshacer» is `enabled: false` (nothing to undo).
      - **S9** · maestro · RF-108 E-060 (optional, as an extra on top of T020): locked, `pressKey: home`, then `launchApp` with `stopApp: false`: «Desbloquear» is still shown on both platforms.
    - Mistakes:
      - **S10** · maestro · RF-103 RF-105 E-055: on iOS a `swipe` from the left edge, and on Android `back`: the grid and «Pantalla bloqueada» are still shown; on both, a tap on the header back button by its accessibility label (iOS: the previous screen's title; Android: «Navigate up»): the grid is still shown. If a platform cannot find that button, the step is dropped there and `review.md` says so (T020 covers it).
      - **S11** · static · RF-102 RF-106: the flow name starts with IDs of spec 002 and of T019, together every ID of the T019 title; the two holds are a `swipe` with the same start and end point and `duration` 1000 and 3000; the platform steps are inside `runFlow` blocks with a platform condition; every text is in `es.json`; the steps are in the order of S1–S8.
  - Pending: Maestro passes on iOS and Android (2026-12-04, see review.md). F-M-04 and F-M-02 are pre-existing flow issues outside spec 002.

- [x] **T020** · Device check by hand: the grid's look, the row in red, the clear, the header and the lock on phone and tablet (RF-095, RF-096, RF-097, RF-098, RF-099, RF-100, RF-105, RF-107, RF-108, RF-110, RF-111, RF-112, E-049, E-050, E-051, E-060, E-061, E-062, E-064, E-066)
  - Layer and files: `review.md` (device check: device, system version, build, result of each line).
  - Done when: Fernando checks, on an iPhone, the 5th-generation iPad and an Android phone (and an Android tablet if available), in portrait and landscape, each line of this checklist, and the result is in `review.md`:
    1. **Lines and shading (RF-095, RF-096):** every cell, empty and marked, visibly boxed; rows alternate white and very light grey from the name to the last column; nothing looks like a warning in a grid with no warnings (E-047).
    2. **Sizes (RF-097):** E-049 (iPad, 8 periods, 12 players, both orientations, nothing scrolls), E-050 (375-point phone in portrait, 4 and 6 periods across), E-051 (phone in landscape, 8 periods across, rows scroll).
    3. **Row in red (RF-098–RF-100):** E-043 on the iPad at arm's length: Juan's row clearly red; his P5 recognisable as light red by its 2-point border (superseded on 2026-12-05 by T022: by its paler fill alone, with the grid line of every cell; checked in T023), and the same look as a light red cell in a row that is not red; number, name, «J 5 · D 1» and X easy to read; the grey lines still visible inside the red row (else the `GRID_LINE` fallback of `plan.md`).
    4. **Screen readers (RF-111, RF-107, RF-105):** VoiceOver (iOS) and TalkBack (Android): E-064, Juan read with «no cumple la regla del tramo», gone after tapping his P4; locked, a tap on a cell → the hint is read aloud once (review P-06); E-062, the «Desbloquear» action from the actions rotor (iOS) or the actions menu (Android) unlocks at once; a plain double tap does not.
    5. **Header and toolbar (RF-110, RF-112):** E-066: on the iPad in portrait with an overtime, «Convocatoria», «Editar», «Deshacer», «Bloquear», «Añadir prórroga» and «Quitar prórroga» all fully visible, none cut or wrapped; locked, «Desbloquear» fits too; on a phone in landscape the same, noting the device width; on a 375-point phone in portrait (or the narrowest available), the toolbar with «Deshacer», «Bloquear» or «Desbloquear», «Añadir prórroga» and «Quitar prórroga» takes at most two lines (review P-11), and pressing «Bloquear» and then unlocking does not change the toolbar's number of lines or move the grid, with and without an overtime (review P-13).
    6. **Lock (RF-108, RF-110):** E-060: locked, go to the home screen and back, and let the device sleep and wake it → still locked; E-061: rotate the iPad while locked → still locked, a tap changes nothing; on the iPad with 12 players and 8 periods, locked and with the hint showing, the whole grid still fits; on iOS the header back button and the swipe-back, on Android the header back button, the Back button and the Back gesture, are all blocked and show the hint; the hold progress is visible and 2 seconds feels right; on a phone, scrolled down so «Pantalla bloqueada» is out of view, «Desbloquear» and the greyed buttons still make the locked state clear (review P-10).
    7. **Dark mode:** the device set to dark mode → the grid, the row in red and the hint look the same as in light mode.
    8. **Clear:** «Limpiar cuadrícula» in the details, its dialog on a phone in landscape with every button visible; after «Limpiar», still on the details.
  - Scenarios (12): the checklist of this task is the list of scenarios, by Fernando on real devices, with the result of each line in `review.md`. Each line below adds, to the planner's text, the acceptance criterion it proves; the lines marked (added) are the Test designer's additions, asked of the orchestrator.
    - Happy path:
      - **S1** · device · RF-095 RF-096 E-047: line 1, lines and shading: US2 criteria 1 and 2.
      - **S2** · device · RF-098 RF-099 RF-100 E-043: line 3, row in red on the iPad: US3 criteria 1 and 5; the 2-point border of P5; the grey lines inside the red row (else the `GRID_LINE` fallback of the plan). **Superseded on 2026-12-05 by T022 (the border of P5):** P5 is told apart by its fill alone; T023 checks it on a device.
      - **S3** · device · RF-098 E-044 E-045 (added): line 3 also shows E-044 (Pedro short in a complete window: his row red) and E-045 (a period with fewer than 5 X: no red row): US3 criteria 2 and 3.
      - **S4** · device · RF-089 (clear): line 8, «Limpiar cuadrícula» on a phone in landscape, with its dialog and every button visible; after «Limpiar», still on the details.
    - Boundaries:
      - **S5** · device · RF-097 E-049 E-050 E-051: line 2, sizes: iPad both orientations (nothing scrolls), 375-point phone with 4 and 6 periods across, phone in landscape with 8 periods across and rows that scroll: US2 criterion 3.
      - **S6** · device · RF-110 RF-112 E-066: line 5, iPad in portrait with an overtime: six header buttons fully visible; locked, «Desbloquear» fits; the 375-point phone toolbar has at most two lines and locking does not change them or move the grid, with and without an overtime (P-11, P-13).
    - Outside the rules: not applicable.
    - Odd data:
      - **S7** · device · RF-110: line 6, the iPad with 12 players and 8 periods, locked and with the hint showing: the whole grid still fits; on a phone scrolled so «Pantalla bloqueada» is out of view, «Desbloquear» and the greyed buttons make the locked state clear (P-10).
      - **S8** · device · RF-095 RF-098 RF-100: line 7, the device in dark mode: the grid, the row in red and the hint look the same as in light mode.
    - Sequences:
      - **S9** · device · RF-108 RF-110 E-060 E-061: line 6, locked: home screen and back, sleep and wake: still locked; rotate the iPad: still locked and a tap changes nothing; close from the switcher and reopen: unlocked.
    - Interruptions:
      - **S10** · device · RF-103 RF-105 RF-108: line 6, on iOS the header back button and the swipe-back, on Android the header back button, the Back button and the Back gesture: all blocked and showing the hint; the 2-second hold feels right and its progress is visible.
    - Mistakes:
      - **S11** · device · RF-107 RF-111 RF-105 E-062 E-064: line 4, VoiceOver and TalkBack on both platforms: Juan read with «no cumple la regla del tramo» and without it after the tap on his P4; locked, a tap on a cell reads the hint once; the «Desbloquear» action unlocks at once and a double tap does not; US4 criteria 6 and 9.
      - **S12** · device · RF-102 E-063 E-065 (added): with a question open (a sixth X), the question's dialog covers «Bloquear» and «Editar» and neither reacts; after answering, «Bloquear» locks.
  - Pending: **not done, waived by Fernando on 2026-12-04** (chat: «Olvidemos la prueba a mano para cerrar el spec 002»). No device check was run; `device-checklist.md` stays as a guide for a later check. What it covered is proved only by Jest and by the Maestro runs on simulators (iPhone 17, iPad Pro 11-inch, Android 17 emulator); colours, sizes on real screens, VoiceOver/TalkBack, sleep and the iOS back-button menu (SEC-002-02) are not checked on a real device. See `review.md`, "Device check (T020)".

- [x] **T021** · Full verification, Codex and Security review, `summary.md` and status "Closed"
  - Layer and files: `specs/002-match-screen-improvements/spec.md` (status "Closed"), `review.md`, `codex-review.md`, `summary.md`, `plan.md` ("Deviations" up to date).
  - Done when: `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` green with the spec "Closed" (every RF and E of spec 002 has a test), with the Stryker time and the CI time of the PR; every Maestro flow green on Release builds of both platforms, the spec 001 flows included (their texts changed in T007); T020 ticked and every `F-002-NN` fixed or accepted by Fernando as pending; Security has reviewed the branch (navigation blocked while locked and the deep link that is not, the `BackHandler` listener, the clear that deletes every mark, the accessible label that carries a child's name only on the device); Codex has reviewed it with `scripts/review.sh specs/002-match-screen-improvements`; no blocking finding; `summary.md` explains what was done, how and why with the real code, and what changes for the coach; Fernando accepts and merges the PR "002: match screen improvements".
  - Scenarios (5): closing task, no test code. The checks are commands and reads:
    - Happy path:
      - **S1** · check · none: `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` green with the spec "Closed"; `scripts/check-traceability.mjs` finds a test (a Jest name or a Maestro `name`) for every RF-089–RF-112 and E-034–E-066; Stryker at least 80 % and coverage of `src/domain/` at least 90 %.
      - **S2** · check · none: every Maestro flow, those of spec 001 included, passes on a Release build of both platforms.
    - Boundaries:
      - **S3** · check · none: the acceptance-criteria table in `summary.md` lists each criterion of US1–US4 with the test or device line that proves it (this document's coverage check is the starting point).
    - Outside the rules: not applicable.
    - Odd data: not applicable.
    - Sequences: not applicable.
    - Interruptions: not applicable.
    - Mistakes:
      - **S4** · check · none: Security reviews the lock's blocking of navigation (the `BackHandler` listener, `usePreventRemove`, and that `redirectSystemPath` already ignores any link that arrives while the app runs), the clear that deletes every mark, and the accessible label that carries a child's name only on the device.
      - **S5** · check · none: Codex's review quotes no explanation in `plan.md` or `summary.md` that differs from what was done; no `F-002-NN` is open that Fernando has not accepted.
  - Pending: nothing.

## Change of 2026-12-05 · Light red cell without its own border (RF-099)

Branch `002-light-red-without-border`, from `main` (medium change; `plan.md`, "Change of 2026-12-05"). Approved by Fernando, 2026-12-05 (chat, «Sí, apruebo»). Tasks T022–T023, done in this order. Rules for these tasks:

1. **Layers.** Only `src/ui/` changes: `src/ui/grid/row-colors.ts` and `src/ui/theme/warning-colors.ts`. No file changes in `src/domain/`, `src/state/`, `src/data/`, `src/i18n/` or `e2e/`. If a task seems to need one, the Implementer stops and asks.
2. **Mutation testing.** `src/domain/` does not change, so `verify.sh` runs no Stryker. But `tests/support/warning-reading.ts` changes, and the tests that use it run domain code through `buildMatchView`, so rule 1 of "Rules for every task" applies: after the T022 commit, `npx stryker run --incremental --incrementalFile reports/stryker-incremental.json --force` runs on its own, with no `ios/` or `android/` folder in the working copy, as in T006 and T007. Its result goes to `review.md`, and a survivor outside the 27 classified in spec 001 is a finding. T023 runs the full verification with mutation testing.
3. **Existing tests change with the spec (rule 11).** Each test that asserted the 2-point border is replaced, in the T022 commit, by a test of the new drawing that keeps its intent: the light red cell is still found by its own fill, still differs from its row and from the banner, and only the light red cells are light red. None is deleted without its replacement, and none is weakened. The new assertions are wider: they check the edges of every cell of the grid, not only of the light red ones. The old scenarios stay in their tasks, marked "Superseded on 2026-12-05 by T022".
4. **Size limits and formatting** as in "Rules for every task", rule 5; `npm run format` leaves the changed Markdown files as they are.

- [x] **T022** · UI: the light red cell keeps only its fill and the grid line of every cell; `LIGHT_RED_BORDER` removed (RF-099, RF-062, RF-095, E-043, E-046)
  - Layer and files: UI and docs.
    - Code: `src/ui/grid/row-colors.ts` (`cellStyle` returns `{ backgroundColor: cell.isLightRed ? LIGHT_RED : rowBackgroundColor, ...GRID_LINES }`, its doc comment and import), `src/ui/theme/warning-colors.ts` (`LIGHT_RED_BORDER` removed; the comment of `LIGHT_RED` says that its fill alone marks the cell, RF-099).
    - Tests, existing and updated (see below): `src/ui/grid/row-colors.test.ts`, `src/ui/grid/grid-cell.warnings.test.tsx`, `src/ui/grid/match-grid.red-row.test.tsx`, `src/ui/grid/match-grid.warnings.test.tsx`, `src/ui/grid/match-grid.lines.test.tsx`, `src/ui/grid/match-grid.lines.shading.test.tsx`, `src/ui/theme/warning-colors.test.ts` and `src/ui/theme/grid-colors.test.ts`.
    - Test helper: `tests/support/warning-reading.ts`: `borderedCells()` is replaced by `cellsOffGridLines()`, the labels of the cells whose flattened edges are not exactly the grid line (1 point right and bottom in `GRID_LINE`, 0 top and left); its header comment describes the light red cell without a border. A `tests/support/` change: rule 2 above.
    - Docs: `specs/002-match-screen-improvements/device-checklist.md`, section 3: the line "His P5 is recognisable as a light red cell by its dark red border, and looks the same as a light red cell in a row that is not red." becomes "His P5 is recognisable as a light red cell by its paler fill alone, with the same thin grey edges as the cells next to it and no dark red border; it looks the same as a light red cell in a row that is not red (RF-099, changed on 2026-12-05)."; a new line after it: "After tapping Juan's P4 (E-046), his P4 and P5 are light red in a row that is not red: they are easy to spot in a white row and in a grey row (note it if not)."
    - Not touched: `src/ui/grid/grid-cell.tsx` (it takes its colours from `cellStyle`), `player-column.tsx`, `column-header.tsx`, `src/domain/`, `src/state/`, `src/data/`, `src/i18n/es.json`, `e2e/`.
  - Done when:
    - every light red cell, in a red row and in any other row, has `backgroundColor: LIGHT_RED` and exactly the edges of every other cell: 1 point on the right and at the bottom in `GRID_LINE`, 0 on the top and the left (`GRID_LINES`); no cell of the grid has `borderWidth` 2 or a dark red edge (RF-099, RF-095);
    - the fill is still `LIGHT_RED`, different from `RED_ROW` and from `WARNING_BANNER`, and lighter than both (RF-099: three different reds);
    - in E-043 Juan's P5 is the only `LIGHT_RED` cell and his other cells are `RED_ROW`; in E-046 his P4 and P5 are `LIGHT_RED` in a row that is not red; in both, and in E-003, E-047 and a calm grid, `cellsOffGridLines()` is empty;
    - `warning-colors.ts` exports exactly `LIGHT_RED`, `RED_ROW` and `WARNING_BANNER`, and a test pins that `LIGHT_RED_BORDER` is gone (as T006 did for `RED`); no file of `src/` or `tests/` imports or uses `LIGHT_RED_BORDER`, except the one test in `warning-colors.test.ts` that checks it is not exported (review P-17); a search of `src/` and `tests/` for `borderedCells` and `#b91c1c` finds nothing;
    - the accepted figures of `plan.md` ("Colours", note of 2026-12-05) are pinned to two decimals (±0.01) in `grid-colors.test.ts`, in an `it.each` whose title says they are accepted values and not thresholds: `LIGHT_RED` against `RED_ROW` 1.55, against `ROW_BASE` 1.22 and against `ROW_SHADE` 1.11, and `GRID_LINE` on `LIGHT_RED` 2.08; each is above 1, so the two colours differ;
    - cell sizes do not change: `match-grid.lines.layout.test.tsx` and the layout tests of spec 001 pass unchanged;
    - `device-checklist.md` has the two lines above;
    - every test title that changes keeps its IDs (RF-099, RF-062, RF-095, RF-096, E-043, E-046, E-047, E-048); `node scripts/check-traceability.mjs` passes with the spec "Closed"; every file is under 250 lines; `verify.sh` is green;
    - after the commit, the Stryker run of rule 2, recorded in `review.md`.
  - Superseded scenarios, and what replaces each one (the old lines stay in their tasks, marked):
    - **T005 S2** (the four contrast rows of `LIGHT_RED_BORDER`): removed with the constant; replaced by the `it.each` of the accepted figures above.
    - **T005 S3** (the lowest required pair was `LIGHT_RED_BORDER` on `RED_ROW`): the lowest required pair is `UNLOCK_PROGRESS` on `UNLOCK_TRACK`, 5.41 against 3; the constructed pairs (4.49, 3.00) stay; the upper-case hex row uses `GRID_TEXT` on `RED_ROW`.
    - **T005 S6** (the list of warning colours): `RED_ROW`, `LIGHT_RED`, `WARNING_BANNER`; the check is the same.
    - **T005 S7** (the border darker than the three fills): replaced by `LIGHT_RED` lighter than `RED_ROW` and than `WARNING_BANNER`, and the pinned 1.55:1; the three colours stay different.
    - **T006 S1 and S5** (P5 in E-043, and P4 and P5 in E-046, with the 2-point border): those cells are `LIGHT_RED` with `GRID_LINES`.
    - **T006 S6** (exactly the light red cells have the border): no cell of the grid has edges other than the grid line, and none has `borderWidth` 2, in E-043 and in E-046, while `lightRedCells()` still finds exactly one and two cells.
    - **T006 S11** (`cellStyle` of a light red cell has `borderWidth` 2 and `LIGHT_RED_BORDER`): `cellStyle` of a light red cell deep-equals `{ backgroundColor: LIGHT_RED, ...GRID_LINES }` in every row background, and a light red cell and its neighbour differ only in `backgroundColor`.
    - **T008 S1** (a light red cell has its 2-point border instead of the line): every cell, the light red cells of E-002 included, has the 1-point line and nothing on the top and left.
    - **T008 S3 and S4** (`LIGHT_RED_BORDER` among the colours a calm grid never shows): the colour no longer exists; the walk checks `RED_ROW`, `LIGHT_RED` and `WARNING_BANNER`, and `cellsOffGridLines()` is empty.
    - **T020 line 3 and S2** (P5 recognised by its border): `device-checklist.md`, section 3, as above; the device test is in T023.
  - Existing tests updated here (old title → new; same IDs, same intent):
    - `src/ui/grid/row-colors.test.ts`: "RF-099: a light red cell (%s) in a row of %s has LIGHT_RED, borderWidth 2 and LIGHT_RED_BORDER, never the row's colour" → "RF-099 RF-095: a light red cell (%s) in a row of %s has LIGHT_RED and exactly the grid lines of every cell, never the row's colour and no border of its own"; "RF-098 RF-099: a %s cell that is not light red takes the row background %s and has no 2-point dark red border" → the row background and exactly `GRID_LINES`; one new test: "RF-099: a light red cell and the cell next to it differ only in backgroundColor".
    - `src/ui/grid/grid-cell.warnings.test.tsx`: the two `it.each` over `ROW_BASE`, `ROW_SHADE` and `RED_ROW` assert `LIGHT_RED` (or the row background) and edges equal to `GRID_LINES` instead of `{ width: 2, colour: LIGHT_RED_BORDER }`; header comment.
    - `src/ui/grid/match-grid.red-row.test.tsx`: in the E-043, E-046 and E-048 tests `borderedCells()` becomes `cellsOffGridLines()`, expected `[]`, and the titles say "with the grid lines" instead of "with the 2-point border"; the `it.each` "exactly the light red cells have the 2-point border" becomes "RF-099 %s: no cell has a border of its own: every cell, the %i light red ones included, has the grid lines, and none has borderWidth 2"; header comment.
    - `src/ui/grid/match-grid.warnings.test.tsx`: the E-003 test and the calm-grid test use `cellsOffGridLines()`, expected `[]`.
    - `src/ui/grid/match-grid.lines.test.tsx`: `LIGHT_RED_EDGES` is removed and every cell of E-007 and E-002, the light red ones included, passes `expectLines`; the title says "a light red cell included"; the walk list drops `LIGHT_RED_BORDER`; header comment.
    - `src/ui/grid/match-grid.lines.shading.test.tsx`: E-047 uses `cellsOffGridLines()`, expected `[]`.
    - `src/ui/theme/warning-colors.test.ts`: the hex and red-channel table, the exports list and the values table drop `LIGHT_RED_BORDER`; new test "RF-099: LIGHT_RED_BORDER, the border of a light red cell, is gone: the fill alone marks the cell"; header comment.
    - `src/ui/theme/grid-colors.test.ts`: `WARNINGS` drops `LIGHT_RED_BORDER`; the four `LIGHT_RED_BORDER` rows become the `it.each` of the accepted figures; the lowest-pair test and the upper-case row as in T005 S3 above; "the three reds" test keeps three different colours and `LIGHT_RED` lighter than `RED_ROW`, and adds lighter than `WARNING_BANNER`, instead of the border being darker.
  - Scenarios (20): written by the Test designer in phase 5 on 2026-12-05, from this "Done when" and the list of superseded scenarios; each superseded scenario has its replacement below. Edges are read flattened (`StyleSheet.flatten`) as `match-grid.lines.test.tsx` reads them: 1 point right and bottom in `GRID_LINE`, 0 top and left (`GRID_LINES`). `cellsOffGridLines()` lists the cells that do not have exactly those edges, so a light red cell with a border of its own (any width, any colour) is listed. Interruptions do not apply (the colours are pure and nothing is saved).
    - Happy path:
      - **S1** · unit · RF-099 RF-095: `cellStyle` of a light red cell, for an empty, a starter and a sub cell over `ROW_BASE`, `ROW_SHADE` and `RED_ROW`, deep-equals `{ backgroundColor: LIGHT_RED, ...GRID_LINES }` (replaces T006 S11, light red half).
      - **S2** · unit · RF-098 RF-099 RF-095: `cellStyle` of a cell that is not light red, same nine combinations, deep-equals `{ backgroundColor: <the row's>, ...GRID_LINES }`.
      - **S3** · unit · RF-099: a light red cell and the cell next to it in the same row (same row background) differ only in `backgroundColor`: the flattened styles are equal once it is removed from both.
      - **S4** · component · RF-099 RF-062: a `GridCell` with `isLightRed` has `LIGHT_RED` and exactly the grid-line edges over `ROW_BASE`, `ROW_SHADE` and `RED_ROW`; one without it has the row's background and the same edges.
      - **S5** · component · RF-098 RF-099 E-043: Juan's P5 is the only `LIGHT_RED` cell, with `GRID_LINES`; his P1–P4 and P6 are `RED_ROW`; `cellsOffGridLines()` is empty (replaces T006 S1) and `redCells()` still excludes the light red cell.
      - **S6** · component · RF-098 RF-099 E-046: after the tap, no row is red, his P4 and P5 are `LIGHT_RED` with `GRID_LINES` and `cellsOffGridLines()` is empty (replaces T006 S5).
      - **S7** · component · RF-063 RF-099 E-003: Juan is in red, his P5 is light red and `cellsOffGridLines()` is empty.
      - **S8** · component · RF-095 E-047: every cell of E-007 and of E-002, the two light red cells of E-002 included, passes `expectLines` (replaces T008 S1, light red half); the title says "a light red cell included".
    - Boundaries:
      - **S9** · component · RF-099 E-046 / E-043: exactly 2 / 1 cells are light red; `cellsOffGridLines()` is empty and no cell of the grid has `borderWidth` 2 (replaces T006 S6).
      - **S10** · component · RF-098 RF-099 E-048: Juan's P6 and overtime cells are `RED_ROW`, his P5 is `LIGHT_RED`, `cellsOffGridLines()` is empty, and the headers of P6 and the overtime have no mark.
      - **S11** · component · RF-095 RF-099: in a second (grey, `ROW_SHADE`) row, light red cells have `LIGHT_RED` and exactly the grid lines, both in a grid that has a red row there and after a rerender to a calm grid (the sequence of the shading test), while the row in red's other cells are `RED_ROW`.
      - **S12** · unit · RF-099: the accepted figures, in an `it.each` whose title says they are accepted values and not thresholds, within ±0.01: `LIGHT_RED` against `RED_ROW` 1.55, against `ROW_BASE` 1.22 and against `ROW_SHADE` 1.11, and `GRID_LINE` on `LIGHT_RED` 2.08; each ratio is above 1 (replaces T005 S2).
      - **S13** · unit · RF-100: the lowest required pair is `UNLOCK_PROGRESS` on `UNLOCK_TRACK`, 5.41 against 3 (replaces T005 S3, first half); the constructed 4.49 and 3.00 pairs and the upper-case hex row (`GRID_TEXT` on `RED_ROW`) stay.
    - Outside the rules:
      - **S14** · component · RF-061 RF-087: a calm grid and E-007 (no light red cell, no row in red) have `lightRedCells()` and `cellsOffGridLines()` empty (replaces T008 S3, `LIGHT_RED_BORDER` half).
      - **S15** · component · RF-095 RF-096: the tree walk of a calm grid finds none of `RED_ROW`, `LIGHT_RED` and `WARNING_BANNER` on any node, and the walk still sees `ROW_BASE` (replaces T008 S4).
    - Odd data:
      - **S16** · unit · RF-099 RF-062: a light red circled X (a sub cell) has the same style as a light red empty cell: the flag, not the state, decides (inside S1).
    - Sequences:
      - **S17** · component · RF-060 RF-099: one `GridCell` rerendered with the flag false, true, false: the edges are the grid lines each time and only the background changes between `ROW_BASE`/`RED_ROW` and `LIGHT_RED`.
    - The three reds and the removed constant:
      - **S18** · unit · RF-099 RF-096 RF-098: `warning-colors.ts` exports exactly `LIGHT_RED`, `RED_ROW` and `WARNING_BANNER`, each a `#rrggbb` with the red channel the strongest, with the values of `plan.md`; `RED_ROW`, `LIGHT_RED` and `WARNING_BANNER` are three different colours (replaces T005 S6, list of warning colours).
      - **S19** · unit · RF-099: `LIGHT_RED_BORDER` is gone: `warning` has no property of that name ("the fill alone marks the cell"); `LIGHT_RED` is lighter (relative luminance) than `RED_ROW` and than `WARNING_BANNER` (replaces T005 S7, border half).
    - Checks without test code:
      - **S20** · check · RF-099: a search of `src/` and `tests/` for `borderedCells` and `#b91c1c` finds nothing, and for `LIGHT_RED_BORDER` only the test of S19; `node scripts/check-traceability.mjs` passes; the two lines of `device-checklist.md`; the layout tests of spec 001 and `match-grid.lines.layout.test.tsx` pass unchanged.
  - Pending: nothing. Fernando accepted the white and grey rows on 2026-12-05 (`#fee2e2` kept; the device test of T023 judges it).

- [x] **T023** · Close of the change of 2026-12-05: verification, Codex review, device test, `summary.md` and PR
  - Layer and files: `specs/002-match-screen-improvements/review.md` (section "Change of 2026-12-05": the phase 4 review, the Stryker run of T022, the verification output, the Codex findings and the device test), `codex-review-2.md` (new: the second Codex run of the original close, moved unchanged from `codex-review.md`), `codex-review.md` (as `scripts/review.sh` writes it for this change), `summary.md` (new section "Change of 2026-12-05", and a dated note on the US3 bullet and on the `LIGHT_RED_BORDER` mention of "How"), `spec.md` (the approval of this change, P-16), `plan.md` (the approval line and "Deviations"), `tasks.md`. The spec stays "Closed".
  - Done when:
    - Fernando's approval of this change (phase 4) is recorded, dated and with his words, in `spec.md` (a sentence added to the "Change history" row of 2026-12-05) and in `plan.md` (the header line "Change of 2026-12-05", the "Approval" bullet of that section and the "Approved by" cell of its "Deviations" row), in the commit `002: approval of the change of 2026-12-05 recorded`, before T022 starts (review P-16);
    - before `scripts/review.sh` runs, the current `codex-review.md` (the second Codex run of the original close, commit `8cecf68`) is moved unchanged to `codex-review-2.md` with `git mv`, following `codex-review-1.md` (the first run); the line of `review.md` that says "the second run is in `codex-review.md`" gets a dated note pointing to `codex-review-2.md`; the new run is then written to `codex-review.md` (review P-19);
    - `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` is green with the spec "Closed" (every RF and E of spec 002 still has a test), Stryker at least 80 % with only the 27 survivors classified in spec 001, and its output is in `review.md`;
    - Codex has reviewed the branch with `scripts/review.sh specs/002-match-screen-improvements`, with no blocking finding, and its findings are in `review.md`;
    - `review.md` says why Security does not audit (no dependency, data, navigation or configuration touched) and why Maestro does not run (no flow asserts a colour or a border, and no flow changes);
    - the device test: Fernando checks section 3 of `device-checklist.md` (E-043 and E-046) on the iPad and, if he can, on an Android phone, on a Release build; the result, with device, system version and build, is in `review.md`; a line that fails is a finding `F-002-NN` that Fernando decides;
    - `summary.md` explains what was done, how and why with the real code, and what changes for the coach; Codex checks that it matches;
    - Fernando accepts the result and merges the PR with a merge commit.
  - Scenarios: closing task, no test code; the checks are the commands, the review and the device test above.
  - Pending: nothing.

**Checkpoint of the change:** in a 6-period match where Juan has X in P1–P4 and P6, his row is red and his P5 is a paler pink with the same thin grey edges as every other cell; after tapping his P4, his P4 and P5 are pale pink in a row that is not red; no cell of the grid has a dark red border, and nothing else of the grid has changed.
