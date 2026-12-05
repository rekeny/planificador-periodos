# Review · 002 Match screen improvements

## Pre-implementation analysis (phase 4)

First pass on 2026-12-03 at commit `b71e5e5` (branch `002-match-screen-improvements`, `plan.md`, `tasks.md` and ADR-008 not yet committed), by the reviewer subagent with a clean context. Inputs: `spec.md` (Clarified), `plan.md` and `tasks.md` (Draft), ADR-008 (Proposed), ADR-004, `AGENTS.md`, `docs/constitution.md`, `docs/architecture.md`, `.agents/roles/reviewer.md`, the format of `specs/001-planificador-v1/review.md`, `scripts/check-traceability.mjs`, and the real code the plan makes claims about: `src/ui/grid/` (`match-grid.tsx`, `grid-cell.tsx`, `player-column.tsx`, `grid-toolbar.tsx`), `src/state/` (`match-session-store.ts`, `match-session-commit.ts`), `src/domain/undo.ts` and `grid.ts`, `src/ui/theme/warning-colors.ts`, `src/app/matches/[matchId]/index.tsx` and `edit.tsx`, `e2e/`, `tests/support/`, and `node_modules/expo-router` 58 (`usePreventRemove`, `useBackButton.native.js`, `useInvalidPreventRemoveError.js`).

| #    | Finding                                                                                                      | Severity  | Status |
| ---- | ------------------------------------------------------------------------------------------------------------ | --------- | ------ |
| P-01 | T104 removes `RED` while existing tests and `player-column.tsx` still use it: the commit would be red        | Important | Open   |
| P-02 | Plan decisions that add or change behaviour (Pending 3, 4, 5) are not written back into the spec             | Important | Open   |
| P-03 | `match-grid.tsx` is at 231 lines and `MatchGrid` at about 55: the planned changes pass the ESLint limits     | Important | Open   |
| P-04 | RF-062 (the look of the light red cell) changes but is not in "Changes to spec 001" or T102                  | Minor     | Open   |
| P-05 | A greyed «Deshacer» with no history is a disabled `Pressable`: it shows no hint (RF-105)                     | Minor     | Open   |
| P-06 | The hint uses `accessibilityLiveRegion`, which is Android only: VoiceOver does not announce it               | Minor     | Open   |
| P-07 | T104 exports colours the plan places in component files; the banner's `#fecaca` is a literal, not importable | Minor     | Open   |
| P-08 | T112 is likely over three hours and leaves a branch state that locks but cannot unlock until T114            | Minor     | Open   |
| P-09 | Android Back with `canGoBack()` false is not blocked; the plan says "every way of leaving"                   | Minor     | Open   |
| P-10 | «Pantalla bloqueada» sits inside the vertical `ScrollView`, so it scrolls out of view                        | Minor     | Open   |
| P-11 | The toolbar width on a 375-point phone with four buttons has no estimate (only the header has one)           | Minor     | Open   |
| P-12 | Spec approval and the ADR-004 counter: bookkeeping to do before and in T101                                  | Minor     | Open   |

### P-01 · T104 breaks the build and the tests

`src/ui/theme/warning-colors.ts` exports `RED = "#b91c1c"`, the colour of the player's name. T104 replaces it with `RED_ROW = "#fca5a5"` and only renames the import in `player-column.tsx`. But `src/ui/grid/player-column.warnings.test.tsx` imports `RED` and asserts the name's `color` equals it (lines 10, 22, 69, 70); the task lists that file under T105, not T104. So after T104 the typecheck fails and the tests fail, and the name would be drawn in the pale pink `#fca5a5` on white (1.9:1) until T105. "Every task: green verification and one commit" is broken.

Fix: T104 only adds the new constants (`RED_ROW`, `LIGHT_RED_BORDER`, the new `LIGHT_RED` value) and keeps `RED` until T105, which removes it together with `player-column.tsx` and its test; or move the `player-column.tsx` change and `player-column.warnings.test.tsx` into T104. Also, T104 changes `LIGHT_RED` to `#fee2e2`: `grid-cell.warnings.test.tsx` reads the constant, so it stays green, but `tests/e2e/us4-journeys.test.ts` and the Maestro flows must not hold the hex value (they do not, from the search).

### P-02 · Plan decisions that belong in the spec

Rule 6 of `AGENTS.md` and P-03 of spec 001: whatever is not in the spec is asked, answered and recorded in the spec. Three of the five "Pending" questions of `plan.md` change what the spec says:

- **Pending 3** (where the coach ends up after the clear): the spec does not say. The answer becomes a requirement line or a clarification (for example D79) and RF-089 or US1 gets a criterion, and E-034 or a new example says "the details screen stays open, with the button inactive".
- **Pending 4** (cell tint): the alternative "the cell keeps `#fecaca` and only gets the border" **contradicts RF-099**, which says the tint of the light red cell "differs from the row's and from the warning banner's". If Fernando chooses it, RF-099 and D63 must change first (or the banner changes colour instead). The recommended option follows RF-099.
- **Pending 5** (header spacing 12/8 to 8/4): the spec's "Out" list says "spacing outside the grid". The recommended option is a small scope change; it needs a dated clarification in the spec (and RF-110 or "Scope" updated), not only a line in the plan.

Fix: after Fernando answers, record each answer as D79–D81 in "Clarifications" and "Change history" of `spec.md` before approval, then update plan and tasks.

### P-03 · File and function size limits

`src/ui/grid/match-grid.tsx` is 231 lines and `MatchGrid` (lines 171–226) is about 55 lines; the limits are 250 lines per file and 60 per function (`docs/architecture.md`, "Conventions"). T105 (row background to every cell), T107 (corner and header look), T112 (`locked`, `onLockedPress`, the corner text) and T113 (wrapper) all add to this file, and no task extracts anything. Rule 5 of `tasks.md` only mentions `MatchScreen`. `match-session-call-up.ts` (230 lines) also gets three guard lines and stays under 250, but with little room; `grid-cell.tsx` gets a second render path (locked, border, light red) and its component function grows.

Fix: add to T105 or T107 an extraction (for example `Rows`, `HeaderRow` and a new `GridCorner` into `grid-rows.tsx`) and say so in the task's files, so the Implementer is not forced to break the lint rule in the middle of a task.

### P-04 · RF-062 changes and is not listed

RF-099 and the plan change the fill of the light red cell from `#fecaca` to `#fee2e2` and add a 2-point border to every light red cell, in every row. That changes the look defined by RF-062 of spec 001, but "Changes to spec 001" and T102 list RF-063, RF-064, RF-061, RF-006, RF-072, RF-057, RF-076 and RF-087 only. Add RF-062 (and its dated note in T102, plus "Change history" of spec 001 saying nine notes). Also, a fill of `#fee2e2` on white is about 1.2:1, so the border is the only reliable marker of a light red cell; keep the 2-point border non-negotiable in T105 and T118.

### P-05 · «Deshacer» inactive shows no hint

`grid-toolbar.tsx` draws «Deshacer» with `disabled={!props.canUndo}`, which makes the `Pressable` itself disabled. With no history, locked, a press on it reaches nothing, so no hint appears, while RF-105 says a tap on a blocked control shows it. T112 ("«Deshacer» was already inactive and stays greyed") and T113 ("each of the five greyed buttons shows it") do not say which wins. Fix: state in T112 that while locked every blocked button stays pressable whatever its normal disabled state, and add the scenario (locked, no history, press «Deshacer», hint shown).

### P-06 · The hint and screen readers on iOS

The plan gives the hint `accessibilityLiveRegion="polite"`, which React Native supports on Android only. On iOS a VoiceOver user who taps a blocked cell gets no feedback at all. React Native's own `AccessibilityInfo.announceForAccessibility(t("grid.lockedHint"))` in `show()` covers iOS without a dependency. Add it to T113 and to the VoiceOver line of T118.

### P-07 · Colour constants

T104 exports `HINT_BACKGROUND`, `UNLOCK_PROGRESS`, `UNLOCK_TRACK` and `LOCKED_TEXT` from `grid-colors.ts`, while the "Colours" table of `plan.md` puts the hint and the progress colours in `lock-hint.tsx` and `unlock-control.tsx` and calls the grey "existing". Align them (the tasks' version is better: all colours in one file). Also the banner's `#fecaca` is a literal in `rule-impossible-banner.tsx`, so T104's test "three different reds" cannot import it; export it as a constant from `warning-colors.ts` (and use it in the banner) so the test and the banner cannot drift. I checked the contrast ratios `LIGHT_RED_BORDER` on `RED_ROW` (3.41:1) and `GRID_TEXT` on `RED_ROW` (9.35:1) by hand with the WCAG formula and they are right.

### P-08 · Size and order of T112

T112 touches about ten production files (`grid-toolbar`, `match-body-actions`, `match-header-buttons`, `use-match-actions`, `grid-cell`, `match-grid`, `use-match-lock`, `index.tsx`, `es.json`), three new test files and `tests/support/call-up-screen.ts` (a full Stryker run). That is likely over the three-hour limit (P-11 and P-27 of spec 001 are the precedent). It also leaves a commit where the screen can be locked and the UI has no way to unlock until T114 (the plan accepts it: "the tests here unlock through the store"). Suggest: T112a the controls and cells blocked and greyed (store-driven), T112b «Bloquear» and the corner text; or move T114 (`UnlockControl`) before the hint T113. Not blocking: the branch is not released before T119.

### P-09 · Android Back when there is nothing to go back to

`node_modules/expo-router/build/fork/useBackButton.native.js` handles `hardwareBackPress` by dispatching `goBack` only when `navigation.canGoBack()`; otherwise it returns `false` and the system closes the app. `usePreventRemove` therefore blocks Back as the plan says, but only while the match screen is not the root of the stack. A cold start always opens the list of teams (RF-073), so this cannot happen in normal use; a deep link (`+native-intent.ts`) could. Record it in "Risks" next to the deep-link row, and decide in T115 whether the `BackHandler` fallback (which returns `true` always while locked) is preferable from the start: it is also what makes the hint appear on Android with certainty. The iOS part (`preventNativeDismiss`) cannot be proved in Jest and stays on T117 and T118. No `headerBackButtonMenuEnabled` is set in `src/` (checked), so `useInvalidPreventRemoveError` will not fire.

### P-10 · The lock indicator scrolls

`match-grid.tsx` draws the corner above the player column as an empty `View` inside the vertical `ScrollView` (lines 194–199). The plan puts «Pantalla bloqueada» there, so on a phone in landscape, or with 12 players on a phone, it scrolls out of view. The plan already says the greyed buttons and «Desbloquear» show the state too, and «Desbloquear» is in the header or the toolbar, always visible, so RF-102 holds. Only say it explicitly in T112's "Done when" so no one expects the corner text to be always visible. The corner is 100 × 44 points; two lines of 12-point bold fit.

### P-11 · Toolbar width on a phone

The plan estimates the header (tablet and phone in landscape) but not the toolbar of a 375-point phone in portrait, which holds «Deshacer», «Bloquear», «Añadir prórroga» and «Quitar prórroga» (and «Desbloquear» in the place of «Bloquear»). By the plan's own letter width it wraps to two lines, as it already does today with three buttons (D59). T112's test "the grid container keeps its measured height" is configuration only in Jest. Add the estimate to "Interface" and put the phone toolbar in T118 line 5, so that a third line, which would take height from the grid, is caught.

### P-12 · Bookkeeping

- The spec is "Clarified"; phase 4 ends with "Approved by" and the date in `spec.md` and `plan.md` (a `002: approval recorded` commit), before T101 sets the spec "In progress".
- ADR-004's counter line (RF-111, E-065, D78) must be updated in T101 **whatever Fernando decides about task IDs** (as on 2026-11-18). T101's last sentence, "decision 3 of ADR-008 is removed, the task-ID line is not added", should say that the counter is still updated.
- `.agents/templates/review.md` and the ADR template were not changed; nothing to do.

## Comments on the five open points

1. **One branch and one PR.** Acceptable. ADR-004 asks for deliveries and a documentation-only PR only when the plan splits a spec, and this spec has 23 requirements and 19 tasks. The cost is that US3 (P1) reaches `main` only with everything; the benefit is one device check. One thing to keep: T102 edits the Closed spec 001 in the same PR; it follows `AGENTS.md` (a medium change that keeps "Closed", with a "Change history" row).
2. **Task IDs.** Following ADR-004 (renumber T001–T019, ADR-008 only for the glossary and the colour file) is the smaller change: no reversal of an Accepted ADR, no edit of the planner role and the tasks template, a smaller T101. Costs to know: commits like `T001: …` and `T002: …` (tasks with no RF) and `git log` lines such as `T012 RF-098: …` are ambiguous with spec 001's tasks; the RF/E ID, which is global, mostly disambiguates, and `check-traceability.mjs` does not read task IDs (it reads only the IDs on ticked task lines). Mechanical work: `plan.md` and `tasks.md` have T101–T119 in many places; references to spec 001's tasks (T019, T064, T065, T096, T098) must stay "of spec 001". If kept, ADR-008 loses decision 3 and its "Discarded alternatives" entry and the filename `ADR-008-spec-002-glossary-and-task-ids.md` should change.
3. **Stay on the details screen after the clear.** Recommended option is consistent with the format change (D50) and keeps unsaved text. It needs to be recorded in the spec (P-02). The details screen is a modal over the match screen (`src/app/_layout.tsx`), so "go back to the grid" is one tap away.
4. **Three reds.** Recommended option follows RF-099. The alternative contradicts it (P-02). Note the light red cell becomes paler than the row it sits in (`#fee2e2` against `#fca5a5`): it reads as a "hole" in the row and is recognised by its 2-point border, which is why P-04 asks to keep the border mandatory.
5. **Tighter header spacing.** Reasonable and measured on paper only; it touches the spec's "Out" list (P-02). Record the answer in the spec. The 44-point touch height is not affected by horizontal padding.

## Checks with no finding

- **Coverage.** Every RF-089–RF-111 and every E-034–E-065 is on at least one task line (header IDs) and in a "Done when": RF-089–RF-094 in T108–T110; RF-095–RF-097 in T107 (RF-096 also T104); RF-098–RF-101 and RF-111 in T103–T106; RF-102–RF-110 in T111–T115; examples as the tasks list them. `check-traceability.mjs` reads only the IDs on the ticked task line and requires each in a test name (Maestro `name` counts), and every ID on T116–T118 also appears in an earlier task, so a ticked T118 does not leave an untested ID. T101 and T102 carry no IDs, so ticking them needs nothing.
- **Traceability script and spec 001.** T102 appends notes to spec 001 lines that mention RF-098…: `definedIds` reads only `- **RF-NNN**` at the start of a line and `| E-NNN |` table rows, so no ID is defined twice, and spec 001 stays Closed with all its IDs still tested.
- **Layers and rules.** `clearMarks` and `hasAnyMark` in `src/domain/` (principle 16); `canClearGrid` and the lock in `src/state/` (no `react-native` import); `rowBackground` only reads a flag; `usePreventRemove` from `expo-router` in `src/ui/` (other `src/ui` files already import `expo-router`). Texts: the eleven keys of the spec table, in the tasks that use them; no new text found.
- **Constitution.** Principles 1, 2 and 4 hold: the lock is memory only, the clear needs confirmation and is saved at once, undo of a clear restores X last so no period goes above 5 X (`undoLast` in `src/domain/undo.ts` already does it, and T108 has the property).
- **Plan claims against the code.** `commitMarkChange` does read-then-write, one transaction and one history entry, so reusing it for the clear is sound; `cellChanges(before, after)` covers cells of overtimes; `usePreventRemove` exists in the installed `expo-router` 58 and the Android Back path is as the plan says (see P-09); `src/app/+native-intent.ts` exists, so the deep-link point is real and guarding the store is the right place; the spec 001 whole-session property and the `tests/support/` files named in T109 and T111 exist. `GridCell` already consumes a long press on every cell and only opens the menu on a marked one, so "long press on any cell shows the hint when locked" needs only the guard the plan describes.
- **No new dependency.** `Animated`, `Pressable`, accessibility actions and `BackHandler` are React Native; no security review needed beyond T119. The plan reads the Expo SDK 58 docs as `AGENTS.md` asks.
- **Level.** Large, with the spec in `specs/002-…`; touching `src/domain/` is covered. No reclassification.
- **Existing tests.** The old legend text is read through `es.json` keys in `tests/support/us4-flow.ts`, `tests/app/match-screen.warnings.test.tsx` and `tests/e2e/us5-menu.test.ts`, so they follow the new text by themselves; T106 lists the literals in `e2e/us4-warnings.yaml`, `e2e/us5-subs.yaml`, `tests/support/warning-reading.ts` and `tests/support/call-up-screen.ts`.
- **Tests green on first run (T103).** Same precedent as T019 of spec 001, with the reason recorded; accepted.
- **Open `[DOUBT]`.** None in the spec. The Pending items of the plan are the open points above.

## Verdict

No blocking finding. The spec, plan and tasks are consistent and the coverage is complete. P-01, P-02 and P-03 should be fixed before approval (they change tasks or the spec); the minor findings can be fixed with them or recorded as accepted. After that, phase 4 can be approved and the approval recorded in `spec.md` and `plan.md`.

## Re-check (2026-12-03, commit `b6260a8`)

By the reviewer subagent, with a clean context. Inputs: `spec.md`, `plan.md` ("Review fixes"), `tasks.md` (now T001–T021), `docs/decisions/ADR-008-spec-002-glossary.md`, ADR-004, and the code the fixes mention (`match-grid.tsx`, `match-grid.source.test.ts`, `player-column.warnings.test.tsx`, `useBackButton.native.js`). The findings above quote the old task numbers; the mapping is in `plan.md`, "Review fixes" (old T103→T003, T104→T005, T105→T006, T106→T007, T107→T008, T108–T110→T009–T011, T111→T012, T112→T014/T015, T113→T016, T114→T013, T115→T017, T116–T119→T018–T021; T004 is new).

| #    | Status | Evidence                                                                                                                                                                                                                                                                                  |
| ---- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P-01 | Fixed  | T005 only adds constants and keeps `RED`; T006 removes `RED` in the same commit as its last user (`player-column.tsx`) and `player-column.warnings.test.tsx`, and "no file imports `RED`" is in its "Done when".                                                                          |
| P-02 | Fixed  | D79–D81 are in the spec (Doubts, Clarifications, Change history), D79 is in RF-089 and E-034, RF-112 and E-066 are new, and the "Out" list now reads "outside the grid and outside the match screen header". RF-110 has its criterion again (line 157).                                   |
| P-03 | Fixed  | New T004 splits `Rows`, `HeaderRow`, `GridCorner` into `grid-rows.tsx` first (`match-grid.tsx` under 180 lines, `MatchGrid` under 45); `cellStyle` keeps `grid-cell.tsx` to one render path; T004 covers `match-grid.source.test.ts`, which reads `match-grid.tsx` (I checked it exists). |
| P-04 | Fixed  | RF-062 is in the spec's "Changes to spec 001" and in T002 (nine notes, Change history row); the border is mandatory in T006 and checked in T020.                                                                                                                                          |
| P-05 | Fixed  | T015 keeps every blocked button pressable whatever its normal state, with the scenario "locked, no history, «Deshacer»"; T016 repeats it.                                                                                                                                                 |
| P-06 | Fixed  | T016 calls `AccessibilityInfo.announceForAccessibility`, no live region; T020 line 4 checks it.                                                                                                                                                                                           |
| P-07 | Fixed  | T005 exports every colour from the two theme files and adds `WARNING_BANNER`, imported by `rule-impossible-banner.tsx`; the plan's colour table has `WARNING_BANNER`.                                                                                                                     |
| P-08 | Fixed  | Split into T013 (`UnlockControl`, on its own), T014 («Bloquear», «Desbloquear», header) and T015 (blocked controls); no commit can lock without a way to unlock.                                                                                                                          |
| P-09 | Fixed  | T017 makes the `BackHandler` listener (in `useFocusEffect`, returns `true` while locked) part of the design, with a test where the match screen is the only route. React Native calls the last listener first, so it runs before the router's: correct.                                   |
| P-10 | Fixed  | Decided in the plan ("The grid") and stated in T014's "Done when" with a comment in `GridCorner`; T020 line 6 checks it on a phone.                                                                                                                                                       |
| P-11 | Fixed  | The plan has the toolbar estimate; T020 line 5 checks the 375-point phone. See P-13 for a remaining detail.                                                                                                                                                                               |
| P-12 | Fixed  | The tasks file and the plan describe the "002: approval recorded" commit before T001; T001 updates ADR-004's counter (RF-112, E-066, D81; next RF-113, E-067) with task IDs per spec. `spec.md` still says "Clarified" and "Approved by —", as expected until that commit.                |

**RF-112 and E-066 coverage.** RF-112 is in US4's requirement list; E-066 is a table row with RF-112. Both are on T014's line and in its "Done when" (header padding 8 and gap 4, six buttons at 768 × 1024 with an overtime, `numberOfLines={1}`, configuration only) and on T020's line (iPad check, line 5). The tests will carry both IDs in their names, so `check-traceability.mjs` is satisfied. RF-110's criterion is back on RF-110, which T014, T015, T016 and T017 list. Every RF-089–RF-112 and E-034–E-066 is on a task line; I found none uncovered.

**Consistency, spec ↔ plan ↔ tasks ↔ ADR-008 ↔ ADR-004.** ADR-008 is now glossary and colour file only, with the global-IDs idea listed as discarded and its file renamed; the plan and T001 point to the new filename; the glossary rows match rule 7 of `tasks.md`; T001 and the plan agree on the ADR-004 counter; `tasks.md`, the plan and the spec no longer contain `T1xx` or "19 tasks" (checked); the plan's "Pending" is closed and its "Decisions of 2026-12-03" matches the spec's D79–D81. ADR-008 is still "Proposed" and "Decided by —": T001 accepts it, as designed. No contradiction found.

### New findings (re-check)

| #    | Finding                                                                                                             | Severity | Status |
| ---- | ------------------------------------------------------------------------------------------------------------------- | -------- | ------ |
| P-13 | On a 375-point phone the locked toolbar (373 points) may wrap to a second line that the unlocked one (348) does not | Minor    | Fixed  |
| P-14 | T001's ADR-008 line says "Fernando's approval of phase 4 quoted" while the approval commit is outside the task list | Minor    | Fixed  |

**P-13.** The plan's own estimate: without an overtime the toolbar is about 348 points unlocked and about 373 locked («Desbloquear» is three letters longer than «Bloquear»), on a 375-point screen with 2 points to spare, and "may wrap to two". On a 360-point Android phone it certainly wraps. That adds a line of height only while locked, which makes the grid shorter, against RF-110 ("the lock adds no height") and against T014's test (grid container height the same locked and unlocked), which cannot see it because Jest has no layout. Fix: reserve the same width for «Bloquear» and «Desbloquear» (a shared `minWidth` or the same fixed slot), or say in T014 and in RF-110's reading that the toolbar of a phone may take a second line while locked and check the grid's height budget (RF-079 only asks the periods to fit across), and keep the T020 line.

**P-14.** Not a defect of the plan: T001 quotes "Fernando's approval of phase 4" and the "002: approval recorded" commit happens before T001, so T001 can quote it. Only make sure that the approval commit also sets the status "Approved" in `spec.md` and, in T001, "In progress", as the tasks say, and that the commit message follows the `002: …` format of `AGENTS.md`. No change to the documents needed unless the orchestrator prefers it explicit in T001.

### Verdict (re-check)

All twelve findings are fixed, RF-112 and E-066 are covered, and I found no contradiction between spec, plan, tasks, ADR-008 and ADR-004. There is no blocking or important finding open. P-13 and P-14 are minor and can be fixed in the plan or accepted. Phase 4 can be approved: record the approval in `spec.md` and `plan.md` with the "002: approval recorded" commit, then start T001.

**Approval, 2026-12-03.** Fernando approved the spec and the plan in the chat («Sí, apruebo»), with P-13 fixed as proposed: «Bloquear» and «Desbloquear» share one slot with the same minimum width (plan.md "Review fixes", T014, T020). P-14 is closed by the commit "002: approval recorded", which sets the spec and the plan to "Approved"; T001 sets the spec to "In progress".

## Findings of the phase 6 Maestro runs

### F-M-01 · The first tap after holding «Desbloquear» is lost

| #      | Finding                                                                                                      | Severity  | Status                                                                 |
| ------ | ------------------------------------------------------------------------------------------------------------ | --------- | ---------------------------------------------------------------------- |
| F-M-01 | After holding «Desbloquear» past 2 s with the finger still down, the first tap after the unlock does nothing | Important | Fixed in `5c2bd9a`; re-checked on iOS on 2026-12-04: `002-lock` passes |

- **Found:** 2026-12-04, running `e2e/002-lock.yaml` on a Release build, iPhone 17 simulator, iOS 26.5. A tap on «Deshacer» did nothing; a tap on Bea's P2 did nothing and the next one on P3 worked.
- **Cause:** `LockSlot` unmounted `UnlockControl`, which held the touch responder, and mounted the «Bloquear» `Pressable` at the unlock, while the finger was still down. React Native was left with a dead responder and swallowed the next tap. Jest has no responder system, so T013 to T019 could not see it.
- **Fix:** `LockSlot` keeps one `Pressable` mounted from locked to unlocked; only its label, hint, accessibility actions and progress bar change. The hold (`useHold`) and the bar (`UnlockTrack`) are exported from `unlock-control.tsx`. A touch that began locked is remembered (`startedLocked`) so its release does not press «Bloquear» and lock again. Tests: `src/ui/grid/grid-toolbar.lock-slot.test.tsx`.

### F-M-03 · While locked, a tap on a cell or a greyed button shows no hint on Android

| #      | Finding                                                                   | Severity  | Status                                                                            |
| ------ | ------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------- |
| F-M-03 | While locked, a tap on a cell or a greyed button shows no hint on Android | Important | Fixed in `53369af`; re-checked: `002-lock` passes on Android and iOS (2026-12-04) |

- **Found:** 2026-12-04, running `e2e/002-lock.yaml` on a Release APK, Android 17 emulator.
- **Cause:** React Native Android maps `accessibilityState.disabled` to `view.setEnabled(false)` (`BaseViewManager.java`), and `TouchTargetHelper.kt` never makes a disabled view a touch target, so the press never reached `onLockedPress`. Jest cannot see it.
- **Fix:** while locked, blocked controls keep the greyed look (D70) but carry no native disabled state, on both platforms: `GridCell` and `ActionButton` drop `accessibilityState`; `ToolbarButton` sets `disabled: disabled === true && !isLocked`. Unlocked behaviour is as in spec 001. Tests: `tests/app/match-screen.lock.native-state.test.tsx` and the locked tests of the three components.

## Maestro on iOS (phase 6 runs, 2026-12-04)

Release build of commit `0326d8a` (`npx expo run:ios --configuration Release --no-bundler`), Maestro 2.12.1, iOS 26.5 simulators. Run by the orchestrator, one flow after another.

| Flow                     | Device                      | Result                                                                                                                                   |
| ------------------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `us1-teams-and-players`  | iPhone 17                   | passes                                                                                                                                   |
| `us1-form-interruption`  | iPhone 17                   | fails at `assertVisible: "Luis"` (twice): pre-existing, see F-M-02                                                                       |
| `us2-match-and-call-up`  | iPhone 17                   | passes                                                                                                                                   |
| `us3-planning`           | iPhone 17                   | passes                                                                                                                                   |
| `us3-interruption`       | iPhone 17                   | passes                                                                                                                                   |
| `us4-warnings`           | iPad Pro 11-inch, landscape | passes, 362 steps (with the new legend line «Fila en rojo: …»)                                                                           |
| `us5-subs`               | iPhone 17                   | passes                                                                                                                                   |
| `us5-undo-after-call-up` | iPhone 17                   | passes                                                                                                                                   |
| `us6-matches`            | iPhone 17                   | passes                                                                                                                                   |
| `us7-squad`              | iPhone 17                   | passes                                                                                                                                   |
| `002-red-row`            | iPhone 17                   | passes                                                                                                                                   |
| `002-clear-grid`         | iPhone 17                   | passes; the risky steps (sheet swipe after scrolling, `enabled: false`, the tap outside) all held                                        |
| `002-lock`               | iPhone 17                   | failed first (F-M-01); after `5c2bd9a`, passes, including the 1 s hold (still locked), the 3 s hold, the edge swipe and `pressKey: home` |

- **F-M-02 · `us1-form-interruption` asserts «Luis» but the row reads «7, Luis».** Pre-existing, not caused by spec 002 (no file of the flow's screens changed here): the player row is one accessible element that merges the number and the name, as the tip "One element, many texts" of `e2e/README.md` says; the other US1 flow already asserts with a pattern (`Iker|.*, Iker.*`). Severity: minor (a flow defect, not an app defect). Left for a small change outside this spec.
- **`002-lock` re-run (2026-12-04):** with the F-C-01 and F-C-02 changes (E-057 scrolls for real, the hint is waited out before each leaving attempt) and the F-M-03 fix `53369af`, it passes on iOS too.
- **Not covered yet:** a real iPhone or iPad (T020). Android is in the next section.

## Maestro on Android (phase 6 runs, 2026-12-04)

Release APK (`expo prebuild` + `./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a`), Android 17 emulator `Medium_Phone_API_37.0` (1080×2400, English), animations off, Maestro 2.12.1. Run by the orchestrator, one flow after another.

| Flow                     | Result                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------- |
| `002-red-row`            | passes                                                                                                |
| `002-clear-grid`         | passes                                                                                                |
| `002-lock`               | failed first (F-M-03); passes after `53369af`, with the F-C-01 and F-C-02 changes                     |
| `us1-teams-and-players`  | passes                                                                                                |
| `us1-form-interruption`  | passes                                                                                                |
| `us2-match-and-call-up`  | fails at `assertVisible: "123"` after typing 1234 in «Resultado final» on «Nuevo partido»: see F-M-04 |
| `us3-planning`           | passes                                                                                                |
| `us3-interruption`       | passes                                                                                                |
| `us5-subs`               | passes                                                                                                |
| `us5-undo-after-call-up` | passes                                                                                                |
| `us6-matches`            | passes                                                                                                |
| `us7-squad`              | passes                                                                                                |
| `us4-warnings`           | not run: it needs a tablet (spec 001 did not run it on Android either)                                |

- **F-M-04 · `us2-match-and-call-up` cannot see «123» after typing 1234 in «Resultado final».** The number keyboard covers the field on «Nuevo partido», so its text is off screen. Pre-existing, not caused by spec 002 (the new-match form is untouched). Severity: minor (a flow defect, not an app defect). Left for a small change outside this spec.

## Verification (phase 7)

- **Date and commit:** 2026-12-04, on `002-match-screen-improvements` at `b5944d2` (the working tree was clean before the run).
- **Command:** `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, as at the close of a spec. `ios/` and `.expo/types` were moved aside with `mv` for the run and moved back afterwards (Stryker fails copying `ios/Pods`; the local typed routes break typecheck on an unrelated test). Both are back in place.
- **Result:** exit 0, "All checks passed". **Verdict: green.**

| Stage                                     | Result                                                                                                                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Types (`tsc --noEmit`)                    | passed                                                                                                                                                                        |
| Lint (`eslint . --max-warnings 0`)        | passed                                                                                                                                                                        |
| Format (`prettier --check .`)             | passed, all files                                                                                                                                                             |
| Focused or skipped tests                  | none                                                                                                                                                                          |
| Tests (`jest --ci --coverage`)            | **435 of 435 suites, 5207 of 5207 tests passed** (313 s)                                                                                                                      |
| Coverage (global, all of `src/`)          | statements 98.90 % (2081/2104), branches 95.95 % (997/1039), functions 98.84 % (682/690), lines 99.15 % (1875/1891)                                                           |
| Traceability (`check-traceability.mjs`)   | OK, 4 specs checked                                                                                                                                                           |
| Database (`drizzle-kit check`)            | "Everything's fine"                                                                                                                                                           |
| Expo Doctor                               | 20/20 checks passed                                                                                                                                                           |
| Mutation testing (Stryker, `src/domain/`) | ran (forced); 840 mutants, 1220 tests, 26 files; **score 94.98 %** (489 killed, 22 timed out, 27 survived, 0 no coverage, 302 compile errors); threshold 80 % met; 6 min 19 s |
| Dependencies (`npm audit`, `osv-scanner`) | passed (`check-npm-audit.mjs`: no issues; osv-scanner clean)                                                                                                                  |
| Secrets (`gitleaks`)                      | no leaks found                                                                                                                                                                |
| Static analysis (`semgrep`)               | passed, no findings                                                                                                                                                           |

Domain coverage: the 90 % threshold for `src/domain/` is checked by Jest's coverage run; the table above is the global one printed by Jest, and the per-file domain figures are in the Stryker table (see below). The run did not print a separate `src/domain/` coverage line.

**Mutation survivors compared with spec 001 (`specs/001-planificador-v1/review.md`, "The 19 survivors outside `undo.ts`" and the undo list).** The 27 survivors of this run are the same 27 mutants of spec 001, one by one, with the same file, line and mutation:

| File                      | Survivors (line:col, mutation)                                                                   | Spec 001 class                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `bounded-flow.ts` (9)     | 62:27, 62:72, 63:18, 64:20, 66:24, 91:18, 105:9, 108:16 (two: `else if (true)` and `value <= 0`) | equivalent                                            |
| `column.ts` (1)           | 48:5 `column.number >= 1` → `true`                                                               | defence only                                          |
| `marking.ts` (5)          | 68:7, 79:21 (two), 81:7, 103:7                                                                   | defence only                                          |
| `overtime.ts` (1)         | 11:7                                                                                             | equivalent                                            |
| `player-order.ts` (1)     | 21:12 `<` → `<=`                                                                                 | equivalent                                            |
| `rule-feasibility.ts` (2) | 12:7 (two)                                                                                       | equivalent                                            |
| `undo.ts` (8)             | 32:45, 97:8, 97:33, 98:8, 98:33, 105:7, 112:9, 123:20                                            | equivalent (97, 98, 105, 123, 32), defence only (112) |

**New survivors: none.** No mutant outside the 27 classified in spec 001 survived, so there is no finding from the survivors check. The per-file score table of Stryker shows `team-order.ts` with no mutants (n/a, 2 errors), as in spec 001 (minor M1 there), and `column.ts` 94.74 %, `undo.ts` 88.73 %, `bounded-flow.ts` 86.57 %, `marking.ts` 89.80 %, all above the 80 % threshold.

**Not covered by this run:** the Maestro flows (phase 9, run by the orchestrator on a Release build; the iOS results are in "Maestro on iOS" above), the Android flows and the device check (T020). F-M-02 stays open as recorded above.

## Security (phase 8)

- **Date and commit:** 2026-12-04, branch `002-match-screen-improvements`, tree of `963bdef` (the same tree as `d89cb90`, which the request named: same message, same content). Role: Security, clean context, nothing in the code was changed.
- **Scope:** the change touches data (`clearGrid`), navigation (the lock's blocking of leaving, `+native-intent.ts`) and the session store (`locked`). It touches no dependency, no permission and no configuration: `git diff main..HEAD` is empty for `package.json`, `package-lock.json`, `app.json`, `app.config.js`, `plugins/`, `.github/`, `scripts/` and `osv-scanner.toml`, and `src/data/` has no change at all.
- **Verdict: no blocking and no important finding.** Two minor findings, both without a code change.

| #          | Finding                                                                                                                          | Severity | Status                                             |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------- |
| SEC-002-01 | `deleteMatch` and the details draft `save()` have no lock guard of their own; they are unreachable while locked, by design       | Minor    | Open, informational, no change required            |
| SEC-002-02 | Android Back and the iOS back-button long-press menu are proved only by a test double and by iOS Maestro; Android is not run yet | Minor    | Open, closes with T020 and the Android Maestro run |

### SEC-002-01 · Match deletion and the details `save()` rely on unreachability, not on a guard

- **What:** the store refuses ten actions while `locked` (`tapCell`, `openCellMenu`, `addOvertime`, `removeLastOvertime`, `undo`, `changeFormat`, `addToCallUp`, `removeFromCallUp`, `createPlayerInMatch`, `clearGrid`). `getMatchesStore().deleteMatch` (`src/state/matches-store.ts`) and `MatchDetailsDraft.save()` (`src/ui/match-details-save.tsx`) do not check `locked`. Neither changes marks directly except through those guarded actions (`save()` writes name, date and time; a format change in the form goes through the guarded `changeFormat`; `deleteMatch` removes the match and its marks), but a deletion while locked would be a data loss that the lock is meant to prevent.
- **Reachability, checked in the code:** both live only on the details route `/matches/[matchId]/edit`, whose only entry is the «Editar» button. While locked, «Editar» (header and body versions) calls only `onLockedPress`, and so does «Convocatoria» (`match-header-buttons.tsx`, `match-body-actions.tsx`). Every other way to a route is closed: header back and iOS swipe-back by `usePreventRemove(locked, show)`; Android Back by the `hardwareBackPress` listener that returns `true`, registered on focus after the router's own and removed on blur; `android:enableOnBackInvokedCallback="false"` and `predictiveBackGestureEnabled: false` keep the legacy `BackHandler` path in charge. A link cannot open a route over a locked grid: `redirectSystemPath` returns `null` unless `initial` is true, and in the installed `expo-router` 58.0.34 `link/linking.js` (`subscribe`) a `null` result is dropped (`if (href) listener(href)`); the initial link is read once at start, when the session is closed and `locked` is false. The lock is memory only: `openMatch`, `closeMatch` and the not-found path reset it with `EMPTY`, so it never survives a restart or a change of match. `lock()` is refused while a question is open or the session is not open, and every opener of a question (`tapCell`, `openCellMenu`) is guarded, so no question can be pending while locked: the unguarded `answerSub`, `answerStarter`, `chooseReplaced`, `confirmRemove`, `chooseCellMenuOption` and `cancelQuestion` have nothing to act on. `refreshCandidates` only rebuilds the view from the team's players and writes nothing.
- **Why it is not worse:** the lock is protection against an accidental touch, not a security boundary (the accessible action `unlock` unlocks at once, RF-107, by design), and an attacker with a link or a way to push routes is already stopped by SEC-S11-1.
- **Recommendation:** no change. If a later spec adds any other way from the locked grid to a route (a menu, a notification, a link handler that runs while the app is open), it must be checked against this list, and then the guard belongs in `deleteMatch` and `save()` too. Optionally the Planner can note this in the "Tasks that need no more work" of a future spec.

### SEC-002-02 · The blocking of leaving is not proved on a real Android Back

- **What:** Android Back is tested with a double of `BackHandler` (T017) because Jest runs as iOS. The iOS Release run passes the edge swipe and the header back (`002-lock`, recorded above). The Android emulator is not installed, so the real Back button, the Back gesture and the app-switcher round trip are not yet run on Android. The iOS back-button long-press menu (a jump to an earlier screen) ends in a pop of the grid, which `usePreventRemove` also intercepts, but no test or flow presses it.
- **Impact:** if the listener were not called first on a device, Back would leave the locked grid (no data lost: marks are saved at once, and the lock is only memory), or on a stack with one route it would close the app. No path changes or deletes marks.
- **Recommendation:** in T020 and the Android Maestro run, press Back and the Back gesture while locked (with the grid as the only route and with a stack behind it) and long-press the header back button on iOS; record the result in `summary.md`. No code change expected.

### Checks with no finding

| Check (from `docs/security.md`, "Audit of each change")    | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New or updated dependency                                  | None. Imports added are `expo-router` (`usePreventRemove`, `useFocusEffect`), `react-native` (`BackHandler`, `AccessibilityInfo`, `Animated`) and `zustand`, all already installed. No new Expo module, no permission, no native code.                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Permissions and configuration                              | Unchanged. `allowBackup: false`, the four blocked permissions, `./plugins/with-backup-exclusion.js` once, and `app.config.js` are as in `main`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Network calls and player data in logs                      | None: no `console`, `fetch`, `XMLHttpRequest` or `WebSocket` in `src/` outside tests. The only announcement is `AccessibilityInfo.announceForAccessibility(t("grid.lockedHint"))` (`lock-hint.tsx`), a fixed text with no interpolation (`«Pantalla bloqueada. Mantén pulsado “Desbloquear” para desbloquearla.»`). The row in red reads `"<name>, <reason>"` as the `accessibilityLabel` of the name `Text`, which the screen reader reads on the device and nothing stores or sends, like the cell labels of spec 001.                                                                                                                                                     |
| Database queries                                           | `clearGrid` adds no query: it goes through `commitMarkChange`, `listPlayers` and `saveCellChanges` (`grid-repository.ts`, one `db.transaction`, parameterised Drizzle). `src/data/` is unchanged. A write that throws leaves the grid, the history and the database as they were and raises the failure banner (F-clear tests).                                                                                                                                                                                                                                                                                                                                              |
| Route parameters and links                                 | The new UI adds no route. `edit.tsx` still parses the id with `parseMatchId` and draws only while `view.matchId === id`, so `ClearGridButton` (which calls the session's `clearGrid`) acts on the match of its own route. No route writes on open: opening `/matches/[id]/edit` shows a form and a button.                                                                                                                                                                                                                                                                                                                                                                   |
| The clear without confirmation (constitution, principle 2) | Not possible. `clearGrid` has one caller, `ClearGridButton.clear`, passed only as `onConfirm` of a `mode="confirm"` `ChoiceDialog` that closes only with its own buttons (`onRequestClose` is empty, a tap outside does nothing) and ignores a second press in the same instant. No route, effect or link calls it. It is refused while locked, with a question open or with no mark, and it keeps the call-up, the format and the overtimes (`clearMarks` returns `{ ...grid, marks: {} }`). It is undoable once in the session (history is memory only, so after leaving the match it is final, which the confirmation text states).                                       |
| Principle 4 (every tap is saved at once)                   | The clear is saved before it is published; the lock writes nothing and publishes no grid, view or history.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| State layer                                                | `locked` is a plain field of the existing store. No `devtools`, `persist` or `zustand/middleware`; nothing of it is saved.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Scripts                                                    | `npm audit --json \| node scripts/check-npm-audit.mjs`: no unapproved high or critical advisory (the moderate ones are `drizzle-kit`'s `esbuild` and `glob`, development only, as before). `osv-scanner --lockfile package-lock.json`: no issues (11 filtered by the approved exceptions of `osv-scanner.toml`). `gitleaks detect --log-opts="main..HEAD"`: 31 commits, no leaks. `semgrep` with the project's rules passed in phase 7 at the same tree; with `--config auto` it only flags a non-literal `RegExp` built from a fixed title inside the test `src/ui/grid/match-grid.layout.test.tsx` (a ReDoS warning on test code that is outside the verify scan's rules). |

### Verdict (phase 8, Security)

No blocking or important finding. SEC-002-01 is informational and SEC-002-02 closes with the device and Android runs of T020. Security accepts the branch as far as dependencies, data, navigation and configuration go.

## Codex review (phase 8)

Source: `codex-review.md` in this folder, reviewed at commit `963bdef` (`git diff main...HEAD`). The review is by Codex; severities are as Codex gave them. Blocking findings: none.

### F-C-01 · E-057 does not test actual scrolling · IMPORTANT

- **Where:** `e2e/002-lock.yaml:148`
- **What:** the flow uses three players, six periods and no overtime, so the grid fits entirely. Its assertions only check content already visible, so it can pass with scrolling broken while locked. The static Jest check preserves that gap.
- **Fix suggested by Codex:** exercise E-057 with eight periods, two overtimes and enough rows to overflow. Assert that targets start offscreen and become visible after horizontal, vertical and warning-strip scrolling, while marks and lock state stay unchanged.
- **Status:** Fixed in `d7499ec`; flow passes on iOS and Android (2026-12-04)

### F-C-02 · Navigation hints can pass using an earlier hint · IMPORTANT

- **Where:** `e2e/002-lock.yaml:131` (the header-back assertion has the same pattern)
- **What:** the flow checks for the hint after navigation without first waiting for the hint from «Editar» to disappear. These checks do not prove that each navigation attempt shows its own hint, as RF-105 requires.
- **Fix suggested by Codex:** wait until the hint disappears before each navigation attempt, then assert that it reappears. Require those waits in the static flow test too.
- **Status:** Fixed in `d7499ec`; flow passes on iOS and Android (2026-12-04)

### F-C-03 · The standalone unlock component is unused · MINOR

- **Where:** `src/ui/grid/unlock-control.tsx:99`
- **What:** `UnlockControl` is exported, but production code renders `LockSlot` with `useHold` and `UnlockTrack`. The unused wrapper duplicates accessibility and rendering logic.
- **Fix suggested by Codex:** remove the unused wrapper and move its remaining test scenarios to `LockSlot` or `useHold`, preserving coverage.
- **Status:** Accepted by the orchestrator, pending the developer's confirmation: the 28 T013 tests exercise through it the same `useHold`/`UnlockTrack` that the lock slot uses; removing it would rewrite them for no behaviour gain

### Codex notes (not findings)

- Codex's sandbox could not start Jest (read-only cache write denied) and reported a TypeScript failure at `tests/app/not-found.test.tsx:92`, which it attributed to the documented generated-route issue. Neither was re-run in this phase; the phase 7 verification stands as recorded above.
- `summary.md` is absent and T021 is pending, so Codex could not assess the closing explanation. Android runs and device checks were pending at the time of this first run; the Android runs were done later the same day (see "Maestro on Android"), and the device checks are T020.

### Verdict (phase 8, Codex)

No blocking finding. Two IMPORTANT findings (F-C-01, F-C-02) must be fixed, or accepted by the developer as pending, before closing. F-C-03 is a suggestion. All three were Open at the time of this first run; their current status is in each entry above and in the second run below (corrected for F-C-04, 2026-12-04).

## Codex re-review (phase 8, second run)

Run on 2026-12-04 at commit `8cecf68` (`git diff main...HEAD`), after the fixes `53369af` (F-M-03), `d7499ec` (F-C-01, F-C-02) and `fef569f`, and the device checklist `c9c5cca`. The first run is kept unchanged in `codex-review-1.md`; the second run is in `codex-review.md` (moved unchanged to `codex-review-2.md` on 2026-12-05, T023, before the Codex review of the change of 2026-12-05). Severities are as Codex gave them.

Status of the findings of the first run, as Codex sees them now:

- **F-C-01 · IMPORTANT · Open (partially fixed).** Codex: the flow now proves horizontal scrolling, but it uses three players, so it cannot prove vertical scrolling, and the warning-strip target is never asserted offscreen before `scrollUntilVisible`. Location: `e2e/002-lock.yaml:229`. Fix suggested by Codex: a locked scenario with eight periods, two overtimes, enough players and overflowing warnings; assert the targets are offscreen first, then visible after vertical and warning-strip scrolling, with marks and lock unchanged; run on both platforms and keep these steps in the static tests.
- **F-C-02 · IMPORTANT · Fixed.** Not raised again by Codex; its verdict (MINOR 3 below) lists it as fixed.
- **F-C-03 · MINOR · Open, awaiting the developer.** Codex: `UnlockControl` is still unused (`src/ui/grid/unlock-control.tsx:99`); production renders `LockSlot`. The orchestrator's decision (accepted pending the developer's confirmation) is recorded in the first section above.

New finding:

### F-C-04 · The current verdict contradicts the finding statuses · MINOR

- **Where:** `specs/002-match-screen-improvements/review.md:329` (verdict of the first run) and line 325 (the note on Android runs)
- **What:** the first verdict says all three findings are Open, while their entries mark F-C-02 as fixed and F-C-03 as awaiting the developer. Line 325 says Android runs remain pending, although the Android Maestro results are recorded in the section "Maestro on Android".
- **Fix suggested by Codex:** update the verdict and the pending-work notes: F-C-01 partially fixed, F-C-02 fixed, F-C-03 awaiting the developer's decision.
- **Status:** Fixed by the orchestrator on 2026-12-04: the first-run verdict and the Android note now say they describe the state at the time of that run and point to the current status.

### Verdict (phase 8, Codex second run)

No BLOCKING finding. One IMPORTANT finding remains open (F-C-01, partially fixed: the vertical and warning-strip scrolling of E-057 are not proved on the device). Two MINOR findings (F-C-03, F-C-04). T020 device checks and T021 remain pending; this review does not certify them. The phase 8 gate ("no blocking finding") is met; F-C-01 is pending a fix or the developer's acceptance as pending before closing, as in the first run.

## Developer decisions on the phase 8 findings (2026-12-04)

Fernando, 2026-12-04, chat (question card):

- **F-C-01** (vertical and warning-strip scrolling while locked not proved by Maestro): **accepted as pending.** Vertical scrolling while locked is proved in Jest (`tests/app/match-screen.lock.scroll.test.tsx`, T015) and checked by hand in line 6 of `device-checklist.md` (T020); the Maestro flow proves the horizontal scroll.
- **F-C-03** (the `UnlockControl` wrapper is no longer used by the app): **accepted, kept as it is.** Its 28 T013 tests exercise the same `useHold` and `UnlockTrack` that the lock slot uses.
- **PR:** open it now, before the device check; the T020 results and `summary.md` are added to the same PR before merging.

## Device check (T020)

**Not done.** Fernando decided on 2026-12-04, in the chat («Olvidemos la prueba a mano para cerrar el spec 002»), to close spec 002 without the device check by hand. `device-checklist.md` stays as a guide for a later check.

Accepted as not checked on a real device: the colours and contrast of the grid lines, the row in red and the light red cell border (proved by the WCAG test in Jest); sizes on the 5th-generation iPad and a 375-point phone, and the lock slot widths of 128 and 112 points (Maestro passed on the iPhone 17 and the iPad Pro 11-inch simulators); VoiceOver and TalkBack (Jest only); sleep and wake while locked; dark mode; the iOS back-button long-press menu while locked (SEC-002-02, which stays open). F-M-01 and F-M-03 were confirmed on simulators only.

## Close (T021, 2026-12-04)

Spec 002 set to "Closed". Open items at the close, all accepted: F-C-01 (pending, Fernando), F-C-03 (accepted, Fernando), SEC-002-01 (informational), SEC-002-02 (not checked on a device), T020 waived; outside this spec: F-M-02 and F-M-04 (pre-existing flow issues, separate small changes).

Close verification: `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify` with the spec "Closed", exit 0 in 863 s (`ios/`, `android/` and `.expo/types` moved aside): 437 suites and 5,222 tests passed, coverage 98.9 % statements and 99.15 % lines, traceability OK (4 specs), Expo Doctor 20/20, mutation score 94.98 % with 27 survivors (the classified set of spec 001), all checks passed.

## Change of 2026-12-05 · Light red cell without its own border (RF-099, RF-062)

### Pre-implementation analysis (phase 4, 2026-12-05)

- **Date and scope:** 2026-12-05, branch `002-light-red-without-border`, changes not committed. Read: `spec.md` (RF-099, RF-062 note, Clarifications, Change history), `plan.md` ("Change of 2026-12-05", "Colours", "The grid", "Deviations"), `tasks.md` (T022, T023 and the superseded markers), the RF-062 note of spec 001, `device-checklist.md`, and the sources that still mention the border (`src/ui/grid/row-colors.ts`, `src/ui/theme/warning-colors.ts`, `tests/support/warning-reading.ts` and eight test files). Role: Reviewer, clean context, nothing in the code was changed.

| ID   | Finding                                                                                                                                                                   | Severity  | Status |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------ |
| P-15 | The risk Fernando accepted names only the red row (about 1.55:1); the white (1.22:1) and grey (1.11:1) rows are an open question, and the spec does not record any answer | Important | Fixed  |
| P-16 | The approval of this change has no place in `spec.md`; phase 4 asks for it in `spec.md` and `plan.md`                                                                     | Minor     | Fixed  |
| P-17 | T022 "Done when" asks that a search of `src/` and `tests/` for `LIGHT_RED_BORDER` finds nothing, but the test that pins its absence has to name it                        | Minor     | Fixed  |
| P-18 | T005 and T006 still describe the border without a marker in their title, "Layer and files" and "Existing tests updated here"                                              | Minor     | Fixed  |
| P-19 | `scripts/review.sh specs/002-…` writes `codex-review.md`, which already holds the two Codex runs of the original close; T023 does not say how they are kept               | Minor     | Fixed  |

### P-15 · The accepted risk does not cover the white and grey rows

- **What:** RF-099 and the Clarifications row of 2026-12-05 record Fernando's «Sí, sigue» for the red row only (about 1.55:1 against `RED_ROW`). Without the border the light red cell is also faint in a normal row: `#fee2e2` against white is 1.22:1 and against `ROW_SHADE` 1.11:1 (I recomputed them: 1.55, 1.22, 1.11 and 2.08 for `GRID_LINE` on `LIGHT_RED` are correct). In spec 001 the fill was `#fecaca`, about 1.45:1 on white; D80 lightened it counting on the border, so this is a real step down for RF-062's main job, warning the coach about a cell that is not marked yet.
- **Why Important:** RF-062 is one of the few warnings the app gives, and it is now harder to see in the most common case (a row that is not red). The plan already flags it as a question, but T022 pins the 1.22 and 1.11 figures as "accepted" before Fernando has accepted them.
- **Fix:** Fernando answers before phase 5. If he accepts, add the white and grey rows to the "known risk" sentence of RF-099 and to the Clarifications row (dated), and remove the "Pending" from T022. If he does not, the tints are chosen again before phase 5 (the plan already says T022 and its figures change). A darker `LIGHT_RED` would have to be checked against `WARNING_BANNER` and `RED_ROW` (RF-099, D80), which are three different reds.
- **Question for Fernando (in Spanish when the orchestrator asks):** does the accepted risk also cover the light red cell being faint in white and grey rows, and do you want the device test (T023) to be the place where it is judged, given that the device test of T020 was waived?

### P-16 · Approval of the change not recorded in the spec

`plan.md` says "Approval: pending" and T023 updates "the approval line" of `plan.md` only. `AGENTS.md`, phase 4, asks for the approval in `spec.md` and `plan.md`. When Fernando approves, record it in both: a dated line in the "Change history" row of 2026-12-05 of `spec.md` (or "Clarifications") and in the plan header and section. Add `spec.md` to T023's "Layer and files".

### P-17 · The search in T022 contradicts its own pin test

T022 requires "a search of `src/` and `tests/` for `LIGHT_RED_BORDER`, `borderedCells` and `#b91c1c` finds nothing", and also a new test titled "RF-099: LIGHT_RED_BORDER, the border of a light red cell, is gone…" in `warning-colors.test.ts`. The test needs the name (to check that the export is absent), so the search cannot be empty. Reword: "no file imports or uses them, except the one test that checks `LIGHT_RED_BORDER` is not exported". `borderedCells` and `#b91c1c` can stay at "nothing".

### P-18 · Old border text without a marker

The Done-when and scenarios of T005, T006 and T008 carry "Superseded on 2026-12-05", and T020 and the US3 checkpoint too, so no scenario is left without a replacement (see the table below). Three places still describe the old border with no marker: the title of T006 («the light red cell's mandatory border»), the "Layer and files" of T006 («`LIGHT_RED_BORDER`, `borderWidth: 2`») and of T005 (`LIGHT_RED_BORDER` `#b91c1c`), and T005's "Existing tests updated here". They are history, but a reader of `tasks.md` alone could think they still apply. Add "(superseded on 2026-12-05 by T022)" to each, or accept that T022's list is the single source.

### P-19 · `codex-review.md` is overwritten

The file holds the first and second Codex runs of the original close, which `review.md` quotes by finding ID (F-C-01 to F-C-04). `scripts/review.sh` overwrites it. T023 should say that the previous content is kept: the findings are already copied into `review.md` (so only a note is needed), or the new run goes to a section of the same file. Decide before T023.

### Checks with no finding

| Check                                                                                                           | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec, plan and tasks agree with the request (fill only, edges are the grid line, risk accepted for the red row) | Yes. RF-099, the RF-062 note, D63/D80 "superseded", the Clarifications row, the plan section, the colours and contrast tables and T022 say the same thing; the figures 1.55, 1.22, 1.11 and 2.08 are right.                                                                                                                                                                                                                                              |
| Every changed RF and E has T022 scenarios                                                                       | RF-099, RF-062, RF-095, E-043 and E-046 are in T022's title and "Done when"; E-043 and E-046 are drawn through `MatchGrid` (replacing T006 S1, S5, S6); RF-095 through `match-grid.lines.test.tsx` (T008 S1, S3). The Test designer writes the scenarios in phase 5 from that list.                                                                                                                                                                      |
| No test weakened, none deleted without replacement                                                              | Every old border assertion is listed with its replacement: T005 S2, S3, S6, S7; T006 S1, S5, S6, S11; T008 S1, S3, S4; T020 line 3 and S2. The new ones are wider (`cellsOffGridLines()` over the whole grid, `GRID_LINES` equality, `borderWidth` 2 absent, three reds and their order). The eight test files in "Existing tests updated here" are exactly the test files that still mention the border today, plus `tests/support/warning-reading.ts`. |
| Level Medium and no `src/domain/`                                                                               | Right: an existing behaviour changes, no domain code, no data, no text, no new dependency. `git status` shows only four spec files modified; the code still has the border, as expected before phase 6. Only `src/ui/` is planned. Spec 001 gets a dated note, as T002 did, and stays "Closed".                                                                                                                                                          |
| "Before" explanation                                                                                            | Has What, How, Why (with discarded options), To learn, To check it and Pending, at the start of the plan section, as `AGENTS.md` asks. The orchestrator gives it in the chat with the approval request.                                                                                                                                                                                                                                                  |
| Constitution, architecture, security                                                                            | The interface still reads only `isLightRed` (rule 16); no new text, no dependency; Security does not need to audit (no dependency, data, navigation or configuration).                                                                                                                                                                                                                                                                                   |
| Texts and docs                                                                                                  | `es.json` has no word about the border (the legend says «Si la marcas, no descansará el mínimo del tramo.»), so no text changes. The only doc to change is `device-checklist.md` line 24, listed in T022. `summary.md` mentions are handled in T023.                                                                                                                                                                                                     |
| T023 complete                                                                                                   | Has the full verification with mutation testing, Codex review, device test, `summary.md`, the PR and Fernando's merge, and says why Security and Maestro do not run (`e2e/002-red-row.yaml` finds P5 by its label, which does not change). Missing only what P-16 and P-19 say. The orchestrator also opens the PR with Auto-fix and asks about the merge (`CLAUDE.md`).                                                                                 |
| `[DOUBT]`                                                                                                       | None open in the spec; the one question is P-15.                                                                                                                                                                                                                                                                                                                                                                                                         |

### Verdict (phase 4, change of 2026-12-05)

No blocking finding. One Important finding (P-15) needs Fernando's answer before phase 5, and four minor ones (P-16 to P-19) can be fixed in the documents in one pass. When P-15 is answered and P-16 and P-17 are fixed, the spec, the plan and the tasks agree and phase 4 can be approved; then record the approval and start T022.

**Outcome (2026-12-05).** P-15 answered by Fernando in the chat («Sí, apruebo»): the accepted risk also covers the white and grey rows, `#fee2e2` is kept and the device test of T023 judges it; recorded in RF-099, Clarifications and the plan. P-16 to P-19 fixed by the Planner in `plan.md` and `tasks.md`. Spec and plan of the change approved by Fernando, 2026-12-05 (chat, «Sí, apruebo»).

### Stryker run of T022 (2026-12-05)

T022 changes `tests/support/warning-reading.ts`, so rule 2 of the change applies: after the T022 commit (`60f4e33`), `npx stryker run --incremental --incrementalFile reports/stryker-incremental.json --force` ran on its own, with `ios/` and `android/` moved out of the working copy for the run and moved back afterwards.

- **Result:** 840 mutants; **score 94.98 %** (490 killed, 21 timed out, 27 survived, 0 no coverage, 302 compile errors); threshold 80 % met; 6 min 18 s.
- **Survivors:** the same 27 as in the close of spec 002 (table in "Verification" above) and as classified in spec 001: `bounded-flow.ts` 62:27, 62:72, 63:18, 64:20, 66:24, 91:18, 105:9, 108:16 (two); `column.ts` 48:5; `marking.ts` 68:7, 79:21 (two), 81:7, 103:7; `overtime.ts` 11:7; `player-order.ts` 21:12; `rule-feasibility.ts` 12:7 (two); `undo.ts` 32:45, 97:8, 97:33, 98:8, 98:33, 105:7, 112:9, 123:20.
- **New survivors: none**, so no finding. Against the close run, one mutant moved from "timed out" to "killed" (489/22 then, 490/21 now); timeouts depend on the machine's load.

### Verification (phase 7)

- **Date and commit:** 2026-12-05, on `002-light-red-without-border` at `1ed182c` (the working tree was clean before the run). It is the verification of T023, after T022 (`60f4e33`).
- **Command:** `FORCE_MUTATION=1 STRYKER_INCREMENTAL=1 STRYKER_FORCE=1 npm run verify`, as at the close of a spec. `ios/` and `android/` were moved out of the working copy for the run and moved back afterwards (Stryker fails copying `ios/Pods`). `.expo/types/router.d.ts` stayed away on purpose (a stale copy breaks the typecheck of `tests/app/not-found.test.tsx`). Both native folders are back in place and the working tree is clean.
- **Result:** exit 0, "All checks passed". **Verdict: green.**

| Stage                                     | Result                                                                                                                                                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Types (`tsc --noEmit`)                    | passed                                                                                                                                                                                                         |
| Lint (`eslint . --max-warnings 0`)        | passed                                                                                                                                                                                                         |
| Format (`prettier --check .`)             | passed                                                                                                                                                                                                         |
| Focused or skipped tests                  | none                                                                                                                                                                                                           |
| Tests (`jest --ci --coverage`)            | **437 of 437 suites, 5239 of 5239 tests passed** (close of spec 002, T021: 437 suites, 5222 tests; F-C-06)                                                                                                     |
| Coverage (global, all of `src/`)          | statements 98.91 % (2095/2118), branches 95.90 % (1008/1051), functions 98.84 % (686/694), lines 99.16 % (1889/1905). Close: 98.90 %, 95.95 %, 98.84 %, 99.15 %                                                |
| Traceability (`check-traceability.mjs`)   | OK, 4 specs checked                                                                                                                                                                                            |
| Database (`drizzle-kit check`)            | "Everything's fine"                                                                                                                                                                                            |
| Expo Doctor                               | 20/20 checks passed                                                                                                                                                                                            |
| Mutation testing (Stryker, `src/domain/`) | ran (forced); 840 mutants, 1220 tests, 26 files; **score 94.98 %** (491 killed, 20 timed out, 27 survived, 0 no coverage, 302 compile errors); threshold 80 % met; 5 min 46 s. Close: 489 killed, 22 timed out |
| Dependencies (`npm audit`, `osv-scanner`) | passed (`check-npm-audit.mjs`: no unapproved high or critical advisories; osv-scanner: "No issues found", 14 advisories filtered by the approved list in `osv-scanner.toml`)                                   |
| Secrets (`gitleaks`)                      | no leaks found (408 commits scanned)                                                                                                                                                                           |
| Static analysis (`semgrep`)               | passed, no findings                                                                                                                                                                                            |

**Mutation survivors compared with the close of spec 002 (`## Verification (phase 7)` above) and with spec 001.** The 27 survivors are the same 27 mutants, one by one, in the same files and lines: `bounded-flow.ts` 62:27, 62:72, 63:18, 64:20, 66:24, 91:18, 105:9, 108:16 (two); `column.ts` 48:5; `marking.ts` 68:7, 79:21 (two), 81:7, 103:7; `overtime.ts` 11:7; `player-order.ts` 21:12; `rule-feasibility.ts` 12:7 (two); `undo.ts` 32:45, 97:8, 97:33, 98:8, 98:33, 105:7, 112:9, 123:20.

**New survivors: none.** The change touches only `src/ui/` and `tests/support/warning-reading.ts`, so the domain figures are the ones of the close. The mutants that timed out or were killed moved by one or two between runs, as in the T022 run; this depends on the machine's load.

**Not covered by this verification:** the Maestro flows (run in phase 9 on Release builds, with the output recorded in this section by the orchestrator), the Codex review (`scripts/review.sh`, a later step of T023), and the device test (section 3 of `device-checklist.md`, E-043 and E-046, by Fernando).

### Codex review (phase 8)

Source: `codex-review.md` in this folder, reviewed at commit `dc7735f` (`git diff main...HEAD`, run 2026-12-05 21:50). The review is by Codex; severities are as Codex gave them. Blocking findings: none. Important findings: none.

Codex's sandbox could not start Jest (read-only cache write denied), so the phase 7 verification above stands as recorded. Codex re-ran the TypeScript check, ESLint on the changed files, Prettier, traceability, the focused or skipped test scan, the diff whitespace check and the in-memory production checks (18 cell-style combinations, 12 row backgrounds, grid edges and warning exports).

### F-C-05 · The summary still describes the removed border · MINOR

- **Where:** `specs/002-match-screen-improvements/summary.md:7` and `:16`
- **What:** the summary says light red cells keep a 2-point dark red border, and line 16 still lists `LIGHT_RED_BORDER`. Both contradict T022.
- **Fix suggested by Codex:** add the dated change section planned in T023, update both descriptions, and record the accepted contrast risk and the outstanding device check.
- **Status:** Fixed in T023 (2026-12-05): `summary.md` has the section "Change of 2026-12-05", with the accepted contrast risk and the device test, and dated notes on the US3 bullet and on the `LIGHT_RED_BORDER` mention.

### F-C-06 · The verification report labels an earlier run as the closing baseline · MINOR

- **Where:** `specs/002-match-screen-improvements/review.md:451`
- **What:** the line gives the original close as 435 suites and 5,207 tests. The section "Close (T021)" records 437 suites and 5,222 tests.
- **Fix suggested by Codex:** use the final closing figures, or label 435 suites and 5,207 tests explicitly as the earlier phase 7 run.
- **Status:** Fixed in T023 (2026-12-05): the line now gives the close of T021, 437 suites and 5,222 tests.

### Verdict (phase 8, Codex, change of 2026-12-05)

No blocking and no important finding. Two MINOR findings (F-C-05, F-C-06), both documentation. No repository files were changed by the review. T023's device check (E-043 and E-046) remains pending; this review does not certify it.

### Security and Maestro (change of 2026-12-05)

- **Security does not audit.** The change touches no dependency, data, navigation or configuration: only `src/ui/grid/row-colors.ts`, `src/ui/theme/warning-colors.ts`, their tests and the documents. The glob advisory found on the way was handled apart, with its own Security audit, as SMALL-22 (PR rekeny/planificador-periodos#51).
- **Maestro does not run.** No flow in `e2e/` asserts a colour or a border (Maestro cannot read colours), and no flow changed; `e2e/002-red-row.yaml` proves P5 by its label «Juan, P5: casilla vacía», which did not change.

### Device test (T023)

- **Date and build:** 2026-12-05, 5th-generation iPad (iPad6,11, iPadOS 16.7.16), Release build of commit `efc263d` (`xcodebuild` with the developer team, installed with `ideviceinstaller`). Checked by Fernando.
- **Section 3 of `device-checklist.md`:** E-043, Juan's whole row red and his P5 recognisable by its paler fill alone, with the thin grey edges and no dark red border; E-046, his P4 and P5 easy to spot in a white row and in a grey row; the grey lines visible inside the red row; number, name, «J 5 · D 1» and the X easy to read. Result: all pass («Todo se ve bien», Fernando, 2026-12-05, chat). No finding.
- **Not checked:** an Android phone (optional in T023); the rest of `device-checklist.md` belongs to T020, waived on 2026-12-04.
